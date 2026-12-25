import React from 'react'
import styled from 'styled-components'
import { Link, useLocation } from 'react-router-dom'
import { EntryFacts, EntryLogo } from 'components/Entry'
import { Panel, Placeholder } from 'components/Page'
import { CaseStatusLine } from 'components/Attention/CaseStatus'
import { getEntryName } from 'utils/entry'
import { buildItemPath, GraphItem, revRegistryMap } from 'utils/items'

/** The one box of a profile list; its rows are divided by lines. */
export const ProfileList = styled(Panel).attrs({ as: 'ul' })`
  margin: 0;
  padding: 0;
  overflow: hidden;
  list-style: none;
`

const Row = styled.li`
  position: relative;
  display: grid;
  grid-template-columns: 40px minmax(0, 1.5fr) minmax(0, 1fr) minmax(
      150px,
      auto
    );
  align-items: center;
  gap: 4px 16px;
  min-height: 72px;
  padding: 13px 20px;
  transition: background 0.18s var(--ease);

  & + & {
    border-top: 1px solid var(--line);
  }

  &:hover {
    background: var(--raised);
  }

  @media (max-width: 900px) {
    grid-template-columns: 40px minmax(0, 1fr) auto;
    gap: 6px 12px;
    align-items: start;
    padding: 14px 16px;
  }
`

const Words = styled.div`
  display: grid;
  gap: 2px;
  min-width: 0;

  /* A narrow screen shows all of it on more lines rather than a part of it on one. */
  @media (max-width: 900px) {
    && * {
      white-space: normal;
      overflow-wrap: anywhere;
    }
  }
`

const Name = styled.div`
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  font-size: 15px;
  line-height: 21px;

  > * {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @media (max-width: 900px) {
    flex-wrap: wrap;
    gap: 0 8px;
  }

  > span {
    flex: 0 1 auto;
    color: var(--muted);
    font-size: 14px;
  }
`

/* The whole row opens the entry; the links inside it stay their own. */
const Open = styled(Link)`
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
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
`

const Notes = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 8px;
  min-width: 0;
  color: var(--muted);
  font-size: 13px;
  line-height: 20px;

  > * {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    max-width: 100%;
  }

  > *:not(:last-child)::after {
    content: '·';
    margin-left: 3px;
    color: var(--faint);
  }

  a {
    position: relative;
    z-index: 1;
    font-size: 13px;
  }

  @media (max-width: 900px) {
    grid-column: 2 / -1;
    grid-row: 2;
  }
`

const Standing = styled.div`
  display: grid;
  justify-items: end;
  gap: 2px;
  font-size: 13px;
  line-height: 20px;
  text-align: right;
  white-space: nowrap;

  small {
    color: var(--muted);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }
`

const Call = styled.div`
  grid-column: 2 / -1;
`

interface Props {
  item: GraphItem
  /** The profile tab to come back to. */
  tab: string
  /** What this address has to do with the entry. */
  notes: React.ReactNode[]
  /** Where the entry stands, and since or until when. */
  children: React.ReactNode
  /** Say what the connected wallet has to do about it, if anything. */
  live?: boolean
}

const ProfileRow: React.FC<Props> = ({ item, tab, notes, children, live }) => {
  const location = useLocation()
  const { title, detail } = getEntryName(item)
  return (
    <Row>
      <EntryLogo item={item} size={40} />
      <Words>
        <Name>
          <Open
            to={buildItemPath(item.id)}
            state={{
              fromApp: true,
              from: 'profile',
              profileTab: tab,
              profileSearch: location.search,
            }}
            title={title}
          >
            {title}
          </Open>
          {detail && revRegistryMap[item.registryAddress] !== 'tags-queries' ? (
            <span title={detail}>{detail}</span>
          ) : null}
        </Name>
        <EntryFacts item={item} />
      </Words>
      <Notes>
        {notes.filter(Boolean).map((note, index) => (
          <span key={index}>{note}</span>
        ))}
      </Notes>
      <Standing>{children}</Standing>
      {live ? (
        <Call>
          <CaseStatusLine itemId={item.id} />
        </Call>
      ) : null}
    </Row>
  )
}

export const LoadingProfileRows: React.FC = () => (
  <ProfileList aria-busy="true" aria-label="Loading">
    {[46, 34, 52, 40, 30].map((width) => (
      <Row key={width} aria-hidden="true">
        <Placeholder $height={40} $radius={11} />
        <Words>
          <Placeholder $width={`${width}%`} />
          <Placeholder $width={`${width + 22}%`} $height={11} />
        </Words>
        <Notes as="div">
          <Placeholder $width="140px" $height={11} />
        </Notes>
        <Standing>
          <Placeholder $width="92px" />
        </Standing>
      </Row>
    ))}
  </ProfileList>
)

export default ProfileRow
