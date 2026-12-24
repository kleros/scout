import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import styled from 'styled-components'
import { useDebounce } from 'react-use'
import { Link, useLocation } from 'react-router-dom'
import SearchIcon from 'svgs/icons/search.svg'
import CloseIcon from 'svgs/icons/close.svg'
import { StyledButton } from 'components/Button'
import { EntryRow, EntryStatus } from 'components/Entry'
import ErrorState from 'components/ErrorState'
import OverlayPortal from 'components/OverlayPortal'
import { SubmissionSelectionModal } from 'components/SubmissionSelectionModal'
import { useDialog } from 'hooks/useDialog'
import { useItemsQuery } from 'hooks/queries/useItemsQuery'
import { useLockOverlayScroll } from 'hooks/useLockOverlayScroll'
import { GraphItem, registryList } from 'utils/items'
import { shortAddress } from 'utils/entry'

/** The search shows this many matches, newest first; the query asks for one more to know there are more. */
const SEARCH_LIMIT = 20

const ALL_LISTS = registryList.map(({ key }) => key)

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: min(12vh, 112px) 16px 16px;
  background: ${({ theme }) => theme.modalOverlay};

  @media (max-width: 600px) {
    padding: 0;
  }
`

const Panel = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 680px;
  max-height: min(76vh, 720px);
  overflow: hidden;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: ${({ theme }) => theme.shadowModal};

  &:focus {
    outline: none;
  }

  @media (max-width: 600px) {
    height: 100dvh;
    max-height: none;
    border: none;
    border-radius: 0;
  }
`

const Field = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex: none;
  height: 60px;
  padding: 0 12px 0 18px;
  border-bottom: 1px solid var(--line);

  > svg {
    flex: none;
    width: 16px;
    height: 16px;
  }

  > svg path {
    fill: var(--muted);
  }
`

const Input = styled.input`
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: none;
  background: none;
  color: var(--text);
  font-size: 16px;

  &:focus,
  &:focus-visible {
    outline: none;
  }

  &::placeholder {
    color: var(--faint);
  }
`

const FieldButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  min-width: 36px;
  height: 36px;
  padding: 0 10px;
  border: none;
  border-radius: 9px;
  background: none;
  color: var(--muted);
  font-size: 13px;
  cursor: pointer;

  svg {
    width: 12px;
    height: 12px;
    fill: currentColor;
  }

  svg [fill]:not([fill='none']) {
    fill: currentColor;
  }

  svg [stroke] {
    stroke: currentColor;
  }

  &:hover {
    background: var(--raised);
    color: var(--text);
  }
`

const Results = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
`

const ResultList = styled.ul`
  margin: 0;
  padding: 6px 0;
  list-style: none;
`

const Note = styled.p`
  margin: 0;
  padding: 14px 18px 18px;
  color: var(--faint);
  font-size: 13px;
  line-height: 19px;
`

const Empty = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 22px 18px 24px;

  strong {
    font-weight: 500;
    font-size: 15px;
    line-height: 22px;
    overflow-wrap: anywhere;
  }

  p {
    margin: 0;
    color: var(--muted);
    font-size: 14px;
    line-height: 21px;
  }
`

const EmptyActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
`

const Contract = styled(Link)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--line);
  color: var(--accent-hover);
  font-weight: 500;

  &:hover {
    background: var(--raised);
  }

  span {
    font-family: var(--font-mono);
    font-weight: 400;
    font-size: 13px;
    color: var(--muted);
  }
`

const Lists = styled.div`
  padding: 6px 0 12px;
`

const ListLink = styled(Link)`
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 18px;
  color: var(--text);
  font-weight: 500;

  span {
    color: var(--faint);
    font-size: 13px;
    line-height: 18px;
    font-weight: 400;
  }

  &:hover {
    background: var(--raised);
  }
`

const EVM_ADDRESS = /^0x[0-9a-f]{40}$/i

