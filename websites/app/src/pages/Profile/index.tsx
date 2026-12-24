import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  useId,
} from 'react'
import styled from 'styled-components'
import { lamp } from 'styles/light'
import {
  Link,
  useNavigate,
  useLocation,
  useSearchParams,
} from 'react-router-dom'
import { useAccount, useEnsAddress } from 'wagmi'
import { isAddress } from 'viem'
import { normalize } from 'viem/ens'
import { useSubmitterStats } from 'hooks/useSubmitterStats'
import { useDisputeStats } from 'hooks/useDisputeStats'
import { useCurateRewards } from 'hooks/useCurateRewards'
import { useDocumentTitle } from 'hooks/useDocumentTitle'
import { commify } from 'utils/commify'
import { formatValue } from 'utils/formatValue'
import { shortenAddress } from 'utils/shortenAddress'
import ConnectWallet from 'components/ConnectWallet'
import ErrorState from 'components/ErrorState'
import { StyledButton } from 'components/Button'
import {
  AddressOrName,
  IdenticonOrAvatar,
} from 'components/ConnectWallet/AccountDisplay'
import { Mono } from 'components/Entry'
import { Page, PageLead, PageTitle, Placeholder } from 'components/Page'
import SubmissionsTab from './SubmissionsTab'
import Disputes, { DisputeListReport } from './Disputes'
import { ListCount, ListReport } from './ListStates'
import FilterButton from 'components/FilterButton'
import FilterModal from 'components/FilterModal'
import { SearchBar as ProfileSearchBar } from 'pages/Registries/Search'
import Copyable from 'components/Copyable'
import { getAddressExplorerUrl, GNOSIS_CHAIN_ID } from 'utils/chains'
import { useProfileFilters } from 'context/FilterContext'
import {
  countProfileFilters,
  PENDING_STATUSES,
  RESOLVED_STATUSES,
} from 'utils/profileFilters'
import ScrollTop from 'components/ScrollTop'
import { AttentionPanel } from 'components/Attention'

const Head = styled.header`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 24px 48px;
  margin-bottom: 36px;

  @media (max-width: 700px) {
    margin-bottom: 28px;
  }
`

const Who = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;

  canvas,
  img {
    flex: none;
    border-radius: 50%;
  }

  [data-facts] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 12px;
    margin: 4px 0 0;
    overflow-wrap: anywhere;
    color: var(--muted);
    font-size: 14px;
    line-height: 22px;
  }
`

const Title = styled(PageTitle)`
  font-size: 30px;
  line-height: 36px;

  label {
    color: inherit;
    font: inherit !important;
  }

  @media (max-width: 700px) {
    font-size: 24px;
    line-height: 30px;
  }
`

const Figures = styled.dl`
  display: flex;
  flex-wrap: wrap;
  gap: 20px 44px;
  margin: 0;

  dt {
    color: var(--muted);
    font-size: 13.5px;
    line-height: 20px;
  }

  dd {
    margin: 2px 0 0;
    font-size: 24px;
    line-height: 30px;
    font-weight: 500;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  }

  small {
    display: block;
    color: var(--faint);
    font-size: 13px;
    line-height: 19px;
    font-weight: 400;
    letter-spacing: 0;
  }

  @media (max-width: 700px) {
    width: 100%;
    justify-content: space-between;
    gap: 16px 20px;

    small span {
      display: none;
    }

    dd {
      font-size: 21px;
      line-height: 27px;
    }
  }
`

const CountsError = styled.p`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  margin: 0 0 20px;
  color: var(--muted);
  font-size: 14px;
`

const TextButton = styled.button`
  min-height: 24px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--accent);
  font: inherit;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  &:disabled {
    color: var(--muted);
    cursor: default;
  }
`

const Strip = styled.div`
  display: flex;
  gap: 24px;
  overflow-x: auto;
  scrollbar-width: none;
  border-bottom: 1px solid var(--line);

  &::-webkit-scrollbar {
    display: none;
  }
`

const TabButton = styled.button`
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: baseline;
  gap: 7px;
  min-height: 44px;
  padding: 11px 0 9px;
  border: none;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: 15px;
  line-height: 22px;
  white-space: nowrap;
  cursor: pointer;
  transition:
    color 0.18s var(--ease),
    border-color 0.18s var(--ease);

  small {
    color: var(--faint);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }

  &:hover {
    color: var(--text);
  }

  &[aria-selected='true'] {
    color: var(--text);
  }

  &[aria-selected='true']::after {
    content: '';
    position: absolute;
    right: 0;
    bottom: -1px;
    left: 0;
    height: 2px;
    border-radius: 2px;
    ${lamp}
  }

  &:focus-visible {
    outline-offset: -2px;
  }
