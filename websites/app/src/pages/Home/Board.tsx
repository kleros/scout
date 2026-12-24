import React, { useState } from 'react'
import styled from 'styled-components'
import { useRegistryChallengePeriods } from 'hooks/useRegistryChallengePeriods'
import { EntryRow, getChallengeEnd, TimeAgo, TimeLeft } from 'components/Entry'
import ErrorState from 'components/ErrorState'
import {
  LoadingRows,
  Panel,
  PanelHeader,
  PanelNote,
  Placeholder,
  RowList,
} from 'components/Page'
import { useItemsQuery } from 'hooks/queries/useItemsQuery'
import {
  getDisputePeriodName,
  useKlerosDisputes,
} from 'hooks/useKlerosDisputes'
import { useOpenPrize } from 'hooks/useOpenPrize'
import { getReward } from 'pages/Registries/ItemsList/EntryMoment'
import { formatXdai } from 'utils/formatXdai'
import { groupEntries } from 'utils/groupEntries'
import {
  bountyDescriptionMap,
  getItemDisplayStatus,
  GraphItem,
  registryList,
} from 'utils/items'
import { formatDollars } from 'utils/openPrize'

const ROWS = 7
const LISTS = registryList.map(({ key }) => key)

const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  align-items: start;
  gap: 20px;

  @media (max-width: 1000px) {
    grid-template-columns: minmax(0, 1fr);
  }
`

const Switch = styled.div`
  display: flex;
  gap: 2px;
  padding: 3px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.05);

  button {
    height: 30px;
    padding: 0 12px;
    border: none;
    border-radius: 9999px;
    background: none;
    color: var(--muted);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
  }

  button:hover {
    color: var(--text);
  }

  button[aria-pressed='true'] {
    background: rgba(255, 255, 255, 0.1);
    color: var(--text);
  }
`

/* Beside the title, and on a phone on a line of its own under it. */
const Prize = styled(PanelNote)`
  flex: 1;
  min-width: max-content;
  color: var(--muted);
  font-variant-numeric: tabular-nums;

  strong {
    margin-right: 2px;
    color: var(--text);
    font-size: 16px;
    line-height: 24px;
    font-weight: 500;
  }

  @media (max-width: 560px) {
    flex: 1 0 100%;
  }
`

/* On a phone the names need the room, and the head has said what is up for grabs. */
const ToWin = styled.span`
  @media (max-width: 560px) {
    display: none;
  }
`

const Empty = styled.p`
  margin: 0;
  padding: 16px 16px 28px;
  color: var(--muted);
  font-size: 14px;
