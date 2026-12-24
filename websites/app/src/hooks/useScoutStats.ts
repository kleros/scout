import { useQuery } from '@tanstack/react-query'
import { gql } from 'graphql-request'
import { useGraphqlBatcher } from './queries/useGraphqlBatcher'
import { registryMap, getChainId } from 'utils/items'
import { chains } from 'utils/chains'
import {
  DAPPLOOKER_API_KEY,
  SUBGRAPH_GNOSIS_ENDPOINT,
  SUBGRAPH_KLEROS_DISPLAY_GNOSIS_ENDPOINT,
  CURATORS_CHART_ID,
} from 'consts'

interface RegistryData {
  id: string
  numberOfRegistered: string
  numberOfAbsent: string
  numberOfRegistrationRequested: string
  numberOfClearingRequested: string
  numberOfChallengedRegistrations: string
  numberOfChallengedClearing: string
}

interface ItemData {
  id: string
  latestRequestSubmissionTime: string
  registryAddress: string
  key0?: string
  key1?: string
  key2?: string
}

export interface ScoutStats {
  /** Entries on the four lists now. */
  registered: number
  /** Requests anyone can still challenge. */
  open: number
  /** People who submitted, asked for a removal or challenged; null when no service answered. */
  curators: number | null
  /** Cases about the four lists the court has ruled; null when its data service did not answer. */
  ruledCases: number | null
  /** Requests per UTC day, oldest first, ending today. */
  days: Array<{ label: string; submissions: number }>
  /** The networks with the most requests in the same days. */
  networks: Array<{ chainId: string; count: number }>
}

const CACHE_CONFIG = {
  staleTime: 5 * 60 * 1000, // 5 minutes
  refetchInterval: false,
  retry: 2,
} as const

const REGISTRY_ADDRESSES = Object.values(registryMap)

const DAY_MS = 24 * 60 * 60 * 1000
const WINDOW_DAYS = 30
const PAGE_SIZE = 1000
// A safety stop for the paging loops (100,000 rows), far above today's volume.
const MAX_PAGES = 100

// Two references for Solana mainnet are in use; count them as one chain.
const CHAIN_ALIASES: Record<string, string> = {
  '4sGjMW1sUnHzSxGspuhpqLDx6wiyjNtZ': '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp',
}
const KNOWN_CHAIN_IDS = new Set(chains.map((c) => c.id))

// Fetch curators count: DappLooker chart API (primary) → Curate subgraph unique requesters/challengers (fallback).
// Returns null when neither answers, so the page can say so instead of showing 0 or a partial count.
const fetchCuratorsCount = async (): Promise<number | null> => {
  // Try DappLooker chart API first
  if (DAPPLOOKER_API_KEY) {
    try {
      const url = `https://api.dapplooker.com/chart/${CURATORS_CHART_ID}?api_key=${DAPPLOOKER_API_KEY}&output_format=json`
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      })

      if (response.ok) {
        const data = await response.json()
        if (Array.isArray(data) && data.length > 0) {
          const firstRow = data[0]
          const value =
            firstRow.count ??
            firstRow.Count ??
            firstRow.curators ??
            firstRow.Curators ??
            Object.values(firstRow)[0]
          const parsed =
            typeof value === 'number' ? value : parseInt(String(value), 10)
          if (!isNaN(parsed) && parsed > 0) return parsed
        }
      }
    } catch {
      /* fall through to subgraph */
    }
  }

  // Fallback: count unique requesters + challengers from Curate subgraph
  try {
    const uniqueAddresses = new Set<string>()
    let offset = 0

    for (let page = 0; page < MAX_PAGES; page++) {
      const response = await fetch(SUBGRAPH_GNOSIS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `
            query CuratorStats($offset: Int!, $registryAddresses: [String!]!) {
              LItem(
                limit: 1000,
                offset: $offset,
                where: { registryAddress: { _in: $registryAddresses } }
              ) {
                requests {
                  requester
                  challenger
                }
              }
            }
          `,
          variables: { offset, registryAddresses: REGISTRY_ADDRESSES },
        }),
      })

      // A page that fails makes the count wrong: report "unknown", not a partial number.
      if (!response.ok) return null
      const result = await response.json()
      if (!result.data) return null
      const items = result.data.LItem || []

      for (const item of items) {
        for (const req of item.requests || []) {
          if (req.requester) uniqueAddresses.add(req.requester.toLowerCase())
          if (req.challenger) uniqueAddresses.add(req.challenger.toLowerCase())
        }
      }

      if (items.length < 1000) break
      offset += 1000
    }

    return uniqueAddresses.size
  } catch {
    return null
  }
}

// Fetch total solved disputes from the Kleros Display subgraph: the ruled disputes raised by Scout's
// four registries, in whichever court they were judged. Returns null when the service does not answer.
const fetchTotalSolvedDisputes = async (): Promise<number | null> => {
  try {
    let total = 0
    let skip = 0

    for (let page = 0; page < MAX_PAGES; page++) {
      const response = await fetch(SUBGRAPH_KLEROS_DISPLAY_GNOSIS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `
            query SolvedDisputes($first: Int!, $skip: Int!, $arbitrated: [String!]!) {
              disputes(
                first: $first,
                skip: $skip,
                where: { arbitrated_in: $arbitrated, ruled: true }
              ) {
                id
              }
            }
          `,
          variables: { first: 1000, skip, arbitrated: REGISTRY_ADDRESSES },
        }),
      })

      if (!response.ok) return null
      const result = await response.json()
      if (!result.data) return null
      const disputes = result.data.disputes || []
      total += disputes.length

      if (disputes.length < 1000) break
      skip += 1000
    }

    return total
  } catch {
    return null
  }
}

