import React, { useEffect, useMemo, useRef, useState } from 'react'
import styled from 'styled-components'
import { Address } from 'viem'
import { useSearchParams, Link } from 'react-router-dom'
import { useAccount } from 'wagmi'
import { StyledButton } from 'components/Button'
import { hoverLongTransitionTiming } from 'styles/commonStyles'
import AttachmentIcon from 'assets/svgs/icons/attachment.svg'
import ScoutBigLogo from 'assets/svgs/backgrounds/scout-big-logo.svg'
import { formatTimestamp } from 'utils/formatTimestamp'
import { toGatewayUrl } from 'utils/imageGuard'
import UnverifiedLink from 'components/UnverifiedLink'
import {
  IdenticonOrAvatar,
  AddressOrName,
} from 'components/ConnectWallet/AccountDisplay'
import ArrowIcon from 'assets/svgs/icons/arrow.svg'
import { useScrollTop } from 'hooks/useScrollTop'
import InlineEvidenceForm from './InlineEvidenceForm'
import {
  useMarkEvidenceSeen,
  useSeenEvidenceState,
} from 'hooks/useSeenEvidence'
import { unreadEvidence } from 'utils/cases/attention'

const EvidenceSection = styled.div<{ hasEvidence?: boolean }>`
  display: flex;
  flex-direction: column;
  gap: 16px;
  position: relative;
  min-height: 500px;
  align-items: ${({ hasEvidence }) => (hasEvidence ? 'stretch' : 'center')};
  justify-content: ${({ hasEvidence }) =>
    hasEvidence ? 'flex-start' : 'center'};
  width: 100%;
`

const EvidenceSectionHeader = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 16px;
  position: relative;
  z-index: 1;
`

const ScoutWatermark = styled.div`
  position: absolute;
  top: -64px;
  left: 50%;
  transform: translateX(-50%);
  pointer-events: none;
  width: 720px;
  height: 720px;
  z-index: 0;

  svg {
    width: 100%;
    height: 100%;
    fill: ${({ theme }) => theme.watermarkFill};
  }
`

const Evidence = styled.div`
  position: relative;
  padding: 24px;
  border-radius: 12px;
  font-family: 'Manrope', sans-serif;
  margin-bottom: 20px;
  background: ${({ theme }) => theme.backgroundThree};
  transition: all 0.2s ease;
  overflow: visible;
  border: 1px solid ${({ theme }) => theme.stroke};
  box-shadow: ${({ theme }) => theme.cardShadow};
  z-index: 1;

  &:hover {
    border-color: ${({ theme }) => theme.borderHover};
  }
`

const EvidenceHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 16px;
  position: relative;
  z-index: 1;
`

const EvidenceTitle = styled.div`
  font-size: 16px;
  font-weight: 600;
  color: ${({ theme }) => theme.primaryText};
  flex: 1;
  min-width: 0;
`

const EvidenceNumber = styled.span`
  color: ${({ theme }) => theme.secondaryText};
`

const NewChip = styled.span`
  display: inline-block;
  margin-right: 8px;
  padding: 2px 8px;
  border: 1px solid ${({ theme }) => theme.warning};
  border-radius: 999px;
  color: ${({ theme }) => theme.warning};
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  vertical-align: 2px;
`

const EvidenceDescription = styled.div`
  white-space: pre-line;
  word-break: break-word;
  margin: 16px 0;
  padding: 0;
  background: transparent;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.6;
  color: ${({ theme }) => theme.secondaryText};
  position: relative;
  z-index: 1;
`

const EvidenceMetadata = styled.div`
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
  margin-top: 16px;
  padding-top: 0;
  border-top: none;
  font-size: 13px;
  color: ${({ theme }) => theme.secondaryText};
  position: relative;
  z-index: 1;
`

const EvidenceMetadataItem = styled.div`
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;

  strong {
    color: ${({ theme }) => theme.primaryText};
    font-weight: 500;
  }

  > div {
    margin-bottom: 0;
  }
`

const NoEvidenceText = styled.div`
  color: ${({ theme }) => theme.secondaryText};
  font-size: 16px;
  text-align: center;
  position: relative;
  z-index: 2;
`

const SubmitEvidenceButton = styled(StyledButton).attrs({
  variant: 'primary',
  size: 'medium',
})`
  ${hoverLongTransitionTiming}
  margin: 0;
  max-width: 152px;
  height: 40px;
`

const AttachmentLink = styled.button`
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  gap: 6px;
  background: transparent;
  border: none;
  padding: 0;
  margin: 0;
  font-family: inherit;
  font-size: 14px;
  font-weight: 500;
  color: ${({ theme }) => theme.secondaryBlue};
  cursor: pointer;
  transition: color 0.2s ease;

  svg {
    width: 14px;
    height: 14px;
    fill: ${({ theme }) => theme.secondaryBlue};
    transition: fill 0.2s ease;
  }

  &:hover {
    color: ${({ theme }) => theme.primaryBlue};
  }

  &:hover svg {
    fill: ${({ theme }) => theme.primaryBlue};
  }
`

const SubmissionDate = styled(Link)`
  color: ${({ theme }) => theme.secondaryText};
  font-size: 13px;
  font-style: italic;
  text-decoration: none;
  cursor: pointer;
  transition: color 0.2s ease;

  &:hover {
    color: ${({ theme }) => theme.primaryText};
    text-decoration: underline;
  }
`

