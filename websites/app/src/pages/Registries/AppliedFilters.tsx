import React from 'react'
import styled from 'styled-components'
import {
  ALL_NETWORK_FILTERS,
  DATE_RANGE_PRESETS,
  FilterSlice,
  getListView,
} from 'context/FilterContext'
import { getChainName } from 'utils/chains'
import { readableStatusMap } from 'utils/items'

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`

const Chip = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  padding: 5px 12px;
  border: 1px solid var(--line-strong);
  border-radius: 9999px;
  background: var(--accent-soft);
  color: var(--text);
  font: inherit;
  font-size: 13px;
  line-height: 18px;
  cursor: pointer;
  transition: border-color 0.18s var(--ease);

  &:hover {
    border-color: var(--accent);
  }

  span[aria-hidden] {
    color: var(--muted);
    font-size: 16px;
    line-height: 1;
  }
`

const Clear = styled.button`
  min-height: 32px;
  padding: 0 6px;
  border: none;
  background: none;
  color: var(--accent);
  font: inherit;
  font-size: 13px;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

const networkName = (id: string) =>
  id === 'unknown' ? 'Unknown networks' : (getChainName(id) ?? `Chain ${id}`)

const joined = (names: string[]) =>
  names.length > 3
    ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`
    : names.join(', ')

/** The filters the dialog set, each named and each removable, so a short list never looks complete. */
const AppliedFilters: React.FC<{ filters: FilterSlice }> = ({ filters }) => {
  const chips: { label: string; remove: () => void }[] = []
  const { status, disputed, chainFilters } = filters
  if (!getListView(filters)) {
    const names = status.map((value) => readableStatusMap[value] ?? value)
    const kind =
      disputed.length === 1
        ? disputed[0] === 'true'
          ? ', challenged'
          : ', not challenged'
        : ''
    chips.push({
      label: `${joined(names) || 'No status'}${kind}`,
      remove: () =>
        filters.setView({
          status: ['Registered', 'RegistrationRequested', 'ClearingRequested'],
          disputed: ['true', 'false'],
        }),
    })
  }
  if (filters.hasEverBeenDisputed)
    chips.push({
      label: 'Challenged before',
      remove: () => filters.toggleHasEverBeenDisputed(),
    })
  if (filters.dateRange !== 'all') {
    const { customDateFrom: from, customDateTo: to } = filters
    const label =
      filters.dateRange === 'custom'
        ? from && to
          ? `${from} to ${to}`
          : from
            ? `Since ${from}`
            : to
              ? `Until ${to}`
              : 'Custom dates'
        : (DATE_RANGE_PRESETS.find(({ value }) => value === filters.dateRange)
            ?.label ?? 'Dates')
    chips.push({ label, remove: () => filters.setDateRange('all') })
  }
  if (chainFilters.length < ALL_NETWORK_FILTERS.length) {
    const missing = ALL_NETWORK_FILTERS.filter(
      (id) => !chainFilters.includes(id),
    )
    const label =
      chainFilters.length === 0
        ? 'No network'
        : missing.length < 3 && chainFilters.length > 3
          ? `Not ${missing.map(networkName).join(' or ')}`
          : joined(chainFilters.map(networkName))
    chips.push({
      label,
      remove: () => filters.setChainFilters(ALL_NETWORK_FILTERS),
    })
  }
  if (chips.length === 0) return null
  return (
    <Row role="group" aria-label="Filters in use">
      {chips.map(({ label, remove }) => (
        <Chip
          key={label}
          type="button"
          onClick={remove}
          aria-label={`Remove filter: ${label}`}
        >
          {label}
          <span aria-hidden="true">×</span>
        </Chip>
      ))}
      {chips.length > 1 ? (
        <Clear type="button" onClick={filters.resetFilters}>
          Clear all
        </Clear>
      ) : null}
    </Row>
  )
}

export default AppliedFilters