`

const Controls = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin: 16px 0;

  @media (max-width: 700px) {
    flex-wrap: nowrap;

    > :first-child {
      flex: 1;
      min-width: 0;
    }
  }
`

/* The record in court, in one line over the cases. */
const Record = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 24px;
  margin: 4px 0 14px;
  color: var(--muted);
  font-size: 14px;
  line-height: 21px;

  p {
    margin: 0;
  }

  b {
    color: var(--text);
    font-weight: 500;
  }
`

const Halves = styled.div`
  display: flex;
  gap: 20px;

  button {
    min-height: 32px;
    padding: 5px 0;
    border: none;
    background: none;
    color: var(--muted);
    font: inherit;
    cursor: pointer;
  }

  small {
    color: var(--faint);
    font-size: 13px;
  }

  button:hover,
  button[aria-selected='true'] {
    color: var(--text);
  }

  button[aria-selected='true'] {
    text-decoration: underline;
    text-decoration-color: var(--accent);
    text-decoration-thickness: 2px;
    text-underline-offset: 7px;
  }

  small {
    display: inline-block;
    margin-left: 6px;
  }
`

// The attention panel sits between the header and the lists.
const AttentionSlot = styled.div`
  margin-bottom: 36px;
`

const Lookup = styled.form`
  display: flex;
  gap: 8px;
  max-width: 560px;
  margin: 24px 0 0;

  input {
    flex: 1;
    min-width: 0;
    min-height: 46px;
    padding: 10px 16px;
    border: 1px solid var(--line-strong);
    border-radius: 23px;
    background: var(--surface);
    color: var(--text);
    font: inherit;
    font-size: 16px;
  }

  input::placeholder {
    color: var(--faint);
    opacity: 1;
  }

  button {
    min-height: 46px;
  }
`

const Own = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 16px;
  margin-top: 28px;
  color: var(--muted);
  font-size: 15px;
`

const Problem = styled.div`
  max-width: 62ch;
  margin-top: 10px;
  color: var(--muted);
  font-size: 15px;
  line-height: 23px;

  p {
    margin: 0 0 6px;
    overflow-wrap: anywhere;
  }
`

const PATHS = ['pending', 'resolved', 'disputes'] as const
const TAB_STATUSES: Array<string[] | undefined> = [
  PENDING_STATUSES,
  RESOLVED_STATUSES,
  undefined,
]

const UnknownValue = styled.span`
  color: var(--faint);
`

/** A count that did not load: a grey dash, never a zero. */
const Unknown: React.FC = () => (
  <UnknownValue title="Did not load">
    <span aria-hidden="true">—</span>
    <span className="visually-hidden">did not load</span>
  </UnknownValue>
)

/** "63", or "3/63" when the filters or the search leave fewer rows than the address has. */
const ShownOfTotal: React.FC<{ count: ListCount }> = ({ count }) =>
  count.shown === count.total ? (
    <>{commify(count.total)}</>
  ) : (
    <>
      {commify(count.shown)}
      <span aria-hidden="true">/</span>
      <span className="visually-hidden"> of </span>
      {commify(count.total)}
    </>
  )

type CountState = 'loading' | 'failed' | 'ready'

/** Loading while a read without data is running, failed once it gave up, ready with data. */
const countState = (query: {
  data?: unknown
  isError: boolean
  isFetching: boolean
}): CountState =>
  query.data !== undefined
    ? 'ready'
    : query.isError && !query.isFetching
      ? 'failed'
      : 'loading'

/** Moves between the tabs of a tablist with the arrow keys, Home and End (WAI-ARIA tabs pattern). */
const nextTabIndex = (
  key: string,
  index: number,
  count: number,
): number | null => {
  if (key === 'ArrowRight') return (index + 1) % count
  if (key === 'ArrowLeft') return (index - 1 + count) % count
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return null
}

