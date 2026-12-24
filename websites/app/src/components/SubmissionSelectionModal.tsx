import React, { useId, useRef } from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import {
  ModalOverlay,
  ModalWrapper,
  ModalContainer,
  ModalHeader,
  ModalTitle,
  CloseButton,
} from './ModalComponents'
import { useItemCountsQuery } from 'hooks/queries'
import { useLockOverlayScroll } from 'hooks/useLockOverlayScroll'
import { useDialog } from 'hooks/useDialog'
import { formatXdai } from 'utils/formatXdai'

import TokensIcon from 'assets/svgs/registries/tokens.svg'
import CDNIcon from 'assets/svgs/registries/cdn.svg'
import SingleTagsIcon from 'assets/svgs/registries/single-tags.svg'
import QueryTagsIcon from 'assets/svgs/registries/query-tags.svg'

const Narrow = styled(ModalWrapper)`
  max-width: 600px;
`

const Options = styled.div`
  padding-bottom: 16px;
`

/** Each option is a link to that list's submit page, so it works with the keyboard too. */
const Option = styled(Link)`
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr) auto;
  align-items: center;
  gap: 2px 16px;
  margin: 0 -12px;
  padding: 14px 12px;
  border-radius: 14px;
  color: var(--muted);
  font-size: 14px;
  line-height: 20px;

  svg {
    display: block;
    width: 44px;
    height: 44px;
  }

  b {
    display: block;
    color: var(--text);
    font-size: 16px;
    line-height: 24px;
    font-weight: 500;
  }

  > :last-child {
    font-size: 13px;
    white-space: nowrap;
  }

  &:hover {
    background: var(--raised);
  }

  @media (max-width: 700px) {
    align-items: start;

    > :last-child {
      grid-column: 2;
    }
  }
`

const OPTIONS: {
  registryKey: string
  title: string
  description: string
  icon: React.ComponentType
}[] = [
  {
    registryKey: 'tokens',
    title: 'A token',
    description: 'Its contract, name, symbol and logo.',
    icon: TokensIcon,
  },
  {
    registryKey: 'cdn',
    title: 'A domain',
    description: 'A website that uses a contract, so that fakes stand out.',
    icon: CDNIcon,
  },
  {
    registryKey: 'single-tags',
    title: 'An address tag',
    description: 'What a contract is, and whose it is.',
    icon: SingleTagsIcon,
  },
  {
    registryKey: 'tags-queries',
    title: 'A tag query',
    description: 'Code that returns the tags of many contracts at once.',
    icon: QueryTagsIcon,
  },
]

interface SubmissionSelectionModalProps {
  isOpen: boolean
  onClose: () => void
}

export const SubmissionSelectionModal: React.FC<
  SubmissionSelectionModalProps
> = ({ isOpen, onClose }) => {
  useLockOverlayScroll(isOpen)
  const titleId = useId()
  const { data: counts } = useItemCountsQuery()
  const firstOption = useRef<HTMLAnchorElement>(null)
  // Focus moves to the first option, Tab stays inside, Escape closes, focus goes back to the opener.
  const { dialogProps } = useDialog(isOpen, onClose, {
    initialFocus: firstOption,
  })

  if (!isOpen) return null

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  return (
    <ModalOverlay onClick={handleOverlayClick}>
      <Narrow>
        <ModalContainer {...dialogProps} aria-labelledby={titleId}>
          <ModalHeader>
            <ModalTitle id={titleId}>What do you want to submit?</ModalTitle>
            <CloseButton onClick={onClose}>×</CloseButton>
          </ModalHeader>

          <Options>
            {OPTIONS.map(
              ({ registryKey, title, description, icon: Icon }, index) => {
                const deposits = counts?.[registryKey]?.deposits
                return (
                  <Option
                    key={registryKey}
                    to={`/${registryKey}/submit`}
                    ref={index === 0 ? firstOption : undefined}
                    onClick={onClose}
                  >
                    <span aria-hidden="true">
                      <Icon />
                    </span>
                    <span>
                      <b>{title}</b>
                      {description}
                    </span>
                    <span>
                      {deposits
                        ? `${formatXdai(deposits.submissionBaseDeposit + deposits.arbitrationCost)} deposit`
                        : null}
                    </span>
                  </Option>
                )
              },
            )}
          </Options>
        </ModalContainer>
      </Narrow>
    </ModalOverlay>
  )
}
