import React from 'react'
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
import { useItemCountsQuery } from 'hooks/queries/useItemCountsQuery'
import { openCount, courtCount, ItemCounts } from 'utils/itemCounts'
import { formatXdai } from 'utils/formatXdai'
import { registryList } from 'utils/items'

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;

  th {
    padding: 0 16px 10px;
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
    padding: 0 16px;
    height: 68px;
    border-top: 1px solid var(--line);
    font-size: 15px;
    text-align: right;
    white-space: nowrap;
  }

  tbody tr {
    position: relative;
    transition: background 0.18s var(--ease);
  }

  tbody tr:hover {
    background: var(--raised);
  }

  @media (max-width: 760px) {
    .wide {
      display: none;
    }

    th,
    td {
      padding-left: 6px;
      padding-right: 6px;
    }

    th:first-child,
    td:first-child {
      padding-left: 16px;
    }

    th:last-child,
    td:last-child {
      padding-right: 16px;
    }
  }
`

/* The whole row opens the list; the name is its link. */
const ListLink = styled(Link)`
  color: var(--text);
  font-size: 15px;
  font-weight: 500;

  &::after {
    content: '';
    position: absolute;
    inset: 0;
  }
`

const Description = styled.div`
  margin-top: 2px;
  color: var(--faint);
  font-size: 13px;
  line-height: 18px;
  white-space: normal;

  @media (max-width: 760px) {
    display: none;
  }
`

const Quiet = styled.span`
  color: var(--faint);
`

const count = (value: number) =>
  value > 0 ? formatNumber(value) : <Quiet>0</Quiet>

/** The four lists, with what each holds now and what adding to it takes. */
export const Lists: React.FC = () => {
  const { data, isError, refetch, isFetching } = useItemCountsQuery()
  if (isError && !data)
    return (
      <Panel>
        <ErrorState
          title="The lists did not load."
          onRetry={() => refetch()}
          retrying={isFetching}
        />
      </Panel>
    )
  const cell = (
    read: (list: ItemCounts['tokens']) => React.ReactNode,
    key: string,
  ) =>
    data ? read(data[key as keyof ItemCounts]) : <Placeholder $width="48px" />
  return (
    <Panel aria-labelledby="home-lists">
      <PanelHeader>
        <h2 id="home-lists">The four lists</h2>
        <PanelNote>The deposit comes back when an entry is accepted.</PanelNote>
      </PanelHeader>
      <Table>
        <thead>
          <tr>
            <th scope="col">List</th>
            <th scope="col">Registered</th>
            <th scope="col">Open</th>
            <th scope="col" className="wide">
              In court
            </th>
            <th scope="col" className="wide">
              Deposit to submit
            </th>
          </tr>
        </thead>
        <tbody>
          {registryList.map(({ key, displayName, description }) => (
            <tr key={key}>
              <td>
                <ListLink to={`/${key}`}>{displayName}</ListLink>
                <Description>{description}</Description>
              </td>
              <td>
                {cell((list) => formatNumber(list.numberOfRegistered), key)}
              </td>
              <td>{cell((list) => count(openCount(list)), key)}</td>
              <td className="wide">
                {cell((list) => count(courtCount(list)), key)}
              </td>
              <td className="wide">
                {cell(
                  (list) =>
                    list.deposits ? (
                      formatXdai(
                        list.deposits.submissionBaseDeposit +
                          list.deposits.arbitrationCost,
                      )
                    ) : (
                      <Quiet title="The deposit did not load">–</Quiet>
                    ),
                  key,
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Panel>
  )
}
