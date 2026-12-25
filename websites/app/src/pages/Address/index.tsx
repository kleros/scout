import React, { useMemo, useState } from 'react'
import styled from 'styled-components'
import { Link, useParams } from 'react-router-dom'
import { StyledButton } from 'components/Button'
import Copyable from 'components/Copyable'
import {
  EntryRow,
  EntryStatus,
  getEntryTone,
  StatusDot,
} from 'components/Entry'
import ErrorState from 'components/ErrorState'
import {
  LoadingRows,
  Page,
  PageLead,
  PageTitle,
  Panel,
  Placeholder,
  RowList,
} from 'components/Page'
import { HorseGround, WingedHorse } from 'components/WingedHorse'
import { SubmissionSelectionModal } from 'components/SubmissionSelectionModal'
import { useAddressEntries } from 'hooks/queries/useAddressEntries'
import { useDocumentTitle } from 'hooks/useDocumentTitle'
import NotFound from 'pages/NotFound'
import { getChainIcon } from 'utils/chainIcons'
import { getAddressExplorerUrl, getChainName } from 'utils/chains'
import { getEntryChain, getEntryName, shortAddress } from 'utils/entry'
import {
  buildItemPath,
  getItemDisplayStatus,
  GraphItem,
  revRegistryMap,
} from 'utils/items'

const EVM = /^0x[0-9a-fA-F]{40}$/
const SOLANA = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

const Header = styled.header`
  margin-bottom: 28px;
`

const Whole = styled.div`
  margin-top: 12px;
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 14px;
  line-height: 22px;
  overflow-wrap: anywhere;
`

const Groups = styled.div`
  display: grid;
  gap: 20px;
`

const GroupHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 16px 10px;

  h2 {
    margin: 0;
    font-size: 18px;
    line-height: 24px;
  }

  svg {
    width: 24px;
    height: 24px;
    border-radius: 50%;
  }

  a {
    margin-left: auto;
    font-size: 14px;
  }

  a:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

/* Many sites can use one contract: names only, in columns, with a word for those not accepted yet. */
const Sites = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  margin: 0;
  padding: 0 0 12px;
  list-style: none;

  a {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    padding: 0 16px;
    color: var(--text);
  }

  a:hover {
    background: var(--raised);
  }

  a > span:nth-child(2) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    margin-left: auto;
    color: var(--faint);
    font-weight: 400;
    white-space: nowrap;
  }
`

const SitesTitle = styled.h3`
  margin: 0;
  padding: 14px 16px 8px;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-family: var(--font-sans);
  font-size: 14px;
  font-weight: 400;

  &:first-child {
    border-top: none;
  }
`

const ShowAll = styled(StyledButton)`
  margin: 0 16px 16px;
`

const Nothing = styled(HorseGround)`
  min-height: 460px;
`

/* Beside the words where there is room, below them on a phone. */
const Horse = styled(WingedHorse)`
  @media (min-width: 1000px) {
    justify-content: flex-end;

    svg {
      width: min(520px, 42%);
    }
  }
`

const Past = styled.div`
  margin-top: 28px;
