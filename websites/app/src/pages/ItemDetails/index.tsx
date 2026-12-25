import React, { useMemo, useRef, useState } from 'react'
import styled from 'styled-components'
import {
  useParams,
  useNavigate,
  useSearchParams,
  useLocation,
} from 'react-router-dom'
import { useAccount } from 'wagmi'
import { useAppKit } from '@reown/appkit/react'
import { useItemDetailsQuery } from 'hooks/queries'
import ConfirmationBox from 'components/ConfirmationBox'
import { useClockAt } from 'hooks/countdown'
import { useDocumentTitle } from 'hooks/useDocumentTitle'
import { Page, Panel } from 'components/Page'
import ScrollTop from 'components/ScrollTop'
import BackLink from 'components/BackLink'
import EvidenceAttachmentDisplay from 'components/AttachmentDisplay'
import useAppealCost from 'hooks/useAppealCost'
import useRegistryParameters from 'hooks/useRegistryParameters'
import { itemToStatusCode, STATUS_CODE } from 'utils/itemStatus'
import { formatXdai } from 'utils/formatXdai'
import {
  GraphItem,
  registryMap,
  revRegistryMap,
  registryDisplayNames,
} from 'utils/items'
import { getAppealInfo, isRemovalRequest } from 'utils/itemDetails'
import ActionPanel from './components/ActionPanel'
import EntryHead from './components/EntryHead'
import ItemTimeline from './components/ItemTimeline'
import LoadingEntry from './components/LoadingEntry'
import ItemDetailsContent from './components/ItemDetailsContent'
import ItemUnavailable from './components/ItemUnavailable'
import WithdrawRewards from './components/WithdrawRewards'
import { errorToast, infoToast } from 'utils/wrapWithToast'
import { isUserRejection, parseWagmiError } from 'utils/parseWagmiError'
import { useCurateInteractions } from 'hooks/contracts/useCurateInteractions'
import FollowButton from 'components/FollowButton'
import { HorseGround, WingedHorse } from 'components/WingedHorse'
import { NOTIFY_ENABLED } from 'consts/notify'
import { AttentionBanner } from 'components/Attention'
import { KLEROS_CDN_BASE } from 'consts/index'

/** An item ID is a 32-byte hash: 0x and 64 hex characters. */
const ITEM_ID_PATTERN = /^0x[0-9a-fA-F]{64}$/

/** The tab title keeps a long name (a Tag Query's description) short. */
const shortName = (name: string, max = 60) =>
  name.length > max ? `${name.slice(0, max - 1).trimEnd()}…` : name

const TopBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 38px;
  margin-bottom: 20px;
`

const AttentionSlot = styled.div`
  margin-bottom: 20px;

  &:empty {
    display: none;
  }
`

/* The entry on the left; what can be done about it, and what happened to it, on the right. */
const Columns = styled.div`
  display: grid;
  grid-template:
    'head side' auto
    'main side' 1fr / minmax(0, 1fr) 368px;
  gap: 24px 40px;
  align-items: start;

  @media (max-width: 960px) {
    grid-template:
      'head' auto
      'side' auto
      'main' auto
      'past' auto / minmax(0, 1fr);
    gap: 20px;
  }
`

/* Drawn where the main column ends; a phone has no room for it. */
const Horse = styled(WingedHorse)`
  right: 408px;

  @media (max-width: 960px) {
    display: none;
  }
`

const HeadCell = styled.div`
  grid-area: head;
  min-width: 0;
`

const MainCell = styled.div`
  grid-area: main;
  min-width: 0;
`

const SideCell = styled.aside`
  grid-area: side;
  display: grid;
  gap: 16px;
  min-width: 0;

  @media (max-width: 960px) {
    display: contents;
  }
`

const ActionCell = styled.div`
  display: grid;
  gap: 16px;
  min-width: 0;

  @media (max-width: 960px) {
    grid-area: side;
  }
