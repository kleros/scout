import React, { useState } from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import ErrorState from 'components/ErrorState'
import {
  formatNumber,
  Panel,
  PanelHeader,
  PanelNote,
  Placeholder,
} from 'components/Page'
import { useLastRewards } from 'hooks/useLastRewards'
import { ScoutStats, useScoutStats } from 'hooks/useScoutStats'
import { getChainIcon } from 'utils/chainIcons'
import { getChainName } from 'utils/chains'
import { monthName } from 'utils/lastRewards'

const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  gap: 20px;

  @media (max-width: 1000px) {
    grid-template-columns: minmax(0, 1fr);
  }
`

const Body = styled.div`
  padding: 4px 16px 20px;
`

/* --------------------------------------------------------------- figures */

const Figures = styled.dl`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px 32px;
  margin: 0;

  div {
    display: flex;
    flex-direction: column-reverse;
    gap: 4px;
  }

  dt {
    color: var(--muted);
    font-size: 14px;
    line-height: 20px;
  }

  dd {
    margin: 0;
    font-family: var(--font-display);
    font-size: 34px;
    line-height: 38px;
    font-weight: 500;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums lining-nums;
  }

  @media (max-width: 700px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));

    dd {
      font-size: 28px;
      line-height: 32px;
    }
  }
`

const Figure: React.FC<{
  label: string
  value: number | null | undefined
  isLoading: boolean
}> = ({ label, value, isLoading }) => (
  <div>
    <dt>{label}</dt>
    <dd>
      {value !== null && value !== undefined ? (
        formatNumber(value)
      ) : isLoading ? (
        <Placeholder $width="96px" $height={28} />
      ) : (
        <span title="This figure did not load">–</span>
      )}
    </dd>
  </div>
)

/** What Scout holds, counted now from the indexer and the court. */
export const Totals: React.FC = () => {
  const { data, isLoading } = useScoutStats()
  return (
    <Figures aria-label="Scout in figures">
      <Figure
        label="Registered entries"
        value={data?.registered}
        isLoading={isLoading}
      />
      <Figure label="Open requests" value={data?.open} isLoading={isLoading} />
      <Figure
        label="Cases ruled by jurors"
        value={data?.ruledCases}
        isLoading={isLoading}
      />
      <Figure
        label="People taking part"
        value={data?.curators}
        isLoading={isLoading}
      />
    </Figures>
  )
}

/* ----------------------------------------------------------------- chart */

const Plot = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 188px;
  border-bottom: 1px solid var(--line-strong);
`

const Day = styled.div`
  position: relative;
  display: flex;
  flex: 1;
  align-items: flex-end;
  height: 100%;

  > span {
    width: 100%;
    max-width: 22px;
    margin: 0 auto;
    border-radius: 4px 4px 0 0;
    background: ${({ theme }) => theme.chartPrimary};
    transition: background 0.12s var(--ease);
  }

  &[data-active='true'] > span {
    background: var(--accent-hover);
  }
`

const Axis = styled.div`
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  color: var(--faint);
  font-size: 12.5px;
  line-height: 18px;
`

