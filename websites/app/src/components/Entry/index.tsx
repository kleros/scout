import React from 'react'
import styled, { css } from 'styled-components'
import { Link } from 'react-router-dom'
import CheckedImage from 'components/CheckedImage'
import { useTimeLeft } from 'hooks/countdown'
import { getChainIcon } from 'utils/chainIcons'
import {
  getEntryChain,
  getEntryContract,
  getEntryName,
  shortAddress,
} from 'utils/entry'
import { formatTimestamp } from 'utils/formatTimestamp'
import {
  buildItemPath,
  getItemDisplayStatus,
  getItemThumbnailUrl,
  GraphItem,
  registryDisplayNames,
  revRegistryMap,
  statusDescriptionMap,
} from 'utils/items'

/* ------------------------------------------------------------------ logo */

const Tile = styled.span<{ $size: number }>`
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
`

const Picture = styled.span<{ $size: number }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: ${({ $size }) => Math.round($size * 0.28)}px;
  background: var(--raised);
  color: var(--faint);
  font-size: ${({ $size }) => Math.round($size * 0.36)}px;
  font-weight: 500;

  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
`

const ChainPicture = styled(Picture)`
  box-shadow: inset 0 0 0 1px var(--line);

  svg {
    width: 62%;
    height: 62%;
  }
`

const Badge = styled.span<{ $size: number }>`
  position: absolute;
  right: -4px;
  bottom: -4px;
  display: flex;
  width: ${({ $size }) => Math.max(14, Math.round($size * 0.42))}px;
  height: ${({ $size }) => Math.max(14, Math.round($size * 0.42))}px;
  padding: 1.5px;
  border-radius: 50%;
  background: var(--bg);

  svg {
    width: 100%;
    height: 100%;
    border-radius: 50%;
  }
`

const NetworkIcon: React.FC<{ chainId?: string }> = ({ chainId }) => {
  const Icon = getChainIcon(chainId ?? '')
  return Icon ? <Icon aria-hidden="true" focusable="false" /> : null
}

/**
 * The picture of an entry: a token's own logo with its network in the corner; for a tag, a domain
 * or a query, which have no logo, the network's. Decorative: the text beside it says both.
 */
export const EntryLogo: React.FC<{ item: GraphItem; size?: number }> = ({
  item,
  size = 36,
}) => {
  const chain = getEntryChain(item)
  const isToken = revRegistryMap[item.registryAddress] === 'tokens'
  const { title } = getEntryName(item)
  const letter = (
    <span>
      {title
        .replace(/[^\p{L}\p{N}]/gu, '')
        .charAt(0)
        .toUpperCase() || '?'}
    </span>
  )

  if (!isToken) {
    return (
      <Tile $size={size} aria-hidden="true">
        <ChainPicture $size={size}>
          {getChainIcon(chain?.id ?? '') ? (
            <NetworkIcon chainId={chain?.id} />
          ) : (
            letter
          )}
        </ChainPicture>
      </Tile>
    )
  }
  return (
    <Tile $size={size} aria-hidden="true">
      <Picture $size={size}>
        <CheckedImage
          url={getItemThumbnailUrl(item)}
          alt=""
          placeholder={<span />}
          fallback={letter}
        />
      </Picture>
      {getChainIcon(chain?.id ?? '') ? (
        <Badge $size={size}>
          <NetworkIcon chainId={chain?.id} />
        </Badge>
      ) : null}
    </Tile>
  )
}

/* ---------------------------------------------------------------- status */

export type EntryTone = 'listed' | 'open' | 'court' | 'off'

export const getEntryTone = (
  item: Pick<GraphItem, 'status' | 'disputed'>,
): EntryTone =>
  item.disputed
    ? 'court'
    : item.status === 'Registered'
      ? 'listed'
      : item.status === 'Absent'
        ? 'off'
        : 'open'

export const toneColor = css<{ $tone: EntryTone }>`
  ${({ $tone }) => `var(--${$tone})`}
`

export const StatusDot = styled.span<{ $tone: EntryTone }>`
  display: inline-block;
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: ${toneColor};

  /* A halo while it runs (open to challenge, in court); what is settled is a plain dot. */
  ${({ $tone }) =>
    ($tone === 'open' || $tone === 'court') &&
    css`
      box-shadow:
        0 0 0 3px color-mix(in srgb, var(--${$tone}) 20%, transparent),
        0 0 10px color-mix(in srgb, var(--${$tone}) 45%, transparent);
    `}
`

const StatusLine = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  line-height: 18px;
  color: var(--text);
  white-space: nowrap;
`

/** A coloured dot and one word. Colour never says it alone. */
export const EntryStatus: React.FC<{ item: GraphItem; className?: string }> = ({
  item,
  className,
}) => {
  const status = getItemDisplayStatus(item)
  return (
    <StatusLine className={className} title={statusDescriptionMap[status]}>
      <StatusDot $tone={getEntryTone(item)} aria-hidden="true" />
      {status}
    </StatusLine>
  )
}

