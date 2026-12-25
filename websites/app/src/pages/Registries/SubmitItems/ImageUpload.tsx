import React, {
  Dispatch,
  SetStateAction,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import styled from 'styled-components'
import { Roles, useAtlasProvider } from '@kleros/kleros-app'
import {
  formatMb,
  getRoleRestriction,
  validateFileAgainstRestriction,
} from 'utils/atlasUploadRestrictions'
import { baseButtonStyles, secondaryButtonStyles } from 'components/Button'
import UploadIcon from 'svgs/icons/upload.svg'
import { FieldLabel } from './index'

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;

  img {
    display: block;
    width: auto;
    max-width: 100%;
    height: 96px;
    border: 1px solid var(--line);
    border-radius: 12px;
    object-fit: contain;
  }
`

const StyledLabel = styled.label`
  ${baseButtonStyles}
  ${secondaryButtonStyles}
  min-height: 44px;
  padding: 10px 18px;
  font-size: 14px;
  line-height: 20px;

  /* The file input itself is invisible: show the keyboard focus ring on the button around it. */
  &:has(input:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
`

const StyledInput = styled.input`
  opacity: 0;
  width: 0.1px;
  height: 0.1px;
  position: absolute;
`

const StyledUploadIcon = styled(UploadIcon)`
  width: 13px;
  height: 13px;
`

const Hint = styled.p`
  margin: -4px 0 2px;
  color: var(--faint);
  font-size: 13px;
  line-height: 18px;
`

type Restriction = ReturnType<typeof getRoleRestriction>

const ImageUpload: React.FC<{
  value: File | null
  onChange: (value: File | null) => void
  setImageError: Dispatch<SetStateAction<string | null>>
  registry: string
  role: Roles
  /** What the field is, e.g. "Logo". */
  label: string
  /** The button text, e.g. "Upload logo". */
  buttonLabel: string
  /** The requirements, always visible under the label. */
  hint?: string
  /** Append the upload service's size limit for this kind of file to the hint ("Max 5 MB."). */
  withSizeLimit?: boolean
  tooltip?: string
  /** Id of the message that explains what is wrong with the file, when there is one. */
  errorId?: string
}> = ({
  value,
  onChange,
  setImageError,
  registry,
  role,
  label,
  buttonLabel,
  hint,
  withSizeLimit = false,
  tooltip,
  errorId,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewFailed, setPreviewFailed] = useState(false)
  const { roleRestrictions } = useAtlasProvider()
  const restriction = getRoleRestriction(role, roleRestrictions)
  const hintId = `${useId()}-hint`
  /** The file (and the rules it was checked against) whose result is already shown. */
  const checked = useRef<{ file: File; restriction: Restriction } | null>(null)

  useEffect(() => {
    setPreviewFailed(false)
    if (!value) {
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(value)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [value])

  // Registry rules (PNG format, size, dimensions) are evaluated by the
  // pre-submission checks; here we only enforce what Atlas accepts for upload.
  const validateImage = async (
    image: File,
    rules: Restriction,
  ): Promise<string | null> => validateFileAgainstRestriction(image, rules)

  // A file restored from an earlier visit (or checked before the upload rules had loaded) is
  // checked again, so a file that breaks the rules keeps blocking Submit after a reload.
  useEffect(() => {
    if (!value) {
      checked.current = null
      setImageError(null)
      return
    }
    if (
      checked.current?.file === value &&
      checked.current.restriction === restriction
    )
      return
    let cancelled = false
    validateImage(value, restriction).then((error) => {
      if (cancelled) return
      checked.current = { file: value, restriction }
      setImageError(error)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, restriction])

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0]
    if (!picked) return
    // Check first, so the file and its result appear together.
    const error = await validateImage(picked, restriction)
    checked.current = { file: picked, restriction }
    setImageError(error)
    onChange(picked)
  }

  const fullHint =
    withSizeLimit && restriction
      ? `${hint ?? ''} Max ${formatMb(restriction.maxSize)} MB.`.trim()
      : hint
  const describedBy = [fullHint ? hintId : null, errorId]
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <FieldLabel help={tooltip}>{label}</FieldLabel>
      {fullHint ? <Hint id={hintId}>{fullHint}</Hint> : null}
      <Row>
        <StyledLabel>
          <StyledUploadIcon aria-hidden="true" />
          {value ? 'Choose another' : buttonLabel}
          <StyledInput
            type="file"
            onChange={handleFileChange}
            aria-describedby={describedBy || undefined}
            aria-invalid={errorId ? true : undefined}
            accept={
              registry === 'tokens'
                ? '.png'
                : (restriction?.allowedMimeTypes.join(',') ?? 'image/*')
            }
          />
        </StyledLabel>
        {previewUrl && !previewFailed && (
          <img
            src={previewUrl}
            alt={`Selected ${label.toLowerCase()}`}
            onError={() => setPreviewFailed(true)}
          />
        )}
      </Row>
    </>
  )
}

export default ImageUpload
