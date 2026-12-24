import type { QueryClient, QueryKey } from '@tanstack/react-query'
import { normalizeIpfsPath } from 'utils/ipfs'
import { toGatewayUrl } from 'utils/imageGuard'

export type RegistryKey = 'single-tags' | 'tags-queries' | 'cdn' | 'tokens'

export interface Column {
  label: string
  description: string
  type: string
  isIdentifier?: boolean
}

/**
 * Single source of truth for registry configuration. To add a new registry,
 * append a single entry here — `registryMap`, `revRegistryMap`,
 * `registryDisplayNames`, and `registryNavOptions` all derive from this array,
 * so downstream consumers (the tx page, decoder, nav, item routes, etc.) pick
 * it up automatically. Order determines the order of the nav dropdown.
 *
 * Prerequisites for a new registry to "just work":
 *   - Must be a LightGTCR contract (same ABI as existing ones).
 *   - Must be deployed on Gnosis Chain.
 */
interface RegistryConfig {
  /** URL slug, e.g. 'tokens'. Matches the `:registryName` route param. */
  key: string
  /** Contract address on Gnosis. Normalized to lowercase for map lookups. */
  address: string
  /** Short display name used in chips, sublabels, back-button text. */
  displayName: string
  /** One entry of the list, in a sentence: "Submit a token". */
  noun: string
  /** What the list is for, in one line. */
  description: string
  /** Long-form label: the list's title on its own page. */
  navLabel: string
}

const registries: readonly RegistryConfig[] = [
  {
    key: 'tokens',
    address: '0xee1502e29795ef6c2d60f8d7120596abe3bad990',
    displayName: 'Tokens',
    noun: 'token',
    description: 'Tokens with their contract, name, symbol and logo, checked against the policy.',
    navLabel: 'Tokens',
  },
  {
    key: 'cdn',
    address: '0x957a53a994860be4750810131d9c876b2f52d6e1',
    displayName: 'Domains',
    noun: 'domain',
    description: 'Which contracts a website really uses, so a hacked front end stands out.',
    navLabel: 'Contract domain names',
  },
  {
    key: 'single-tags',
    address: '0x66260c69d03837016d88c9877e61e08ef74c59f2',
    displayName: 'Address tags',
    noun: 'tag',
    description: 'Readable names for contracts: the project behind an address, and what it does.',
    navLabel: 'Address tags',
  },
  {
    key: 'tags-queries',
    address: '0xae6aaed5434244be3699c56e7ebc828194f26dc3',
    displayName: 'Tag queries',
    noun: 'query',
    description: 'Open-source modules that name thousands of contracts of a project at once.',
    navLabel: 'Tag queries',
  },
]

export const registryMap: Record<string, string> = Object.fromEntries(
  registries.map((r) => [r.key, r.address.toLowerCase()]),
)

export const revRegistryMap: Record<string, string> = Object.fromEntries(
  registries.map((r) => [r.address.toLowerCase(), r.key]),
)

/** Human-readable display names for registry keys */
export const registryDisplayNames: Record<string, string> = Object.fromEntries(
  registries.map((r) => [r.key, r.displayName]),
)

/** One entry of a list, in a sentence: "token", "domain", "tag", "query". */
export const registryNouns: Record<string, string> = Object.fromEntries(
  registries.map((r) => [r.key, r.noun]),
)

/** The four lists, in the order they are shown everywhere. */
export const registryList: readonly RegistryConfig[] = registries

/** Converts a composite subgraph ID (itemID@registryAddress) into a clean URL path.
 *  Also accepts a bare itemID + separate registryAddress for cases where `id` isn't available. */
export const buildItemPath = (compositeId: string, registryAddr?: string) => {
  if (compositeId?.includes('@')) {
    const [itemID, registryAddress] = compositeId.split('@')
    const name = revRegistryMap[registryAddress] || registryAddress
    return `/${name}/${itemID}`
  }
  const name = registryAddr ? (revRegistryMap[registryAddr] || registryAddr) : 'unknown'
  return `/${name}/${compositeId}`
}

