import React from 'react'
import styled from 'styled-components'
import { NavLink } from 'react-router-dom'
import { lamp } from 'styles/light'

const Pill = styled.nav`
  display: flex;
  align-items: center;
  gap: 2px;
  height: 42px;
  padding: 3px;
  border: 1px solid var(--line);
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.035);

  @media (max-width: 760px) {
    width: 100%;
  }
`

// NavLink marks the current page with aria-current="page".
const StyledNavLink = styled(NavLink)`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 34px;
  padding: 0 16px;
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

  @media (max-width: 760px) {
    flex: 1;
    padding: 0 8px;
  }
`

const ITEMS = [
  { name: 'Home', path: '/' },
  { name: 'For users', path: '/for-users' },
  { name: 'For builders', path: '/for-builders' },
]

const Sections: React.FC = () => (
  <Pill aria-label="Main">
    {ITEMS.map(({ name, path }) => (
      <StyledNavLink key={path} to={path} end={path === '/'}>
        {name}
      </StyledNavLink>
    ))}
  </Pill>
)

export default Sections
