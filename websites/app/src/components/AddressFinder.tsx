import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import styled from 'styled-components'
import Identicon from 'react-identicons'
import { Link, useNavigate } from 'react-router-dom'
import { isAddress } from 'viem'
import SearchIcon from 'svgs/icons/search.svg'
import { StyledButton } from 'components/Button'
import { Mono, timeAgo } from 'components/Entry'
import { useActiveAddresses } from 'hooks/useActiveAddresses'
import {
  addressPieces,
  AddressMatch,
  matchAddresses,
} from 'utils/activeAddresses'

const Form = styled.form`
  position: relative;
  display: flex;
  gap: 8px;
  max-width: 560px;

  button {
    min-height: 46px;
  }

  &[data-compact] {
    max-width: 440px;
  }
`

const Field = styled.label`
  display: flex;
  flex: 1;
  align-items: center;
  gap: 10px;
  min-width: 0;
  height: 46px;
  padding: 0 16px;
  border: 1px solid var(--line-strong);
  border-radius: 23px;
  background: var(--surface);
  cursor: text;

  svg {
    flex: none;
    width: 14px;
    height: 14px;
  }

  path {
    fill: var(--accent-hover);
  }

  input {
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0;
    border: none;
    background: none;
    color: var(--text);
    font: inherit;
    font-size: 16px;
    text-overflow: ellipsis;
  }

  input:focus,
  input:focus-visible {
    outline: none;
  }

  input::placeholder {
    color: var(--faint);
    opacity: 1;
  }

  &:focus-within {
    outline: 2px solid ${({ theme }) => theme.primaryBlue};
    outline-offset: 2px;
  }

  [data-compact] > & {
    height: 40px;
  }
`

const Found = styled.div`
  position: absolute;
  z-index: 20;
  top: calc(100% + 8px);
  right: 0;
  left: 0;
  max-height: min(56vh, 368px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 6px;
  border: 1px solid var(--line-strong);
  border-radius: 16px;
  background: var(--surface);
  box-shadow: ${({ theme }) => theme.shadowDropdown};
`

const Option = styled(Link)`
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 6px 10px;
  border-radius: 10px;
  color: var(--muted);

  canvas {
    flex: none;
    width: 24px !important;
    height: 24px !important;
    border-radius: 50%;
  }

  > :nth-child(2) {
    flex: 1;
    min-width: 0;
    font-size: 13px;
    white-space: nowrap;
  }

  mark {
    background: none;
    color: var(--text);
    font-weight: 600;
  }

  time {
    flex: none;
    color: var(--faint);
    font-size: 12.5px;
    white-space: nowrap;
  }

  &:hover,
  &[aria-selected='true'] {
    background: var(--raised);
  }

  /* Room for the whole address, or for its ends and what was typed. */
  [data-whole] {
    display: none;
  }

  @media (min-width: 560px) {
    [data-whole] {
      display: inline;
    }

    [data-short] {
      display: none;
    }
  }
`

/* The narrow finder has no room for the whole address and the time. */
const Address = styled(Mono)`
  [data-compact] && [data-whole] {
    display: none;
  }

  [data-compact] && [data-short] {
    display: inline;
  }
`

const Note = styled.p`
  margin: 0;
  padding: 10px;
  color: var(--muted);
  font-size: 14px;
  line-height: 20px;
  overflow-wrap: anywhere;
`

const Pieces: React.FC<{ match: AddressMatch; short?: boolean }> = ({
  match,
  short,
}) => (
  <>
    {addressPieces(match.address, match.marks, short).map(
      ({ text, marked }, index) =>
        marked ? (
          <mark key={index}>{text}</mark>
        ) : (
          <React.Fragment key={index}>{text}</React.Fragment>
        ),
    )}
  </>
)

const profilePath = (address: string) =>
  `/profile/pending?address=${encodeURIComponent(address)}`

