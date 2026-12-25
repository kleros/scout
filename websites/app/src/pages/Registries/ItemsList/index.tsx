import React from 'react'
import styled from 'styled-components'
import { EntryRow, EntryStatus } from 'components/Entry'
import { LoadingRows, Panel, RowList } from 'components/Page'
import { ViewMode } from 'components/ViewSwitcher'
import { useIsMobile } from 'hooks/useIsMobile'
import { useRegistryParameters } from 'hooks/useRegistryParameters'
import { ITEMS_PER_PAGE } from 'pages/Registries'
import { GraphItem, registryMap } from 'utils/items'
import { EntryCards, LoadingCards } from './EntryCards'
import { EntryMoment } from './EntryMoment'
import { EntryTable, ListKey, LoadingTable } from './EntryTable'

const Rows = styled(RowList)`
  padding: 6px 0;

  li + li {
    border-top: 1px solid var(--line);
  }

  a {
    padding: 11px 14px;
    gap: 12px;
  }
`

interface Props {
  list: ListKey
  /** Undefined while the page of entries loads. */
  items: GraphItem[] | undefined
  viewMode: ViewMode
}

const ItemsList: React.FC<Props> = ({ list, items, viewMode }) => {
  const parameters = useRegistryParameters(registryMap[list])
  const isMobile = useIsMobile()
  const period = parameters.data
    ? Number(parameters.data.challengePeriodDuration)
    : null

  if (viewMode === 'cards')
    return items ? (
      <EntryCards items={items} list={list} period={period} />
    ) : (
      <LoadingCards list={list} count={8} />
    )

  if (isMobile)
    return (
      <Panel>
        <Rows>
          {items ? (
            items.map((item) => (
              <li key={item.id}>
                <EntryRow item={item} list={false}>
                  <EntryStatus item={item} />
                  <EntryMoment item={item} period={period} reward={false} />
                </EntryRow>
              </li>
            ))
          ) : (
            <LoadingRows count={ITEMS_PER_PAGE / 2} />
          )}
        </Rows>
      </Panel>
    )

  return (
    <Panel>
      {items ? (
        <EntryTable items={items} list={list} period={period} />
      ) : (
        <LoadingTable list={list} rows={ITEMS_PER_PAGE / 2} />
      )}
    </Panel>
  )
}

export default ItemsList
