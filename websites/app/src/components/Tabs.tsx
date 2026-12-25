import React from 'react'
import styled from 'styled-components'
import { lamp } from 'styles/light'
import { formatNumber } from 'components/Page'

const Strip = styled.div`
  display: flex;
  gap: 24px;
  overflow-x: auto;
  scrollbar-width: none;
  border-bottom: 1px solid var(--line);

  &::-webkit-scrollbar {
    display: none;
  }

  @media (max-width: 700px) {
    gap: 20px;
    margin: 0 calc(-1 * var(--page-padding));
    padding: 0 var(--page-padding);
  }
`

const Tab = styled.button`
  position: relative;
  flex: none;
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
  font-size: 14px;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;
  transition:
    color 0.18s var(--ease),
    border-color 0.18s var(--ease);

  small {
    color: var(--faint);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }

  &:hover {
    color: var(--text);
  }

  &[aria-pressed='true'] {
    color: var(--text);
    font-weight: 500;
  }

  &[aria-pressed='true']::after {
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

export interface TabItem<Key extends string> {
  key: Key
  label: string
  /** How many entries the tab holds; left out while unknown. */
  count?: number
}

/** Parts of one list, one shown at a time, with how much each holds. */
export function Tabs<Key extends string>({
  label,
  items,
  value,
  onChange,
  className,
}: {
  label: string
  items: TabItem<Key>[]
  value: Key | undefined
  onChange: (key: Key) => void
  className?: string
}) {
  return (
    <Strip role="group" aria-label={label} className={className}>
      {items.map((item) => (
        <Tab
          key={item.key}
          type="button"
          aria-pressed={item.key === value}
          onClick={() => onChange(item.key)}
        >
          {item.label}
          {item.count === undefined ? null : (
            <small>{formatNumber(item.count)}</small>
          )}
        </Tab>
      ))}
    </Strip>
  )
}
