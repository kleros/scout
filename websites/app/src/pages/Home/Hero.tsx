import React from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import SearchIcon from 'svgs/icons/search.svg'
import EtherscanLogo from 'assets/pngs/partners/etherscan.png'
import LedgerLogo from 'assets/pngs/partners/ledger.png'
import MetamaskLogo from 'assets/pngs/partners/metamask.png'
import OtterscanLogo from 'assets/pngs/partners/otterscan.png'
import BlockscoutLogo from 'assets/pngs/partners/blockscout.png'
import OpenscanLogo from 'assets/pngs/partners/openscan.png'
import RoutescanLogo from 'assets/pngs/partners/routescan.png'
import { StyledButton } from 'components/Button'
import { EntryLogo, Mono } from 'components/Entry'
import { Placeholder } from 'components/Page'
import { useSearch } from 'components/Search'
import { edgeTransition, running } from 'styles/light'
import { useItemsQuery } from 'hooks/queries/useItemsQuery'
import {
  getEntryChain,
  getEntryContract,
  getEntryName,
  shortAddress,
} from 'utils/entry'
import {
  buildItemPath,
  GraphItem,
  registryDisplayNames,
  revRegistryMap,
} from 'utils/items'

const Section = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  align-items: center;
  gap: 40px 72px;
  padding: 40px 0 56px;

  @media (max-width: 1000px) {
    grid-template-columns: minmax(0, 1fr);
    padding: 16px 0 40px;
  }
`

const Title = styled.h1`
  max-width: 13ch;
  margin: 0;
  font-size: clamp(38px, 5vw, 66px);
  line-height: 1.02;
  letter-spacing: -0.035em;
  font-weight: 500;
`

const Lead = styled.p`
  max-width: 52ch;
  margin: 20px 0 0;
  color: var(--muted);
  font-size: 17px;
  line-height: 27px;

  strong {
    color: var(--text);
    font-weight: 500;
  }

  @media (max-width: 700px) {
    margin-top: 16px;
    font-size: 16px;
    line-height: 25px;
  }
`

const SearchField = styled.button`
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  max-width: 580px;
  height: 60px;
  margin-top: 30px;
  padding: 0 18px 0 20px;
  border: 1px solid var(--line-strong);
  border-radius: 16px;
  background: rgba(20, 20, 32, 0.86);
  color: var(--muted);
  font-size: 16px;
  text-align: left;
  cursor: text;
  transition:
    border-color 0.18s var(--ease),
    background 0.18s var(--ease),
    ${edgeTransition};

  svg {
    flex: none;
    width: 17px;
    height: 17px;
  }

  path {
    fill: var(--accent-hover);
  }

  span {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  kbd {
    padding: 3px 8px;
    border: 1px solid var(--line-strong);
    border-radius: 7px;
    color: var(--faint);
    font-family: var(--font-sans);
    font-size: 12.5px;
    line-height: 16px;
  }

  &:hover {
    border-color: rgba(132, 146, 255, 0.6);
    background: rgba(24, 24, 40, 0.95);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--edge-1) 12%, transparent);
  }

  @media (hover: none) {
    kbd {
      display: none;
    }
  }
`

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;

  a {
    display: inline-flex;
    align-items: center;
    padding: 0 14px;
    color: var(--muted);
    font-weight: 500;
  }

  a:hover {
    color: var(--text);
  }
`

/* ------------------------------------------- an address, and what it is */

const Figure = styled.figure`
  min-width: 0;
  margin: 0;
`

const Row = styled(Link)`
  display: grid;
  grid-template-columns: 104px 28px minmax(0, 1fr);
  align-items: center;
  gap: 14px;
  min-height: 68px;
  padding: 0 14px;
  margin: 0 -14px;
  border-radius: 14px;
  color: var(--text);
  transition: background 0.18s var(--ease);

  &:hover {
    background: var(--raised);
  }

  @media (max-width: 480px) {
    grid-template-columns: 96px 14px minmax(0, 1fr);
    gap: 10px;
  }
`

const Item = styled.li`
  & + & {
    border-top: 1px solid var(--line);
  }
`

const Rows = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`

const Raw = styled(Mono)`
  color: var(--faint);
  font-size: 13px;
`

const Arrow = styled.span`
  position: relative;
  overflow: hidden;
  height: 1px;
  background: linear-gradient(90deg, var(--line), var(--accent));

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    ${running}
    animation-delay: inherit;
  }
`

const Named = styled.span`
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;

  > span:last-child {
    display: grid;
    gap: 1px;
    min-width: 0;
  }

  strong,
  small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  strong {
    font-size: 15px;
    line-height: 21px;
    font-weight: 500;
  }

  small {
    color: var(--muted);
    font-size: 13px;
    line-height: 18px;
    font-weight: 400;
  }
`

const Caption = styled.figcaption`
  display: grid;
  grid-template-columns: 104px 28px minmax(0, 1fr);
  gap: 14px;
  padding-bottom: 10px;
  color: var(--faint);
  font-size: 13px;
  line-height: 18px;

  span:last-child {
    grid-column: 3;
  }

  @media (max-width: 480px) {
    grid-template-columns: 96px 14px minmax(0, 1fr);
    gap: 10px;
  }
