import React, { useCallback, useEffect, useState } from 'react'
import styled from 'styled-components'
import { Link, useLocation } from 'react-router-dom'

import HamburgerIcon from 'svgs/header/hamburger.svg'
import CloseIcon from 'svgs/icons/close.svg'
import { AttentionBadge, AttentionDot } from 'components/Attention'
import OverlayPortal from 'components/OverlayPortal'
import { useDialog } from 'hooks/useDialog'
import { useLockOverlayScroll } from 'hooks/useLockOverlayScroll'
import { BREAKPOINT_HEADER_DESKTOP } from 'styles/landscapeStyle'

import { NavEntry, useNavEntries } from './HeaderNav'
import IconButton from './IconButton'

const Anchor = styled.span`
  position: relative;
  display: flex;
`

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  background: ${({ theme }) => theme.modalOverlay};
`

const Sheet = styled.div`
  display: flex;
  flex-direction: column;
  max-height: 100dvh;
  overflow-y: auto;
  padding: 0 16px 20px;
  border-bottom: 1px solid var(--line-strong);
  background: var(--surface);

  &:focus {
    outline: none;
  }
`

const SheetHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--header-height);
  flex: none;
  font-size: 15px;
  font-weight: 500;
`

const Nav = styled.nav`
  display: flex;
  flex-direction: column;
`

const Row = styled(Link)`
  display: flex;
  align-items: center;
  min-height: 48px;
  padding: 0 12px;
  border-radius: var(--radius);
  color: var(--text);
  font-size: 16px;
  font-weight: 500;

  &:hover {
    background: var(--raised);
  }

  &[aria-current='page'] {
    background: rgba(255, 255, 255, 0.09);
  }
`

const HelpRow = styled.button`
  display: flex;
  align-items: center;
  min-height: 48px;
  padding: 0 12px;
  border: none;
  border-radius: var(--radius);
  background: none;
  color: var(--text);
  font-size: 16px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;

  &:hover {
    background: var(--raised);
  }
`

const Divider = styled.hr`
  width: 100%;
  margin: 8px 0;
`

/** Below the width of the full navigation: one button, and every destination in a sheet under it. */
const HeaderMenu: React.FC<{ onHelp: () => void }> = ({ onHelp }) => {
  const [isOpen, setIsOpen] = useState(false)
  const close = useCallback(() => setIsOpen(false), [])
  const { pathname } = useLocation()
  const { lists, pages } = useNavEntries()
  const { dialogProps } = useDialog<HTMLDivElement>(isOpen, close)
  useLockOverlayScroll(isOpen)

  // Any navigation (an entry, Back) closes it.
  useEffect(() => close(), [pathname, close])

  // Widening the window, or turning a tablet, brings the full navigation back.
  useEffect(() => {
    if (!isOpen) return
    const query = window.matchMedia(
      `(min-width: ${BREAKPOINT_HEADER_DESKTOP}px)`,
    )
    const onChange = () => query.matches && close()
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [isOpen, close])

  const row = ({ to, label, isCurrent, hasBadge }: NavEntry) => (
    <Row
      key={label}
      to={to}
      onClick={close}
      aria-current={isCurrent ? 'page' : undefined}
    >
      {label}
      {hasBadge ? <AttentionBadge /> : null}
    </Row>
  )

  return (
    <Anchor>
      <IconButton
        aria-label="Menu"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
      >
        <HamburgerIcon aria-hidden="true" focusable="false" />
      </IconButton>
      <AttentionDot />
      {isOpen ? (
        <OverlayPortal>
          <Backdrop
            onClick={(event) => {
              if (event.target === event.currentTarget) close()
            }}
          >
            <Sheet {...dialogProps} aria-label="Menu">
              <SheetHeader>
                <span />
                <IconButton aria-label="Close menu" onClick={close}>
                  <CloseIcon aria-hidden="true" focusable="false" />
                </IconButton>
              </SheetHeader>
              <Nav aria-label="Main">
                {row({
                  to: '/home',
                  label: 'Home',
                  isCurrent: pathname === '/home',
                })}
                {lists.map(row)}
                <Divider />
                {pages.map(row)}
                <HelpRow
                  type="button"
                  onClick={() => {
                    close()
                    onHelp()
                  }}
                >
                  Help
                </HelpRow>
              </Nav>
            </Sheet>
          </Backdrop>
        </OverlayPortal>
      ) : null}
    </Anchor>
  )
}

export default HeaderMenu