/** Navigation menu options for registry selection */
export const registryNavOptions = registries.map((r) => ({
  label: r.navLabel,
  value: r.key,
}))

/** Maps subgraph status values to human-readable display strings */
export const readableStatusMap: Record<string, string> = {
  Registered: 'Registered',
  Absent: 'Removed',
  RegistrationRequested: 'Submitted',
  ClearingRequested: 'Removal requested',
}

export const challengedStatusMap: Record<string, string> = {
  RegistrationRequested: 'Challenged',
  ClearingRequested: 'Removal challenged',
}

/** Returns the display status string for an item */
export const getDisplayStatus = (status: string, disputed: boolean): string => {
  if (disputed) return challengedStatusMap[status] || 'Challenged'
  return readableStatusMap[status] || status
}

/** Returns the display status for an item, distinguishing Rejected from Removed for Absent items. */
export const getItemDisplayStatus = (item: { status: string; disputed: boolean; requests?: Array<{ requestType?: string }> }): string => {
  if (item.disputed) return challengedStatusMap[item.status] || 'Challenged'
  if (item.status === 'Absent') {
    const latestRequestType = item.requests?.[0]?.requestType
    if (latestRequestType === 'RegistrationRequested') return 'Rejected'
  }
  return readableStatusMap[item.status] || item.status
}

/** Tooltip descriptions for each display status */
export const statusDescriptionMap: Record<string, string> = {
  'Registered': 'In the list, and considered valid under its policy.',
  'Submitted': 'Waiting to be registered. It can be challenged if it breaks the policy.',
  'Removal requested': 'Someone asked to remove it. The request can be challenged if the entry follows the policy.',
  'Removed': 'It was registered, and has since been removed.',
  'Rejected': 'It was challenged and never made it into the list.',
  'Challenged': 'Challenged: Kleros jurors decide whether it is registered.',
  'Removal challenged': 'The removal was challenged: Kleros jurors decide whether the entry stays.',
}

/** Tooltip descriptions for the bounty/reward amount next to status */
export const bountyDescriptionMap: Record<string, string> = {
  'ClearingRequested': 'Reward for successfully challenging this pending removal if the item complies with the list policy.',
  'RegistrationRequested': 'Reward for successfully challenging this pending submission if it does not comply with the list policy.',
}

/** Resolves a registry address to its registry key */
export const getRegistryKey = (registryAddress: string): string | undefined =>
  revRegistryMap[registryAddress]

/** Gets a prop value from an item by label */
export const getPropValue = (item: { props?: Array<{ label: string; value: string }> }, label: string): string =>
  item.props?.find((p) => p.label === label)?.value ?? ''

/** Gets a prop value from an item by label, or '' when it is not a string */
export const getPropString = (item: { props?: Array<{ label: string; value: unknown }> }, label: string): string => {
  const value = item.props?.find((p) => p.label === label)?.value
  return typeof value === 'string' ? value : ''
}

/** Gets a prop value from an item by label, trimmed, or '' when it is not a string */
export const getPropText = (item: { props?: Array<{ label: string; value: unknown }> }, label: string): string =>
  getPropString(item, label).trim()

/** Gets the stored thumbnail value for an item (token logo or CDN visual proof), trimmed */
export const getItemThumbnailValue = (item: { props?: Array<{ label: string; value: string }>; registryAddress: string }): string => {
  const registryKey = revRegistryMap[item.registryAddress] || ''
  return registryKey === 'tokens' ? getPropText(item, 'Logo')
    : registryKey === 'cdn' ? getPropText(item, 'Visual proof')
    : ''
}

/**
 * Gets the thumbnail URL for an item: its stored IPFS reference on the Kleros gateway, or null. A value on any other
 * host is not loaded, since that host could log who views the item and change the image after it is accepted.
 */
