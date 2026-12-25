import React from 'react'
import styled from 'styled-components'
import CrowdfundingCard from 'components/CrowdfundingCard'
import ErrorState from 'components/ErrorState'
import { Panel, Placeholder } from 'components/Page'
import { appealDeadlineEvents, downloadCalendar } from 'utils/calendar'
import { AppealInfo, partyLabel, rulingLabel } from 'utils/itemDetails'
import { PARTY, STATUS_CODE } from 'utils/itemStatus'
import { formatTimestamp } from 'utils/formatTimestamp'
import { getItemDisplayName, revRegistryMap } from 'utils/items'
import Deadline from './Deadline'

const Box = styled(Panel)`
  padding: 18px 20px 20px;

  h2 {
    margin: 0;
    font-size: 18px;
    line-height: 24px;
  }

  p {
    max-width: 68ch;
    margin: 10px 0 0;
    color: var(--muted);
    font-size: 14.5px;
    line-height: 22px;
  }

  p b {
    color: var(--text);
    font-weight: 500;
  }
`

/* The challenger's own words, a few lines of them: the whole text is in the evidence. */
const Reason = styled.blockquote`
  margin: 14px 0 0;
  padding-left: 14px;
  border-left: 2px solid var(--court);

  small {
    color: var(--faint);
    font-size: 13px;
    line-height: 18px;
  }

  p {
    display: -webkit-box;
    margin: 2px 0 0;
    overflow: hidden;
    color: var(--text);
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 4;
  }
`

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;
  margin-top: 12px;
  font-size: 14px;

  a,
  button {
    min-height: 28px;
    padding: 0;
    border: none;
    background: none;
    color: var(--accent);
    font: inherit;
    line-height: 28px;
    cursor: pointer;
  }

  a:hover,
  button:hover {
    color: var(--accent-hover);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

/** Downloads the open appeal round's deadlines as calendar events, with alarms. */
const downloadAppealDeadlines = (
  detailsData: any,
  round: any,
  registryAddress: string,
) =>
  downloadCalendar(
    `scout-appeal-${detailsData.itemID.slice(0, 10)}.ics`,
    appealDeadlineEvents({
      itemID: detailsData.itemID,
      name: getItemDisplayName(
        detailsData,
        revRegistryMap[registryAddress] ?? '',
      ),
      url: window.location.href.split('#')[0],
      round,
      removal: detailsData.requests?.[0]?.requestType === 'ClearingRequested',
    }),
  )

interface Props {
  /** What the challenger wrote: the newest evidence from them. */
  reason?: { title?: string; description?: string }
  onReadEvidence: () => void
  detailsData: any
  statusCode: number | null
  /** The current time (unix seconds) the status code was computed with. */
  now: number
  challengePeriodDuration: number | null
  shouldShowCrowdfunding: boolean
  appeal: AppealInfo | null
  appealCost: bigint | null | undefined
  registryParameters: any
  registryAddress: string
  /** The appeal fees (registry multipliers or the court's appeal cost) could not be read. */
  appealDataFailed: boolean
  retryingAppealData: boolean
  onRetryAppealData: () => void
}

const sideName = (appeal: AppealInfo, party: PARTY) =>
  partyLabel(appeal, party).toLowerCase()

/**
 * The state of the appeal in one sentence, as the contract applies it (LightGeneralizedTCR
 * fundAppeal and rule): who has to fund, until when, and what happens otherwise.
 */
const AppealStatus: React.FC<{
  appeal: AppealInfo
  statusCode: number | null
  now: number
  crowdfunding: boolean
}> = ({ appeal, statusCode, now, crowdfunding }) => {
  const {
    hasPaidRequester,
    hasPaidChallenger,
    decisive,
    winner,
    loser,
    half,
    end,
  } = appeal
  const fundedAlone =
    hasPaidRequester === hasPaidChallenger
      ? null
      : hasPaidRequester
        ? PARTY.REQUESTER
        : PARTY.CHALLENGER
  const otherSide = (party: PARTY) =>
    party === PARTY.REQUESTER ? PARTY.CHALLENGER : PARTY.REQUESTER

  let content: React.ReactNode = null
  if (crowdfunding) {
    if (!decisive) {
      content = fundedAlone ? (
        <>
          The {sideName(appeal, fundedAlone)} is fully funded. The{' '}
          {sideName(appeal, otherSide(fundedAlone))} has until{' '}
          <Deadline at={end} variant="until" /> to be fully funded too, or
          loses.
        </>
      ) : (
        <>
          Jurors gave no decisive ruling. Either side can be funded until{' '}
          <Deadline at={end} variant="until" />. If only one side is fully
          funded, it wins.
        </>
      )
    } else if (
      loser === PARTY.REQUESTER ? hasPaidRequester : hasPaidChallenger
    ) {
      content = (
        <>
          The {sideName(appeal, loser)} funded the appeal. The{' '}
          {sideName(appeal, winner)} has until{' '}
          <Deadline at={end} variant="until" /> to be fully funded too, or
          loses.
        </>
      )
    } else {
      content = (
        <>
          The {sideName(appeal, loser)} has until{' '}
          <Deadline at={half} variant="until" /> to fund an appeal, or the
          ruling stands.
        </>
      )
    }
  } else if (statusCode === STATUS_CODE.WAITING_ENFORCEMENT) {
    content = (
      <>
        The {sideName(appeal, loser)} did not fund an appeal in time, so the
        ruling stands. It can be enforced once the appeal period ends (
        {formatTimestamp(end, true)}).
      </>
    )
  } else if (
    statusCode === STATUS_CODE.WAITING_ARBITRATOR &&
    appeal.hasRuling &&
    now > end
  ) {
    if (fundedAlone) {
      const name = sideName(appeal, fundedAlone)
      content = `Appeal period over. The ${name} funded the appeal alone, so the ${name} wins when the ruling is enforced.`
    } else if (!decisive) {
      content = `Appeal period over with no decisive ruling. When it is enforced, ${
        appeal.isRemoval
          ? 'the entry stays on the list'
          : 'the entry is not added'
      } and the deposits are split between the ${sideName(appeal, PARTY.REQUESTER)} and the challenger.`
    } else {
      content = 'Appeal period over. The ruling is final and will be enforced.'
    }
  }

  if (!content) return null
  return <p>{content}</p>
}

/** The dispute over an entry: what the jurors said, what can still change it, and where to follow it. */
const CourtCase: React.FC<Props> = ({
  reason,
  onReadEvidence,
  detailsData,
  statusCode,
  now,
  challengePeriodDuration,
  shouldShowCrowdfunding,
  appeal,
  appealCost,
  registryParameters,
  registryAddress,
  appealDataFailed,
  retryingAppealData,
  onRetryAppealData,
}) => {
  const latest = detailsData.requests[0]
  const resolved = !!latest?.resolved
  if (!detailsData.disputed && !latest?.disputed) return null

  return (
    <Box aria-labelledby="court-case">
      <h2 id="court-case">{resolved ? 'It went to court' : 'In court'}</h2>
      {resolved ? (
        <p>The jurors decided this case. The history says how.</p>
      ) : appeal?.hasRuling ? (
        <>
          <p>
            The jurors’ ruling so far:{' '}
            <b>{rulingLabel(appeal.ruling, appeal.isRemoval)}</b>.
          </p>
          {statusCode === null ? (
            <p>
              <Placeholder $width="60%" />
            </p>
          ) : (
            <AppealStatus
              appeal={appeal}
              statusCode={statusCode}
              now={now}
              crowdfunding={shouldShowCrowdfunding}
            />
          )}
        </>
      ) : (
        <p>
          There is no ruling yet. The jurors read the policy, the entry and the
          evidence, then vote. Add evidence now if you know something that
          matters.
        </p>
      )}
      {reason?.description ? (
        <Reason>
          <small>The challenger says</small>
          <p>{reason.description}</p>
        </Reason>
      ) : null}
      <Actions>
        {reason?.description ? (
          <button type="button" onClick={onReadEvidence}>
            Read the evidence
          </button>
        ) : null}
        <a
          href={`https://klerosboard.com/100/cases/${latest.disputeID}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Case {latest.disputeID} on Klerosboard
        </a>
        {!resolved && shouldShowCrowdfunding && appeal && appeal.end > now ? (
          <button
            type="button"
            onClick={() =>
              downloadAppealDeadlines(
                detailsData,
                latest.rounds[0],
                registryAddress,
              )
            }
          >
            Add the deadlines to your calendar
          </button>
        ) : null}
      </Actions>
      {detailsData.disputed && !resolved && shouldShowCrowdfunding ? (
        appealDataFailed ? (
          <ErrorState
            compact
            title="The appeal fees did not load."
            message="Scout reads them from Gnosis, which did not answer. Check your connection and try again."
            onRetry={onRetryAppealData}
            retrying={retryingAppealData}
          />
        ) : !registryParameters || !appealCost ? (
          <p aria-hidden="true">
            <Placeholder $height={180} $radius={12} />
          </p>
        ) : (
          <CrowdfundingCard
            item={detailsData}
            timestamp={now}
            challengePeriodDuration={challengePeriodDuration}
            appealCost={appealCost}
            sharedStakeMultiplier={registryParameters.sharedStakeMultiplier}
            winnerStakeMultiplier={registryParameters.winnerStakeMultiplier}
            loserStakeMultiplier={registryParameters.loserStakeMultiplier}
            MULTIPLIER_DIVISOR={registryParameters.MULTIPLIER_DIVISOR}
            registryAddress={registryAddress}
          />
        )
      ) : null}
    </Box>
  )
}

export default CourtCase