/** The unix second the challenge period of an entry's open request ends, if it has one to wait for. */
export const getChallengeEnd = (
  item: Pick<GraphItem, 'status' | 'disputed' | 'requests'>,
  period: number | null | undefined,
): number | undefined => {
  if (
    item.disputed ||
    (item.status !== 'RegistrationRequested' &&
      item.status !== 'ClearingRequested')
  )
    return undefined
  const submitted = Number(item.requests?.[0]?.submissionTime)
  return period && submitted ? submitted + period : undefined
}

/** "3d 8h", with the exact end on hover; "Period over" once it has passed. */
export const TimeLeft: React.FC<{ until: number; className?: string }> = ({
  until,
  className,
}) => {
  const left = useTimeLeft(until)
  return (
    <time
      className={className}
      dateTime={new Date(until * 1000).toISOString()}
      title={`Closes ${formatTimestamp(until, true)}`}
    >
      {left === 'Ended' ? 'Period over' : left}
    </time>
  )
}

/** "4h ago", with the exact moment on hover. */
export const TimeAgo: React.FC<{ at: number; className?: string }> = ({
  at,
  className,
}) => (
  <time
    className={className}
    dateTime={new Date(at * 1000).toISOString()}
    title={formatTimestamp(at, true)}
  >
    {timeAgo(at)}
  </time>
)

export const timeAgo = (at: number, now = Date.now() / 1000): string => {
  const seconds = Math.max(0, now - at)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 31) return `${days} ${days === 1 ? 'day' : 'days'} ago`
  const months = Math.floor(days / 30.44)
  if (months < 12) return `${months} ${months === 1 ? 'month' : 'months'} ago`
  const years = Math.floor(days / 365.25)
  return years < 1
    ? '1 year ago'
    : `${years} ${years === 1 ? 'year' : 'years'} ago`
}

/* ------------------------------------------------------------------- row */

const Row = styled(Link)`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  min-height: 60px;
  padding: 10px 16px;
  color: var(--text);
  transition: background 0.18s var(--ease);

  &:hover {
    background: var(--raised);
  }
`

const Text = styled.span`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
`

const Name = styled.span`
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;

  > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  > span + span {
    flex: 0 1 auto;
    color: var(--muted);
    font-weight: 400;
  }
`

/* A tag query is named by a sentence, and its end tells it from the next one: it gets two lines. */
const Sentence = styled.span`
  && {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    white-space: normal;
  }
`

const Facts = styled.span`
  overflow: hidden;
  font-size: 12.5px;
  line-height: 18px;
  color: var(--faint);
  text-overflow: ellipsis;
  white-space: nowrap;
`

export const Mono = styled.span`
  font-family: var(--font-mono);
  font-size: 0.96em;
`

const Side = styled.span`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  font-size: 13px;
  line-height: 18px;
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;

  small {
    font-size: 12.5px;
    font-weight: 400;
    color: var(--faint);
  }
`

/** Network · address · list, in that order everywhere. */
export const EntryFacts: React.FC<{ item: GraphItem; list?: boolean }> = ({
  item,
  list = true,
}) => {
  const chain = getEntryChain(item)
  const contract = getEntryContract(item)
  const parts: React.ReactNode[] = []
  if (chain) parts.push(chain.name)
  if (contract) parts.push(<Mono>{shortAddress(contract)}</Mono>)
  if (list)
    parts.push(
      registryDisplayNames[revRegistryMap[item.registryAddress]] ??
        'Unknown list',
    )
  return (
    <Facts>
      {parts.map((part, index) => (
        <React.Fragment key={index}>
          {index > 0 ? ' · ' : null}
          {part}
        </React.Fragment>
      ))}
    </Facts>
  )
}

const Count = styled.span`
  && {
    flex: none;
    color: var(--faint);
    font-size: 12.5px;
  }
`

/** One entry on one line: its picture, its name, where it is, and what is happening to it. */
export const EntryRow: React.FC<{
  item: GraphItem
  /** The right-hand side: what this place wants to say about the entry. */
  children?: React.ReactNode
  list?: boolean
  /** Said in place of network · address · list, where the page already says those. */
  facts?: React.ReactNode
  /** The row stands for this many entries of the same name, and opens the list on them. */
  count?: number
  onClick?: () => void
  className?: string
  size?: number
}> = ({
  item,
  count = 1,
  children,
  list = true,
  facts,
  onClick,
  className,
  size,
  ...rest
}) => {
  const { title, detail } = getEntryName(item)
  const registry = revRegistryMap[item.registryAddress]
  const isQuery = registry === 'tags-queries'
  return (
    <Row
      to={
        count > 1
          ? `/${registry}?${new URLSearchParams({ text: title })}`
          : buildItemPath(item.id)
      }
      state={{ fromApp: true }}
      onClick={onClick}
      className={className}
      {...rest}
    >
      <EntryLogo item={item} size={size} />
      <Text>
        <Name>
          {isQuery ? (
            <Sentence title={title}>{title}</Sentence>
          ) : (
            <span title={title}>{title}</span>
          )}
          {detail && !isQuery ? <span title={detail}>{detail}</span> : null}
          {count > 1 ? <Count>{count} entries</Count> : null}
        </Name>
        {facts ? (
          <Facts>{facts}</Facts>
        ) : (
          <EntryFacts item={item} list={list} />
        )}
      </Text>
      <Side>{children}</Side>
    </Row>
  )
}
