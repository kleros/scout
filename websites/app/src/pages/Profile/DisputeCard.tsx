import React from 'react'
import styled from 'styled-components'
import { StatusDot, type EntryTone } from 'components/Entry'
import { Person } from 'components/Person'
import { EvidenceCount } from 'components/Attention/CaseStatus'
import useRegistryParameters from 'hooks/useRegistryParameters'
import { formatTimestamp } from 'utils/formatTimestamp'
import { formatXdai } from 'utils/formatXdai'
import { buildItemPath } from 'utils/items'
import ProfileRow from './ProfileRow'

export type DisputeRole = 'requester' | 'challenger' | 'both'

const Result = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
`

type Outcome = 'active' | 'won' | 'lost' | 'refused' | 'accepted' | 'rejected'

const OUTCOME_TEXT: Record<Outcome, string> = {
  active: 'In court',
  won: 'Won',
  lost: 'Lost',
  refused: 'No winner',
  accepted: 'Accepted',
  rejected: 'Rejected',
}

/**
 * The dispute's result for this address. In Light Curate the requester (the submitter of a
 * registration, the remover of a removal) wins on "Accept" and the challenger on "Reject". When
 * the jurors refuse to arbitrate the deposits are split in half and nobody wins. An address that
 * challenged its own request was on both sides: the ruling is shown, not a win or a loss.
 */
const getOutcome = (request: any, role: DisputeRole): Outcome => {
  if (!request?.resolved) return 'active'
  const ruling = String(request.disputeOutcome ?? '')
  const accepted = ruling === 'Accept' || ruling === '1'
  const rejected = ruling === 'Reject' || ruling === '2'
  if (!accepted && !rejected) return 'refused'
  if (role === 'both') return accepted ? 'accepted' : 'rejected'
  if (role === 'requester') return accepted ? 'won' : 'lost'
  return rejected ? 'won' : 'lost'
}

const toBigInt = (value: unknown): bigint | null => {
  try {
    return value == null || value === '' ? null : BigInt(value as string)
  } catch {
    return null
  }
}

const OUTCOME_TONE: Record<Outcome, EntryTone> = {
  active: 'court',
  won: 'listed',
  lost: 'off',
  refused: 'off',
  accepted: 'off',
  rejected: 'off',
}

interface DisputeCardProps {
  /** A disputed item, with `userRole` and its latest dispute involving the address in `requests[0]`. */
  item: any
}

/** One case this address was part of: on which side, against whom, for how much, and how it ended. */
const DisputeCard: React.FC<DisputeCardProps> = ({ item }) => {
  const request = item.requests?.[0]
  const role = item.userRole as DisputeRole
  const { data: registryParams } = useRegistryParameters(item.registryAddress)

  const isRemoval = request?.requestType === 'ClearingRequested'
  // Who made the request: a submitter asks to add the entry, a remover to remove it.
  const requesterLabel = isRemoval ? 'remover' : 'submitter'
  const outcome = getOutcome(request, role)

  // The day the request was challenged (the submission day only for old rows without it).
  const challenged =
    Number(request?.challengeTime ?? request?.submissionTime ?? 0) || null
  const decided = Number(request?.resolutionTime ?? 0) || null
  const when = request?.resolved ? decided : challenged

  // What this address deposited. The requester paid its base deposit plus the arbitration cost
  // (current parameters, as elsewhere on the profile); the challenger's payment is recorded with
  // the request, with the current challenge deposit as a fallback.
  const requesterBase = toBigInt(request?.deposit)
  const requesterDeposit =
    requesterBase === null || !registryParams
      ? null
      : requesterBase + registryParams.arbitrationCost
  const recorded = toBigInt(request?.rounds?.[0]?.amountPaidChallenger)
  const challengerDeposit =
    recorded && recorded > 0n
      ? recorded
      : registryParams
        ? (isRemoval
            ? registryParams.removalChallengeBaseDeposit
            : registryParams.submissionChallengeBaseDeposit) +
          registryParams.arbitrationCost
        : null
  const paid =
    role === 'both'
      ? requesterDeposit !== null && challengerDeposit !== null
        ? requesterDeposit + challengerDeposit
        : null
      : role === 'challenger'
        ? challengerDeposit
        : requesterDeposit
  const opponent =
    role === 'challenger'
      ? request?.requester
      : role === 'requester'
        ? request?.challenger
        : undefined

  return (
    <ProfileRow
      item={item}
      tab="disputes"
      live={!request?.resolved}
      notes={[
        role === 'both' ? (
          `Both ${requesterLabel} and challenger`
        ) : opponent ? (
          <>
            {role === 'challenger' ? 'Challenged' : 'Challenged by'}{' '}
            <Person address={opponent} size="16" />
          </>
        ) : null,
        paid !== null ? `${formatXdai(paid)} deposit` : null,
        request?.disputeID ? (
          <a
            href={`https://klerosboard.com/100/cases/${request.disputeID}`}
            target="_blank"
            rel="noopener noreferrer"
            title="Follow this case on Klerosboard"
          >
            Case {request.disputeID}
          </a>
        ) : null,
        request?.evidenceGroup?.evidences?.length ? (
          <EvidenceCount
            itemId={item.id}
            itemPath={buildItemPath(item.id)}
            evidences={request.evidenceGroup.evidences}
            active={!request.resolved}
          />
        ) : null,
      ]}
    >
      <Result
        title={
          outcome === 'refused'
            ? 'The jurors refused to rule: the deposits were split in half.'
            : undefined
        }
      >
        <StatusDot $tone={OUTCOME_TONE[outcome]} aria-hidden="true" />
        {OUTCOME_TEXT[outcome]}
      </Result>
      {when ? (
        <small>
          <time
            dateTime={new Date(when * 1000).toISOString()}
            title={formatTimestamp(when, true)}
          >
            {request?.resolved ? '' : 'since '}
            {formatTimestamp(when)}
          </time>
        </small>
      ) : null}
    </ProfileRow>
  )
}

export default DisputeCard
