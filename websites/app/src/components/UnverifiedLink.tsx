import React from 'react'
import styled from 'styled-components'
import { KLEROS_CDN_BASE } from 'consts/index'
import { isSafeNavigationUrl } from 'utils/url-validation'

const LinkButton = styled.button`
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  color: ${({ theme }) => theme.secondaryBlue};
  text-decoration: underline;
  cursor: pointer;
`

export const RawValue = styled.span`
  color: ${({ theme }) => theme.secondaryText};
  word-break: break-all;
  user-select: text;
`

/**
 * Opens an https URL in a new tab after the user confirms leaving Scout for its host. The parsed URL is opened, not
 * the raw string: `window.open` resolves a value such as `https:evil.com` against the page instead.
 */
export const openExternalUrl = (url: string) => {
  const parsed = new URL(url)
  if (
    window.confirm(
      `This opens a file on ${parsed.host}, outside Scout. Continue?`,
    )
  )
    window.open(parsed.href, '_blank', 'noopener,noreferrer')
}

export const ExternalFileLink: React.FC<{
  url: string
  children: React.ReactNode
}> = ({ url, children }) => (
  <LinkButton type="button" onClick={() => openExternalUrl(url)}>
    {children}
  </LinkButton>
)

export const isOffGateway = (value: string) =>
  isSafeNavigationUrl(value) &&
  new URL(value.trim()).origin !== new URL(KLEROS_CDN_BASE).origin

/**
 * For a link value that is not a valid IPFS reference: an https URL off the gateway opens through the
 * leave-Scout confirmation; any other value is shown as text and never put in an href.
 */
const UnverifiedLink: React.FC<{ value?: string | null; label?: string }> = ({
  value,
  label,
}) => {
  const trimmed = value?.trim()
  if (!trimmed) return null
  if (isOffGateway(trimmed))
    return (
      <ExternalFileLink url={trimmed}>
        Open link on {new URL(trimmed).host}
      </ExternalFileLink>
    )
  return (
    <span>
      {label
        ? `${label} (link could not be verified: `
        : 'Link could not be verified: '}
      <RawValue>{trimmed}</RawValue>
      {label ? ')' : null}
    </span>
  )
}

export default UnverifiedLink