/** Submissions per day: one series, so the title names it and no legend is needed. */
const DailyChart: React.FC<{ days: ScoutStats['days'] }> = ({ days }) => {
  const [active, setActive] = useState<number | null>(null)
  const highest = Math.max(...days.map((day) => day.submissions), 1)
  const total = days.reduce((sum, day) => sum + day.submissions, 0)
  const shown = active === null ? undefined : days[active]
  return (
    <>
      <PanelHeader>
        <h2 id="home-activity">Requests per day</h2>
        <PanelNote aria-hidden="true">
          {shown
            ? `${shown.label}${active === days.length - 1 ? ', so far' : ''} · ${formatNumber(shown.submissions)}`
            : `${formatNumber(total)} in ${days.length} days`}
        </PanelNote>
      </PanelHeader>
      <Body>
        <Plot aria-hidden="true" onMouseLeave={() => setActive(null)}>
          {days.map((day, index) => (
            <Day
              key={day.label}
              data-active={active === index}
              onMouseEnter={() => setActive(index)}
              onTouchStart={() => setActive(index)}
            >
              <span
                style={{
                  height: day.submissions
                    ? `max(2px, ${(day.submissions / highest) * 100}%)`
                    : 0,
                }}
              />
            </Day>
          ))}
        </Plot>
        <Axis aria-hidden="true">
          <span>{days[0].label}</span>
          <span>Today</span>
        </Axis>
        <div className="visually-hidden">
          <table>
            <caption>
              Requests per day (UTC), the last {days.length} days
            </caption>
            <tbody>
              {days.map((day) => (
                <tr key={day.label}>
                  <th scope="row">{day.label}</th>
                  <td>{day.submissions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Body>
    </>
  )
}

/* --------------------------------------------------------------- networks */

const Networks = styled.ol`
  margin: 0;
  padding: 0 0 8px;
  list-style: none;
`

const Network = styled.li`
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr) minmax(60px, 34%) 48px;
  align-items: center;
  gap: 14px;
  min-height: 44px;
  padding: 0 16px;
  font-size: 14px;
  font-variant-numeric: tabular-nums;

  svg {
    width: 24px;
    height: 24px;
    border-radius: 50%;
  }

  > :last-child {
    text-align: right;
  }
`

const Bar = styled.span`
  height: 6px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.06);

  > span {
    display: block;
    height: 100%;
    border-radius: 3px;
    background: ${({ theme }) => theme.chartPrimary};
  }
`

export const Activity: React.FC = () => {
  const { data, isError, refetch, isFetching } = useScoutStats()
  if (isError && !data)
    return (
      <Panel>
        <ErrorState
          title="The activity did not load."
          onRetry={() => refetch()}
          retrying={isFetching}
        />
      </Panel>
    )
  const top = data?.networks[0]?.count ?? 1
  return (
    <Grid>
      <Panel aria-labelledby="home-activity">
        {data ? (
          <DailyChart days={data.days} />
        ) : (
          <>
            <PanelHeader>
              <h2 id="home-activity">Requests per day</h2>
            </PanelHeader>
            <Body>
              <Placeholder $height={214} $radius={10} />
            </Body>
          </>
        )}
      </Panel>
      <Panel aria-labelledby="home-networks">
        <PanelHeader>
          <h2 id="home-networks">Busiest networks</h2>
          <PanelNote>Last 30 days</PanelNote>
        </PanelHeader>
        <Networks>
          {data
            ? data.networks.map(({ chainId, count }) => {
                const Icon = getChainIcon(chainId)
                return (
                  <Network key={chainId}>
                    {Icon ? (
                      <Icon aria-hidden="true" focusable="false" />
                    ) : (
                      <span />
                    )}
                    <span>{getChainName(chainId)}</span>
                    <Bar aria-hidden="true">
                      <span style={{ width: `${(count / top) * 100}%` }} />
                    </Bar>
                    <span>{formatNumber(count)}</span>
                  </Network>
                )
              })
            : Array.from({ length: 5 }, (_, index) => (
                <Network key={index} aria-hidden="true">
                  <Placeholder $width="24px" $height={24} $radius={12} />
                  <Placeholder $width="60%" />
                  <span />
                  <Placeholder />
                </Network>
              ))}
        </Networks>
      </Panel>
    </Grid>
  )
}

/* ---------------------------------------------------------------- rewards */

const RewardsLine = styled.section`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px 32px;
  padding: 28px 0;
  border-top: 1px solid var(--line);

  h2 {
    margin: 0 0 4px;
  }

  p {
    margin: 0;
    color: var(--muted);
  }

  a {
    font-size: 15px;
    font-weight: 500;
  }

  a:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

export const RewardsNote: React.FC = () => {
  const { data: last } = useLastRewards()
  return (
    <RewardsLine aria-labelledby="home-rewards">
      <div>
        <h2 id="home-rewards">Good entries earn PNK every month</h2>
        <p>
          Kleros shares a monthly pool among accepted tokens, domains and tags,
          and correct removals.
          {last
            ? ` For ${monthName(last.month, false)}, ${formatNumber(last.paid)} PNK went to ${formatNumber(last.people)} people.`
            : null}
        </p>
      </div>
      <Link to="/rewards">See the current rewards</Link>
    </RewardsLine>
  )
}