const Row = React.memo<{
  match: AddressMatch
  id: string
  active: boolean
  onOpen: () => void
}>(({ match, id, active, onOpen }) => (
  <Option
    to={profilePath(match.address)}
    role="option"
    id={id}
    aria-selected={active}
    aria-label={match.address}
    tabIndex={-1}
    onMouseDown={(event) => event.preventDefault()}
    onClick={(event) => {
      if (!event.metaKey && !event.ctrlKey && !event.shiftKey) onOpen()
    }}
  >
    <Identicon string={match.address} size={24} />
    <Address>
      <span data-whole="">
        <Pieces match={match} />
      </span>
      <span data-short="">
        <Pieces match={match} short />
      </span>
    </Address>
    {match.at > 0 ? (
      <time dateTime={new Date(match.at * 1000).toISOString()}>
        active {timeAgo(match.at)}
      </time>
    ) : null}
  </Option>
))
Row.displayName = 'Row'

/**
 * Finds a profile by any part of its address while it is typed, among the addresses that did
 * something on Scout. A full address or an ENS name opens whether or not it is one of them.
 */
export const AddressFinder: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const id = useId()
  const navigate = useNavigate()
  const { data: people, isError } = useActiveAddresses()

  const typed = text.trim()
  const complete = isAddress(typed, { strict: false })
  // Null for a name: there is nothing to look through, Enter looks it up.
  const matches = useMemo(
    () => matchAddresses(typed, people ?? []),
    [typed, people],
  )
  const shown = open && matches !== null
  const rows = shown ? matches : []
  const optionId = (index: number) => `${id}-${index}`

  useEffect(() => setActive(0), [typed])
  useEffect(() => {
    if (shown)
      listRef.current
        ?.querySelector('[aria-selected="true"]')
        ?.scrollIntoView({ block: 'nearest' })
  }, [active, shown])

  const finish = React.useCallback(() => {
    setText('')
    setOpen(false)
    inputRef.current?.blur()
  }, [])

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!typed) return
    const target = complete || matches === null ? typed : rows[active]?.address
    if (target) {
      navigate(profilePath(target))
      finish()
    } else {
      // Part of an address with no row to open: the note under the field says why.
      setOpen(true)
      inputRef.current?.focus()
    }
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape' && shown) {
      event.preventDefault()
      setOpen(false)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!matches?.length) return
      event.preventDefault()
      if (!shown) return setOpen(true)
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((active + step + rows.length) % rows.length)
    }
  }

  const note =
    isError && !people
      ? 'The suggestions did not load. A full address or an ENS name still opens.'
      : !people
        ? 'Loading the addresses…'
        : complete
          ? 'This address has done nothing on Scout yet. You can still open it.'
          : `Nobody active on Scout has “${typed}” in their address.`

  return (
    <Form
      role="search"
      onSubmit={submit}
      data-compact={compact ? '' : undefined}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <Field>
        <SearchIcon aria-hidden="true" focusable="false" />
        <input
          ref={inputRef}
          role="combobox"
          aria-label="Find a profile by address or ENS name"
          aria-autocomplete="list"
          aria-expanded={rows.length > 0}
          aria-controls={`${id}-list`}
          aria-activedescendant={rows.length > 0 ? optionId(active) : undefined}
          placeholder={
            compact
              ? 'Find another address'
              : 'Any part of an address, or name.eth'
          }
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
      </Field>
      {compact ? null : (
        <StyledButton type="submit" disabled={!typed}>
          Open
        </StyledButton>
      )}
      <span className="visually-hidden" role="status">
        {!shown
          ? ''
          : rows.length > 0
            ? `${rows.length} ${rows.length === 1 ? 'address' : 'addresses'}`
            : note}
      </span>
      {shown ? (
        <Found ref={listRef}>
          {rows.length > 0 ? (
            <div role="listbox" id={`${id}-list`} aria-label="Addresses">
              {rows.map((match, index) => (
                <Row
                  key={match.address}
                  match={match}
                  id={optionId(index)}
                  active={index === active}
                  onOpen={finish}
                />
              ))}
            </div>
          ) : (
            <Note aria-hidden="true">{note}</Note>
          )}
        </Found>
      ) : null}
    </Form>
  )
}