`

const SHOWN = 5

const LATEST = {
  status: ['Registered'],
  disputed: ['false'],
  text: '',
  orderDirection: 'desc',
  page: 1,
  chainFilters: [],
}

/**
 * The latest accepted tokens and tags, taken in turns, one per address and per name: real entries,
 * and a picture that shows both kinds.
 */
const pickNamed = (tokens: GraphItem[], tags: GraphItem[]): GraphItem[] => {
  const seen = new Set<string>()
  const pick = (items: GraphItem[]) =>
    items.filter((item) => {
      const keys = [
        getEntryName(item).title,
        getEntryContract(item)?.toLowerCase() ?? '',
      ]
      if (keys.some((key) => !key || seen.has(key))) return false
      keys.forEach((key) => seen.add(key))
      return true
    })
  const queues = [pick(tokens), pick(tags)]
  const picked: GraphItem[] = []
  for (
    let turn = 0;
    picked.length < SHOWN && queues.some((queue) => queue.length > 0);
    turn++
  ) {
    const next = queues[turn % 2].shift()
    if (next) picked.push(next)
  }
  return picked
}

const NamedAddresses: React.FC = () => {
  const tokens = useItemsQuery({ ...LATEST, registryName: 'tokens' })
  const tags = useItemsQuery({ ...LATEST, registryName: 'single-tags' })
  const isError = tokens.isError && tags.isError
  const data = tokens.data && tags.data
  const items = data
    ? pickNamed(tokens.data?.items ?? [], tags.data?.items ?? [])
    : []
  if (isError || (data && items.length === 0)) return null
  return (
    <Figure>
      <Caption>
        <span>An address</span>
        <span>What Scout knows</span>
      </Caption>
      <Rows aria-label="The latest names on Scout">
        {items.length === 0
          ? Array.from({ length: SHOWN }, (_, index) => (
              <Item key={index} aria-hidden="true">
                <Row as="div">
                  <Placeholder $width="100px" />
                  <Arrow />
                  <Named>
                    <Placeholder $width="36px" $height={36} $radius={10} />
                    <Placeholder $width="60%" />
                  </Named>
                </Row>
              </Item>
            ))
          : items.map((item, index) => {
              const { title, detail } = getEntryName(item)
              const facts = [
                detail,
                getEntryChain(item)?.name,
                registryDisplayNames[revRegistryMap[item.registryAddress]],
              ]
              return (
                <Item key={item.id}>
                  <Row to={buildItemPath(item.id)} state={{ fromApp: true }}>
                    <Raw>{shortAddress(getEntryContract(item) ?? '')}</Raw>
                    <Arrow
                      aria-hidden="true"
                      style={{ animationDelay: `${index * 0.35}s` }}
                    />
                    <Named>
                      <EntryLogo item={item} />
                      <span>
                        <strong title={title}>{title}</strong>
                        <small>{facts.filter(Boolean).join(' · ')}</small>
                      </span>
                    </Named>
                  </Row>
                </Item>
              )
            })}
      </Rows>
    </Figure>
  )
}

/* -------------------------------------------------------------- partners */

const Partners = styled.section`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px 40px;
  padding: 24px 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);

  p {
    margin: 0;
    color: var(--muted);
    font-size: 14px;
    line-height: 20px;
  }
`

const Logos = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 18px 36px;

  img {
    width: auto;
    opacity: 0.78;
  }

  /* Its logo is a mark without a name. */
  > span {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: #c6c7cf;
    font-size: 17px;
    font-weight: 500;
  }
`

const PARTNERS: Array<[name: string, src: string, height: number]> = [
  ['Etherscan', EtherscanLogo, 24],
  ['MetaMask', MetamaskLogo, 32],
  ['Ledger', LedgerLogo, 24],
  ['Blockscout', BlockscoutLogo, 19],
  ['Routescan', RoutescanLogo, 21],
  ['Otterscan', OtterscanLogo, 26],
]

export const Hero: React.FC<{ onSubmit: () => void }> = ({ onSubmit }) => {
  const openSearch = useSearch()
  return (
    <>
      <Section>
        <div>
          <Title>Know the contract before you sign</Title>
          <Lead>
            Scout gives smart contracts readable, verified names. Anyone can add
            an entry with a deposit, and anyone can challenge a wrong one.
          </Lead>
          <SearchField
            type="button"
            aria-haspopup="dialog"
            onClick={() => openSearch()}
          >
            <SearchIcon aria-hidden="true" focusable="false" />
            <span>Search an address, name or domain</span>
            <kbd aria-hidden="true">/</kbd>
          </SearchField>
          <Actions>
            <StyledButton type="button" onClick={onSubmit}>
              Submit an entry
            </StyledButton>
            <Link to="/guide">How it works</Link>
          </Actions>
        </div>
        <NamedAddresses />
      </Section>
      <Partners aria-label="Where Scout's names appear">
        <p>Scout’s names show up in</p>
        <Logos>
          {PARTNERS.map(([name, src, height]) => (
            <img key={name} src={src} alt={name} style={{ height }} />
          ))}
          <span>
            <img src={OpenscanLogo} alt="" style={{ height: 24 }} />
            Openscan
          </span>
        </Logos>
      </Partners>
    </>
  )
}
