import React from 'react'
import styled, { css } from 'styled-components'
import { Link } from 'react-router-dom'
import CheckedImage from 'components/CheckedImage'
import Copyable from 'components/Copyable'
import { EntryLogo, EntryStatus, Mono } from 'components/Entry'
import { ImageNotPreviewed } from 'components/ImageNotPreviewed'
import { Placeholder } from 'components/Page'
import SafeLink from 'components/SafeLink'
import NewTabIcon from 'svgs/icons/new-tab.svg'
import { getAddressExplorerUrl } from 'utils/chains'
import { getChainIcon } from 'utils/chainIcons'
import {
  getEntryChain,
  getEntryContract,
  getEntryName,
  shortAddress,
} from 'utils/entry'
import {
  buildItemPath,
  getItemThumbnailUrl,
  getItemThumbnailValue,
  getPropText,
  GraphItem,
} from 'utils/items'
import { EntryMoment } from './EntryMoment'

export type ListKey = 'tokens' | 'cdn' | 'single-tags' | 'tags-queries'

const STATUS_COLUMN = 'minmax(196px, 0.8fr)'
const COLUMNS: Record<ListKey, { grid: string; headings: string[] }> = {
  tokens: {
    grid: `minmax(0, 1.6fr) minmax(164px, 0.9fr) minmax(0, 1.1fr) ${STATUS_COLUMN}`,
    headings: ['Token', 'Contract', 'Website', 'Status'],
  },
  'single-tags': {
    grid: `minmax(0, 1.6fr) minmax(164px, 0.9fr) minmax(0, 1.1fr) ${STATUS_COLUMN}`,
    headings: ['Name', 'Contract', 'Website', 'Status'],
  },
  cdn: {
    grid: `minmax(0, 2.2fr) minmax(164px, 1fr) ${STATUS_COLUMN}`,
    headings: ['Domain', 'Contract it uses', 'Status'],
  },
  'tags-queries': {
    grid: `minmax(0, 2.2fr) minmax(130px, 0.7fr) minmax(110px, 0.6fr) ${STATUS_COLUMN}`,
    headings: ['Query', 'Network', 'Commit', 'Status'],
  },
}

const rowGrid = css<{ $list: ListKey }>`
  display: grid;
  grid-template-columns: ${({ $list }) => COLUMNS[$list].grid};
  gap: 24px;
  align-items: center;
  padding: 0 16px;
`

const Headings = styled.div<{ $list: ListKey }>`
  ${rowGrid}
  height: 40px;
  color: var(--faint);
  font-size: 13px;
  line-height: 18px;
`

const Row = styled.div<{ $list: ListKey }>`
  ${rowGrid}
  position: relative;
  min-height: 64px;
  padding-top: 9px;
  padding-bottom: 9px;
  border-top: 1px solid var(--line);
  transition: background 0.18s var(--ease);

  &:hover {
    background: var(--raised);
  }

  &:last-child {
    border-radius: 0 0 var(--radius-lg) var(--radius-lg);
  }
`

const Main = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
`

const Lines = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  font-size: 14px;
  line-height: 20px;
`

