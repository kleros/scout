import React, { forwardRef, useEffect, useId, useState } from 'react'
import styled, { css } from 'styled-components'
import { useQueryClient } from '@tanstack/react-query'
import { Address } from 'viem'
import { Roles, useAtlasProvider } from '@kleros/kleros-app'

import { baseButtonStyles, secondaryButtonStyles } from 'components/Button'
import { Panel } from 'components/Page'

import { EnsureChain } from 'components/EnsureChain'
import EnsureAuth from 'components/EnsureAuth'
import TransactionButton from 'components/TransactionButton'
import UploadIcon from 'assets/svgs/icons/upload.svg'

import { useCurateInteractions } from 'hooks/contracts/useCurateInteractions'
import { useLocalStorage } from 'hooks/useLocalStorage'
import { queryKeys } from 'hooks/queries/consts'

import { errorToast, progressToast } from 'utils/wrapWithToast'
import { isUserRejection, parseWagmiError } from 'utils/parseWagmiError'
import { JSON_UPLOAD_ROLE } from 'utils/atlasRoles'
import { assertIpfsFileAvailable } from 'utils/ipfs'
import {
  getRoleRestriction,
  validateFileAgainstRestriction,
} from 'utils/atlasUploadRestrictions'

const Container = styled(Panel).attrs({ as: 'div' })`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 18px 20px 20px;
  /* Offset for the sticky page header so scrollIntoView doesn't hide our top edge. */
  scroll-margin-top: 80px;

  @media (max-width: 700px) {
    padding: 16px;
  }
`

const Heading = styled.h3`
  margin: 0;
  font-size: 18px;
  line-height: 24px;
`

const FieldLabel = styled.label`
  margin-top: 10px;
  color: var(--text);
  font-size: 14px;
  line-height: 20px;
`

const fieldStyles = css`
  width: 100%;
  padding: 11px 14px;
  border: 1px solid ${({ theme }) => theme.borderSubtle};
  border-radius: 12px;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 24px;
  resize: vertical;
  transition: border-color 0.18s var(--ease);

  &:hover {
    border-color: ${({ theme }) => theme.borderHover};
  }
`

const TextArea = styled.textarea`
  ${fieldStyles}
`

/* The title is one line: an input, styled like the description field. */
const TitleInput = styled.input`
  ${fieldStyles}
`

const MissingStep = styled.p`
  margin: 0;
  color: var(--faint);
  font-size: 13px;
`

const FileUploadContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`

const FileUploadButton = styled.label`
  ${baseButtonStyles}
  ${secondaryButtonStyles}
  align-self: flex-start;
  min-height: 36px;
  padding: 8px 14px;
  font-size: 13px;
  line-height: 18px;

  /* The file input inside is visually hidden: show its keyboard focus on the button. */
  &:has(input:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  svg {
    width: 13px;
    height: 13px;
  }
`

const HiddenFileInput = styled.input`
  opacity: 0;
  width: 0.1px;
  height: 0.1px;
  position: absolute;
`

const FilePreview = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text);
  font-size: 14px;
  overflow-wrap: anywhere;
`

const RemoveFileButton = styled.button`
  min-width: 24px;
  min-height: 24px;
  background: none;
  border: none;
  color: ${({ theme }) => theme.error};
  cursor: pointer;
  font-size: 16px;
  padding: 0 4px;
  transition: opacity 0.2s ease;

  &:hover {
    opacity: 0.7;
  }
`

const ButtonWrapper = styled.div`
  align-self: flex-start;
  margin-top: 12px;
`

interface InlineEvidenceFormProps {
  registryAddress: Address
  itemID: string
  compositeItemId: string
}

const InlineEvidenceForm = forwardRef<HTMLDivElement, InlineEvidenceFormProps>(({
  registryAddress,
  itemID,
  compositeItemId,
}, ref) => {
  const cacheKey = `inlineEvidenceForm:${registryAddress}:${itemID}`

  const [formData, setFormData] = useLocalStorage(cacheKey, {
    title: '',
    description: '',
    attachedFileBase64: null as string | null,
    attachedFileName: null as string | null,
  })

  const [title, setTitle] = useState<string>(formData.title)
  const [description, setDescription] = useState<string>(formData.description)
  const [attachedFileBase64, setAttachedFileBase64] = useState<string | null>(formData.attachedFileBase64)
  const [attachedFileName, setAttachedFileName] = useState<string | null>(formData.attachedFileName)
  const [isLocalLoading, setIsLocalLoading] = useState(false)
  const idPrefix = useId()

  const { submitEvidence, isLoading: isContractLoading } = useCurateInteractions()
  const { uploadFile, roleRestrictions } = useAtlasProvider()
  const evidenceRestriction = getRoleRestriction(Roles.Evidence, roleRestrictions)
  const queryClient = useQueryClient()

  const isLoading = isLocalLoading || isContractLoading

  useEffect(() => {
    setFormData({ title, description, attachedFileBase64, attachedFileName })
  }, [title, description, attachedFileBase64, attachedFileName, setFormData])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const error = validateFileAgainstRestriction(file, evidenceRestriction)
    if (error) {
      errorToast(error)
      e.target.value = ''
      return
    }
    setAttachedFileName(file.name)
    const reader = new FileReader()
    reader.onloadend = () => {
      const result = reader.result?.toString()
      if (result) setAttachedFileBase64(result)
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveFile = () => {
    setAttachedFileBase64(null)
    setAttachedFileName(null)
  }

  const attachedFile = attachedFileBase64 && attachedFileName ? (() => {
    try {
      const arr = attachedFileBase64.split(',')
      const mime = arr[0].match(/:(.*?);/)?.[1] || 'application/octet-stream'
      const bstr = atob(arr[1])
      let n = bstr.length
      const u8arr = new Uint8Array(n)
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n)
      }
      return new File([u8arr], attachedFileName, { type: mime })
    } catch (error) {
      console.error('Error converting base64 to file:', error)
      return null
    }
  })() : null

  const handleSubmit = async () => {
    if (isLoading) return
    setIsLocalLoading(true)
    // One toast follows the uploads and then the transaction.
    const toastId = progressToast.start(
      attachedFile ? 'Uploading your file to IPFS...' : 'Uploading your evidence to IPFS...',
    )
    try {
      let fileURI: string | null = null
      let fileTypeExtension: string | null = null

      if (attachedFile) {
        const uploadedPath = await uploadFile(attachedFile, Roles.Evidence)
        if (!uploadedPath) throw new Error('Failed to upload attachment to IPFS.')
        await assertIpfsFileAvailable(uploadedPath, 'attachment')
        fileURI = uploadedPath
        const extension = attachedFile.name.split('.').pop()
        fileTypeExtension = extension ? `.${extension}` : null
        progressToast.step(toastId, 'Uploading your evidence to IPFS...')
      }

      const evidenceObject: {
        title: string
        description: string
        fileURI?: string
        fileTypeExtension?: string
      } = {
        title,
        description,
      }
      if (fileURI) evidenceObject.fileURI = fileURI
      if (fileTypeExtension) evidenceObject.fileTypeExtension = fileTypeExtension

      const evidenceFile = new File(
        [JSON.stringify(evidenceObject)],
        'evidence.json',
        { type: 'application/json' },
      )
      const ipfsPath = await uploadFile(evidenceFile, JSON_UPLOAD_ROLE)
      if (!ipfsPath) throw new Error('Failed to upload evidence to IPFS.')
      progressToast.step(toastId, 'Checking that your evidence can be read back from IPFS...')
      await assertIpfsFileAvailable(ipfsPath, 'evidence')

      const result = await submitEvidence(registryAddress, itemID, ipfsPath, { toastId })

      if (result?.status) {
        setTitle('')
        setDescription('')
        setAttachedFileBase64(null)
        setAttachedFileName(null)
        localStorage.removeItem(cacheKey)
        queryClient.invalidateQueries({ queryKey: queryKeys.itemDetails(compositeItemId) })
      }
    } catch (error) {
      console.error('Error submitting evidence:', error)
      // Declining a request in the wallet is a choice: close the toast quietly.
      if (isUserRejection(error)) progressToast.dismiss(toastId)
      else progressToast.fail(toastId, parseWagmiError(error) || 'Failed to submit evidence')
    } finally {
      setIsLocalLoading(false)
    }
  }

  const missingTitle = !title.trim()
  const missingDescription = !description.trim()
  const submitDisabled = missingTitle || missingDescription
  const missingStep =
    missingTitle && missingDescription
      ? 'Add a title and a description to submit.'
      : missingTitle
        ? 'Add a title to submit.'
        : missingDescription
          ? 'Add a description to submit.'
          : null

  return (
    <Container ref={ref}>
      <Heading>Add evidence</Heading>
      <FieldLabel htmlFor={`${idPrefix}-title`}>Title</FieldLabel>
      <TitleInput
        id={`${idPrefix}-title`}
        type="text"
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        disabled={isLoading}
      />
      <FieldLabel htmlFor={`${idPrefix}-description`}>What should the jurors know?</FieldLabel>
      <TextArea
        id={`${idPrefix}-description`}
        rows={4}
        required
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        disabled={isLoading}
      />
      <FileUploadContainer>
        <FieldLabel as="span">A file, if it helps</FieldLabel>
        {!attachedFile ? (
          <FileUploadButton>
            <UploadIcon aria-hidden="true" />
            Choose a file
            <HiddenFileInput
              type="file"
              onChange={handleFileChange}
              accept={evidenceRestriction?.allowedMimeTypes.join(',')}
              disabled={isLoading}
            />
          </FileUploadButton>
        ) : (
          <FilePreview>
            <span>{attachedFile.name}</span>
            <RemoveFileButton
              type="button"
              aria-label={`Remove ${attachedFile.name}`}
              onClick={handleRemoveFile}
              disabled={isLoading}
            >
              ×
            </RemoveFileButton>
          </FilePreview>
        )}
      </FileUploadContainer>
      <ButtonWrapper>
        <EnsureChain>
          <EnsureAuth>
            <TransactionButton
              isLoading={isLoading}
              loadingText="Processing..."
              disabled={submitDisabled}
              aria-describedby={missingStep ? `${idPrefix}-missing` : undefined}
              onClick={handleSubmit}
            >
              Submit evidence
            </TransactionButton>
          </EnsureAuth>
        </EnsureChain>
      </ButtonWrapper>
      {missingStep && !isLoading && <MissingStep id={`${idPrefix}-missing`}>{missingStep}</MissingStep>}
    </Container>
  )
})

InlineEvidenceForm.displayName = 'InlineEvidenceForm'

export default InlineEvidenceForm
