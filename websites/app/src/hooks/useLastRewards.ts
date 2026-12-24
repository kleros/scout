import { useQuery } from '@tanstack/react-query'
import { CURATE_REWARDS_SNAPSHOTS_URL } from 'consts/index'

interface Snapshot {
  period?: { label?: string }
  totals?: { total?: string; recipientCount?: number }
  entryCounts?: { total?: number }
}

export interface LastRewards {
  /** The month paid, "2026-11". */
  month: string
  /** PNK paid, in whole tokens. */
  paid: number
  people: number
  entries: number
}

/** What Kleros paid for the last settled month, from the payout file it publishes. */
export const useLastRewards = () =>
  useQuery({
    queryKey: ['last-rewards'],
    staleTime: 60 * 60 * 1000,
    queryFn: async (): Promise<LastRewards> => {
      const read = async (url: string) => {
        const response = await fetch(url)
        if (!response.ok)
          throw new Error(`The rewards file answered ${response.status}.`)
        return response.json()
      }
      const files: string[] = await read(CURATE_REWARDS_SNAPSHOTS_URL)
      const snapshot: Snapshot = await read(files[files.length - 1])
      const { period, totals, entryCounts } = snapshot
      if (
        !period?.label ||
        !totals?.total ||
        !totals.recipientCount ||
        !entryCounts?.total
      )
        throw new Error('The rewards file is not in the expected shape.')
      return {
        month: period.label,
        paid: Number(BigInt(totals.total) / 10n ** 18n),
        people: totals.recipientCount,
        entries: entryCounts.total,
      }
    },
  })
