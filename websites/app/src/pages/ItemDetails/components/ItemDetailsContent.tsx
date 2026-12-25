import React, { useId, useRef } from 'react'
import styled from 'styled-components'
import { lamp } from 'styles/light'
import { useSearchParams } from 'react-router-dom'
import { Address } from 'viem'
import CourtCase from './CourtCase'
import EntryFields from './EntryFields'
import EvidenceTab from './Tabs/EvidenceTab'
import { AppealInfo } from 'utils/itemDetails'

const TAB_KEYS = ['details', 'evidence'] as const
type TabKey = (typeof TAB_KEYS)[number]

const TabList = styled.div`
  display: flex;
  gap: 24px;
  border-bottom: 1px solid var(--line);
`

const TabButton = styled.button`
  position: relative;
  display: inline-flex;
  align-items: baseline;
  gap: 7px;
  min-height: 44px;
  padding: 11px 0 9px;
  border: none;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: 15px;
  line-height: 20px;
  cursor: pointer;

  small {
    color: var(--faint);
    font-size: 13px;
  }

  &:hover {
    color: var(--text);
  }

  &[aria-selected='true'] {
    color: var(--text);
    font-weight: 500;
  }

  &[aria-selected='true']::after {
    content: '';
    position: absolute;
    right: 0;
    bottom: -1px;
    left: 0;
    height: 2px;
    border-radius: 2px;
    ${lamp}
  }

  &:focus-visible {
    outline-offset: -2px;
  }
`

const Pane = styled.div`
  display: grid;
  gap: 20px;
  margin-top: 20px;
`

interface ItemDetailsContentProps {
  detailsData: any
  statusCode: number | null
  now: number
  challengePeriodDuration: number | null
  shouldShowCrowdfunding: boolean
  appeal: AppealInfo | null
  appealCost: bigint | null | undefined
  registryParameters: any
  registryAddress: string
  appealDataFailed: boolean
  retryingAppealData: boolean
  onRetryAppealData: () => void
  evidences: any[]
  itemID: string
  compositeItemId: string
}

const ItemDetailsContent: React.FC<ItemDetailsContentProps> = ({
  detailsData,
  statusCode,
  now,
  challengePeriodDuration,
  shouldShowCrowdfunding,
  appeal,
  appealCost,
  registryParameters,
  registryAddress,
  appealDataFailed,
  retryingAppealData,
  onRetryAppealData,
  evidences,
  itemID,
  compositeItemId,
}) => {
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')
  const currentTabKey: TabKey = TAB_KEYS.includes(tabParam as TabKey)
    ? (tabParam as TabKey)
    : 'details'
  const currentTab = TAB_KEYS.indexOf(currentTabKey)
  const idPrefix = useId()
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const setTab = (key: TabKey) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        // Omit ?tab= when on the default tab to keep canonical URLs clean.
        if (key === 'details') next.delete('tab')
        else next.set('tab', key)
        return next
      },
      // Switching tabs replaces the history entry, so Back and Return leave the item in one step.
      { replace: true },
    )
  }

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: 'details', label: 'Entry' },
    { key: 'evidence', label: 'Evidence', count: evidences.length },
  ]

  // Arrow keys, Home and End move between the tabs (WAI-ARIA tabs pattern, automatic activation).
  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number | null = null
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = tabs.length - 1
    if (next === null) return
    event.preventDefault()
    setTab(tabs[next].key)
    tabRefs.current[next]?.focus()
  }

  const tabId = (key: TabKey) => `${idPrefix}-tab-${key}`
  const panelId = `${idPrefix}-panel`

  return (
    <>
      <TabList role="tablist" aria-label="Parts of the entry">
        {tabs.map((tab, i) => (
          <TabButton
            key={tab.key}
            ref={(element) => {
              tabRefs.current[i] = element
            }}
            type="button"
            role="tab"
            id={tabId(tab.key)}
            aria-selected={i === currentTab}
            aria-controls={panelId}
            tabIndex={i === currentTab ? 0 : -1}
            onClick={() => setTab(tab.key)}
            onKeyDown={(event) => handleTabKeyDown(event, i)}
          >
            {tab.label}
            {tab.count === undefined ? null : <small>{tab.count}</small>}
          </TabButton>
        ))}
      </TabList>

      <Pane role="tabpanel" id={panelId} aria-labelledby={tabId(currentTabKey)}>
        {currentTab === 0 ? (
          <>
            <EntryFields item={detailsData} />
            <CourtCase
              reason={evidences.filter(({ partyRole, isLatest }) => isLatest && partyRole === 'Challenger').pop()}
              onReadEvidence={() => setTab('evidence')}
            detailsData={detailsData}
            statusCode={statusCode}
            now={now}
            challengePeriodDuration={challengePeriodDuration}
            shouldShowCrowdfunding={shouldShowCrowdfunding}
            appeal={appeal}
            appealCost={appealCost}
            registryParameters={registryParameters}
            registryAddress={registryAddress}
            appealDataFailed={appealDataFailed}
            retryingAppealData={retryingAppealData}
            onRetryAppealData={onRetryAppealData}
          />
          </>
        ) : (
          <EvidenceTab
              evidences={evidences}
              registryAddress={registryAddress as Address}
              itemID={itemID}
              compositeItemId={compositeItemId}
              hasOpenRequest={
                detailsData.status === 'RegistrationRequested' || detailsData.status === 'ClearingRequested'
              }
            />
        )}
      </Pane>
    </>
  )
}

export default ItemDetailsContent
