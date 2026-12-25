import React, { useId, useRef, useState } from 'react'
import styled from 'styled-components'

import { useLocation, useNavigate } from 'react-router-dom'
import { useClickAway } from 'react-use'

import { useDialog } from 'hooks/useDialog'

import { NOTIFY_ENABLED } from 'consts/notify'
import { useNotifyConfig } from 'hooks/useNotifications'

import { ISettings } from '../../types'
import Panel from '../Panel'

import General from './General'
import Notifications from './Notifications'

const Container = styled(Panel)`
  min-width: 320px;

  @media (max-width: 600px) {
    min-width: 0;
  }
`

const Title = styled.h2`
  margin: 0;
  padding: 18px 20px 0;
  font-size: 18px;
  line-height: 24px;
`

const Tabs = styled.div`
  display: flex;
  gap: 20px;
  margin: 10px 20px 0;
  border-bottom: 1px solid var(--line);
`

const Tab = styled.button<{ selected: boolean }>`
  margin: 0 0 -1px;
  padding: 10px 0;
  border: none;
  border-bottom: 2px solid
    ${({ selected }) => (selected ? 'var(--accent)' : 'transparent')};
  background: none;
  color: ${({ selected }) => (selected ? 'var(--text)' : 'var(--muted)')};
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;

  &:hover {
    color: var(--text);
  }
`

const TABS = ['Account', 'Notifications']

/** Account and Notifications, once the notification service has answered; Account alone otherwise. */
const SettingsTabs: React.FC<ISettings> = ({
  toggleIsSettingsOpen,
  initialTab,
}) => {
  const config = useNotifyConfig()
  const [tab, setTab] = useState(initialTab ?? 0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  if (!config.isSuccess) return <General {...{ toggleIsSettingsOpen }} />

  // Arrow keys move between tabs, as in any tab list.
  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const next =
      (index + (event.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length
    setTab(next)
    tabs.current[next]?.focus()
  }

  return (
    <>
      <Tabs role="tablist" aria-label="Settings">
        {TABS.map((label, index) => (
          <Tab
            key={label}
            ref={(element) => {
              tabs.current[index] = element
            }}
            id={`settings-tab-${index}`}
            type="button"
            role="tab"
            aria-selected={tab === index}
            aria-controls={`settings-panel-${index}`}
            tabIndex={tab === index ? 0 : -1}
            selected={tab === index}
            onClick={() => setTab(index)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {label}
          </Tab>
        ))}
      </Tabs>
      <div
        role="tabpanel"
        id={`settings-panel-${tab}`}
        aria-labelledby={`settings-tab-${tab}`}
      >
        {tab === 0 ? (
          <General {...{ toggleIsSettingsOpen }} />
        ) : (
          <Notifications />
        )}
      </div>
    </>
  )
}

const Settings: React.FC<ISettings> = ({
  toggleIsSettingsOpen,
  initialTab,
}) => {
  const location = useLocation()
  const navigate = useNavigate()
  const titleId = useId()
  const close = () => {
    toggleIsSettingsOpen(false)
    const search = new URLSearchParams(location.search)
    // The email confirmation page sends people here with ?notify=…; it goes with #notifications.
    if (NOTIFY_ENABLED && search.has('notify')) {
      search.delete('notify')
      const query = search.toString()
      navigate(`${location.pathname}${query ? `?${query}` : ''}`, {
        replace: true,
      })
    } else if (location.hash.includes('#notifications'))
      navigate(`${location.pathname}${location.search}`, { replace: true })
  }
  // Focus moves into the panel, Tab stays inside, Escape closes it and focus goes back to the button that opened it.
  const { ref, dialogProps } = useDialog(true, close)
  useClickAway(ref, close)

  return (
    <Container {...dialogProps} aria-labelledby={titleId}>
      <Title id={titleId}>{NOTIFY_ENABLED ? 'Settings' : 'Account'}</Title>
      {NOTIFY_ENABLED ? (
        <SettingsTabs {...{ toggleIsSettingsOpen, initialTab }} />
      ) : (
        <General {...{ toggleIsSettingsOpen }} />
      )}
    </Container>
  )
}

export default Settings
