import React, { useEffect, useState } from 'react'
import styled from 'styled-components'
import CheckedImage from 'components/CheckedImage'
import { ImageNotPreviewedCard } from 'components/ImageNotPreviewed'

const CheckedAttachment = styled(CheckedImage)`
  display: block;
  margin: 0 auto;
  max-width: 100%;
  max-height: 80vh;
`

/** The file's type from a HEAD request, as the file viewer reads it: null until it answers, '' if it fails or errs. */
const useContentType = (url: string) => {
  const [answer, setAnswer] = useState<{ url: string; type: string } | null>(
    null,
  )
  useEffect(() => {
    const controller = new AbortController()
    fetch(url, {
      method: 'HEAD',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    })
      .then((response) => {
        // An error page (the gateway's 504 for a file it cannot find) says nothing about the file.
        const type = !response.ok
          ? ''
          : (response.headers
              .get('content-type')
              ?.split(';')[0]
              .trim()
              .toLowerCase() ?? '')
        setAnswer({ url, type })
      })
      .catch(() => {
        if (!controller.signal.aborted) setAnswer({ url, type: '' })
      })
    return () => controller.abort()
  }, [url])
  return answer?.url === url ? answer.type : null
}

/**
 * Shows an attached gateway file. The file viewer draws any image/* file with a plain <img>, so an image is size-checked
 * here and shown only if it passes; the viewer gets every other file. A file whose type is not known (the HEAD failed
 * or named none) is only linked: the viewer would ask again and could get an image this check never saw.
 */
const AttachmentPreview: React.FC<{
  url: string
  loading: React.ReactNode
  viewer: React.ReactNode
}> = ({ url, loading, viewer }) => {
  const type = useContentType(url)
  if (type === null) return <>{loading}</>
  const notPreviewed = (
    <ImageNotPreviewedCard url={url} width={240} height={140} />
  )
  if (!type) return notPreviewed
  if (!type.startsWith('image/')) return <>{viewer}</>
  return (
    <CheckedAttachment
      url={url}
      alt="Attached file"
      placeholder={loading}
      fallback={notPreviewed}
    />
  )
}

export default AttachmentPreview
