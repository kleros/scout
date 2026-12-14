import React from 'react'
import styled from 'styled-components'
import Skeleton from 'react-loading-skeleton'
import AddressDisplay from 'components/AddressDisplay'
import SafeLink from 'components/SafeLink'
import { useAttachment } from 'hooks/useAttachment'
import { toGatewayUrl } from 'utils/imageGuard'
import CheckedImage from 'components/CheckedImage'
import { ImageNotPreviewed } from 'components/ImageNotPreviewed'
import { hoverShortTransitionTiming } from 'styles/commonStyles';

const ImageContainer = styled.div`
  margin-left: 4px;
`

const StyledButton = styled.button`
  ${hoverShortTransitionTiming}
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;

  &:hover {
    filter: brightness(0.8);
  }
`;

export const StyledWebsiteAnchor = styled(SafeLink)`
  ${hoverShortTransitionTiming}
  color: ${({ theme }) => theme.secondaryText};
  text-decoration: underline;
  font-size: 14px;

  &:hover {
    color: ${({ theme }) => theme.primaryText};
  }
`

const ImageWithSkeleton = ({ src, alt }) => {
  const openAttachment = useAttachment();

  return (
    <ImageContainer>
      <StyledButton
        onClick={() => {
          openAttachment(src);
        }}
      >
        <CheckedImage
          url={src}
          alt={alt}
          placeholder={<Skeleton height={100} width={100} />}
          fallback={<ImageNotPreviewed width={100} height={100} />}
        />
      </StyledButton>
    </ImageContainer>
  )
}

export const renderValue = (key, value) => {
  if (typeof value === 'string' && value.startsWith('/ipfs/')) {
    const src = toGatewayUrl(value)
    return src ? <ImageWithSkeleton src={src} alt={key} /> : '-'
  }

  if (['Address', 'Contract Address', 'Contract address'].includes(key)) {
    return <AddressDisplay address={value} />
  }

  if (key === 'Decimals') {
    return String(parseInt(value))
  }

  if (['Domain name', 'UI/Website Link', 'Website'].includes(key) && value) {
    return <StyledWebsiteAnchor url={value}>{value}</StyledWebsiteAnchor>
  }

  return value
}
