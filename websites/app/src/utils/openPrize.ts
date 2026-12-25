/** An open request nobody has challenged, as the indexer lists it. */
export interface OpenRequestRow {
  registryAddress: string
  latestRequestSubmissionTime: string
  requests: { deposit?: string | null }[]
}

export interface OpenPrize {
  count: number
  /** The deposits behind them, in wei of xDAI. */
  wei: bigint
}

/**
 * What the entries still open to challenge are worth together: past its period a request waits to be
 * executed and nobody can win its deposit. Undefined while a list's period is unknown, since the sum
 * would be a part shown as the whole.
 */
export const openPrize = (
  rows: OpenRequestRow[],
  periods: Record<string, number | null>,
  now: number,
): OpenPrize | undefined => {
  const prize = { count: 0, wei: 0n }
  for (const row of rows) {
    const period = periods[row.registryAddress]
    if (!period) return undefined
    if (Number(row.latestRequestSubmissionTime) + period < now) continue
    const deposit = row.requests[0]?.deposit
    if (!deposit || !/^\d+$/.test(deposit)) return undefined
    prize.count += 1
    prize.wei += BigInt(deposit)
  }
  return prize
}

/** The feed is written once a day at least; an answer older than that is no current price. */
const HEARTBEAT = 86_400 + 900

/** The dollars in one xDAI from the DAI / USD feed's answer (8 decimals), if it is current. */
export const xdaiPrice = (
  answer: bigint,
  updatedAt: bigint,
  now: number,
): number | undefined =>
  answer > 0n && Number(updatedAt) + HEARTBEAT >= now
    ? Number(answer) / 1e8
    : undefined

/** "≈$10,734", and "≈$94.50" under a hundred. */
export const formatDollars = (wei: bigint, price: number): string => {
  const usd = (Number(wei / 10n ** 12n) / 1e6) * price
  const digits = usd < 100 ? 2 : 0
  return `≈${usd.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`
}
