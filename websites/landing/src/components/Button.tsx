import styled, { css } from 'styled-components'
import { Link } from 'react-router-dom'
import { edgeTransition, litButton, litButtonHover } from 'styles/light'

const base = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 48px;
  padding: 11px 22px;
  border-radius: 9999px;
  font-family: var(--font-sans);
  font-size: 15px;
  font-weight: 500;
  line-height: 22px;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  transition:
    background 0.18s var(--ease),
    border-color 0.18s var(--ease),
    ${edgeTransition};

  svg {
    flex: none;
  }
`

const primary = css`
  border: 1px solid transparent;
  color: #ffffff;
  ${litButton}

  &:hover {
    ${litButtonHover}
  }
`

const secondary = css`
  border: 1px solid var(--line-strong);
  background: transparent;
  color: var(--text);

  &:hover {
    border-color: rgba(255, 255, 255, 0.28);
    background: var(--raised);
  }
`

interface Props {
  $secondary?: boolean
}

const styles = css<Props>`
  ${base}
  ${({ $secondary }) => ($secondary ? secondary : primary)}
`

export const Button = styled.button<Props>`
  ${styles}
`

/** A link that looks like Button: one element, so one tab stop and one name for screen readers. */
export const ButtonLink = styled.a<Props>`
  ${styles}
`

/** The same, for a page of this site (client-side navigation). */
export const ButtonRouterLink = styled(Link)<Props>`
  ${styles}
`