`

const HistoryCell = styled(Panel)`
  padding: 18px 20px 20px;

  h2 {
    margin: 0 0 16px;
    font-size: 18px;
    line-height: 24px;
  }

  @media (max-width: 960px) {
    grid-area: past;
  }
`

const IpfsWarning = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 20px;
  border: 1px solid var(--open);
  border-radius: 12px;
  padding: 14px 16px;
  font-size: 14px;
  line-height: 20px;
  color: var(--text);
  word-break: break-word;
`

const IpfsActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;

  button,
  a {
    min-height: 24px;
    padding: 0;
    border: none;
    background: none;
    font: inherit;
    color: var(--accent);
    text-decoration: underline;
    text-underline-offset: 2px;
    cursor: pointer;
  }

  button:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
`

const ItemDetails: React.FC = () => {
  const { registryName: registryNameParam = '', itemID = '' } = useParams<{
    registryName: string
    itemID: string
  }>()
  const registryAddress = registryMap[registryNameParam] || registryNameParam
  // A raw registry address in the link still names its registry, and links back to its list.
  const registrySlug = registryMap[registryNameParam]
    ? registryNameParam
    : (revRegistryMap[registryNameParam.toLowerCase()] ?? registryNameParam)
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { isConnected } = useAccount()
  const { open: openWalletModal } = useAppKit()
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false)
  const [evidenceConfirmationType, setEvidenceConfirmationType] = useState('')

  const isValidItemId = ITEM_ID_PATTERN.test(itemID)

  // Reconstruct composite ID for GraphQL query (subgraph format: itemID@registryAddress).
  // The indexer stores both in lower case, so a link typed in mixed case still finds the item.
  const itemId =
    registryAddress && isValidItemId
      ? `${itemID}@${registryAddress}`.toLowerCase()
      : ''

  const isAttachmentOpen = useMemo(
    () => !!searchParams.get('attachment'),
    [searchParams],
  )

  const {
    data: detailsData,
    isError: detailsFailed,
    isFetching: detailsFetching,
    refetch: refetchDetails,
  } = useItemDetailsQuery({
    itemId: itemId,
    enabled: !!itemId,
  })

  const { executeRequest, isLoading: isExecuting } = useCurateInteractions()

  const registryName =
    registryDisplayNames[registrySlug] || registrySlug || 'Unknown'

  const displayName = useMemo(() => {
    if (!detailsData) return ''
    const name = detailsData.props?.find((prop) => prop.label === 'Name')?.value
    const symbol = detailsData.props?.find(
      (prop) => prop.label === 'Symbol',
    )?.value
    const domain = detailsData.props?.find(
      (prop) => prop.label === 'Domain name',
    )?.value
    const tag = detailsData.props?.find(
      (prop) => prop.label === 'Public Name Tag',
    )?.value
    const desc = detailsData.props?.find(
      (prop) => prop.label === 'Description',
    )?.value
    return name || symbol || domain || tag || desc || 'Item'
  }, [detailsData])

  useDocumentTitle(
    !isValidItemId || detailsData === null
      ? `Entry not found · ${registryName}`
      : detailsData
        ? `${shortName(displayName)} · ${registryName}`
        : detailsFailed
          ? `Entry did not load · ${registryName}`
          : undefined,
  )

  // Fetch registry parameters
  const {
    data: registryParameters,
    isError: registryParametersError,
    isFetching: registryParametersFetching,
    refetch: refetchRegistryParameters,
  } = useRegistryParameters(registryAddress)
  // Deposits and the challenge period are read from Gnosis; with no copy cached, a failed read is an error.
  const registryParametersFailed =
    registryParametersError && !registryParameters

  const challengePeriodDuration = useMemo(() => {
    return registryParameters
      ? Number(registryParameters.challengePeriodDuration)
      : null
  }, [registryParameters])

  const latestRequest = detailsData?.requests?.[0]
  const appeal = useMemo(() => getAppealInfo(detailsData), [detailsData])

  // The end of the challenge period of a pending, unchallenged request.
  const challengeDeadline =
    latestRequest &&
    challengePeriodDuration !== null &&
    !detailsData?.disputed &&
    (detailsData?.status === 'RegistrationRequested' ||
      detailsData?.status === 'ClearingRequested')
      ? Number(latestRequest.submissionTime) + challengePeriodDuration
      : null

  // The status changes at known moments (end of the challenge period, half and end of an appeal
  // period): re-evaluate it then, instead of keeping the state the page was loaded in.
  const now = useClockAt([
    challengeDeadline,
    appeal?.hasRuling ? appeal.half : null,
    appeal?.hasRuling ? appeal.end : null,
  ])

  const arbitrationCostData = useMemo(() => {
    return registryParameters?.arbitrationCost
  }, [registryParameters])

  const deposits = useMemo(() => {
    if (!registryParameters) return undefined
    return {
      submissionBaseDeposit: registryParameters.submissionBaseDeposit,
      removalBaseDeposit: registryParameters.removalBaseDeposit,
      submissionChallengeBaseDeposit:
        registryParameters.submissionChallengeBaseDeposit,
      removalChallengeBaseDeposit:
        registryParameters.removalChallengeBaseDeposit,
    }
  }, [registryParameters])

  const formattedDepositCost = useMemo(() => {
    if (!detailsData || !deposits || arbitrationCostData === undefined) {
      return undefined
    }
    let sum = 0n
    if (detailsData.status === 'Registered') {
      sum = arbitrationCostData + deposits.removalBaseDeposit
    } else if (detailsData.status === 'RegistrationRequested') {
      sum = arbitrationCostData + deposits.submissionChallengeBaseDeposit
    } else if (detailsData.status === 'ClearingRequested') {
      sum = arbitrationCostData + deposits.removalChallengeBaseDeposit
    }
    return formatXdai(sum)
  }, [detailsData, deposits, arbitrationCostData])

  // Fetch appeal cost for disputed items
  const {
    data: appealCost,
    isError: appealCostError,
    isFetching: appealCostFetching,
    refetch: refetchAppealCost,
  } = useAppealCost(
    detailsData?.requests?.[0]?.arbitrator,
    detailsData?.requests?.[0]?.disputeID,
    detailsData?.requests?.[0]?.arbitratorExtraData,
    detailsData?.requests?.[0]?.disputed,
    detailsData?.requests?.[0]?.resolved,
    detailsData?.requests?.[0]?.rounds?.length,
  )
  const appealCostFailed = appealCostError && !appealCost

  // Each piece of evidence with the role of its author in the request it belongs to.
  const evidences = useMemo(() => {
    if (!detailsData) return []
    return detailsData.requests
      .flatMap((request, requestIndex) => {
        const requester = request.requester?.toLowerCase()
        const challenger = request.challenger?.toLowerCase()
        return request.evidenceGroup.evidences.map((evidence) => {
          const party = evidence.party?.toLowerCase()
          const partyRole =
            party && party === requester
              ? isRemovalRequest(request)
                ? 'Remover'
                : 'Submitter'
              : party && party === challenger
                ? 'Challenger'
                : undefined
          return { ...evidence, partyRole, isLatest: requestIndex === 0 }
        })
      })
      .sort((a, b) => Number(a.timestamp) - Number(b.timestamp))
  }, [detailsData])

  const statusCode = useMemo(() => {
    if (!detailsData) return null
    // A dispute's state does not depend on the challenge period; a pending request's does.
    if (!detailsData.requests?.[0]?.disputed && !challengePeriodDuration)
      return null
    return itemToStatusCode(
      detailsData as any,
      now,
      challengePeriodDuration ?? 0,
    )
  }, [detailsData, challengePeriodDuration, now])

  const shouldShowCrowdfunding =
    !!detailsData?.disputed &&
    !latestRequest?.resolved &&
    (statusCode === STATUS_CODE.CROWDFUNDING ||
      statusCode === STATUS_CODE.CROWDFUNDING_WINNER)

  const appealDataFailed =
    shouldShowCrowdfunding && (registryParametersFailed || appealCostFailed)
  const retryAppealData = () => {
    if (registryParametersFailed) refetchRegistryParameters()
    if (appealCostFailed) refetchAppealCost()
  }

  // Capture navigation state on first render. location.state is set only by
  // in-app navigation and can be wiped by setSearchParams (e.g. opening an
  // attachment), so we snapshot it in a ref to keep it stable.
  // profileSearch: the profile's query string ("?address=0x…&page=2"), so Return goes back to the
  // same profile, tab and page.
  type NavState = {
    fromApp?: boolean
    from?: string
    profileTab?: string
    profileSearch?: string
  }
  const navStateRef = useRef<NavState | null>(location.state as NavState | null)
  const navState = navStateRef.current
  const cameFromApp = !!navState?.fromApp

  const { registryUrl, breadcrumbName } = useMemo(() => {
    if (navState?.from === 'home') {
      return { registryUrl: '/', breadcrumbName: 'Home' }
    }

    if (navState?.from === 'profile' && navState.profileTab) {
      const search =
        typeof navState.profileSearch === 'string' &&
        navState.profileSearch.startsWith('?')
          ? navState.profileSearch
          : ''
      return {
        registryUrl: `/profile/${navState.profileTab}${search}`,
        breadcrumbName: 'Profile',
      }
    }

    return { registryUrl: `/${registrySlug}`, breadcrumbName: registryName }
  }, [navState, registryName, registrySlug])

  const handleBackClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.ctrlKey || e.metaKey || e.button === 1) return

    e.preventDefault()
    if (cameFromApp) navigate(-1)
    else navigate(registryUrl)
  }

  const handleExecuteRequest = async () => {
    if (!detailsData || isExecuting) return
    // Executing sends a transaction: connect first.
    if (!isConnected) {
      openWalletModal({ view: 'Connect' })
      return
    }

    try {
      const result = await executeRequest(
        registryAddress as `0x${string}`,
        detailsData.itemID,
      )
      if (result?.status && result.result) {
        navigate(`/tx/${result.result.transactionHash}`)
      }
    } catch (error) {
      console.error('Error executing request:', error)
      // Declining in the wallet is a choice; anything else says what went wrong.
      if (!isUserRejection(error))
        errorToast(
          parseWagmiError(error) ||
            'Failed to execute request. Please try again.',
        )
    }
  }

  const openAction = (actionType: string) => {
    // The dialog needs the deposit: say why it cannot open yet.
    if (!deposits || arbitrationCostData === undefined) {
      if (registryParametersFailed) {
        refetchRegistryParameters()
        infoToast(
          'Loading the deposit from Gnosis again. Try again in a moment.',
        )
      } else {
        infoToast('The deposit is still loading. Try again in a moment.')
      }
      return
    }
    setIsConfirmationOpen(true)
    setEvidenceConfirmationType(actionType)
    // The page is no longer polled every few seconds: read the item again as the
    // dialog opens, so it acts on the item as it is now.
    refetchDetails()
  }

  // A registry address no registry has leads back home rather than to a "Page not found".
  const knownRegistry = !!registryMap[registrySlug]
  const backUrl = knownRegistry ? `/${registrySlug}` : '/home'
  const backLabel = knownRegistry ? `Back to ${registryName}` : 'Go to Home'
  if (!isValidItemId) {
    return (
      <Page>
        <ItemUnavailable
          kind="invalid"
          registryName={registryName}
          backUrl={backUrl}
          backLabel={backLabel}
        />
      </Page>
    )
  }

  if (detailsData === undefined) {
    return (
      <Page>
        {detailsFailed ? (
          <ItemUnavailable
            kind="error"
            registryName={registryName}
            backUrl={backUrl}
            backLabel={backLabel}
            onRetry={() => refetchDetails()}
            retrying={detailsFetching}
          />
        ) : (
          <LoadingEntry />
        )}
      </Page>
    )
  }

  if (detailsData === null) {
    return (
      <Page>
        <ItemUnavailable
          kind="not-found"
          registryName={registryName}
          backUrl={backUrl}
          backLabel={backLabel}
        />
      </Page>
    )
  }

  return (
    <Page>
      <ScrollTop />
      {isAttachmentOpen ? (
        <EvidenceAttachmentDisplay />
      ) : (
        <>
          {isConfirmationOpen && (
            <ConfirmationBox
              {...{
                evidenceConfirmationType,
                isConfirmationOpen,
                setIsConfirmationOpen,
                detailsData,
                deposits,
                arbitrationCostData,
                registryName: registrySlug,
                challengePeriodDuration,
              }}
            />
          )}

          <TopBar>
            <BackLink to={registryUrl} onClick={handleBackClick}>
              {breadcrumbName}
            </BackLink>
            {NOTIFY_ENABLED ? <FollowButton itemId={itemId} /> : null}
          </TopBar>

          <AttentionSlot>
            <AttentionBanner
              itemId={itemId}
              refreshKey={
                detailsData
                  ? JSON.stringify(
                      detailsData.requests?.[0]?.rounds?.[0] ?? null,
                    )
                  : undefined
              }
            />
          </AttentionSlot>

          <HorseGround>
            <Horse />
            <Columns>
              <HeadCell>
                <EntryHead item={detailsData as unknown as GraphItem} />
                {(!detailsData.props || detailsData.props.length === 0) &&
                  detailsData.data && (
                    <IpfsWarning role="alert">
                      <span>
                        What this entry says could not be loaded from IPFS.
                      </span>
                      <IpfsActions>
                        <button
                          type="button"
                          onClick={() => refetchDetails()}
                          disabled={detailsFetching}
                        >
                          {detailsFetching ? 'Trying again...' : 'Try again'}
                        </button>
                        <a
                          href={`${KLEROS_CDN_BASE}${detailsData.data}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Open the raw file
                        </a>
                      </IpfsActions>
                    </IpfsWarning>
                  )}
              </HeadCell>
              <SideCell>
                <ActionCell>
                  <ActionPanel
                    item={detailsData}
                    registryName={registrySlug}
                    cost={formattedDepositCost}
                    deadline={challengeDeadline}
                    now={now}
                    failed={registryParametersFailed}
                    retrying={registryParametersFetching}
                    onRetry={() => refetchRegistryParameters()}
                    onAct={openAction}
                    onExecute={handleExecuteRequest}
                    executing={isExecuting}
                  />
                  <WithdrawRewards
                    item={detailsData}
                    registryAddress={registryAddress}
                  />
                </ActionCell>
                <HistoryCell aria-labelledby="entry-history">
                  <h2 id="entry-history">History</h2>
                  <ItemTimeline detailsData={detailsData} />
                </HistoryCell>
              </SideCell>
              <MainCell>
                <ItemDetailsContent
                  detailsData={detailsData}
                  statusCode={statusCode}
                  now={now}
                  challengePeriodDuration={challengePeriodDuration}
                  shouldShowCrowdfunding={shouldShowCrowdfunding}
                  appeal={appeal}
                  appealCost={appealCost}
                  registryParameters={registryParameters}
                  registryAddress={registryAddress}
                  appealDataFailed={appealDataFailed}
                  retryingAppealData={
                    registryParametersFetching || appealCostFetching
                  }
                  onRetryAppealData={retryAppealData}
                  evidences={evidences}
                  itemID={itemID}
                  compositeItemId={itemId}
                />
              </MainCell>
            </Columns>
          </HorseGround>
        </>
      )}
    </Page>
  )
}

export default ItemDetails
