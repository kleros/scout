import type { RegistryKey } from 'utils/items'

/**
 * The monthly reward rules, as Kleros publishes them. When Kleros publishes new ones, update the
 * figures, `month` and `source` together: the page says which month they are from.
 */
export const REWARD_RULES = {
  /** The month the rules below were published for. */
  month: '2026-12',
  source:
    'https://blog.kleros.io/december-2026-scout-incentives-new-curate-interface/',
}

export interface RewardPool {
  key: RegistryKey
  /** PNK shared among the month's accepted entries, and the most one can earn. */
  submissions: number
  submissionCap: number
  /** PNK shared among the month's successful removals, and the most one can earn. */
  removals: number
  removalCap: number
  /** Which entries count, in one or two sentences. */
  eligible: string
}

export const REWARD_POOLS: RewardPool[] = [
  {
    key: 'tokens',
    submissions: 93_000,
    submissionCap: 500,
    removals: 7_000,
    removalCap: 500,
    eligible:
      'Tokens the network’s explorer has not tagged yet. A Solana token needs at least 5,000 holders. Prediction market tokens do not count.',
  },
  {
    key: 'cdn',
    submissions: 93_000,
    submissionCap: 500,
    removals: 7_000,
    removalCap: 500,
    eligible:
      'Every accepted domain, unless its contract is already on the Tokens list.',
  },
  {
    key: 'single-tags',
    submissions: 93_000,
    submissionCap: 500,
    removals: 7_000,
    removalCap: 500,
    eligible:
      'Contracts the network’s explorer has not tagged yet. ERC-20 and ERC-721 contracts and EIP-1167 proxies do not count.',
  },
  {
    key: 'tags-queries',
    submissions: 60_000,
    submissionCap: 3_000,
    removals: 6_500,
    removalCap: 500,
    eligible: 'Every accepted query, on any network.',
  },
]

/** Networks whose tokens, domains and tags count for rewards. A successful removal counts on any network. */
export const REWARDED_CHAIN_IDS = [
  '1',
  '43114',
  '42220',
  '8453',
  '59144',
  '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp',
  '42161',
  '10',
  '137',
  '4326',
  '100',
  '324',
  '4663',
  '999',
  '5042',
]