/**
 * For a pasted link ("https://app.aave.com/"), the site name the lists are keyed by
 * ("app.aave.com"). Undefined for anything that is not a web link.
 */
const getSearchableHost = (term: string): string | undefined => {
  if (!/^https?:\/\//i.test(term)) return undefined
  try {
    const host = new URL(term).hostname.replace(/^www\./i, '')
    return host && host !== term ? host : undefined
  } catch {
    return undefined
  }
}

const SearchDialog: React.FC<{ initialTerm: string; onClose: () => void }> = ({
  initialTerm,
  onClose,
}) => {
  const [term, setTerm] = useState(initialTerm)
  const [query, setQuery] = useState(initialTerm.trim())
  const [isChoosing, setIsChoosing] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const resultsId = useId()
  const { ref, dialogProps } = useDialog<HTMLDivElement>(true, onClose, {
    initialFocus: inputRef,
  })
  useLockOverlayScroll(true)

  // A pasted address often carries a space or a line break; the field keeps what was typed.
  useDebounce(() => setQuery(term.trim()), 300, [term])

  const { data, isLoading, isPaused, isError, isFetching, refetch } =
    useItemsQuery({
      registryNames: ALL_LISTS,
      status: ['Registered', 'RegistrationRequested', 'ClearingRequested'],
      disputed: ['true', 'false'],
      text: query,
      orderDirection: 'desc',
      page: 1,
      chainFilters: [],
      enabled: !!query,
    })

  const items: GraphItem[] = query ? (data?.items ?? []) : []
  const hasMore = Boolean(data?.hasMore) || items.length > SEARCH_LIMIT
  const shown = items.slice(0, SEARCH_LIMIT)
  const isWaiting =
    !!term.trim() && (term.trim() !== query || (isLoading && !isPaused))
  const contract = EVM_ADDRESS.test(query) ? query.toLowerCase() : undefined
  const suggestedHost =
    !isWaiting && !isError && shown.length === 0
      ? getSearchableHost(query)
      : undefined

  // A result that is the page already open changes no path, so the click itself closes the search.
  // One opened in a new tab leaves it as it was.
  const handleResultClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const isNewTab =
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
    if (!isNewTab && (event.target as Element).closest('a[data-search-result]'))
      onClose()
  }

  // Down and Up move between the field and the results; Enter opens the focused one (it is a link).
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' && document.activeElement === inputRef.current) {
      const first = ref.current?.querySelector<HTMLAnchorElement>(
        '[data-search-result]',
      )
      if (first && term.trim() && !isWaiting) first.click()
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    const results = Array.from(
      ref.current?.querySelectorAll<HTMLAnchorElement>(
        '[data-search-result]',
      ) ?? [],
    )
    if (results.length === 0) return
    const current = results.indexOf(document.activeElement as HTMLAnchorElement)
    const onInput = document.activeElement === inputRef.current
    if (!onInput && current === -1) return
    event.preventDefault()
    if (event.key === 'ArrowDown')
      results[onInput ? 0 : Math.min(current + 1, results.length - 1)].focus()
    else if (current <= 0) inputRef.current?.focus()
    else results[current - 1].focus()
  }

  const announcement =
    !query || isError
      ? ''
      : isWaiting
        ? 'Searching…'
        : shown.length > 0
          ? `${shown.length}${hasMore ? '+' : ''} ${shown.length === 1 ? 'result' : 'results'}`
          : `Nothing found for “${query}”`

  return (
    <OverlayPortal>
      <Backdrop
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose()
        }}
      >
        <Panel
          {...dialogProps}
          aria-label="Search"
          onKeyDown={handleKeyDown}
          onClick={handleResultClick}
        >
          <Field role="search">
            <SearchIcon aria-hidden="true" focusable="false" />
            <Input
              ref={inputRef}
              type="text"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              aria-label="Search every list"
              aria-controls={resultsId}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
              placeholder="Address, name, symbol or domain"
            />
            {term ? (
              <FieldButton
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setTerm('')
                  inputRef.current?.focus()
                }}
              >
                <CloseIcon aria-hidden="true" focusable="false" />
              </FieldButton>
            ) : null}
            <FieldButton type="button" onClick={onClose}>
              Close
            </FieldButton>
          </Field>
          <span className="visually-hidden" role="status">
            {announcement}
          </span>
          <Results id={resultsId}>
            {!term.trim() ? (
              <Lists>
                {registryList.map(({ key, displayName, description }) => (
                  <ListLink key={key} to={`/${key}`} data-search-result="">
                    {displayName}
                    <span>{description}</span>
                  </ListLink>
                ))}
              </Lists>
            ) : isError ? (
              // A failed read is not "nothing found": nothing was checked.
              <ErrorState
                compact
                title="The search did not load."
                message="Nothing was checked, so this does not mean the entry is missing. Check your connection and try again."
                onRetry={() => refetch()}
                retrying={isFetching}
              />
            ) : isWaiting ? (
              <Note>Searching…</Note>
            ) : (
              <>
                {contract ? (
                  <Contract to={`/address/${contract}`} data-search-result="">
                    Everything about this address
                    <span>{shortAddress(contract)}</span>
                  </Contract>
                ) : null}
                {shown.length > 0 ? (
                  <>
                    <ResultList aria-label="Search results">
                      {shown.map((item) => (
                        <li key={item.id}>
                          <EntryRow item={item} data-search-result="">
                            <EntryStatus item={item} />
                          </EntryRow>
                        </li>
                      ))}
                    </ResultList>
                    {hasMore ? (
                      <Note>
                        The {SEARCH_LIMIT} most recent matches. Type more of the
                        name or the address to narrow them down.
                      </Note>
                    ) : null}
                  </>
                ) : (
                  <Empty>
                    <strong>Nothing found for “{query}”.</strong>
                    <p>
                      It may still be listed: some entries can be missing from
                      search.
                    </p>
                    <EmptyActions>
                      {suggestedHost ? (
                        <StyledButton
                          type="button"
                          variant="secondary"
                          size="small"
                          onClick={() => setTerm(suggestedHost)}
                        >
                          Search “{suggestedHost}” instead
                        </StyledButton>
                      ) : null}
                      <StyledButton
                        type="button"
                        size="small"
                        onClick={() => setIsChoosing(true)}
                      >
                        Submit it
                      </StyledButton>
                    </EmptyActions>
                  </Empty>
                )}
              </>
            )}
          </Results>
        </Panel>
      </Backdrop>
      {/* Closing the chooser returns to the search as it was. */}
      <SubmissionSelectionModal
        isOpen={isChoosing}
        onClose={() => setIsChoosing(false)}
      />
    </OverlayPortal>
  )
}

const SearchContext = createContext<(term?: string) => void>(() => undefined)

/** Opens the site's search, with a term already in it if one is given. */
export const useSearch = () => useContext(SearchContext)

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

/** One search for the whole site: the header, the home page, "/" and Ctrl or Cmd + K all open it. */
export const SearchProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [openTerm, setOpenTerm] = useState<string | null>(null)
  const { pathname } = useLocation()
  const open = useCallback((term = '') => setOpenTerm(term), [])
  const close = useCallback(() => setOpenTerm(null), [])

  // Opening a result, or any other page, closes it.
  useEffect(() => close(), [pathname, close])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || document.querySelector('[role="dialog"]'))
        return
      const isShortcut =
        event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)
      const isSlash =
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        // The wallet window keeps its fields in a shadow root.
        !isTyping(event.composedPath()[0] ?? event.target)
      if (!isShortcut && !isSlash) return
      event.preventDefault()
      open()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  const value = useMemo(() => open, [open])
  return (
    <SearchContext.Provider value={value}>
      {children}
      {openTerm !== null ? (
        <SearchDialog initialTerm={openTerm} onClose={close} />
      ) : null}
    </SearchContext.Provider>
  )
}
