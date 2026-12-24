import React from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import { formatNumber, Page, PageLead, PageTitle, Panel } from 'components/Page'
import ScrollTop from 'components/ScrollTop'
import { REWARD_POOLS, REWARD_RULES, REWARDED_CHAIN_IDS } from 'consts/rewards'
import { useDocumentTitle } from 'hooks/useDocumentTitle'
import { useLastRewards } from 'hooks/useLastRewards'
import { getChainIcon } from 'utils/chainIcons'
import { getChainName } from 'utils/chains'
import { registryDisplayNames } from 'utils/items'

const DAY_MS = 86_400_000

const Closing = styled.p`
  margin: 16px 0 28px;
  color: var(--muted);

  strong {
    color: var(--text);
    font-weight: 500;
  }
`

const Pools = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;

  th {
    padding: 16px 16px 10px;
    color: var(--faint);
    font-size: 13px;
    line-height: 18px;
    font-weight: 400;
    text-align: right;
    white-space: nowrap;
  }

  th:first-child,
  td:first-child {
    text-align: left;
  }

  td {
    padding: 16px;
    border-top: 1px solid var(--line);
    text-align: right;
    vertical-align: top;
    white-space: nowrap;
  }

  td:first-child {
    white-space: normal;
  }

  tbody tr {
    position: relative;
    transition: background 0.18s var(--ease);
  }

  tbody tr:hover {
    background: var(--raised);
  }

  @media (max-width: 760px) {
    display: block;

    thead {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
    }

    tbody,
    tr,
    td {
      display: block;
    }

    tr {
      padding: 16px;
    }

    tr + tr {
      border-top: 1px solid var(--line);
    }

    td,
    td:first-child {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 0 12px;
      padding: 0;
      border: none;
      text-align: left;
    }

    td + td {
      margin-top: 12px;
    }

    td[data-label]::before {
      content: attr(data-label);
      color: var(--muted);
      font-size: 14px;
    }
  }
`

const PoolLink = styled(Link)`
  color: var(--text);
  font-size: 16px;
  font-weight: 500;

  &::after {
    content: '';
    position: absolute;
    inset: 0;
  }
`

const Eligible = styled.p`
  max-width: 58ch;
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 20px;
`

const Amount = styled.span`
  font-size: 18px;
  font-weight: 500;
`

const Cap = styled.span`
  display: block;
  margin-top: 4px;
  color: var(--faint);
  font-size: 13px;
  line-height: 18px;

  @media (max-width: 760px) {
    width: 100%;
    margin-top: 0;
    text-align: right;
  }
`

const Section = styled.section`
  margin-top: 44px;

  h2 {
    margin: 0 0 8px;
  }

  p {
    max-width: 68ch;
    margin: 0;
    color: var(--muted);
  }

  a {
    font-size: inherit;
  }

  a:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  strong {
    color: var(--text);
    font-weight: 500;
  }
`

const Networks = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 12px 24px;
  margin: 18px 0 0;
  padding: 0;
  list-style: none;

  li {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    font-size: 14px;
  }

  svg {
    width: 20px;
    height: 20px;
    border-radius: 50%;
  }
`

/** "December 2026" for "2026-12". */
const monthName = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })

const Rewards: React.FC = () => {
  useDocumentTitle('Rewards')
  const { data: last } = useLastRewards()

  // Months are counted in UTC.
  const now = new Date()
  const month = now.toISOString().slice(0, 7)
  const nextMonth = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
  const daysLeft = Math.ceil((nextMonth - now.getTime()) / DAY_MS)

  return (
    <Page>
      <ScrollTop />
      <PageTitle>Rewards</PageTitle>
      <PageLead>
        Every month Kleros shares PNK among the people whose entries were
        accepted, and those who got a wrong one removed.
      </PageLead>
      <Closing>
        <strong>{monthName(month)}</strong> closes in{' '}
        {daysLeft === 1 ? 'less than a day' : `${daysLeft} days`}, at midnight
        UTC.
        {month !== REWARD_RULES.month ? (
          <>
            {' '}
            The figures below are from {monthName(REWARD_RULES.month)}: check{' '}
            <a
              href="https://blog.kleros.io/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Kleros’s blog
            </a>{' '}
            for this month’s.
          </>
        ) : null}
      </Closing>
      <Panel aria-label="Reward pools">
        <Pools>
          <thead>
            <tr>
              <th scope="col">List</th>
              <th scope="col">For accepted entries</th>
              <th scope="col">For removals</th>
            </tr>
          </thead>
          <tbody>
            {REWARD_POOLS.map(
              ({
                key,
                submissions,
                submissionCap,
                removals,
                removalCap,
                eligible,
              }) => (
                <tr key={key}>
                  <td>
                    <div>
                      <PoolLink to={`/${key}`}>
                        {registryDisplayNames[key]}
                      </PoolLink>
                      <Eligible>{eligible}</Eligible>
                    </div>
                  </td>
                  <td data-label="Accepted entries">
                    <Amount>{formatNumber(submissions)} PNK</Amount>
                    <Cap>up to {formatNumber(submissionCap)} each</Cap>
                  </td>
                  <td data-label="Removals">
                    <Amount>{formatNumber(removals)} PNK</Amount>
                    <Cap>up to {formatNumber(removalCap)} each</Cap>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </Pools>
      </Panel>

      <Section aria-labelledby="rewards-share">
        <h2 id="rewards-share">How a pool is shared</h2>
        <p>
          For tokens, domains and tags, part of the pool follows how much the
          contract is used: naming a busy contract earns more than naming a
          quiet one. Queries and removals share their pools equally.{' '}
          <a
            href={REWARD_RULES.source}
            target="_blank"
            rel="noopener noreferrer"
          >
            Read the full rules and formulas
          </a>
          .
        </p>
      </Section>

      <Section aria-labelledby="rewards-networks">
        <h2 id="rewards-networks">Networks that count</h2>
        <p>
          For tokens, domains and tags. Queries and removals count on every
          network.
        </p>
        <Networks>
          {REWARDED_CHAIN_IDS.map((id) => {
            const Icon = getChainIcon(id)
            return (
              <li key={id}>
                {Icon ? <Icon aria-hidden="true" focusable="false" /> : null}
                {getChainName(id)}
              </li>
            )
          })}
        </Networks>
      </Section>

      <Section aria-labelledby="rewards-past">
        <h2 id="rewards-past">What was paid</h2>
        <p>
          {last ? (
            <>
              For {monthName(last.month)},{' '}
              <strong>{formatNumber(last.paid)} PNK</strong> went to{' '}
              {formatNumber(last.people)} people for{' '}
              {formatNumber(last.entries)} entries and removals.{' '}
            </>
          ) : null}
          <a
            href="https://rewards.kleros.io"
            target="_blank"
            rel="noopener noreferrer"
          >
            See every payout, by month and by address
          </a>
          .
        </p>
      </Section>
    </Page>
  )
}

export default Rewards
