import React, { useEffect, useState } from 'react'
import { loadCheckedImage } from 'utils/imageGuard'

type Check =
  | { status: 'loading' }
  | { status: 'ready'; src: string }
  | { status: 'failed' }

const useNearScreen = (element: Element | null) => {
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    if (near || !element) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true)
      },
      { rootMargin: '200px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [element, near])
  return near
}

const revoke = (src: string | null) => {
  if (src?.startsWith('blob:')) URL.revokeObjectURL(src)
}

type SharedCheck = {
  result: Promise<string | null>
  controller: AbortController
  users: number
}

// One check per URL, shared by every image showing it; the last user to release it aborts it and revokes its blob.
const sharedChecks = new Map<string, SharedCheck>()

const acquireCheck = (url: string): Promise<string | null> => {
  let check = sharedChecks.get(url)
  if (!check) {
    const controller = new AbortController()
    check = {
      result: loadCheckedImage(url, { signal: controller.signal }),
      controller,
      users: 0,
    }
    sharedChecks.set(url, check)
  }
  check.users++
  return check.result
}

const releaseCheck = (url: string) => {
  const check = sharedChecks.get(url)
  if (!check || --check.users > 0) return
  sharedChecks.delete(url)
  check.controller.abort()
  check.result.then(revoke, () => {})
}

/** Runs `url` through `loadCheckedImage` once the element given to `ref` is within 200px of the viewport. */
export const useCheckedImage = (
  url: string | null,
): Check & { ref: (element: Element | null) => void } => {
  const [element, setElement] = useState<Element | null>(null)
  const near = useNearScreen(element)
  const [result, setResult] = useState<{ url: string; check: Check } | null>(
    null,
  )

  useEffect(() => {
    if (!url || !near) return
    let active = true
    acquireCheck(url)
      .then((src) => {
        if (active)
          setResult({
            url,
            check: src ? { status: 'ready', src } : { status: 'failed' },
          })
      })
      .catch(() => {
        if (active) setResult({ url, check: { status: 'failed' } })
      })
    return () => {
      active = false
      releaseCheck(url)
      // A released blob may be revoked, so it must not be shown if this URL comes back.
      setResult((prev) => (prev?.url === url ? null : prev))
    }
  }, [url, near])

  let check: Check = { status: 'loading' }
  if (!url) check = { status: 'failed' }
  else if (result?.url === url) check = result.check
  return { ...check, ref: setElement }
}

type Props = Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  url: string | null
  alt: string
  placeholder?: React.ReactNode
  fallback?: React.ReactNode
}

/** Shows `url` only after `loadCheckedImage` accepts it, and the fallback if the check or the browser's decode fails. */
const CheckedImage: React.FC<Props> = ({
  url,
  alt,
  placeholder = null,
  fallback = null,
  onError,
  ...imgProps
}) => {
  const image = useCheckedImage(url)
  const src = image.status === 'ready' ? image.src : null
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null)

  if (image.status === 'failed' || (src && src === brokenSrc))
    return <>{fallback}</>
  if (src)
    return (
      <img
        src={src}
        alt={alt}
        {...imgProps}
        onError={(event) => {
          setBrokenSrc(src)
          onError?.(event)
        }}
      />
    )
  return (
    <span ref={image.ref} style={{ display: 'inline-flex' }}>
      {placeholder}
    </span>
  )
}

export default CheckedImage