const Profile: React.FC = () => {
  const { isConnected, address: connectedAddress } = useAccount()
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useProfileFilters()
  const navigate = useNavigate()
  const location = useLocation()

  // ?address= must be a wallet address. An ENS name is looked up and replaced by its address;
  // anything else gets a message instead of the profile.
  const addressParam = searchParams.get('address')?.trim() || null
  const paramIsAddress =
    !!addressParam && isAddress(addressParam, { strict: false })
  const invalidParam = addressParam && !paramIsAddress ? addressParam : null
  const userAddress = paramIsAddress ? addressParam : null
  const address = invalidParam
    ? ''
    : (userAddress || connectedAddress || '').toLowerCase()
  const isOwnProfile =
    isConnected &&
    !!connectedAddress &&
    !!address &&
    address === connectedAddress.toLowerCase()

  const ensName = useMemo(() => {
    if (!invalidParam || !invalidParam.includes('.')) return undefined
    try {
      return normalize(invalidParam)
    } catch {
      return undefined
    }
  }, [invalidParam])
  const ens = useEnsAddress({
    name: ensName,
    chainId: 1,
    query: { enabled: !!ensName },
  })
  const ensAddress = ens.data
  useEffect(() => {
    if (!ensName || !ensAddress) return
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('address', ensAddress.toLowerCase())
        return next
      },
      { replace: true },
    )
  }, [ensName, ensAddress, setSearchParams])

  const submitterStatsQuery = useSubmitterStats(address)
  const disputeStatsQuery = useDisputeStats(address)
  const rewardsQuery = useCurateRewards(address)
  const stats = submitterStatsQuery.data?.submitter
  const disputeStats = disputeStatsQuery.data?.disputeStats
  const rewardsData = rewardsQuery.data
  const statsState = countState(submitterStatsQuery)
  const disputeState = countState(disputeStatsQuery)
  const rewardsState = countState(rewardsQuery)

  const retryFailedCounts = () => {
    if (submitterStatsQuery.isError) submitterStatsQuery.refetch()
    if (disputeStatsQuery.isError) disputeStatsQuery.refetch()
    if (rewardsQuery.isError) rewardsQuery.refetch()
  }

  useDocumentTitle(
    userAddress
      ? `Profile ${shortenAddress(userAddress).replace('...', '…')}`
      : 'Profile',
  )

  // The page and the disputes sub-tab live in the address bar with the address and the tab, so a
  // page number never follows you to another profile or tab, and Back from an item returns to it.
  const pageParam = Number(searchParams.get('page'))
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1
  const showResolvedDisputes = searchParams.get('disputes') === 'resolved'
  const updateParams = useCallback(
    (changes: Record<string, string | null>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          Object.entries(changes).forEach(([key, value]) => {
            if (value === null) next.delete(key)
            else next.set(key, value)
          })
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )
  const setPage = useCallback(
    (newPage: number) =>
      updateParams({ page: newPage > 1 ? String(newPage) : null }),
    [updateParams],
  )
  const setShowResolvedDisputes = (resolved: boolean) =>
    updateParams({ disputes: resolved ? 'resolved' : null, page: null })

  // Filter modal state
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false)

  // Counts reported by the tab on screen once its list is read
  const [pendingReport, setPendingReport] = useState<ListReport>(null)
  const [resolvedReport, setResolvedReport] = useState<ListReport>(null)
  const [disputesReport, setDisputesReport] = useState<DisputeListReport>(null)

  // Auto-add connected address to URL when user connects wallet
  useEffect(() => {
    if (isConnected && connectedAddress && !addressParam) {
      const newParams = new URLSearchParams()
      newParams.set('address', connectedAddress.toLowerCase())
      setSearchParams(newParams, { replace: true })
    }
  }, [isConnected, connectedAddress, addressParam, setSearchParams])

  // Back to page 1 when a filter or the search changes
  const filterKey = [
    filters.status.slice().sort().join(','),
    filters.disputed.slice().sort().join(','),
    String(filters.hasEverBeenDisputed),
    filters.text,
    filters.chainFilters.slice().sort().join(','),
    filters.orderDirection,
    filters.dateRange,
    filters.customDateFrom,
    filters.customDateTo,
  ].join('|')
  const prevFilterKeyRef = useRef(filterKey)
  useEffect(() => {
    if (prevFilterKeyRef.current === filterKey) return
    prevFilterKeyRef.current = filterKey
    if (page !== 1) setPage(1)
  }, [filterKey, page, setPage])

  const addressExplorerLink = useMemo(() => {
    if (!userAddress) return null
    return getAddressExplorerUrl(GNOSIS_CHAIN_ID, userAddress)
  }, [userAddress])
  const currentPathSegment = location.pathname.split('/').at(-1) || ''
  const currentTab = Math.max(
    0,
    PATHS.indexOf(currentPathSegment as (typeof PATHS)[number]),
  )

  const tabCount = (
    report: ListReport,
    total: number | undefined,
    state: CountState,
    width: number,
  ) => {
    if (report && report !== 'failed') return <ShownOfTotal count={report} />
    if (state === 'loading')
      return <Placeholder $width={`${width}px`} $height={13} />
    if (state === 'failed' || total === undefined) return <Unknown />
    return commify(total)
  }
  const disputesTotal: ListReport =
    disputesReport && disputesReport !== 'failed'
      ? {
          shown: disputesReport.active.shown + disputesReport.resolved.shown,
          total: disputesReport.active.total + disputesReport.resolved.total,
        }
      : null
  const activeDisputes = disputeStats?.activeDisputes
  const resolvedDisputes = disputeStats?.resolvedDisputes
  const statsDisputesTotal =
    activeDisputes !== undefined && resolvedDisputes !== undefined
      ? activeDisputes + resolvedDisputes
      : undefined

  const tabs = [
    {
      key: 'pending',
      label: 'Pending',
      count: (width: number) =>
        tabCount(
          pendingReport,
          stats?.pendingSubmissions.count,
          statsState,
          width,
        ),
    },
    {
      key: 'resolved',
      label: 'Decided',
      count: (width: number) =>
        tabCount(
          resolvedReport,
          stats?.resolvedSubmissions.count,
          statsState,
          width,
        ),
    },
    {
      key: 'disputes',
      label: 'Disputes',
      count: (width: number) =>
        tabCount(disputesTotal, statsDisputesTotal, disputeState, width),
    },
  ]

  const switchTab = (n: number) => {
    if (n === currentTab) return
    const params = new URLSearchParams()
    if (userAddress) params.set('address', userAddress)
    navigate(
      `/profile/${PATHS[n]}${params.toString() ? `?${params.toString()}` : ''}`,
    )
  }

  const idPrefix = useId().replace(/:/g, '')
  const tabId = (index: number) => `${idPrefix}-tab-${PATHS[index]}`
  const panelId = `${idPrefix}-panel`
  const subTabId = (resolved: boolean) =>
    `${idPrefix}-disputes-${resolved ? 'resolved' : 'active'}`
  const subPanelId = `${idPrefix}-disputes-panel`
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const subTabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const next = nextTabIndex(event.key, index, tabs.length)
    if (next === null) return
    event.preventDefault()
    switchTab(next)
    tabRefs.current[next]?.focus()
  }

  const handleSubTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const next = nextTabIndex(event.key, index, 2)
    if (next === null) return
    event.preventDefault()
    setShowResolvedDisputes(next === 1)
    subTabRefs.current[next]?.focus()
  }

  const shouldShowConnectWallet = !isConnected && !addressParam

  const renderStat = (state: CountState, value: React.ReactNode, width = 30) =>
    state === 'loading' ? (
      <Placeholder $width={`${width}px`} $height={20} />
    ) : state === 'failed' ? (
      <Unknown />
    ) : (
      value
    )

  const record = (role: string, wins: number, losses: number) =>
    wins + losses > 0 ? (
      <>
        {' · '}
        {role} <b>{wins}</b> won, {losses} lost
      </>
    ) : null

  const [lookup, setLookup] = useState('')
  const lookUp = (event: React.FormEvent) => {
    event.preventDefault()
    const value = lookup.trim()
    if (value) navigate(`/profile/pending?address=${encodeURIComponent(value)}`)
  }
  const lookupForm = (
    <Lookup onSubmit={lookUp} role="search">
      <input
        aria-label="Address or ENS name"
        placeholder="0x… or name.eth"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={lookup}
        onChange={(event) => setLookup(event.target.value)}
      />
      <StyledButton type="submit" disabled={!lookup.trim()}>
        Open
      </StyledButton>
    </Lookup>
  )

  const activeReport = [pendingReport, resolvedReport, disputesReport][
    currentTab
  ]
  const someCountFailed =
    statsState === 'failed' ||
    disputeState === 'failed' ||
    rewardsState === 'failed'
  const retryingCounts =
    submitterStatsQuery.isFetching ||
    disputeStatsQuery.isFetching ||
    rewardsQuery.isFetching

  const renderInvalidAddress = (value: string) => {
    const shown = value.length > 64 ? `${value.slice(0, 64)}…` : value
    let body: React.ReactNode
    if (ensName && (ensAddress || (ens.isFetching && !ens.isError))) {
      body = <p role="status">Looking up “{shown}”…</p>
    } else if (ensName && ens.isError) {
      body = (
        <ErrorState
          compact
          title={`“${shown}” could not be looked up.`}
          message="The ENS lookup did not answer. Check your connection and try again."
          onRetry={() => ens.refetch()}
          retrying={ens.isFetching}
        />
      )
    } else if (ensName) {
      body = <p>No wallet address is set for the ENS name “{shown}”.</p>
    } else {
      body = (
        <>
          <p>“{shown}” is not a wallet address.</p>
          <p>
            Wallet addresses start with 0x and are 42 characters long. ENS names
            such as name.eth work too.
          </p>
        </>
      )
    }
    return (
      <>
        <Title>No such profile</Title>
        <Problem>{body}</Problem>
        {lookupForm}
        {isConnected && connectedAddress ? (
          <Own>
            <Link
              to={`/profile/pending?address=${connectedAddress.toLowerCase()}`}
            >
              Go to your profile
            </Link>
          </Own>
        ) : null}
      </>
    )
  }

  return (
    <Page>
      <ScrollTop />
      {invalidParam ? (
        renderInvalidAddress(invalidParam)
      ) : !shouldShowConnectWallet ? (
        <>
          <Head>
            <Who>
              {address ? (
                <IdenticonOrAvatar
                  size="56"
                  address={address as `0x${string}`}
                />
              ) : null}
              <div>
                <Title title={address}>
                  {address ? (
                    <AddressOrName
                      address={address as `0x${string}`}
                      smallDisplay
                    />
                  ) : (
                    'Profile'
                  )}
                </Title>
                <div data-facts>
                  {isOwnProfile ? <span>This is you</span> : null}
                  {address ? (
                    <Copyable copyableContent={address} info="Copy address">
                      <Mono>{address}</Mono>
                    </Copyable>
                  ) : null}
                  {addressExplorerLink ? (
                    <a
                      href={addressExplorerLink}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Gnosisscan
                    </a>
                  ) : null}
                </div>
              </div>
            </Who>
            <Figures>
              <div>
                <dt>Submissions</dt>
                <dd>
                  {renderStat(
                    statsState,
                    stats ? (
                      `${commify(stats.totalSubmissions.count)}${stats.totalSubmissions.capped ? '+' : ''}`
                    ) : (
                      <Unknown />
                    ),
                    48,
                  )}
                </dd>
              </div>
              <div title="Each challenge this address won earned it the deposit of the submitter or remover it challenged. Appeal fee rewards are not included.">
                <dt>Challenges won</dt>
                <dd>
                  {renderStat(
                    disputeState,
                    commify(disputeStats?.winsAsChallenger ?? 0),
                    40,
                  )}
                  {disputeStats && disputeStats.bountiesWonWei > 0n ? (
                    <small>
                      ≈ {formatValue(disputeStats.bountiesWonWei, 0)} xDAI
                      <span> in bounties</span>
                    </small>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt>Rewards</dt>
                <dd>
                  {renderStat(
                    rewardsState,
                    rewardsData
                      ? `${formatValue(rewardsData.totalWei, 0)} ${rewardsData.tokenSymbol}`
                      : null,
                    96,
                  )}
                  {rewardsData && rewardsData.rewardedMonths > 0 ? (
                    <small>
                      in {rewardsData.rewardedMonths}{' '}
                      {rewardsData.rewardedMonths === 1 ? 'month' : 'months'}
                    </small>
                  ) : null}
                </dd>
              </div>
            </Figures>
          </Head>
          {someCountFailed && activeReport !== 'failed' ? (
            <CountsError role="alert">
              Some counts did not load.
              <TextButton
                type="button"
                onClick={retryFailedCounts}
                disabled={retryingCounts}
              >
                {retryingCounts ? 'Trying again…' : 'Try again'}
              </TextButton>
            </CountsError>
          ) : null}
          {isOwnProfile && userAddress ? (
            <AttentionSlot>
              <AttentionPanel address={userAddress} />
            </AttentionSlot>
          ) : null}
          <Strip role="tablist" aria-label="What this address did">
            {tabs.map((tab, i) => (
              <TabButton
                key={tab.key}
                ref={(element) => {
                  tabRefs.current[i] = element
                }}
                type="button"
                role="tab"
                id={tabId(i)}
                aria-selected={i === currentTab}
                aria-controls={panelId}
                tabIndex={i === currentTab ? 0 : -1}
                onClick={() => switchTab(i)}
                onKeyDown={(event) => handleTabKeyDown(event, i)}
              >
                {tab.label} <small>{tab.count(24)}</small>
              </TabButton>
            ))}
          </Strip>
          <Controls>
            <ProfileSearchBar
              text={filters.text}
              setText={filters.setText}
              label="Search this profile"
            />
            <FilterButton
              onClick={() => setIsFilterModalOpen(true)}
              activeCount={countProfileFilters(
                filters,
                TAB_STATUSES[currentTab],
              )}
            />
          </Controls>
          <div role="tabpanel" id={panelId} aria-labelledby={tabId(currentTab)}>
            {currentTab === 0 && (
              <SubmissionsTab
                key="pending"
                kind="pending"
                address={address}
                isOwnProfile={isOwnProfile}
                page={page}
                onPageChange={setPage}
                onReport={setPendingReport}
                onRetryCounts={retryFailedCounts}
              />
            )}
            {currentTab === 1 && (
              <SubmissionsTab
                key="resolved"
                kind="resolved"
                address={address}
                isOwnProfile={isOwnProfile}
                page={page}
                onPageChange={setPage}
                onReport={setResolvedReport}
                onRetryCounts={retryFailedCounts}
              />
            )}
            {currentTab === 2 && (
              <>
                <Record>
                  <p>
                    {disputeState === 'loading' ? (
                      <Placeholder $width="260px" />
                    ) : disputeStats &&
                      disputeStats.totalWins + disputeStats.totalLosses > 0 ? (
                      <>
                        Won <b>{commify(disputeStats.totalWins)}</b> of{' '}
                        {commify(
                          disputeStats.totalWins + disputeStats.totalLosses,
                        )}
                        {record(
                          'as submitter',
                          disputeStats.winsAsSubmitter,
                          disputeStats.lossesAsSubmitter,
                        )}
                        {record(
                          'as remover',
                          disputeStats.winsAsRemover,
                          disputeStats.lossesAsRemover,
                        )}
                        {record(
                          'as challenger',
                          disputeStats.winsAsChallenger,
                          disputeStats.lossesAsChallenger,
                        )}
                      </>
                    ) : null}
                  </p>
                  <Halves role="tablist" aria-label="Which cases">
                    {[false, true].map((resolved, i) => {
                      const report =
                        disputesReport && disputesReport !== 'failed'
                          ? disputesReport[resolved ? 'resolved' : 'active']
                          : null
                      const fallback = resolved
                        ? resolvedDisputes
                        : activeDisputes
                      const selected = showResolvedDisputes === resolved
                      return (
                        <button
                          key={resolved ? 'resolved' : 'active'}
                          ref={(element) => {
                            subTabRefs.current[i] = element
                          }}
                          type="button"
                          role="tab"
                          id={subTabId(resolved)}
                          aria-selected={selected}
                          aria-controls={subPanelId}
                          tabIndex={selected ? 0 : -1}
                          onClick={() => {
                            if (!selected) setShowResolvedDisputes(resolved)
                          }}
                          onKeyDown={(event) => handleSubTabKeyDown(event, i)}
                        >
                          {resolved ? 'Decided' : 'Open'}
                          <small>
                            {tabCount(report, fallback, disputeState, 20)}
                          </small>
                        </button>
                      )
                    })}
                  </Halves>
                </Record>
                <div
                  role="tabpanel"
                  id={subPanelId}
                  aria-labelledby={subTabId(showResolvedDisputes)}
                >
                  <Disputes
                    address={address}
                    isOwnProfile={isOwnProfile}
                    showResolved={showResolvedDisputes}
                    page={page}
                    onPageChange={setPage}
                    onReport={setDisputesReport}
                    onRetryCounts={retryFailedCounts}
                  />
                </div>
              </>
            )}
          </div>
        </>
      ) : (
        <>
          <PageTitle>Profile</PageTitle>
          <PageLead>
            What an address submitted, challenged and earned on Scout. Open
            anybody’s, or connect to see yours.
          </PageLead>
          {lookupForm}
          <Own>
            <ConnectWallet />
          </Own>
        </>
      )}

      <FilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        chainFilters={filters.chainFilters}
        onChainFiltersChange={filters.setChainFilters}
        scope="profile"
        hideStatusFilters={currentTab === 2}
      />
    </Page>
  )
}

export default Profile
