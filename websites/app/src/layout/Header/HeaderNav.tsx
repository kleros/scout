import React from 'react'
import styled from 'styled-components'
import { Link, useLocation } from 'react-router-dom'
import { useAccount } from 'wagmi'

import SearchIcon from 'svgs/icons/search.svg'
import { AttentionBadge } from 'components/Attention'
import { useSearch } from 'components/Search'
import { lamp } from 'styles/light'
import { registryList } from 'utils/items'

/** "Profile" is the current page: the profile without an address (not connected), or the connected wallet's own. */
export const isOwnProfilePage = (
  pathname: string,
  search: string,
  connectedAddress?: string,
) => {
  if (!pathname.startsWith('/profile')) return false
  const userAddressParam = new URLSearchParams(search).get('address')
  return connectedAddress
    ? userAddressParam === connectedAddress.toLowerCase()
    : !userAddressParam
}

export interface NavEntry {
  to: string
  label: string
  isCurrent: boolean
  /** Shows how many cases wait for the connected wallet. */
  hasBadge?: boolean
}

/** The site's destinations: the four lists, then the pages about you and about Scout. */
export const useNavEntries = (): { lists: NavEntry[]; pages: NavEntry[] } => {
  const { address } = useAccount()
  const { pathname, search } = useLocation()
  const section = pathname.split('/')[1]
  return {
    lists: registryList.map(({ key, displayName }) => ({
      to: `/${key}`,
      label: displayName,
      isCurrent: section === key,
    })),
    pages: [
      {
        to: `/profile/pending${address ? `?address=${address.toLowerCase()}` : ''}`,
        label: 'Profile',
        isCurrent: isOwnProfilePage(pathname, search, address),
        hasBadge: true,
      },
      { to: '/rewards', label: 'Rewards', isCurrent: section === 'rewards' },
      { to: '/guide', label: 'Guide', isCurrent: section === 'guide' },
    ],
  }
}

const Pill = styled.nav`
  display: flex;
  align-items: center;
  gap: 2px;
  height: 42px;
  padding: 3px;
  border: 1px solid var(--line);
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.035);
`

const NavLink = styled(Link)`
  position: relative;
  display: flex;
  align-items: center;
  height: 34px;
  padding: 0 13px;
  border-radius: 9999px;
  color: var(--muted);
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  transition:
    background 0.18s var(--ease),
    color 0.18s var(--ease);

  &:hover {
    color: var(--text);
  }

  &[aria-current='page'] {
    background: rgba(255, 255, 255, 0.1);
    color: var(--text);
  }

  &[aria-current='page']::after {
    content: '';
    position: absolute;
    right: 22%;
    bottom: 0;
    left: 22%;
    height: 2px;
    border-radius: 2px;
    ${lamp}
  }
`

const SearchButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 34px;
  padding: 0;
  border: none;
  border-radius: 9999px;
  background: none;
  color: var(--muted);
  cursor: pointer;

  svg {
    width: 15px;
    height: 15px;
    fill: currentColor;
  }

  svg [fill]:not([fill='none']) {
    fill: currentColor;
  }

  svg [stroke] {
    stroke: currentColor;
  }

  &:hover {
    background: rgba(255, 255, 255, 0.08);
    color: var(--text);
  }
`

const Divider = styled.span`
  width: 1px;
  height: 16px;
  margin: 0 6px;
  background: var(--line-strong);
`

const HeaderNav: React.FC = () => {
  const { lists, pages } = useNavEntries()
  const openSearch = useSearch()
  const link = ({ to, label, isCurrent, hasBadge }: NavEntry) => (
    <NavLink key={label} to={to} aria-current={isCurrent ? 'page' : undefined}>
      {label}
      {hasBadge ? <AttentionBadge /> : null}
    </NavLink>
  )
  return (
    <Pill aria-label="Main">
      <SearchButton
        type="button"
        aria-label="Search"
        aria-haspopup="dialog"
        title="Search (press /)"
        onClick={() => openSearch()}
      >
        <SearchIcon aria-hidden="true" focusable="false" />
      </SearchButton>
      {lists.map(link)}
      <Divider aria-hidden="true" />
      {pages.map(link)}
    </Pill>
  )
}

export default HeaderNav
