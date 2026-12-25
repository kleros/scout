import React, { useCallback, useEffect, useState } from 'react'
import styled from 'styled-components'
import { useLocation } from 'react-router-dom'
import { useAccount } from 'wagmi'

import SearchIcon from 'svgs/icons/search.svg'
import HelpIcon from 'svgs/menu-icons/help.svg'
import NotificationsIcon from 'svgs/menu-icons/notifications.svg'
import SettingsIcon from 'svgs/menu-icons/settings.svg'

import ConnectWallet from 'components/ConnectWallet'
import AccountDisplay from 'components/ConnectWallet/AccountDisplay'
import OverlayPortal from 'components/OverlayPortal'
import { useSearch } from 'components/Search'
import { DEFAULT_CHAIN } from 'consts/chains'
import { NOTIFY_ENABLED } from 'consts/notify'
import { useLockOverlayScroll } from 'hooks/useLockOverlayScroll'
import {
  useNotificationsInbox,
  useNotifyConfig,
  useNotifyProfile,
} from 'hooks/useNotifications'
import { BREAKPOINT_HEADER_DESKTOP } from 'styles/landscapeStyle'

import HeaderMenu from './HeaderMenu'
import HeaderNav from './HeaderNav'
import IconButton from './IconButton'
import Logo from './Logo'
import Help from './panels/Help'
import NotificationsPanel from './panels/NotificationsPanel'
import Settings from './panels/Settings'

const WIDE = `@media (min-width: ${BREAKPOINT_HEADER_DESKTOP}px)`

// z-index 40: above page content (form fields use up to 10 and 100 inside their own z-index 1 context),
// below the dimmed overlays and modals (portalled to body at 9999, ModalComponents at 50, confirmation at 1000).
const Bar = styled.header<{ $isScrolled: boolean }>`
  position: sticky;
  z-index: 40;
  top: 0;
  width: 100%;
  border-bottom: 1px solid
    ${({ $isScrolled }) => ($isScrolled ? 'var(--line)' : 'transparent')};
  transition: border-color 0.18s var(--ease);

  /* The glass is a layer of its own, so nothing in the bar is positioned against it. */
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: rgba(7, 7, 13, 0.82);
    -webkit-backdrop-filter: blur(16px);
    backdrop-filter: blur(16px);
    opacity: ${({ $isScrolled }) => ($isScrolled ? 1 : 0)};
    transition: opacity 0.18s var(--ease);
  }

  /* The page keeps 80px of scroll-padding so focused content clears this bar. The bar's own controls are always
     on screen: without this, tabbing back into the header while scrolled would jump the page up. */
  a,
  button {
    scroll-margin-top: -80px;
  }
`

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  height: var(--header-height);
  max-width: var(--page-width);
  margin: 0 auto;
  padding: 0 var(--page-padding);
`

const Start = styled.div`
  display: flex;
  flex: 1;
  min-width: 0;
`

const Middle = styled.div`
  display: none;

  ${WIDE} {
    display: block;
  }
`

const End = styled.div`
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  min-width: max-content;
`

/* Search and the menu button stand in for the navigation pill where it does not fit. */
const Narrow = styled.span`
  display: contents;

  ${WIDE} {
    display: none;
  }
`

const Wide = styled.span`
  display: none;

  ${WIDE} {
    display: contents;
  }
`

const Wallet = styled.div`
  display: flex;
  align-items: center;
  margin: 0 4px;
`

/** The account chip opens the wallet panel. */
const AccountButton = styled.button`
  display: flex;
  padding: 0;
  border: none;
  border-radius: 9999px;
  background: none;
  color: inherit;
  cursor: pointer;
`

const Unread = styled.span`
  position: absolute;
  top: 3px;
  right: 3px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 8px;
  background: var(--accent-fill);
  color: #ffffff;
  font-size: 10.5px;
  font-weight: 600;
  line-height: 16px;
  text-align: center;
  pointer-events: none;
`

const PanelLayer = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(4, 4, 9, 0.4);
`

