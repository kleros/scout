import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import styled from 'styled-components'
import { Address } from 'viem'
import { Link } from 'react-router-dom'
import { useAccount } from 'wagmi'
import { StyledButton } from 'components/Button'
import { Panel } from 'components/Page'
import { Person } from 'components/Person'
import SafeLink from 'components/SafeLink'
import AttachmentIcon from 'assets/svgs/icons/attachment.svg'
import { formatTimestamp } from 'utils/formatTimestamp'
import { toGatewayUrl } from 'utils/imageGuard'
import UnverifiedLink from 'components/UnverifiedLink'
import { useAttachment } from 'hooks/useAttachment'
import InlineEvidenceForm from './InlineEvidenceForm'
import {
  useMarkEvidenceSeen,
  useSeenEvidenceState,
} from 'hooks/useSeenEvidence'
import { unreadEvidence } from 'utils/cases/attention'

const Bar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
  color: var(--muted);
  font-size: 14px;
  line-height: 21px;

  p {
    max-width: 60ch;
    margin: 0;
  }
`

const Evidence = styled.article`
  padding: 18px 20px;

  & + & {
    border-top: 1px solid var(--line);
  }

  @media (max-width: 700px) {
    padding: 16px;
  }
`

const EvidenceMeta = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 8px;
  color: var(--faint);
  font-size: 13.5px;
  line-height: 20px;

  > * + *::before {
    content: '·';
    margin-right: 8px;
    color: var(--faint);
  }

  a {
    font-size: 13.5px;
  }
`

const EvidenceTitle = styled.h3`
  margin: 8px 0 0;
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 23px;
  font-weight: 500;
  letter-spacing: 0;
  overflow-wrap: anywhere;
`

/* Not read yet by the connected wallet. */
const NewMark = styled.span`
  color: var(--open);
  font-weight: 500;
`

const EvidenceDescription = styled.div`
  max-width: 76ch;
  margin-top: 6px;
  color: var(--muted);
  font-size: 14.5px;
  line-height: 23px;
  white-space: pre-line;
  overflow-wrap: anywhere;
`

const DescriptionLink = styled(SafeLink)`
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 3px;
  word-break: break-all;

  &:hover {
    color: var(--accent-hover);
  }
`

const EvidenceFile = styled.div`
  margin-top: 10px;
  font-size: 14px;
`

const AttachmentLink = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 28px;
  padding: 0;
  border: none;
  background: none;
  color: var(--accent);
  font: inherit;
  cursor: pointer;

  svg {
    width: 13px;
    height: 13px;
    fill: currentColor;
  }

  &:hover {
    color: var(--accent-hover);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

const DateLink = styled(Link)`
  color: inherit;

  &:hover {
    color: var(--text);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

const URL_PATTERN = /https:\/\/[^\s<>"'`]+/g

/** Drops what ends a sentence rather than a link: "see https://a.io/x." or "(https://a.io/x)". */
const trimUrl = (url: string): string => {
  let end = url.length
  const count = (text: string, char: string) => text.split(char).length - 1
  while (end > 0) {
    const last = url[end - 1]
    const kept = url.slice(0, end)
    if ('.,;:!?\'"'.includes(last)) end--
    else if (last === ')' && count(kept, '(') < count(kept, ')')) end--
    else if (last === ']' && count(kept, '[') < count(kept, ']')) end--
    else break
  }
  return url.slice(0, end)
}

/**
 * Evidence text with its https links clickable. The full address is the link text, so the
 * destination is always visible; SafeLink opens it in a new tab and refuses anything but https.
 */
