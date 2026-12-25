import React from 'react'
import styled from 'styled-components'
import { StyledButton } from 'components/Button'
import { StatusDot } from 'components/Entry'
import { EnsureChain } from 'components/EnsureChain'
import ErrorState from 'components/ErrorState'
import { Panel, Placeholder } from 'components/Page'
import { Person } from 'components/Person'
import PolicyButton from 'pages/Registries/PolicyButton'
import { getReward } from 'pages/Registries/ItemsList/EntryMoment'
import { useTimeLeft } from 'hooks/countdown'
import { pulsing } from 'styles/light'
import { formatTimestamp } from 'utils/formatTimestamp'
import { GraphItemDetails, isRemovalRequest } from 'utils/itemDetails'
import {
  getItemDisplayStatus,
  GraphItem,
  registryDisplayNames,
  registryNouns,
} from 'utils/items'

const Box = styled(Panel)`
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
`

const Lead = styled.h2`
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 20px;
  font-weight: 500;
  letter-spacing: 0;
`

/* A case being decided right now. */
const CourtDot = styled(StatusDot)`
  ${pulsing}
`

const Clock = styled.div`
  display: grid;
  gap: 2px;

  time {
    font-size: 30px;
    line-height: 36px;
    font-weight: 500;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  }

  small {
    color: var(--muted);
    font-size: 13px;
    line-height: 18px;
  }
`

const Text = styled.p`
  margin: 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 21px;

  b {
    color: var(--text);
    font-weight: 500;
  }
`

const Act = styled(StyledButton)`
  width: 100%;
  min-height: 46px;
  font-size: 15px;
`

const Facts = styled.dl`
  display: grid;
  gap: 8px;
  margin: 0;
  padding-top: 16px;
  border-top: 1px solid var(--line);
  font-size: 13.5px;
  line-height: 20px;

  > div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 24px;
  }

  dt {
    color: var(--faint);
  }

  dd {
    display: flex;
    justify-content: flex-end;
    min-width: 0;
    margin: 0;
    text-align: right;
  }

  a {
    font-size: 13.5px;
  }
`

const Remaining: React.FC<{ at: number }> = ({ at }) => {
  const left = useTimeLeft(at)
  return (
    <Clock>
      <time dateTime={new Date(at * 1000).toISOString()}>
        {left === 'Ended' ? 'Closing' : left}
      </time>
      <small>left to challenge · closes {formatTimestamp(at, true)}</small>
    </Clock>
  )
}

interface Props {
  item: GraphItemDetails
  registryName: string
  /** "51.6 xDAI", undefined while it loads. */
  cost?: string
  /** The end of the challenge period of a request that is still unchallenged. */
  deadline: number | null
  now: number
  /** The deposits and the challenge period could not be read. */
  failed: boolean
  retrying: boolean
  onRetry: () => void
  onAct: (status: string) => void
  onExecute: () => void
  executing: boolean
}

