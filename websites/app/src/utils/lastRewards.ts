export interface LastRewards {
  /** The month paid, "2026-11". */
  month: string
  /** PNK paid, in whole tokens. */
  paid: number
  people: number
  entries: number
  /** PNK paid for each list's entries, in whole tokens, by list key. */
  lists: Record<string, number>
}

interface Row {
  registry?: string
  amount?: string
}

export interface RewardsFile {
  period?: { label?: string }
  totals?: { total?: string; recipientCount?: number }
  entryCounts?: { total?: number }
  recipients?: Record<
    string,
    { submissions?: Row[]; removals?: Row[]; atq?: Row[] }
  >
}

/** The lists as the payout files name them. */
const LIST_KEYS: Record<string, string> = {
  'Kleros Tokens': 'tokens',
  Domains: 'cdn',
  'Address Tags': 'single-tags',
  atq: 'tags-queries',
}

/** To the nearest token: a pool of 100,000 shared out leaves a few wei undivided. */
const whole = (wei: bigint) => Number((wei + 5n * 10n ** 17n) / 10n ** 18n)

/** What one month's payout file says; throws when it is not in the shape Scout knows. */
export const readRewardsFile = (file: RewardsFile): LastRewards => {
  const { period, totals, entryCounts, recipients } = file
  if (
    !period?.label ||
    !totals?.total ||
    !totals.recipientCount ||
    !entryCounts?.total
  )
    throw new Error('The rewards file is not in the expected shape.')
  const sums: Record<string, bigint> = {}
  for (const { submissions, removals, atq } of Object.values(recipients ?? {}))
    for (const row of [
      ...(submissions ?? []),
      ...(removals ?? []),
      ...(atq ?? []),
    ]) {
      const key = LIST_KEYS[row.registry ?? '']
      if (key && /^\d+$/.test(row.amount ?? ''))
        sums[key] = (sums[key] ?? 0n) + BigInt(row.amount!)
    }
  return {
    month: period.label,
    paid: whole(BigInt(totals.total)),
    people: totals.recipientCount,
    entries: entryCounts.total,
    lists: Object.fromEntries(
      Object.entries(sums).map(([key, wei]) => [key, whole(wei)]),
    ),
  }
}

/** "November 2026" for "2026-11"; without the year, "November". */
export const monthName = (month: string, withYear = true) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', {
    month: 'long',
    year: withYear ? 'numeric' : undefined,
    timeZone: 'UTC',
  })
