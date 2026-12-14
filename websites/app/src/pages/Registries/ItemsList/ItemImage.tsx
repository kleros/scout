import React from 'react'
import styled from 'styled-components'
import CheckedImage from 'components/CheckedImage'
import {
  ImageNotPreviewed,
  ImageNotPreviewedCard,
} from 'components/ImageNotPreviewed'

const Fallback = styled.span<{ $width: number; $height: number }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  min-width: ${({ $width }) => $width}px;
  height: ${({ $height }) => $height}px;
`

type Props = {
  /** The gateway URL to check and show, or null when the stored value is not an IPFS reference. */
  url: string | null
  /** The stored value, linked or shown as text when the image is not previewed. */
  value: string
  alt: string
  placeholder: React.ReactNode
  fallbackWidth: number
  fallbackHeight: number
  className?: string
  onOpen?: () => void
  showFileLink?: boolean
}

/**
 * An item image that, when it is refused, fails or is not on the gateway, shows "Image not previewed" in a box of the
 * given size, or a card with a way to open the stored value if `showFileLink` is set. An empty value shows "-".
 */
const ItemImage: React.FC<Props> = ({
  url,
  value,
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
      !url && (typeof value !== 'string' || !value.trim()) ? (
        <Fallback $width={fallbackWidth} $height={fallbackHeight}>
          -
        </Fallback>
      ) : showFileLink ? (
        <ImageNotPreviewedCard
          url={url ?? value}
          width={fallbackWidth}
          height={fallbackHeight}
        />
      ) : (
        <ImageNotPreviewed width={fallbackWidth} height={fallbackHeight} />
      )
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