export const getItemThumbnailUrl = (item: { props?: Array<{ label: string; value: string }>; registryAddress: string }): string | null =>
  toGatewayUrl(getItemThumbnailValue(item))

/** Gets the contract/token address from an item based on its registry type */
export const getItemAddress = (item: { props?: Array<{ label: string; value: string }> }, registryKey: string): string | undefined => {
  const addressLabels: Record<string, string> = {
    'single-tags': 'Contract Address',
    'tokens': 'Address',
    'cdn': 'Contract address',
  }
  const label = addressLabels[registryKey]
  return label ? getPropValue(item, label) || undefined : undefined
}

/** Gets the display name for an item based on its registry type */
export const getItemDisplayName = (item: { props?: Array<{ label: string; value: string }>; itemID?: string }, registryKey: string): string => {
  if (registryKey === 'tokens') return getPropValue(item, 'Symbol') || getPropValue(item, 'Name') || 'Unnamed'
  if (registryKey === 'cdn') return getPropValue(item, 'Domain name') || 'Unnamed'
  if (registryKey === 'single-tags') return getPropValue(item, 'Project Name') || getPropValue(item, 'Public Name Tag') || 'Unnamed'
  if (registryKey === 'tags-queries') return getPropValue(item, 'Description') || 'Unnamed'
  return 'Unnamed'
}

/**
 * A name that tells the items of one list apart, for the link that opens each one (several Single
 * Tags share a project name, so the tag is added; a token's name follows its symbol).
 */
export const getItemLinkLabel = (item: { props?: Array<{ label: string; value: string }>; itemID?: string }, registryKey: string): string => {
  if (registryKey === 'tokens') {
    const symbol = getPropValue(item, 'Symbol')
    const name = getPropValue(item, 'Name')
    if (symbol && name && symbol !== name) return `${symbol} (${name})`
    return symbol || name || 'Unnamed'
  }
  if (registryKey === 'single-tags') {
    const project = getPropValue(item, 'Project Name')
    const tag = getPropValue(item, 'Public Name Tag')
    if (project && tag) return `${project}: ${tag}`
    return project || tag || 'Unnamed'
  }
  return getItemDisplayName(item, registryKey)
}

/** Extracts the chain ID from an item's key fields.
 *  For most registries: key0 format is "eip155:chainId:0x..." or "solana:..."
 *  For tags-queries: the Github repo / commit hash / EVM chain ID identifiers
 *  live in key0/key1/key2, but their column order is not stable across
 *  submissions. Across every live entry the three values appear as a rotation of
 *  [repo, hash, chainId] (the repo is never in the middle), so once we locate the
 *  repo — the only URL — the chain ID sits two positions after it (mod 3). This
 *  stays correct even when a commit hash happens to be all-digits, which a naive
 *  "pick the numeric key" rule does not. */
