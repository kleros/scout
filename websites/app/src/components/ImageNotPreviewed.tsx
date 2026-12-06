import React from 'react'
import styled from 'styled-components'
import { isGatewayUrl } from 'utils/imageGuard'
import { ExternalFileLink, RawValue, isOffGateway } from 'components/UnverifiedLink'

const ICON_ONLY_MAX_PX = 32
const MAX_SHOWN_CHARS = 120
const ICON_LABEL = 'Image not previewed, open the item to view it'

const Anchor = styled.a`
  color: ${({ theme }) => theme.secondaryBlue};
  text-decoration: underline;
`

const Box = styled.span<{ $width: number; $height: number }>`
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  flex-shrink: 0;
  min-width: ${({ $width }) => $width}px;
  height: ${({ $height }) => $height}px;
  font-size: 12px;
  line-height: 1.3;
  text-align: center;
  color: ${({ theme }) => theme.secondaryText};
`

const Card = styled(Box)`
  max-width: 100%;
  justify-content: safe center;
  overflow-y: auto;
`

const ImageIcon: React.FC<{ size: number; crossed?: boolean }> = ({
  size,
  crossed = false,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="9" cy="9" r="2" />
    <path d="m21 15-5-5L5 21" />
    {crossed && <path d="M2 2l20 20" />}
  </svg>
)

/** Stands in for a refused or failed image inside a clickable row or card; has no link of its own. */
export const ImageNotPreviewed: React.FC<{ width: number; height: number }> = ({
  width,
  height,
}) =>
  Math.min(width, height) <= ICON_ONLY_MAX_PX ? (
    <Box
      $width={width}
      $height={height}
      role="img"
      aria-label={ICON_LABEL}
      title={ICON_LABEL}
    >
      <ImageIcon size={Math.min(width, height, 18)} crossed />
    </Box>
  ) : (
    <Box $width={width} $height={height}>
      Image not previewed
    </Box>
  )

// The gateway is a separate origin, so a file opened there cannot script Scout.
const OpenLink: React.FC<{ url: string }> = ({ url }) => {
  if (isGatewayUrl(url))
    return (
      <Anchor href={url} target="_blank" rel="noopener noreferrer">
        Open in a new tab
      </Anchor>
    )
  if (isOffGateway(url))
    return <ExternalFileLink url={url}>Open in a new tab</ExternalFileLink>
  const cut = url.length > MAX_SHOWN_CHARS
  return <RawValue>{cut ? `${url.slice(0, MAX_SHOWN_CHARS)}…` : url}</RawValue>
}

/** Stands in for a refused or failed image on the item details page, with a way to open the file. */
export const ImageNotPreviewedCard: React.FC<{
  url: string
  width: number
  height: number
}> = ({ url, width, height }) => (
  <Card $width={width} $height={height}>
    <ImageIcon size={20} />
    Image not previewed here
    <OpenLink url={url} />
  </Card>
)