`

const ORDER = ['single-tags', 'tokens', 'cdn']
const rank = (item: GraphItem) =>
  ORDER.indexOf(revRegistryMap[item.registryAddress])

/** "Uniswap V2: Router 2", as explorers write a tag; a token by its name. */
const fullName = (item: GraphItem) => {
  const { title, detail } = getEntryName(item)
  return revRegistryMap[item.registryAddress] === 'single-tags' && detail
    ? `${detail}: ${title}`
    : title
}

/** The name people know it by: a listed tag first, then a listed token; never a domain or an open request. */
const findName = (items: GraphItem[]) => {
  const listed = items
    .filter(
      (item) =>
        item.status === 'Registered' &&
        revRegistryMap[item.registryAddress] !== 'cdn',
    )
    .sort((a, b) => rank(a) - rank(b))
  const names = [...new Set(listed.map(fullName))]
  // "Uniswap: Permit2" here and "Uniswap V3: Permit2" there are one name, Permit2.
  const tags = listed.filter(
    (item) => revRegistryMap[item.registryAddress] === 'single-tags',
  )
  const tagNames = [...new Set(tags.map((item) => getEntryName(item).title))]
  // The same address can be a different contract on another network: only a name they share is the address's.
  const perNetwork = new Set(listed.map((item) => getEntryChain(item)?.id))
  if (perNetwork.size === 1 || names.length === 1) return names[0]
  return tagNames.length === 1 && tags.length === listed.length
    ? tagNames[0]
    : undefined
}

const groupByNetwork = (items: GraphItem[]) => {
  const groups = new Map<string, GraphItem[]>()
  for (const item of items) {
    const id = getEntryChain(item)?.id ?? ''
    groups.set(id, [...(groups.get(id) ?? []), item])
  }
  return [...groups].map(([id, entries]) => ({
    id,
    entries: entries.sort((a, b) => rank(a) - rank(b)),
  }))
}

const Missing = styled.p`
  display: flex;
  flex-wrap: wrap;
  gap: 2px 14px;
  margin: 0;
  padding: 14px 16px 16px;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-size: 14px;
  line-height: 20px;

  a:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

const SITES_SHOWN = 24

const Websites: React.FC<{ entries: GraphItem[]; isCapped: boolean }> = ({
  entries,
  isCapped,
}) => {
  const [showAll, setShowAll] = useState(false)
  if (entries.length === 0) return null
  const sorted = [...entries].sort(
    (a, b) =>
      Number(b.status === 'Registered') - Number(a.status === 'Registered'),
  )
  const shown = showAll ? sorted : sorted.slice(0, SITES_SHOWN)
  return (
    <>
      <SitesTitle>
        {entries.length === 1
          ? 'A website uses it'
          : `${isCapped ? 'At least ' : ''}${entries.length} websites use it`}
      </SitesTitle>
      <Sites>
        {shown.map((item) => {
          const { title } = getEntryName(item)
          return (
            <li key={item.id}>
              <Link
                to={buildItemPath(item.id)}
                state={{ fromApp: true }}
                title={title}
              >
                <StatusDot $tone={getEntryTone(item)} aria-hidden="true" />
                <span>{title}</span>
                {item.status === 'Registered' && !item.disputed ? null : (
                  <small>{getItemDisplayStatus(item)}</small>
                )}
              </Link>
            </li>
          )
        })}
      </Sites>
      {sorted.length > shown.length ? (
        <ShowAll
          type="button"
          variant="secondary"
          size="small"
          onClick={() => setShowAll(true)}
        >
          Show all {sorted.length}
        </ShowAll>
      ) : null}
    </>
  )
}

const EntryPanel: React.FC<{
  items: GraphItem[]
  address: string
  sitesCapped?: boolean
  /** Say so, and offer to add it, where the address has no tag on a network it is known on. */
  offerTag?: boolean
}> = ({ items, address, sitesCapped = false, offerTag = false }) => (
  <Groups>
    {groupByNetwork(items).map(({ id, entries }) => {
      const Icon = getChainIcon(id)
      const name = getChainName(id)
      const isSite = (item: GraphItem) =>
        revRegistryMap[item.registryAddress] === 'cdn'
      const named = entries.filter((item) => !isSite(item))
      const hasTag = entries.some(
        (item) => revRegistryMap[item.registryAddress] === 'single-tags',
      )
      return (
        <Panel key={id} aria-label={`On ${name ?? `chain ${id}`}`}>
          <GroupHeader>
            {Icon ? <Icon aria-hidden="true" focusable="false" /> : null}
            <h2>{name ?? `Chain ${id}`}</h2>
            {name ? (
              <a
                href={getAddressExplorerUrl(id, address)}
                target="_blank"
                rel="noopener noreferrer"
              >
                View on explorer
              </a>
            ) : null}
          </GroupHeader>
          {named.length > 0 ? (
            <RowList>
              {named.map((item) => (
                <li key={item.id}>
                  <EntryRow
                    item={item}
                    facts={
                      revRegistryMap[item.registryAddress] === 'tokens'
                        ? 'Token'
                        : 'Address tag'
                    }
                  >
                    <EntryStatus item={item} />
                  </EntryRow>
                </li>
              ))}
            </RowList>
          ) : null}
          <Websites entries={entries.filter(isSite)} isCapped={sitesCapped} />
          {offerTag && !hasTag && EVM.test(address) && /^\d+$/.test(id) ? (
            <Missing>
              It has no address tag{name ? ` on ${name}` : ''} yet.
              <Link
                to={`/single-tags/submit?caip10Address=eip155:${id}:${address}`}
              >
                Add one
              </Link>
            </Missing>
          ) : null}
        </Panel>
      )
    })}
  </Groups>
)