const linkify = (text: string): React.ReactNode[] => {
  const nodes: React.ReactNode[] = []
  let last = 0
  for (const match of text.matchAll(URL_PATTERN)) {
    const url = trimUrl(match[0])
    const start = match.index ?? 0
    if (!url || url === 'https://') continue
    if (start > last) nodes.push(text.slice(last, start))
    nodes.push(
      <DescriptionLink key={`${start}-${url}`} url={url}>
        {url}
      </DescriptionLink>,
    )
    last = start + url.length
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

/** Where the reader was in the evidence list when they opened an attachment (per item, this tab only). */
const scrollKey = (compositeItemId: string) =>
  `evidenceScroll:${compositeItemId}`

interface EvidenceTabProps {
  evidences: any[]
  registryAddress: Address
  itemID: string
  compositeItemId: string
  /**
   * The item's latest request is still open (pending or disputed). Evidence sent once it is resolved
   * lands in that closed request's evidence group, which no juror reads (LightGeneralizedTCR
   * submitEvidence accepts it anyway; a later dispute belongs to a new request), so no form then.
   */
  hasOpenRequest: boolean
}

const EvidenceTab: React.FC<EvidenceTabProps> = ({
  evidences,
  registryAddress,
  itemID,
  compositeItemId,
  hasOpenRequest,
}) => {
  // The shared opener gives the viewer its own history entry: Back (or the viewer's Return) closes it.
  const openAttachment = useAttachment()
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

  // Back from an attachment: return to the evidence the reader was looking at, not the top.
  useLayoutEffect(() => {
    const key = scrollKey(compositeItemId)
    const forget = () => {
      try {
        sessionStorage.removeItem(key)
      } catch {
        // Storage unavailable: nothing to forget.
      }
    }
    let saved: { top?: number; at?: number } | null = null
    try {
      saved = JSON.parse(sessionStorage.getItem(key) || 'null')
    } catch {
      return
    }
    if (!saved) return
    const top = Number(saved.top)
    // Only a recent visit to an attachment counts, not one left hours ago.
    if (
      !Number.isFinite(top) ||
      Date.now() - Number(saved.at) > 30 * 60 * 1000
    ) {
      forget()
      return
    }
    // The position is forgotten once used (not before: an effect can be cancelled and run again).
    const frame = requestAnimationFrame(() => {
      window.scrollTo({ top, behavior: 'auto' })
      forget()
    })
    return () => cancelAnimationFrame(frame)
  }, [compositeItemId])

  const handleScrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' })
  }

  const openFile = (attachmentUrl: string) => {
    try {
      sessionStorage.setItem(
        scrollKey(compositeItemId),
        JSON.stringify({ top: window.scrollY, at: Date.now() }),
      )
    } catch {
      // Storage unavailable: the reader comes back at the top, as before.
    }
    openAttachment(attachmentUrl)
  }

  return (
    <>
      <Bar>
        <p>
          {hasOpenRequest
            ? 'What the jurors read when an entry goes to court. Anyone can add to it.'
            : 'Evidence can be added while a request is open. This entry has none.'}
        </p>
        {hasOpenRequest && evidences.length > 0 ? (
          <StyledButton
            type="button"
            variant="secondary"
            size="small"
            onClick={handleScrollToForm}
          >
            Add evidence
          </StyledButton>
        ) : null}
      </Bar>
      {evidences.length > 0 ? (
        <Panel as="div">
          {evidences.map((evidence, idx) => {
            const file = toGatewayUrl(evidence?.fileURI)
            return (
              <Evidence key={idx}>
                <EvidenceMeta>
                  <span>
                    {isNew(evidence) ? <NewMark>New </NewMark> : null}#{idx + 1}
                  </span>
                  <span>
                    <Person address={evidence.party} />
                  </span>
                  {evidence.partyRole ? (
                    <span>{evidence.partyRole}</span>
                  ) : null}
                  <span>
                    <DateLink to={`/tx/${evidence.txHash}`}>
                      {formatTimestamp(Number(evidence.timestamp), true)}
                    </DateLink>
                  </span>
                </EvidenceMeta>
                <EvidenceTitle>{evidence?.title || 'Untitled'}</EvidenceTitle>
                {evidence?.description ? (
                  <EvidenceDescription>
                    {linkify(evidence.description)}
                  </EvidenceDescription>
                ) : null}
                {file ? (
                  <EvidenceFile>
                    <AttachmentLink
                      type="button"
                      onClick={() => openFile(file)}
                    >
                      <AttachmentIcon aria-hidden="true" />
                      Open the attached file
                    </AttachmentLink>
                  </EvidenceFile>
                ) : evidence?.fileURI ? (
                  <EvidenceFile>
                    <UnverifiedLink
                      value={evidence.fileURI}
                      label="Attached file"
                    />
                  </EvidenceFile>
                ) : null}
              </Evidence>
            )
          })}
        </Panel>
      ) : null}
      {evidences.length === 0 && !hasOpenRequest ? (
        <Bar>Nobody submitted any.</Bar>
      ) : null}
      {hasOpenRequest ? (
        <InlineEvidenceForm
          ref={formRef}
          registryAddress={registryAddress}
          itemID={itemID}
          compositeItemId={compositeItemId}
        />
      ) : null}
    </>
  )
}

export default EvidenceTab
