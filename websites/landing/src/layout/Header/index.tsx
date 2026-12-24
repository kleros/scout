import React from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import { SCOUT_APP_URL } from 'consts/urls'
import Sections from './Sections'
import { ButtonLink } from 'components/Button'
import { external } from 'components/Page'
import ScoutMark from 'svgs/header/scout-mark.svg'

/* On a phone the pages take a line of their own under the name, so nothing hides behind a menu. */
const Bar = styled.header`
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 8px 16px;
  width: 100%;
  max-width: var(--page-width);
  min-height: var(--header-height);
  margin: 0 auto;
  padding: 10px var(--page-padding);

  > nav {
    grid-column: 2;
    grid-row: 1;
  }

  @media (max-width: 760px) {
    grid-template-columns: 1fr auto;

    > nav {
      grid-column: 1 / -1;
      grid-row: 2;
    }
  }
`

/*
 * The winged horse exactly as Kleros draws it, and the name beside it in capitals. Only the drawing
 * is the brand: the name is live text in the site's own face, a third of the drawing's height.
 */
const Logo = styled(Link)`
  display: flex;
  align-items: center;
  justify-self: start;
  gap: 10px;
  color: var(--text);
  font-size: 17px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  transition: opacity 0.18s var(--ease);

  &:hover {
    opacity: 0.8;
  }

  svg {
    width: auto;
    height: 36px;
  }

  /* The space after the last letter is not part of the word. */
  span {
    margin-right: -0.1em;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
`

const OpenApp = styled(ButtonLink)`
  justify-self: end;
  min-height: 38px;
  padding: 7px 18px;
  font-size: 14px;

  @media (min-width: 761px) {
    grid-column: 3;
  }
`

const Header: React.FC = () => (
  <Bar>
    <Logo to="/" aria-label="Kleros Scout, home">
      <ScoutMark aria-hidden="true" focusable="false" />
      <span aria-hidden="true">Scout</span>
    </Logo>
    <Sections />
    <OpenApp href={SCOUT_APP_URL} {...external}>
      Open Scout
    </OpenApp>
  </Bar>
)

export default Header