const cut = css`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

/* The whole row opens the entry; its name is the link. Links and buttons inside sit above it. */
const NameLink = styled(Link)`
  ${cut}
  color: var(--text);
  font-weight: 500;

  &::after {
    content: '';
    position: absolute;
    inset: 0;
  }

  &:focus-visible {
    outline: none;
  }

  &:focus-visible::after {
    border-radius: 6px;
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
`

const Second = styled.span`
  ${cut}
  color: var(--muted);
  font-size: 13px;
  line-height: 18px;
`

const inner = css`
  position: relative;
  z-index: 1;
  color: var(--muted);
  transition: color 0.18s var(--ease);

  &:hover {
    color: var(--text);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

const InnerLink = styled.a`
  ${inner}
`

const InnerSafeLink = styled(SafeLink)`
  ${inner}
  ${cut}
  display: block;
  max-width: 100%;
  width: fit-content;
  font-size: 14px;
`

const DomainName = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
`

const OpenSite = styled(SafeLink)`
  position: relative;
  z-index: 1;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  color: var(--faint);

  svg {
    width: 13px;
    height: 13px;
    fill: currentColor;
  }

  &:hover {
    background: var(--line);
    color: var(--text);
  }
`

const CopyLine = styled(Copyable)`
  color: var(--faint);
  font-size: 13px;
  line-height: 18px;

  button {
    margin: -3px 0;
  }
`

const Proof = styled.span`
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 68px;
  height: 44px;
  overflow: hidden;
  border-radius: 8px;
  background: var(--raised);
  box-shadow: inset 0 0 0 1px var(--line);
  color: var(--faint);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top;
  }
`

const Network = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--muted);
  font-size: 14px;

  svg {
    flex: none;
    width: 18px;
    height: 18px;
    border-radius: 50%;
  }
`

const Quiet = styled.span`
  color: var(--faint);
`

/** "app.uniswap.org": the part of a website that says whose it is. */
export const siteName = (url: string) =>
  url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')

const Contract: React.FC<{ item: GraphItem }> = ({ item }) => {
  const chain = getEntryChain(item)
  const address = getEntryContract(item)
  if (!address) return <Quiet>None given</Quiet>
  const explorer = chain ? getAddressExplorerUrl(chain.id, address) : undefined
  const text = <Mono>{shortAddress(address)}</Mono>
  return (
    <Lines>
      <span>{chain?.name ?? 'Unknown network'}</span>
      <CopyLine copyableContent={address} info="Copy address">
        {explorer ? (
          <InnerLink
            href={explorer}
            target="_blank"
            rel="noopener noreferrer"
            title={address}
            aria-label={`${address} on the block explorer`}
          >
            {text}
          </InnerLink>
        ) : (
          <span title={address}>{text}</span>
        )}
      </CopyLine>
    </Lines>
  )
}

const Website: React.FC<{ url: string }> = ({ url }) =>
  url ? (
    <span style={{ minWidth: 0 }} title={url}>
      <InnerSafeLink url={url}>{siteName(url)}</InnerSafeLink>
    </span>
  ) : (
    <Quiet>None given</Quiet>
  )

const Cells: React.FC<{ item: GraphItem; list: ListKey }> = ({
  item,
  list,
}) => {
  const { title, detail } = getEntryName(item)
  const link = (
    <NameLink
      to={buildItemPath(item.id)}
      state={{ fromApp: true }}
      title={title}
    >
      {title}
    </NameLink>
  )
  if (list === 'cdn') {
    const proof = getItemThumbnailValue(item)
    return (
      <>
        <Main role="cell">
          <Proof aria-hidden="true">
            <CheckedImage
              url={getItemThumbnailUrl(item)}
              alt=""
              placeholder={<span />}
              fallback={
                proof ? <ImageNotPreviewed width={32} height={32} /> : <span />
              }
            />
          </Proof>
          <DomainName>
            {link}
            {title !== 'Unnamed domain' ? (
              <OpenSite
                url={title}
                title={`Open ${title}`}
                aria-label={`Open ${title} in a new tab`}
              >
                <NewTabIcon />
              </OpenSite>
            ) : null}
          </DomainName>
        </Main>
        <div role="cell">
          <Contract item={item} />
        </div>
      </>
    )
  }
  if (list === 'tags-queries') {
    const chain = getEntryChain(item)
    const Icon = getChainIcon(chain?.id ?? '')
    const repository = getPropText(item, 'Github Repository URL')
    const commit = getPropText(item, 'Commit hash')
    return (
      <>
        <Main role="cell">
          <Lines>
            {link}
            {repository ? (
              <InnerSafeLink url={repository} title={repository}>
                {detail ?? repository}
              </InnerSafeLink>
            ) : null}
          </Lines>
        </Main>
        <Network role="cell">
          {Icon ? <Icon aria-hidden="true" focusable="false" /> : null}
          {chain?.name ?? 'None given'}
        </Network>
        <div role="cell">
          {commit ? (
            <CopyLine copyableContent={commit} info="Copy commit">
              <Mono title={commit}>{commit.slice(0, 7)}</Mono>
            </CopyLine>
          ) : (
            <Quiet>None given</Quiet>
          )}
        </div>
      </>
    )
  }
  return (
    <>
      <Main role="cell">
        <EntryLogo item={item} size={40} />
        <Lines>
          {link}
          {detail ? <Second title={detail}>{detail}</Second> : null}
        </Lines>
      </Main>
      <div role="cell">
        <Contract item={item} />
      </div>
      <div role="cell" style={{ minWidth: 0 }}>
        <Website
          url={getPropText(
            item,
            list === 'tokens' ? 'Website' : 'UI/Website Link',
          )}
        />
      </div>
    </>
  )
}

/** One entry per row: what it is, where it is, and what is happening to it. */
export const EntryTable: React.FC<{
  items: GraphItem[]
  list: ListKey
  period: number | null
}> = ({ items, list, period }) => (
  <div role="table" aria-label="Entries">
    <div role="rowgroup">
      <Headings $list={list} role="row">
        {COLUMNS[list].headings.map((heading) => (
          <span key={heading} role="columnheader">
            {heading}
          </span>
        ))}
      </Headings>
    </div>
    <div role="rowgroup">
      {items.map((item) => (
        <Row key={item.id} $list={list} role="row">
          <Cells item={item} list={list} />
          <Lines role="cell">
            <EntryStatus item={item} />
            <EntryMoment item={item} period={period} />
          </Lines>
        </Row>
      ))}
    </div>
  </div>
)

const Bars = styled(Lines)`
  gap: 8px;
`

/** The table while it loads, in the shape it will have. */
export const LoadingTable: React.FC<{ list: ListKey; rows: number }> = ({
  list,
  rows,
}) => (
  <div aria-hidden="true">
    <Headings $list={list}>
      {COLUMNS[list].headings.map((heading) => (
        <span key={heading}>{heading}</span>
      ))}
    </Headings>
    {Array.from({ length: rows }, (_, row) => (
      <Row key={row} $list={list}>
        <Main>
          {list === 'tags-queries' ? null : (
            <Placeholder
              $width={list === 'cdn' ? '68px' : '40px'}
              $height={list === 'cdn' ? 44 : 40}
              $radius={10}
            />
          )}
          <Bars style={{ flex: 1 }}>
            <Placeholder $width={`${40 + ((row * 17) % 30)}%`} />
            {list === 'cdn' ? null : (
              <Placeholder $width={`${20 + ((row * 11) % 20)}%`} $height={11} />
            )}
          </Bars>
        </Main>
        {COLUMNS[list].headings.slice(1).map((heading) => (
          <Bars key={heading}>
            <Placeholder $width="62%" />
            {heading === 'Website' ||
            heading === 'Network' ||
            heading === 'Commit' ? null : (
              <Placeholder $width="80%" $height={11} />
            )}
          </Bars>
        ))}
      </Row>
    ))}
  </div>
)
