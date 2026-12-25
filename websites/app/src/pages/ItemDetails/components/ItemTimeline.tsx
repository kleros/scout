import React, { useMemo } from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import { Person } from 'components/Person'
import { formatTimestamp } from 'utils/formatTimestamp'

type Tone = 'open' | 'court' | 'listed' | 'off' | 'accent'

type TimelineItem = {
  title: string
  party?: string | React.ReactNode
  subtitle?: React.ReactNode
  variant: Tone
}

const Steps = styled.ol`
  margin: 0;
  padding: 0;
  list-style: none;
`

const Step = styled.li<{ $tone: Tone }>`
  position: relative;
  padding: 0 0 18px 22px;
  color: var(--muted);
  font-size: 13.5px;
  line-height: 20px;

  &::before {
    content: '';
    position: absolute;
    top: 6px;
    left: 0;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: ${({ $tone }) => `var(--${$tone})`};
  }

  &:not(:last-child)::after {
    content: '';
    position: absolute;
    top: 20px;
    bottom: 0;
    left: 3.5px;
    width: 1px;
    background: var(--line-strong);
  }

  &:last-child {
    padding-bottom: 0;
  }

  b {
    display: block;
    color: var(--text);
    font-size: 14px;
    font-weight: 500;
  }

  a {
    font-size: 13.5px;
  }
`

const Said = styled.div`
  color: var(--text);
`

const DateLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  color: var(--faint);

  &:hover {
    color: var(--text);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

interface ItemTimelineProps {
  detailsData: any
}

const ItemTimeline: React.FC<ItemTimelineProps> = ({ detailsData }) => {
    const timelineItems = useMemo<[TimelineItem, ...TimelineItem[]] | undefined>(() => {
    if (!detailsData) return undefined

    const items: TimelineItem[] = []

    // Sort requests chronologically (oldest first) - requests come from GraphQL ordered by submissionTime desc
    const sortedRequests = [...(detailsData.requests || [])].reverse()

    // Process each request chronologically
    sortedRequests.forEach((request: any, requestIndex: number) => {
      // Submission - always present for each request
      const creationTx = request?.creationTx
      const requestTypeLabel = request.requestType === 'RegistrationRequested' ? 'Submitted' : 'Removal requested'

      items.push({
        title: requestTypeLabel,
        party: request?.requester ? <Person address={request.requester} /> : null,
        subtitle: creationTx ? (
          <DateLink to={`/tx/${creationTx}`}>
            {formatTimestamp(Number(request?.submissionTime), true)}
          </DateLink>
        ) : (
          formatTimestamp(Number(request?.submissionTime), true)
        ),
        variant: 'open',
      })

      // Challenge - only if actually disputed
      if (request.disputed && request?.challenger) {
        // Determine what was challenged based on request type
        const normalizedRequestType = request.requestType?.toLowerCase()
        let challengeTitle = 'Challenged'

        if (normalizedRequestType === 'clearingrequested') {
          challengeTitle = 'Removal challenged'
        } else if (normalizedRequestType === 'registrationrequested') {
          challengeTitle = 'Challenged'
        } else {
          // Fallback: infer from position
          challengeTitle = requestIndex === 0 ? 'Challenged' : 'Removal challenged'
        }

        // Prefer the indexer-provided challengeTime (the actual challengeRequest tx block timestamp).
        // Fall back to the challenger's earliest evidence timestamp for items indexed before the
        // schema field existed, then to the request's submission time as a last resort.
        const challengeEvidence = request.evidenceGroup?.evidences
          ?.filter((e: any) => e.party?.toLowerCase() === request.challenger?.toLowerCase())
          ?.sort((a: any, b: any) => Number(a.timestamp) - Number(b.timestamp))?.[0]
        const challengeTime =
          request.challengeTime || challengeEvidence?.timestamp || request.submissionTime
        const challengeTxHash = request.txHashChallenge

        items.push({
          title: challengeTitle,
          party: <Person address={request.challenger} />,
          subtitle: challengeTime
            ? challengeTxHash
              ? (
                <DateLink to={`/tx/${challengeTxHash}`}>
                  {formatTimestamp(Number(challengeTime), true)}
                </DateLink>
              )
              : formatTimestamp(Number(challengeTime), true)
            : '',
          variant: 'court',
        })
      }

      // Jury decisions and appeals - only if there are actual rounds with rulings
      if (request?.rounds && request.rounds.length > 0) {
        // Sort rounds chronologically (oldest first) - rounds come from GraphQL ordered by creationTime desc
        const sortedRounds = [...request.rounds].reverse()

        // Track the actual round number for display (only counting rounds with rulings)
        let displayedRoundNumber = 0

        sortedRounds.forEach((round: any, index: number) => {
          // Only show jury decision if there's an actual ruling (not "None" or empty)
          if (round.ruling && round.ruling !== 'None' && round.appealPeriodStart && Number(round.appealPeriodStart) > 0) {
            displayedRoundNumber++

            // Determine ruling text based on request type
            let rulingText = ''
            const normalizedRequestType = request.requestType?.toLowerCase()

            if (round.ruling === 'Accept') {
              // "Accept" means accept the request
              if (normalizedRequestType === 'clearingrequested') {
                rulingText = 'Remove it'
              } else if (normalizedRequestType === 'registrationrequested') {
                rulingText = 'Accept it'
              } else {
                // Fallback: try to infer from position
                rulingText = requestIndex === 0 ? 'Accept it' : 'Remove it'
              }
            } else if (round.ruling === 'Reject') {
              // "Reject" means reject the request
              if (normalizedRequestType === 'clearingrequested') {
                rulingText = 'Keep it on the list'
              } else if (normalizedRequestType === 'registrationrequested') {
                rulingText = 'Reject it'
              } else {
                // Fallback: try to infer from position
                rulingText = requestIndex === 0 ? 'Reject it' : 'Keep it on the list'
              }
            } else {
              rulingText = 'They refused to rule'
            }

            const txHashAppealPossible = round.txHashAppealPossible

            items.push({
              title: displayedRoundNumber > 1 ? `Jurors ruled, round ${displayedRoundNumber}` : 'Jurors ruled',
              party: rulingText,
              subtitle: txHashAppealPossible ? (
                <DateLink to={`/tx/${txHashAppealPossible}`}>
                  {formatTimestamp(Number(round.appealPeriodStart), true)}
                </DateLink>
              ) : (
                formatTimestamp(Number(round.appealPeriodStart), true)
              ),
                  variant: 'open',
            })
          }

          // Appeal funding - show who funded their appeal, in the order it happened
          if (round.appealPeriodEnd && Number(round.appealPeriodEnd) > 0) {
            const fundingEntries: Array<{ at: number; item: TimelineItem }> = []

            // Show requester funding if they paid
            if (round.hasPaidRequester && request?.requester) {
              // Determine if requester is on winning or losing side based on ruling
              let fundingTitle = 'Appeal funded by the requester'
              if (round.ruling === 'Accept') {
                fundingTitle = 'The winning side funded an appeal'
              } else if (round.ruling === 'Reject') {
                fundingTitle = 'The losing side funded an appeal'
              }

              const requesterFundedAt =
                round.lastFundedRequester && Number(round.lastFundedRequester) > 0
                  ? round.lastFundedRequester
                  : round.appealedAt ?? round.appealPeriodStart
              const requesterFundedTx = round.txHashAppealFundedRequester
              fundingEntries.push({
                at: Number(requesterFundedAt),
                item: {
                  title: fundingTitle,
                  party: <Person address={request.requester} />,
                  subtitle: requesterFundedTx ? (
                    <DateLink to={`/tx/${requesterFundedTx}`}>
                      {formatTimestamp(Number(requesterFundedAt), true)}
                    </DateLink>
                  ) : (
                    formatTimestamp(Number(requesterFundedAt), true)
                  ),
                          variant: 'accent',
                },
              })
            }

            // Show challenger funding if they paid
            if (round.hasPaidChallenger && request?.challenger) {
              // Determine if challenger is on winning or losing side based on ruling
              let fundingTitle = 'Appeal funded by the challenger'
              if (round.ruling === 'Accept') {
                fundingTitle = 'The losing side funded an appeal'
              } else if (round.ruling === 'Reject') {
                fundingTitle = 'The winning side funded an appeal'
              }

              const challengerFundedAt =
                round.lastFundedChallenger && Number(round.lastFundedChallenger) > 0
                  ? round.lastFundedChallenger
                  : round.appealedAt ?? round.appealPeriodStart
              const challengerFundedTx = round.txHashAppealFundedChallenger
              fundingEntries.push({
                at: Number(challengerFundedAt),
                item: {
                  title: fundingTitle,
                  party: <Person address={request.challenger} />,
                  subtitle: challengerFundedTx ? (
                    <DateLink to={`/tx/${challengerFundedTx}`}>
                      {formatTimestamp(Number(challengerFundedAt), true)}
                    </DateLink>
                  ) : (
                    formatTimestamp(Number(challengerFundedAt), true)
                  ),
                          variant: 'accent',
                },
              })
            }

            // Earliest first, like the rest of the timeline (a stable sort keeps ties in place).
            fundingEntries
              .sort((a, b) => a.at - b.at)
              .forEach((entry) => items.push(entry.item))

            // Appeal proceeds - only if there's another round after this one AND BOTH sides have funded.
            // The contract raises the appeal in the transaction that completes the funding of the
            // second side, so it happened then (appealedAt), not at the end of the appeal period.
            const appealedAt =
              round.appealedAt && Number(round.appealedAt) > 0 ? Number(round.appealedAt) : Number(round.appealPeriodEnd)

            if (index < sortedRounds.length - 1 && round.hasPaidRequester && round.hasPaidChallenger) {
              const txHashAppealDecision = round.txHashAppealDecision

              items.push({
                title: 'Appealed to the next round',
                party: '',
                subtitle: txHashAppealDecision ? (
                  <DateLink to={`/tx/${txHashAppealDecision}`}>
                    {formatTimestamp(appealedAt, true)}
                  </DateLink>
                ) : (
                  formatTimestamp(appealedAt, true)
                ),
                      variant: 'accent',
              })
            }
          }
        })
      }

      // Resolution - only if actually resolved
      if (request?.resolved && request?.resolutionTime && Number(request.resolutionTime) > 0) {
        // Determine the outcome based on request type and dispute outcome
        let resolutionTitle = ''

        // Normalize requestType to handle case variations
        const normalizedRequestType = request.requestType?.toLowerCase()

        if (normalizedRequestType === 'registrationrequested') {
          // Registration request was resolved
          if (!request.disputed || request.disputeOutcome === 'Accept') {
            resolutionTitle = 'Registered'
          } else {
            resolutionTitle = 'Rejected'
          }
        } else if (normalizedRequestType === 'clearingrequested') {
          // Removal request was resolved
          if (!request.disputed || request.disputeOutcome === 'Accept') {
            resolutionTitle = 'Removed'
          } else {
            resolutionTitle = 'Kept on the list'
          }
        } else {
          // Fallback - requestType is null/undefined or doesn't match expected values
          if (requestIndex === 0) {
            // This is the first/original request - it was always a registration
            if (!request.disputed || request.disputeOutcome === 'Accept') {
              resolutionTitle = 'Registered'
            } else {
              resolutionTitle = 'Rejected'
            }
          } else {
            // For subsequent requests (removal attempts)
            if (!request.disputed) {
              // Not disputed - check final status to see if removal went through
              if (detailsData.status === 'Absent') {
                resolutionTitle = 'Removed'
              } else {
                resolutionTitle = 'Kept on the list'
              }
            } else if (request.disputeOutcome === 'Accept') {
              // Dispute outcome was Accept - the removal request was accepted
              resolutionTitle = 'Removed'
            } else if (request.disputeOutcome === 'Reject') {
              // Dispute outcome was Reject - the removal request was rejected
              resolutionTitle = 'Kept on the list'
            } else {
              // No clear outcome
              resolutionTitle = 'Decided'
            }
          }
        }

        const resolutionTx = request?.resolutionTx

        // Set color based on resolution outcome
        let resolutionColor: Tone = 'accent'
        if (resolutionTitle === 'Removed' || resolutionTitle === 'Rejected') {
          resolutionColor = 'off'
        } else if (resolutionTitle === 'Registered' || resolutionTitle === 'Kept on the list') {
          resolutionColor = 'listed'
        }

        items.push({
          title: resolutionTitle,
          party: '',
          subtitle: resolutionTx ? (
            <DateLink to={`/tx/${resolutionTx}`}>
              {formatTimestamp(Number(request.resolutionTime), true)}
            </DateLink>
          ) : (
            formatTimestamp(Number(request.resolutionTime), true)
          ),
          variant: resolutionColor,
        })
      }
    })

    return items.length > 0 ? items as [TimelineItem, ...TimelineItem[]] : undefined
  }, [detailsData])

  if (!timelineItems) return null

  return (
    <Steps>
      {timelineItems.map(({ title, party, subtitle, variant }, index) => (
        <Step key={index} $tone={variant}>
          <b>{title}</b>
          {party ? typeof party === 'string' ? <Said>{party}</Said> : <div>{party}</div> : null}
          {subtitle ? <div>{subtitle}</div> : null}
        </Step>
      ))}
    </Steps>
  )
}

export default ItemTimeline