export const getChainId = (item: { key0?: string; key1?: string; key2?: string; registryAddress?: string }): string | undefined => {
  if (item?.registryAddress === registryMap['tags-queries']) {
    const keys = [item?.key0, item?.key1, item?.key2]
    const repoIndex = keys.findIndex((k) => !!k && /^https?:\/\//.test(k))
    // No URL found: fall back to the legacy assumption (chain ID in key2).
    if (repoIndex === -1) return item?.key2 || undefined
    return keys[(repoIndex + 2) % 3] || undefined
  }
  const parts = item?.key0?.split(':')
  return parts?.[1]
}

export interface GraphItem {
  id: string
  latestRequestSubmissionTime: string
  registryAddress: string
  itemID: string
  status:
    | 'Registered'
    | 'Absent'
    | 'RegistrationRequested'
    | 'ClearingRequested'
  disputed: boolean
  data: string
  key0: string
  key1: string
  key2: string
  key3: string
  key4: string
  props: Prop[]
  requests: Request[]
}

export interface Prop {
  value: string
  type: string
  label: string
  description: string
  isIdentifier: boolean
}

/**
 * Fallback for when the subgraph failed to index IPFS metadata.
 * Fetches the item's IPFS JSON directly and reconstructs props.
 * Mirrors the "item assurance" pattern from kleros/gtcr.
 */
export const fetchItemPropsFromIpfs = async <T extends { data?: string; props?: Prop[]; key0?: string; key1?: string; key2?: string; key3?: string; key4?: string }>(
  items: T[],
  cdnBase: string,
): Promise<T[]> => {
  const promises = items.map(async (item) => {
    if (item.props && item.props.length > 0) return item
    if (!item.data) return item

    try {
      // Some legacy items stored the metadata JSON inline in `data` instead of
      // an IPFS URI — recover their props without any network fetch.
      if (item.data.trim().startsWith('{')) {
        const inline = JSON.parse(item.data)
        const values = inline.values ?? inline
        const props: Prop[] = Object.entries(values).map(([label, value]) => ({
          label,
          description: '',
          type: 'text',
          isIdentifier: false,
          value: String(value),
        }))
        return { ...item, props }
      }

      // Bounded so callers that await this (e.g. the item details queryFn)
      // can't hang indefinitely on a dead CID.
      const response = await fetch(`${cdnBase}${normalizeIpfsPath(item.data)}`, {
        signal: AbortSignal.timeout(5_000),
      })
      if (!response.ok) return item
      const json = await response.json()
      const props: Prop[] = json.columns.map((column: any) => ({
        label: column.label,
        description: column.description,
        type: column.type,
        isIdentifier: column.isIdentifier,
        value: json.values[column.label],
      }))

      // Reconstruct key0-key4 from identifier props (mirrors subgraph indexing logic)
      const keys: Record<string, string> = {}
      let keyIndex = 0
      for (const prop of props) {
        if (prop.isIdentifier && keyIndex <= 4) {
          keys[`key${keyIndex}`] = prop.value
          keyIndex++
        }
      }

      return { ...item, props, ...keys }
    } catch {
      return item
    }
  })

  return Promise.all(promises)
}

/**
 * Shared fire-and-forget IPFS fallback for react-query queryFns.
 *
 * If any raw item is missing `props`, runs `buildPatched()` in the background and
 * writes the result into the cache. The functional `setQueryData` updater returns
 * `undefined` when there is no prior data, which react-query treats as a no-op
 * state update — avoiding repopulating a query entry that has no observer.
 *
 * Caveats:
 * - Does NOT guard against stale-closure races when filters change mid-flight.
 *   A new queryFn runs under a new key; the old key's cache entry (alive until
 *   gcTime) can still receive a stale-filter patch. Inherent to capturing
 *   `queryKey` / closures in the queryFn.
 * - Errors from `buildPatched` (IPFS fetch failure, a throw inside downstream
 *   processing) are logged via `console.warn` and swallowed so the background
 *   task can't escape as an unhandled promise rejection.
 */
export const patchQueryWithIpfs = <TResult>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  rawItems: ReadonlyArray<{ props?: unknown[] | null; data?: string | null }>,
  buildPatched: () => Promise<TResult>,
): void => {
  const needsIpfs = rawItems.some(
    (i) => (!i.props || i.props.length === 0) && i.data,
  )
  if (!needsIpfs) return
  buildPatched()
    .then((patched) => {
      queryClient.setQueryData<TResult>(queryKey, (old) =>
        old === undefined ? old : patched,
      )
    })
    .catch((e) => {
      console.warn('IPFS fallback patch failed', e)
    })
}

export interface Request {
  requestType?: string
  disputed: boolean
  disputeID: string
  submissionTime: string
  resolved: boolean
  requester: string
  challenger: string
  resolutionTime: string
  deposit: string
  creationTx: string
  rounds: Round[]
}

export interface Round {
  appealPeriodStart: string
  appealPeriodEnd: string
  ruling: string
  hasPaidRequester: boolean
  hasPaidChallenger: boolean
  amountPaidRequester: string
  amountPaidChallenger: string
}
