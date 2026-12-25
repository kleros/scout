import React, { useMemo } from 'react'
import { EntryStatus, TimeLeft } from 'components/Entry'
import { Placeholder } from 'components/Page'
import { EvidenceCount } from 'components/Attention/CaseStatus'
import { useCurateRewards } from 'hooks/useCurateRewards'
import useRegistryParameters from 'hooks/useRegistryParameters'
import { formatTimestamp } from 'utils/formatTimestamp'
import { formatValue } from 'utils/formatValue'
import { formatXdai } from 'utils/formatXdai'
import { buildItemPath } from 'utils/items'
import { getItemRewardTotal } from 'utils/rewardedItems'
import ProfileRow from './ProfileRow'

const PENDING_STATUSES = ['RegistrationRequested', 'ClearingRequested']

/** One entry this address submitted or asked to remove: when, for how much, and what became of it. */
const ItemCard = ({
  item,
  fromProfile = 'pending',
}: {
  item: any
  fromProfile?: string
}) => {
  const { data: registryParams } = useRegistryParameters(item.registryAddress)
  const request = item.requests?.[0]
  const submitted =
    request?.submissionTime != null ? Number(request.submissionTime) : null
  const decided = request?.resolutionTime
    ? Number(request.resolutionTime)
    : null

  const { data: rewardsData } = useCurateRewards(request?.requester ?? '')
  const reward = useMemo(
    () => getItemRewardTotal(item, rewardsData?.rewardedEntries),
    [item, rewardsData?.rewardedEntries],
  )

  // A request that is not challenged goes through when its challenge period ends. The period comes
  // with the registry parameters (one cached read per registry, not one per row).
  const waiting =
    PENDING_STATUSES.includes(item.status) &&
    !item.disputed &&
    submitted !== null
  const period = registryParams?.challengePeriodDuration
  const deposit =
    request?.deposit != null && registryParams
      ? formatXdai(BigInt(request.deposit) + registryParams.arbitrationCost)
      : null

  return (
    <ProfileRow
      item={item}
      tab={fromProfile}
      live={fromProfile === 'pending'}
      notes={[
        submitted !== null ? (
          <time
            dateTime={new Date(submitted * 1000).toISOString()}
            title={formatTimestamp(submitted, true)}
          >
            {request?.requestType === 'ClearingRequested'
              ? 'Removal asked'
              : 'Submitted'}{' '}
            {formatTimestamp(submitted)}
          </time>
        ) : null,
        deposit ? `${deposit} deposit` : null,
        request?.evidenceGroup?.evidences?.length ? (
          <EvidenceCount
            itemId={item.id}
            itemPath={buildItemPath(item.id)}
            evidences={request.evidenceGroup.evidences}
            active={fromProfile === 'pending'}
          />
        ) : null,
        reward > 0n
          ? `Earned ${formatValue(reward, 0)} ${rewardsData?.tokenSymbol ?? 'PNK'}`
          : null,
      ]}
    >
      <EntryStatus item={item} />
      {waiting ? (
        period === undefined ? (
          <Placeholder $width="84px" $height={11} />
        ) : (
          <small>
            <TimeLeft until={submitted + Number(period)} />{' '}
            {item.status === 'ClearingRequested' ? 'to go' : 'left'}
          </small>
        )
      ) : decided ? (
        <small>
          <time
            dateTime={new Date(decided * 1000).toISOString()}
            title={formatTimestamp(decided, true)}
          >
            {formatTimestamp(decided)}
          </time>
        </small>
      ) : null}
    </ProfileRow>
  )
}

export default ItemCard
