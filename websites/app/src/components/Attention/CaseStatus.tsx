import React from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import { useAccount } from 'wagmi'
import { useAttention, useNow } from 'hooks/useAttention'
import { useSeenEvidence } from 'hooks/useSeenEvidence'
import { timeLeft } from 'utils/timeLeft'
import { unreadEvidence, type AttentionLevel } from 'utils/cases/attention'
import { describeAttention } from './describe'

const EvidenceLink = styled(Link)<{ $new: boolean }>`
  color: ${({ $new }) => ($new ? 'var(--open)' : 'var(--accent)')};
  white-space: nowrap;
`

/**
 * Evidence on a request, with how much of it the connected wallet hasn't
 * read yet (open requests only). Links to the item's Evidence tab.
 */
export const EvidenceCount: React.FC<{
  itemId: string
  itemPath: string
  evidences?: { party: string; timestamp: string }[] | null
  /** Whether the request is still open; closed ones show totals only. */
  active: boolean
}> = ({ itemId, itemPath, evidences, active }) => {
  const { address } = useAccount()
  const seen = useSeenEvidence(address)
  const total = evidences?.length ?? 0
  if (total === 0) return null
  const unread =
    active && address
      ? unreadEvidence(
          evidences ?? [],
          address,
          seen[itemId.toLowerCase()] ?? 0,
        ).length
      : 0
  return (
    <EvidenceLink
      to={`${itemPath}?tab=evidence`}
      $new={unread > 0}
      title={
        unread > 0
          ? `${unread} piece${unread === 1 ? '' : 's'} of evidence you haven't read`
          : 'Evidence'
      }
    >
      Evidence {total}
      {unread > 0 ? `, ${unread} new` : null}
    </EvidenceLink>
  )
}

const Line = styled.div<{ $level: AttentionLevel }>`
  font-size: 13.5px;
  line-height: 20px;
  color: var(--text);

  b {
    font-weight: 500;
    color: ${({ theme, $level }) => ($level === 'urgent' ? theme.error : 'var(--open)')};
  }
`

const TAG: Record<AttentionLevel, string> = {
  urgent: 'Act or lose',
  action: 'Your call',
  waiting: 'In progress',
}

/** What the connected wallet has to do about an item, in one line, if anything. */
export const CaseStatusLine: React.FC<{ itemId: string }> = ({ itemId }) => {
  const { address } = useAccount()
  const { entries } = useAttention(address)
  const now = useNow()
  const entry = entries.find(
    (e) => e.item.id.toLowerCase() === itemId.toLowerCase(),
  )
  if (!entry || entry.level === 'waiting') return null
  const left = entry.deadline ? timeLeft(entry.deadline, now) : null
  return (
    <Line $level={entry.level}>
      <b>{entry.newEvidence ? 'New evidence' : TAG[entry.level]}.</b> {describeAttention(entry).title}
      {left ? ` · ${left} left` : ''}
    </Line>
  )
}