const PartyLink = styled(Link)`
  display: flex;
  align-items: center;
  gap: 6px;
  text-decoration: none;
  cursor: pointer !important;

  label {
    color: ${({ theme }) => theme.secondaryText};
    cursor: pointer;
  }

  svg {
    width: 12px;
    height: 12px;
    path {
      fill: ${({ theme }) => theme.secondaryText};
    }
  }

  &:hover {
    cursor: pointer !important;
    label {
      color: ${({ theme }) => theme.primaryText};
    }

    svg {
      path {
        fill: ${({ theme }) => theme.primaryText};
      }
    }
  }
`

interface EvidenceTabProps {
  evidences: any[]
  registryAddress: Address
  itemID: string
  compositeItemId: string
}

const EvidenceTab: React.FC<EvidenceTabProps> = ({
  evidences,
  registryAddress,
  itemID,
  compositeItemId,
}) => {
  const [searchParams, setSearchParams] = useSearchParams()
  const scrollTop = useScrollTop()
  const formRef = useRef<HTMLDivElement>(null)
  const { address: viewer } = useAccount()
  const itemKey = compositeItemId.toLowerCase()

  // What was already read when the tab opened (on any device, once the
  // server's reads are in), so "New" stays visible during this visit while
  // everything shown gets marked as read.
  const { seen, ready } = useSeenEvidenceState(viewer)
  const openKey = `${viewer?.toLowerCase()}:${itemKey}`
  const [opened, setOpened] = useState<{ key: string; until: number }>()
  useEffect(() => {
    if (viewer && ready && opened?.key !== openKey)
      setOpened({ key: openKey, until: seen[itemKey] ?? 0 })
  }, [viewer, ready, opened?.key, openKey, seen, itemKey])
  const seenAtOpen = opened?.key === openKey ? opened.until : undefined
  const unread = useMemo(
    () =>
      new Set(
        viewer && seenAtOpen !== undefined
          ? unreadEvidence(evidences, viewer, seenAtOpen)
          : [],
      ),
    [evidences, viewer, seenAtOpen],
  )
  const isNew = (evidence: unknown) => unread.has(evidence)
  const latest = evidences.reduce(
    (max, e) => Math.max(max, Number(e?.timestamp) || 0),
    0,
  )
  // Read here and, when signed in, on every device; that also reads the
  // alerts about this evidence in the bell.
  const markSeen = useMarkEvidenceSeen(viewer)
  useEffect(() => {
    if (seenAtOpen !== undefined && latest > 0) markSeen(itemKey, latest)
  }, [seenAtOpen, markSeen, itemKey, latest])

  const handleScrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' })
  }

  return (
    <>
      <EvidenceSectionHeader>
        <SubmitEvidenceButton onClick={handleScrollToForm}>
          Submit Evidence
        </SubmitEvidenceButton>
      </EvidenceSectionHeader>

      <EvidenceSection hasEvidence={evidences.length > 0}>
        <ScoutWatermark>
          <ScoutBigLogo />
        </ScoutWatermark>
        {evidences.length > 0 ? (
          evidences.map((evidence, idx) => (
            <Evidence key={idx}>
              <EvidenceHeader>
                <EvidenceTitle>
                  {isNew(evidence) ? <NewChip>New</NewChip> : null}
                  <EvidenceNumber>#{idx + 1}. </EvidenceNumber>
                  {evidence?.title}
                </EvidenceTitle>
                {toGatewayUrl(evidence?.fileURI) ? (
                  <AttachmentLink
                    onClick={() => {
                      const attachmentUrl = toGatewayUrl(evidence.fileURI)
                      if (!attachmentUrl) return
                      setSearchParams(
                        (prev) => {
                          const next = new URLSearchParams(prev)
                          next.set('attachment', attachmentUrl)
                          return next
                        },
                        { replace: true },
                      )
                      scrollTop()
                    }}
                  >
                    <AttachmentIcon />
                    View attached file
                  </AttachmentLink>
                ) : (
                  <UnverifiedLink
                    value={evidence?.fileURI}
                    label="Attached file"
                  />
                )}
              </EvidenceHeader>
              <EvidenceDescription>
                {evidence?.description || ''}
              </EvidenceDescription>
              <EvidenceMetadata>
                <EvidenceMetadataItem>
                  <strong>Submitted on:</strong>
                  <SubmissionDate to={`/tx/${evidence.txHash}`}>
                    {formatTimestamp(Number(evidence.timestamp), true)}
                  </SubmissionDate>
                  by
                  <PartyLink
                    to={`/profile/pending?address=${evidence.party}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <IdenticonOrAvatar
                      size="20"
                      address={evidence.party as `0x${string}`}
                    />
                    <AddressOrName
                      address={evidence.party as `0x${string}`}
                      smallDisplay
                    />
                    <ArrowIcon />
                  </PartyLink>
                </EvidenceMetadataItem>
              </EvidenceMetadata>
            </Evidence>
          ))
        ) : (
          <NoEvidenceText>No evidence submitted yet...</NoEvidenceText>
        )}
      </EvidenceSection>
      <InlineEvidenceForm
        ref={formRef}
        registryAddress={registryAddress}
        itemID={itemID}
        compositeItemId={compositeItemId}
      />
    </>
  )
}

export default EvidenceTab