/** Where the entry stands, and the one thing that can be done about it, with its exact price. */
const ActionPanel: React.FC<Props> = ({
  item,
  registryName,
  cost,
  deadline,
  now,
  failed,
  retrying,
  onRetry,
  onAct,
  onExecute,
  executing,
}) => {
  const noun = registryNouns[registryName] ?? 'entry'
  const list = registryDisplayNames[registryName] ?? 'the list'
  const latest = item.requests[0]
  const removal = isRemovalRequest(latest, item.status)
  const open =
    !item.disputed &&
    (item.status === 'RegistrationRequested' ||
      item.status === 'ClearingRequested')
  const over = open && deadline !== null && now > deadline
  const reward = getReward(item as unknown as GraphItem)
  const status = getItemDisplayStatus(item)
  const registration = item.requests.find(
    ({ requestType, resolved, resolutionTime }) =>
      requestType?.toLowerCase() === 'registrationrequested' &&
      resolved &&
      resolutionTime,
  )
  // An entry turned down once can be submitted again, by somebody else.
  const submission =
    item.requests.find(
      ({ requestType }) =>
        requestType?.toLowerCase() === 'registrationrequested',
    ) ?? item.requests[item.requests.length - 1]
  const price = cost ?? '…'

  return (
    <Box aria-label="Status and action">
      {item.disputed ? (
        <>
          <Lead>
            <CourtDot $tone="court" aria-hidden="true" />
            {status}
          </Lead>
          <Text>
            Kleros jurors decide whether this {noun}{' '}
            {removal ? 'leaves' : 'belongs on'} the list. Anyone can still add
            evidence.
          </Text>
        </>
      ) : over ? (
        <>
          <Lead>
            <StatusDot $tone="open" aria-hidden="true" />
            Challenge period over
          </Lead>
          <Text>
            Nobody challenged it in time. Anyone can now{' '}
            {removal ? 'take it off the list' : 'add it to the list'}, and the{' '}
            {removal ? 'person who asked' : 'submitter'} gets the deposit back.
          </Text>
          <EnsureChain>
            <Act type="button" onClick={onExecute} disabled={executing}>
              {executing
                ? 'Sending…'
                : removal
                  ? 'Remove it from the list'
                  : 'Add it to the list'}
            </Act>
          </EnsureChain>
        </>
      ) : open ? (
        <>
          <Lead>
            <StatusDot $tone="open" aria-hidden="true" />
            {removal ? 'Somebody wants it removed' : 'Open to challenge'}
          </Lead>
          {deadline !== null ? (
            <Remaining at={deadline} />
          ) : failed ? null : (
            <Clock aria-hidden="true">
              <Placeholder $width="120px" $height={30} />
              <Placeholder $width="220px" />
            </Clock>
          )}
          <Text>
            {removal
              ? 'Challenge it if the entry follows the policy.'
              : 'Challenge it if it breaks the policy.'}{' '}
            If the jurors agree, your deposit comes back
            {reward ? (
              <>
                {' '}
                with <b>{reward}</b> on top
              </>
            ) : null}
            . If they do not, you lose it.
          </Text>
          <Act type="button" onClick={() => onAct(item.status)}>
            {removal ? 'Challenge the removal' : 'Challenge'} · {price}
          </Act>
        </>
      ) : item.status === 'Registered' ? (
        <>
          <Lead>
            <StatusDot $tone="listed" aria-hidden="true" />
            Registered
          </Lead>
          <Text>
            It went through its challenge period and is on the list. If it
            breaks the policy, ask for its removal: the deposit comes back if
            nobody objects, or if the jurors agree with you.
          </Text>
          <Act
            type="button"
            variant="secondary"
            onClick={() => onAct(item.status)}
          >
            Ask for its removal · {price}
          </Act>
        </>
      ) : (
        <>
          <Lead>
            <StatusDot $tone="off" aria-hidden="true" />
            {status}
          </Lead>
          <Text>
            {status === 'Rejected'
              ? `This ${noun} was turned down and never made it onto ${list}. Do not rely on what it says.`
              : `This ${noun} is no longer on ${list}. Do not rely on what it says.`}
          </Text>
        </>
      )}
      {failed && !item.disputed && item.status !== 'Absent' ? (
        <ErrorState
          compact
          title="The deposit and the challenge period did not load."
          message="Scout reads them from Gnosis, which did not answer."
          onRetry={onRetry}
          retrying={retrying}
        />
      ) : null}
      <Facts>
        <div>
          <dt>Submitted by</dt>
          <dd>
            <Person address={submission.requester} />
          </dd>
        </div>
        {removal && latest !== submission ? (
          <div>
            <dt>Removal asked by</dt>
            <dd>
              <Person address={latest.requester} />
            </dd>
          </div>
        ) : null}
        {latest.disputed && latest.challenger ? (
          <div>
            <dt>Challenged by</dt>
            <dd>
              <Person address={latest.challenger} />
            </dd>
          </div>
        ) : null}
        {item.status === 'Registered' && registration ? (
          <div>
            <dt>On the list since</dt>
            <dd
              title={formatTimestamp(Number(registration.resolutionTime), true)}
            >
              {formatTimestamp(Number(registration.resolutionTime), false)}
            </dd>
          </div>
        ) : null}
        {item.status === 'Absent' && latest.resolutionTime ? (
          <div>
            <dt>{status} on</dt>
            <dd title={formatTimestamp(Number(latest.resolutionTime), true)}>
              {formatTimestamp(Number(latest.resolutionTime), false)}
            </dd>
          </div>
        ) : null}
        <div>
          <dt>The rules</dt>
          <dd>
            <PolicyButton registryName={registryName} openInNewTab={false} />
          </dd>
        </div>
      </Facts>
    </Box>
  )
}

export default ActionPanel