/** The bell, with the unread count; absent where the notification service is not available. */
const NotificationsButton: React.FC<{
  isOpen: boolean
  onOpen: () => void
}> = ({ isOpen, onOpen }) => {
  const config = useNotifyConfig()
  const profile = useNotifyProfile()
  const inbox = useNotificationsInbox(
    profile.data?.signedIn ? profile.data.address : undefined,
  )
  if (!config.isSuccess) return null
  const unread = inbox.data?.unread ?? profile.data?.unread ?? 0
  const label =
    unread > 0 ? `Notifications (${unread} unread)` : 'Notifications'
  return (
    <IconButton
      aria-label={label}
      title={label}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      onClick={onOpen}
    >
      <NotificationsIcon aria-hidden="true" focusable="false" />
      {unread > 0 ? (
        <Unread aria-hidden="true">{unread > 99 ? '99+' : unread}</Unread>
      ) : null}
    </IconButton>
  )
}

type OpenPanel =
  | 'help'
  | 'notifications'
  | 'account'
  | 'notification-settings'
  | null

const Header: React.FC = () => {
  const { hash } = useLocation()
  const { isConnected, chainId } = useAccount()
  const openSearch = useSearch()
  const [panel, setPanel] = useState<OpenPanel>(null)
  const [isScrolled, setIsScrolled] = useState(false)
  const close = useCallback(() => setPanel(null), [])
  const isSettingsOpen =
    panel === 'account' || panel === 'notification-settings'
  const isOnGnosis = chainId === DEFAULT_CHAIN

  useLockOverlayScroll(panel !== null)

  // Links to "#notifications" (in emails, on the profile) open the notification settings.
  useEffect(() => {
    if (hash.includes('#notifications')) setPanel('notification-settings')
  }, [hash])

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <Bar $isScrolled={isScrolled}>
      <Row>
        <Start>
          <Logo />
        </Start>
        <Middle>
          <HeaderNav />
        </Middle>
        <End>
          <Narrow>
            <IconButton
              aria-label="Search"
              aria-haspopup="dialog"
              onClick={() => openSearch()}
            >
              <SearchIcon aria-hidden="true" focusable="false" />
            </IconButton>
          </Narrow>
          <Wallet>
            {isConnected && isOnGnosis ? (
              <AccountButton
                type="button"
                aria-haspopup="dialog"
                aria-expanded={isSettingsOpen}
                onClick={() => setPanel('account')}
              >
                <span className="visually-hidden">Account </span>
                <AccountDisplay />
              </AccountButton>
            ) : (
              <ConnectWallet />
            )}
          </Wallet>
          {/* On another network the account chip gives its place to the switch: the gear keeps the panel reachable. */}
          {isConnected && !isOnGnosis ? (
            <IconButton
              aria-label="Account and settings"
              title="Account and settings"
              aria-haspopup="dialog"
              aria-expanded={isSettingsOpen}
              onClick={() => setPanel('account')}
            >
              <SettingsIcon aria-hidden="true" focusable="false" />
            </IconButton>
          ) : null}
          {NOTIFY_ENABLED ? (
            <NotificationsButton
              isOpen={panel === 'notifications'}
              onOpen={() => setPanel('notifications')}
            />
          ) : null}
          <Wide>
            <IconButton
              aria-label="Help"
              title="Help"
              aria-haspopup="dialog"
              aria-expanded={panel === 'help'}
              onClick={() => setPanel('help')}
            >
              <HelpIcon aria-hidden="true" focusable="false" />
            </IconButton>
          </Wide>
          <Narrow>
            <HeaderMenu onHelp={() => setPanel('help')} />
          </Narrow>
        </End>
      </Row>
      {panel ? (
        <OverlayPortal>
          <PanelLayer>
            {panel === 'help' ? <Help toggleIsHelpOpen={close} /> : null}
            {panel === 'notifications' ? (
              <NotificationsPanel
                toggleIsNotificationsOpen={close}
                openSettings={() => setPanel('notification-settings')}
              />
            ) : null}
            {isSettingsOpen ? (
              <Settings
                key={panel}
                toggleIsSettingsOpen={close}
                initialTab={panel === 'notification-settings' ? 1 : 0}
              />
            ) : null}
          </PanelLayer>
        </OverlayPortal>
      ) : null}
    </Bar>
  )
}

export default Header
