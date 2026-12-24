import React from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import { SCOUT_APP_URL } from 'consts/urls'
import Sections from './Sections'
import { ButtonLink } from 'components/Button'
import { external } from 'components/Page'
import ScoutMark from 'svgs/header/scout-mark.svg'
import ScoutWordmark from 'svgs/header/scout-wordmark.svg'
import { glassButton, glassButtonHover } from 'styles/light'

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
 * The winged horse exactly as Kleros draws it, and the name beside it in drawn capitals, spaced like
 * the KLEROS wordmark's: a third of the drawing's height.
 */
const Logo = styled(Link)`
  display: flex;
  align-items: center;
  justify-self: start;
  gap: 12px;
  color: var(--text);
  transition: opacity 0.18s var(--ease);

  &:hover {
    opacity: 0.8;
  }

  svg {
    width: auto;
    height: 36px;
  }

  svg[data-word] {
    height: 14px;
  }
`

const OpenApp = styled(ButtonLink)`
  justify-self: end;
  min-height: 38px;
  padding: 7px 18px;
  font-size: 14px;
  ${glassButton}

  &:hover {
    ${glassButtonHover}
  }

  @media (min-width: 761px) {
    grid-column: 3;
  }
`

const Header: React.FC = () => (
  <Bar>
    <Logo to="/" aria-label="Kleros Scout, home">
      <ScoutMark aria-hidden="true" focusable="false" />
      <ScoutWordmark aria-hidden="true" focusable="false" data-word="" />
    </Logo>
    <Sections />
    <OpenApp href={SCOUT_APP_URL} {...external}>
      Open Scout
    </OpenApp>
  </Bar>
)

export default Header
