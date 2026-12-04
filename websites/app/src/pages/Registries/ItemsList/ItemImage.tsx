import React from 'react'
import styled from 'styled-components'
import CheckedImage from 'components/CheckedImage'
import { ExternalFileLink } from 'components/UnverifiedLink'

const Fallback = styled.span<{ $width: number; $height: number }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-shrink: 0;
  min-width: ${({ $width }) => $width}px;
  height: ${({ $height }) => $height}px;
`

type Props = {
  url: string | null
  alt: string
  placeholder: React.ReactNode
  fallbackWidth: number
  fallbackHeight: number
  className?: string
  onOpen?: () => void
  showFileLink?: boolean
}

/** An item image that shows "-" in a box of the given size when it fails, with an "Open file" link if `showFileLink` is set. */
const ItemImage: React.FC<Props> = ({
  url,
  alt,
  placeholder,
  fallbackWidth,
  fallbackHeight,
  className,
  onOpen,
  showFileLink = false,
}) => (
  <CheckedImage
    url={url}
    alt={alt}
    className={className}
    placeholder={placeholder}
    fallback={
      <Fallback $width={fallbackWidth} $height={fallbackHeight}>
        -
        {showFileLink && url && (
          <ExternalFileLink url={url}>Open file</ExternalFileLink>
        )}
      </Fallback>
    }
    {...(onOpen && {
      role: 'button',
      tabIndex: 0,
      style: { cursor: 'pointer' },
      onClick: onOpen,
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        onOpen()
      },
    })}
  />
)

export default ItemImage
