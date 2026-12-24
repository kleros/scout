import React from 'react'
import styled from 'styled-components'
import { Placeholder } from 'components/Page'
import { formatXdai } from 'utils/formatXdai'
import { bountyDescriptionMap, GraphItem } from 'utils/items'
import { toIsoString, useItemEvent } from './itemEvent'

const Line = styled.span`
  color: var(--muted);
  font-size: 13px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
`

/** What a successful challenge of the open request pays, while it can still be challenged. */
export const getReward = (item: GraphItem): string | undefined => {
  if (
    item.disputed ||
    (item.status !== 'RegistrationRequested' &&
      item.status !== 'ClearingRequested')
  )
    return undefined
  const deposit = item.requests?.[0]?.deposit
  return deposit && deposit !== '0' ? formatXdai(BigInt(deposit)) : undefined
}

/** The line under a status: how long is left and what is at stake, or the day it was decided. */
export const EntryMoment: React.FC<{
  item: GraphItem
  period: number | null
  reward?: boolean
}> = ({ item, period, reward = true }) => {
  const event = useItemEvent(item, period)
  const stake = reward && event.kind !== 'over' ? getReward(item) : undefined
  if (event.kind === 'loading')
    return <Placeholder $width="96px" $height={11} />
  if (event.kind === 'none') return null
  const when =
    event.kind === 'countdown'
      ? event.text && `${event.text} left`
      : event.kind === 'over'
        ? 'Period over'
        : event.kind === 'dispute'
          ? 'Jurors are deciding'
          : event.text
  return (
    <Line>
      {event.timestamp ? (
        <time dateTime={toIsoString(event.timestamp)} title={event.title}>
          {event.srPrefix && event.kind === 'date' ? (
            <span className="visually-hidden">{event.srPrefix} </span>
          ) : null}
          {when}
        </time>
      ) : (
        when
      )}
      {stake ? (
        <span title={bountyDescriptionMap[item.status]}>
          {' · '}
          {stake} to win
        </span>
      ) : null}
    </Line>
  )
}
