import React from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'

import ScoutMark from 'svgs/header/scout-mark.svg'
import ScoutWordmark from 'svgs/header/scout-wordmark.svg'

/*
 * The winged horse exactly as Kleros draws it, and the name beside it in drawn capitals, spaced like
 * the KLEROS wordmark's: a third of the drawing's height.
 */
const LogoLink = styled(Link)`
  display: flex;
  align-items: center;
  flex: none;
  gap: 12px;
  color: var(--text);
  transition: opacity 0.18s var(--ease);

  &:hover {
    opacity: 0.8;
  }

  svg {
    display: block;
    flex: none;
    width: auto;
    height: 36px;
  }

  svg[data-word] {
    height: 14px;
  }
`

const Logo: React.FC = () => (
  <LogoLink to="/home" aria-label="Kleros Scout, home">
    <ScoutMark aria-hidden="true" focusable="false" />
    <ScoutWordmark aria-hidden="true" focusable="false" data-word="" />
  </LogoLink>
)

export default Logo
