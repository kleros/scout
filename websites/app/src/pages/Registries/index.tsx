import React, { useEffect, useMemo, useState, useRef } from 'react'
import styled from 'styled-components'
import { useSearchParams, useParams } from 'react-router-dom'
import { useItemsQuery, useItemCountsQuery } from '../../hooks/queries'
import { registryMap, registryDisplayNames, registryNouns } from 'utils/items'
import { courtCount, openCount } from 'utils/itemCounts'
import {
  useRegistryFilters,
  ALL_NETWORK_FILTERS,
  getActiveFilterCount,
  getListView,
  ListView,
  LIST_VIEWS,
} from 'context/FilterContext'
import { useDocumentTitle } from 'hooks/useDocumentTitle'
import ErrorState from 'components/ErrorState'
import { StyledButton } from 'components/Button'
import { formatNumber, Page, Panel } from 'components/Page'
import { TabItem, Tabs } from 'components/Tabs'
import { StyledPagination } from 'components/StyledPagination'
import FilterModal from 'components/FilterModal'
import FilterButton from 'components/FilterButton'
import ViewSwitcher from 'components/ViewSwitcher'
import EvidenceAttachmentDisplay from 'components/AttachmentDisplay'
import ScrollTop from 'components/ScrollTop'
import { useViewMode } from 'hooks/useViewMode'
import { usePolicyHistory } from 'hooks/usePolicyHistory'
import SortIcon from 'svgs/icons/sort.svg'
import AppliedFilters from './AppliedFilters'
import ExportModal from './ExportModal'
import ItemsList from './ItemsList'
import { ListKey } from './ItemsList/EntryTable'
import ListHeader from './ListHeader'
import ParametersModal from './ParametersModal'
import Search from './Search'

const Body = styled(Page)`
  display: flex;
  flex-direction: column;
  gap: 20px;
`

const Controls = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;

  /* The order and the view go to the right edge, over the column they change. */
  > :nth-child(3) {
    margin-left: auto;
  }

  @media (max-width: 700px) {
    > :first-child {
      flex: 1 1 100%;
    }
  }
`

const OrderButton = styled(StyledButton)`
  font-weight: 400;

  svg {
    width: 12px;
    height: 12px;
  }
`

const Wide = styled.span`
  @media (max-width: 700px) {
    display: none;
  }
`

const Applied = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
`

const Found = styled.p`
  margin: 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 20px;
`

export const ITEMS_PER_PAGE = 20

/** The filtered count asks the indexer for at most this many ids (see useItemsQuery). */
const COUNT_LIMIT = 1000

const MessageContainer = styled(Panel).attrs({ as: 'div' })`
  width: 100%;
  padding: 56px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-align: center;
`

const MessageTitle = styled.p`
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  line-height: 24px;
  color: var(--text);
  overflow-wrap: anywhere;
`

const MessageLine = styled.p`
  margin: 0;
  max-width: 480px;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.secondaryText};
`

const MessageActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
`

interface ListMessageAction {
  label: string
  onClick: () => void
}

/** Why the list shows nothing, and the way out. */
const ListMessage: React.FC<{
  title: string
  line?: string
  actions?: ListMessageAction[]
}> = ({ title, line, actions = [] }) => (
  <MessageContainer role="status">
    <MessageTitle>{title}</MessageTitle>
    {line ? <MessageLine>{line}</MessageLine> : null}
    {actions.length > 0 ? (
      <MessageActions>
        {actions.map(({ label, onClick }) => (
          <StyledButton
            key={label}
            type="button"
            variant="secondary"
            size="small"
            onClick={onClick}
          >
            {label}
          </StyledButton>
        ))}
      </MessageActions>
    ) : null}
  </MessageContainer>
)

/** "verification status", "verification status and one network", "a, one b and one c". */
const joinGroups = (groups: string[]) =>
  groups.length <= 1
    ? groups.join('')
    : `${groups.slice(0, -1).join(', one ')} and one ${groups[groups.length - 1]}`

const Registry: React.FC = () => {
  const { registryName = '' } = useParams<{ registryName: string }>()
  const [searchParams] = useSearchParams()
  const filters = useRegistryFilters()
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false)
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)
  const [isParamsModalOpen, setIsParamsModalOpen] = useState(false)
  const chainFilters = filters.chainFilters
  const [viewMode, setViewMode] = useViewMode()
  const [isFilterChanging, setIsFilterChanging] = useState(false)

  const isAttachmentOpen = useMemo(
    () => !!searchParams.get('attachment'),
    [searchParams],
  )
  const isPolicyOpen =
    isAttachmentOpen &&
    (searchParams.has('isPolicy') || searchParams.has('policyTx'))
  const registryLabel = registryDisplayNames[registryName]
  const list = registryName as ListKey
  useDocumentTitle(
    registryLabel
      ? isPolicyOpen
        ? `${registryLabel} policy`
        : registryLabel
      : undefined,
  )

  const searchText = filters.text.trim()

  // Only fetch count when complex filters are active (simple filters use precise countsData instead)
  const hasComplexFilters = !!(
    searchText ||
    (chainFilters.length > 0 &&
      chainFilters.length < ALL_NETWORK_FILTERS.length) ||
    filters.hasEverBeenDisputed ||
    filters.dateRange !== 'all'
  )

  // A group with nothing ticked matches nothing: say so instead of loading forever.
  const emptyGroups = [
    filters.status.length === 0 && 'verification status',
    filters.disputed.length === 0 && 'challenge status',
    chainFilters.length === 0 && 'network',
  ].filter((group): group is string => !!group)

  const {
    isLoading: searchLoading,
    isFetching: searchFetching,
    isError: searchFailed,
    data: searchResult,
    refetch: refetchSearch,
  } = useItemsQuery({
    registryName,
    status: filters.status,
    disputed: filters.disputed,
    hasEverBeenDisputed: filters.hasEverBeenDisputed,
    text: filters.text,
    orderDirection: filters.orderDirection,
    page: filters.page,
    chainFilters,
    dateRange: filters.dateRange,
    customDateFrom: filters.customDateFrom,
    customDateTo: filters.customDateTo,
    includeCount: hasComplexFilters,
    enabled: emptyGroups.length === 0,
  })

  const searchData = searchResult?.items

  const {
    isLoading: countsLoading,
    isError: countsFailed,
    data: countsData,
  } = useItemCountsQuery()

  // Use precise pre-computed counts for simple filters, fall back to totalCount from query for complex filters
  const { status, disputed } = filters
  const currentItemCount = useMemo(() => {
    if (hasComplexFilters) return null

    if (
      countsLoading ||
      !registryName ||
      status.length === 0 ||
      disputed.length === 0 ||
      !countsData?.[registryName]
    ) {
      return undefined
    }

    const getCount = (r: string) =>
      (status.includes('Absent') && disputed.includes('false')
        ? countsData[r].numberOfAbsent
        : 0) +
      (status.includes('Registered') && disputed.includes('false')
        ? countsData[r].numberOfRegistered
        : 0) +
      (status.includes('RegistrationRequested') && disputed.includes('false')
        ? countsData[r].numberOfRegistrationRequested
        : 0) +
      (status.includes('RegistrationRequested') && disputed.includes('true')
        ? countsData[r].numberOfChallengedRegistrations
        : 0) +
      (status.includes('ClearingRequested') && disputed.includes('false')
        ? countsData[r].numberOfClearingRequested
        : 0) +
      (status.includes('ClearingRequested') && disputed.includes('true')
        ? countsData[r].numberOfChallengedClearing
        : 0)

    return getCount(registryName as string)
  }, [
    hasComplexFilters,
    status,
    disputed,
    countsData,
    countsLoading,
    registryName,
  ])

  // Show the loader while a filter change is being fetched (not on first mount). Every filter
  // change already returns to page 1 in the same update.
  const filterKey = useMemo(
    () =>
      [
        filters.status.slice().sort().join(','),
        filters.disputed.slice().sort().join(','),
        String(filters.hasEverBeenDisputed),
        searchText,
        [...chainFilters].sort().join(','),
        filters.orderDirection,
        filters.dateRange,
        filters.customDateFrom,
        filters.customDateTo,
      ].join('|'),
    [
      filters.status,
      filters.disputed,
      filters.hasEverBeenDisputed,
      searchText,
      filters.orderDirection,
      chainFilters,
      filters.dateRange,
      filters.customDateFrom,
      filters.customDateTo,
    ],
  )

  const prevFilterKeyRef = useRef<string | null>(null)
  const hasFetchingStartedRef = useRef(false)

  useEffect(() => {
    // Skip first render to preserve page number
    if (prevFilterKeyRef.current === null) {
      prevFilterKeyRef.current = filterKey
      return
    }

    if (prevFilterKeyRef.current !== filterKey) {
      prevFilterKeyRef.current = filterKey
      setIsFilterChanging(true)
      hasFetchingStartedRef.current = false
    }
  }, [filterKey])

  // Nothing is fetched while a group is empty, so there is nothing to wait for.
  useEffect(() => {
    if (emptyGroups.length > 0 && isFilterChanging) {
      setIsFilterChanging(false)
      hasFetchingStartedRef.current = false
    }
  }, [emptyGroups.length, isFilterChanging])

  // Track when fetching starts
  useEffect(() => {
    if (searchFetching && isFilterChanging && !hasFetchingStartedRef.current) {
      hasFetchingStartedRef.current = true
    }
  }, [searchFetching, isFilterChanging])

  // Clear filter changing state ONLY after fetching has started AND completed
  useEffect(() => {
    if (!searchFetching && isFilterChanging && hasFetchingStartedRef.current) {
      setIsFilterChanging(false)
      hasFetchingStartedRef.current = false
    }
  }, [searchFetching, isFilterChanging])

  // Precise counts for simple filters; the query's own count for complex ones. That count stops at
  // COUNT_LIMIT matches, and the counts can fail to load: then the number of pages is only a lower
  // bound, and the next page stays reachable for as long as the indexer returns more rows.
  const pagination = useMemo((): {
    numPages: number
    moreBeyondLast: boolean
  } | null => {
    const page = filters.page
    const atLeast = (knownPages: number) => {
      if (!searchResult) return null
      const numPages = Math.max(
        knownPages,
        page + (searchResult.hasMore ? 1 : 0),
      )
      return {
        numPages,
        moreBeyondLast: searchResult.hasMore || page < numPages,
      }
    }
    if (currentItemCount !== null && currentItemCount !== undefined) {
      return {
        numPages: Math.ceil(currentItemCount / ITEMS_PER_PAGE),
        moreBeyondLast: false,
      }
    }
    if (hasComplexFilters) {
      if (!searchResult) return null
      if (searchResult.totalCount < COUNT_LIMIT) {
        return {
          numPages: Math.ceil(searchResult.totalCount / ITEMS_PER_PAGE),
          moreBeyondLast: false,
        }
      }
      return atLeast(Math.ceil(COUNT_LIMIT / ITEMS_PER_PAGE))
    }
    return countsFailed ? atLeast(page) : null
  }, [
    currentItemCount,
    hasComplexFilters,
    searchResult,
    countsFailed,
    filters.page,
  ])

  const activeFilterCount = getActiveFilterCount(filters, chainFilters)
  const openFilters = () => setIsFilterModalOpen(true)
  const goToPage = (newPage: number) => {
    filters.setPage(newPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const currentRegistryAddress = registryName
    ? registryMap[registryName]
    : undefined

  // Prefetch the latest policy-update timestamp so the "(updated X ago)" badge
  // is warm in cache by the time the user clicks "Submit item".
  usePolicyHistory(currentRegistryAddress, 'latest')

  const renderList = () => {
    if (emptyGroups.length > 0) {
      return (
        <ListMessage
          title={`Select at least one ${joinGroups(emptyGroups)}.`}
          actions={[
            { label: 'Open filters', onClick: openFilters },
            { label: 'Reset filters', onClick: filters.resetFilters },
          ]}
        />
      )
    }
    if (searchFailed && !searchData) {
      return (
        <Panel as="div">
          <ErrorState
            title="The list did not load."
            onRetry={() => refetchSearch()}
            retrying={searchFetching}
          />
        </Panel>
      )
    }
    if (searchLoading || isFilterChanging || !searchData) {
      return (
        <div role="status">
          <span className="visually-hidden">Loading entries</span>
          <ItemsList list={list} items={undefined} viewMode={viewMode} />
        </div>
      )
    }
    if (searchData.length > 0) {
      return (
        <ItemsList
          list={list}
          items={searchData.slice(0, ITEMS_PER_PAGE)}
          viewMode={viewMode}
        />
      )
    }
    if (filters.page > 1) {
      return (
        <ListMessage
          title={`Page ${filters.page} is past the end of this list.`}
          line={
            pagination && pagination.numPages > 0
              ? `The last page is ${pagination.numPages}.`
              : undefined
          }
          actions={[{ label: 'Go to page 1', onClick: () => goToPage(1) }]}
        />
      )
    }
    if (searchText) {
      return (
        <ListMessage
          title={`Nothing matches "${searchText}"${activeFilterCount > 0 ? ' with the current filters' : ''}.`}
          actions={[
            { label: 'Clear search', onClick: () => filters.setText('') },
            ...(activeFilterCount > 0
              ? [{ label: 'Reset filters', onClick: filters.resetFilters }]
              : []),
          ]}
        />
      )
    }
    if (activeFilterCount > 0) {
      return (
        <ListMessage
          title="Nothing matches the current filters."
          actions={[{ label: 'Reset filters', onClick: filters.resetFilters }]}
        />
      )
    }
    const view = getListView(filters)
    return (
      <ListMessage
        title={
          view === 'open'
            ? 'No request is open right now.'
            : view === 'court'
              ? 'No case is in court right now.'
              : 'Nothing to show here.'
        }
        actions={
          view && view !== 'current'
            ? [
                {
                  label: `See all ${registryNouns[registryName] ?? 'entries'}`,
                  onClick: () => filters.setView(LIST_VIEWS.current),
                },
              ]
            : []
        }
      />
    )
  }

  const counts = countsData?.[list]
  // The counts are of the whole list: beside a search or a filter they would contradict the rows.
  const count = (value: number | undefined) =>
    hasComplexFilters ? undefined : value
  const tabs: TabItem<ListView>[] = [
    {
      key: 'current',
      label: 'All',
      count: count(
        counts &&
          counts.numberOfRegistered + openCount(counts) + courtCount(counts),
      ),
    },
    {
      key: 'open',
      label: 'Open requests',
      count: count(counts && openCount(counts)),
    },
    {
      key: 'court',
      label: 'In court',
      count: count(counts && courtCount(counts)),
    },
    {
      key: 'registered',
      label: 'Registered',
      count: count(counts?.numberOfRegistered),
    },
    {
      key: 'off',
      label: 'Removed or rejected',
      count: count(counts?.numberOfAbsent),
    },
  ]

  const found =
    hasComplexFilters &&
    searchResult &&
    !isFilterChanging &&
    emptyGroups.length === 0 &&
    searchResult.totalCount > 0
      ? `${formatNumber(searchResult.totalCount)}${searchResult.totalCount >= COUNT_LIMIT ? '+' : ''} ${
          searchResult.totalCount === 1 ? 'match' : 'matches'
        }`
      : undefined

  const showPagination =
    emptyGroups.length === 0 &&
    !!pagination &&
    (pagination.numPages > 1 || pagination.moreBeyondLast)

  if (isAttachmentOpen)
    return (
      <Body>
        <ScrollTop />
        <EvidenceAttachmentDisplay />
      </Body>
    )

  return (
    <Body>
      <ScrollTop />
      <ListHeader
        registryName={registryName}
        onOpenParameters={() => setIsParamsModalOpen(true)}
        onOpenExport={() => setIsExportModalOpen(true)}
      />
      <Tabs
        label="Show"
        items={tabs}
        value={getListView(filters)}
        onChange={(key) => filters.setView(LIST_VIEWS[key])}
      />
      <Controls>
        <Search
          text={filters.text}
          setText={filters.setText}
          label={registryLabel ? `Search ${registryLabel}` : 'Search this list'}
        />
        <FilterButton onClick={openFilters} activeCount={activeFilterCount} />
        <OrderButton
          type="button"
          variant="secondary"
          onClick={() =>
            filters.setOrderDirection(
              filters.orderDirection === 'asc' ? 'desc' : 'asc',
            )
          }
          aria-label={`${filters.orderDirection === 'asc' ? 'Oldest' : 'Newest'} first. Change the order.`}
        >
          <span>
            {filters.orderDirection === 'asc' ? 'Oldest' : 'Newest'}
            <Wide> first</Wide>
          </span>
          <SortIcon aria-hidden="true" />
        </OrderButton>
        <ViewSwitcher viewMode={viewMode} onViewModeChange={setViewMode} />
      </Controls>
      {hasComplexFilters || !getListView(filters) ? (
        <Applied>
          <Found role="status">{found}</Found>
          <AppliedFilters filters={filters} />
        </Applied>
      ) : null}
      {renderList()}
      {showPagination && pagination && (
        <StyledPagination
          currentPage={filters.page}
          numPages={pagination.numPages}
          moreBeyondLast={pagination.moreBeyondLast}
          callback={goToPage}
        />
      )}
      <FilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        chainFilters={chainFilters}
        onChainFiltersChange={filters.setChainFilters}
        scope="registry"
      />
      {isExportModalOpen && currentRegistryAddress && (
        <ExportModal
          registryAddress={currentRegistryAddress}
          onClose={() => setIsExportModalOpen(false)}
        />
      )}
      {isParamsModalOpen && (
        <ParametersModal
          registryName={registryName}
          onClose={() => setIsParamsModalOpen(false)}
        />
      )}
    </Body>
  )
}

export default Registry