/** Everything Scout knows about one address: its tags, its token and the domains that use it, by network. */
const AddressPage: React.FC = () => {
  const { address = '' } = useParams<{ address: string }>()
  const isValid = EVM.test(address) || SOLANA.test(address)
  const {
    data: found,
    isError,
    isFetching,
    refetch,
  } = useAddressEntries(isValid ? address : undefined)
  const data = found?.items
  const sitesCapped = !!found?.sitesCapped
  const [isChoosing, setIsChoosing] = useState(false)
  const [showPast, setShowPast] = useState(false)
  const current = useMemo(
    () => data?.filter((item) => item.status !== 'Absent') ?? [],
    [data],
  )
  const past = useMemo(
    () => data?.filter((item) => item.status === 'Absent') ?? [],
    [data],
  )
  const name = useMemo(() => findName(current), [current])
  useDocumentTitle(name ?? shortAddress(address))

  if (!isValid) return <NotFound />
  return (
    <Page>
      <Header>
        <PageTitle>
          {data ? (
            (name ?? `Address ${shortAddress(address)}`)
          ) : isError ? (
            shortAddress(address)
          ) : (
            <Placeholder $width="280px" $height={34} />
          )}
        </PageTitle>
        <Whole>
          <Copyable copyableContent={address} info="Copy address">
            {address}
          </Copyable>
        </Whole>
      </Header>
      {isError && !data ? (
        <Panel>
          <ErrorState
            title="The lists did not load."
            message="Nothing was checked, so this says nothing about the address. Check your connection and try again."
            onRetry={() => refetch()}
            retrying={isFetching}
          />
        </Panel>
      ) : !data ? (
        <Panel>
          <RowList>
            <LoadingRows count={3} />
          </RowList>
        </Panel>
      ) : current.length === 0 ? (
        <Nothing>
          <h2>Scout has no entry for this address</h2>
          <PageLead>
            That says nothing about whether it is safe: most contracts have no
            entry yet, and a new one can take a while to show here. Check it on
            an explorer, and if you know what it is, you can add it.
          </PageLead>
          <StyledButton
            type="button"
            style={{ marginTop: 20 }}
            onClick={() => setIsChoosing(true)}
          >
            Submit an entry
          </StyledButton>
          <Horse />
        </Nothing>
      ) : (
        <EntryPanel
          items={current}
          address={address}
          sitesCapped={sitesCapped}
          offerTag
        />
      )}
      {past.length > 0 ? (
        <Past>
          <StyledButton
            type="button"
            variant="secondary"
            size="small"
            aria-expanded={showPast}
            onClick={() => setShowPast(!showPast)}
          >
            {showPast ? 'Hide' : 'Show'} {past.length} rejected or removed{' '}
            {past.length === 1 ? 'entry' : 'entries'}
          </StyledButton>
          {showPast ? (
            <div style={{ marginTop: 20 }}>
              <EntryPanel items={past} address={address} />
            </div>
          ) : null}
        </Past>
      ) : null}
      <SubmissionSelectionModal
        isOpen={isChoosing}
        onClose={() => setIsChoosing(false)}
      />
    </Page>
  )
}

export default AddressPage