const REGISTRIES_QUERY = gql`
  query CurateRegistryStats($registries: [String!]!) {
    lregistries: LRegistry(where: { id: { _in: $registries } }) {
      id
      numberOfRegistered
      numberOfAbsent
      numberOfRegistrationRequested
      numberOfClearingRequested
      numberOfChallengedRegistrations
      numberOfChallengedClearing
    }
  }
`

// Only what the chart and the chain ranking use. The offset and the start time are integers this
// file computes, so they can be written into the query.
const getRecentItemsQuery = (sinceSeconds: number, offset: number) => gql`
  query CurateRecentItems($registries: [String!]!) {
    litems: LItem(
      limit: ${PAGE_SIZE},
      offset: ${offset},
      order_by: [{ latestRequestSubmissionTime: desc }, { id: asc }],
      where: {
        latestRequestSubmissionTime: { _gt: "${sinceSeconds}" },
        registryAddress: { _in: $registries }
      }
    ) {
      id
      latestRequestSubmissionTime
      registryAddress
      key0
      key1
      key2
    }
  }
`

/** Counts per UTC day, oldest first, for the WINDOW_DAYS days ending today (UTC). */
const bucketByUtcDay = (items: ItemData[], now: number): ScoutStats['days'] => {
  const windowStart =
    Math.floor(now / DAY_MS) * DAY_MS - (WINDOW_DAYS - 1) * DAY_MS
  const counts = new Array<number>(WINDOW_DAYS).fill(0)
  for (const item of items) {
    const index = Math.floor(
      (Number(item.latestRequestSubmissionTime) * 1000 - windowStart) / DAY_MS,
    )
    if (index >= 0 && index < WINDOW_DAYS) counts[index] += 1
  }
  return counts.map((submissions, index) => ({
    label: new Date(windowStart + index * DAY_MS).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }),
    submissions,
  }))
}

const rankNetworks = (items: ItemData[]): ScoutStats['networks'] => {
  const counts = new Map<string, number>()
  for (const item of items) {
    const rawId = getChainId(item)
    if (!rawId) continue
    const chainId = CHAIN_ALIASES[rawId] ?? rawId
    if (KNOWN_CHAIN_IDS.has(chainId))
      counts.set(chainId, (counts.get(chainId) ?? 0) + 1)
  }
  return Array.from(counts, ([chainId, count]) => ({ chainId, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
}

// Pages asked together leave in the same batched request (the indexer counts requests, not queries),
// and 30 days are about 1,100 items today: two pages per round cover them in one request.
const PAGES_PER_ROUND = 2

const fetchRecentItems = async (
  graphqlBatcher: any,
  sinceSeconds: number,
): Promise<ItemData[]> => {
  const items: ItemData[] = []
  for (let first = 0; first < MAX_PAGES; first += PAGES_PER_ROUND) {
    const pages = (await Promise.all(
      Array.from({ length: PAGES_PER_ROUND }, (_, i) =>
        graphqlBatcher.request(
          `stats-items-${first + i}`,
          getRecentItemsQuery(sinceSeconds, (first + i) * PAGE_SIZE),
          { registries: REGISTRY_ADDRESSES },
        ),
      ),
    )) as Array<{ litems?: ItemData[] }>
    const pageItems = pages.map((page) => page?.litems ?? [])
    pageItems.forEach((page) => items.push(...page))
    if (pageItems[pageItems.length - 1].length < PAGE_SIZE) break
  }
  return items
}

const fetchScoutStats = async (graphqlBatcher: any): Promise<ScoutStats> => {
  const now = Date.now()
  const sinceSeconds = Math.floor((now - WINDOW_DAYS * DAY_MS) / 1000)

  // The counters and the recent requests are the core: if the indexer does not answer, the query fails
  // (and is retried) rather than showing zeros. People and ruled cases come from other services and are
  // shown as unavailable on their own when those fail.
  const [registriesResult, items, curators, ruledCases] = await Promise.all([
    graphqlBatcher.request('stats-registries', REGISTRIES_QUERY, {
      registries: REGISTRY_ADDRESSES,
    }) as Promise<{
      lregistries?: RegistryData[]
    }>,
    fetchRecentItems(graphqlBatcher, sinceSeconds),
    fetchCuratorsCount(),
    fetchTotalSolvedDisputes(),
  ])

  const registries = registriesResult?.lregistries ?? []
  if (registries.length === 0)
    throw new Error('The registry statistics did not load.')
  const sum = (...fields: Array<keyof RegistryData>) =>
    registries.reduce(
      (total, registry) =>
        total +
        fields.reduce(
          (part, field) => part + (Number(registry[field]) || 0),
          0,
        ),
      0,
    )

  return {
    registered: sum('numberOfRegistered'),
    open: sum('numberOfRegistrationRequested', 'numberOfClearingRequested'),
    curators,
    ruledCases,
    days: bucketByUtcDay(items, now),
    networks: rankNetworks(items),
  }
}

/** The figures of the home page. */
export const useScoutStats = () => {
  const graphqlBatcher = useGraphqlBatcher()
  return useQuery({
    queryKey: ['scout-stats'],
    queryFn: () => fetchScoutStats(graphqlBatcher),
    ...CACHE_CONFIG,
  })
}