`

const Rows: React.FC<{
  query: {
    data?: { items: GraphItem[] }
    isError: boolean
    isFetching: boolean
    refetch: () => unknown
  }
  what: string
  empty: string
  children: (item: GraphItem, count: number) => React.ReactNode
}> = ({ query, what, empty, children }) => {
  const items = query.data && groupEntries(query.data.items).slice(0, ROWS)
  if (query.isError && !items)
    return (
      <ErrorState
        compact
        title={`${what} did not load.`}
        onRetry={() => query.refetch()}
        retrying={query.isFetching}
      />
    )
  if (items?.length === 0) return <Empty>{empty}</Empty>
  return (
    <RowList>
      {items ? (
        items.map(({ item, count }) => (
          <li key={item.id}>{children(item, count)}</li>
        ))
      ) : (
        <LoadingRows count={ROWS} />
      )}
    </RowList>
  )
}

const shared = { registryNames: LISTS, text: '', page: 1, chainFilters: [] }

/**
 * Entries anyone can still challenge, newest first: half of all challenges come within hours of the
 * request and four in five within a day, so what closes soonest is what everybody has looked at.
 */
const OpenEntries: React.FC = () => {
  const [order, setOrder] = useState<'asc' | 'desc'>('desc')
  const periods = useRegistryChallengePeriods()
  const { prize, price } = useOpenPrize(periods)
  const query = useItemsQuery({
    ...shared,
    status: ['RegistrationRequested', 'ClearingRequested'],
    disputed: ['false'],
    orderDirection: order,
  })
  const now = Date.now() / 1000
  const endOf = (item: GraphItem) =>
    getChallengeEnd(item, periods.byRegistry[item.registryAddress])
  // Past its period an entry waits to be executed, and nobody can challenge it.
  const open = query.data?.items.filter((item) => (endOf(item) ?? now) >= now)
  if (order === 'asc')
    open?.sort((a, b) => (endOf(a) ?? Infinity) - (endOf(b) ?? Infinity))
  return (
    <Panel aria-labelledby="home-open">
      <PanelHeader>
        <h2 id="home-open">Open to challenge</h2>
        {prize && prize.count > 0 ? (
          <Prize
            title={`The deposits behind ${prize.count}${prize.capped ? '+' : ''} open entries, ${formatXdai(prize.wei)} in all. A challenge that wins takes its entry’s.`}
          >
            {price === undefined ? (
              <Placeholder $width="150px" />
            ) : (
              <>
                <strong>
                  {price
                    ? formatDollars(prize.wei, price)
                    : formatXdai(prize.wei)}
                  {prize.capped ? '+' : ''}
                </strong>{' '}
                up for grabs
              </>
            )}
          </Prize>
        ) : null}
        <Switch role="group" aria-label="Order">
          <button
            type="button"
            aria-pressed={order === 'desc'}
            onClick={() => setOrder('desc')}
          >
            Newest
          </button>
          <button
            type="button"
            aria-pressed={order === 'asc'}
            onClick={() => setOrder('asc')}
          >
            Closing soon
          </button>
        </Switch>
      </PanelHeader>
      <Rows
        query={open ? { ...query, data: { items: open } } : query}
        what="The open entries"
        empty="Nothing is open to challenge right now."
      >
        {(item, count) => {
          const end = endOf(item)
          const reward = getReward(item)
          const removal = item.status === 'ClearingRequested'
          return (
            <EntryRow item={item} count={count}>
              {order === 'asc' && end ? (
                <span>
                  <TimeLeft until={end} /> left
                </span>
              ) : (
                <TimeAgo at={Number(item.latestRequestSubmissionTime)} />
              )}
              <small title={reward && bountyDescriptionMap[item.status]}>
                {removal ? 'Removal' : null}
                {removal && reward ? ' · ' : null}
                {reward}
                {reward ? <ToWin> to win</ToWin> : null}
              </small>
            </EntryRow>
          )
        }}
      </Rows>
    </Panel>
  )
}

/** Entries the jurors are deciding, with what the case is about and where it stands. */
const InCourt: React.FC = () => {
  const disputes = useKlerosDisputes(100)
  const query = useItemsQuery({
    ...shared,
    status: ['RegistrationRequested', 'ClearingRequested'],
    disputed: ['true'],
    orderDirection: 'desc',
  })
  return (
    <Panel aria-labelledby="home-court">
      <PanelHeader>
        <h2 id="home-court">In court</h2>
        <PanelNote>Kleros jurors decide</PanelNote>
      </PanelHeader>
      <Rows
        query={query}
        what="The cases"
        empty="No entry is in court right now."
      >
        {(item, count) => {
          const id = item.requests?.[0]?.disputeID
          const dispute = disputes.data?.find(
            (candidate) => candidate.disputeIDNumber === id,
          )
          return (
            <EntryRow item={item} count={count}>
              <span>
                {dispute
                  ? getDisputePeriodName(dispute.period)
                  : getItemDisplayStatus(item)}
              </span>
              {id ? <small>Case {id}</small> : null}
            </EntryRow>
          )
        }}
      </Rows>
    </Panel>
  )
}

export const Board: React.FC = () => (
  <Grid>
    <OpenEntries />
    <InCourt />
  </Grid>
)
