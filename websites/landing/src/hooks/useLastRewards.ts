import { useQuery } from '@tanstack/react-query'

// Index of the monthly payout files Kleros publishes (an array of links, one per month).
const PAYOUT_FILES_URL = 'https://rewards.kleros.io/curate-rewards.json'

interface PayoutFile {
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

const read = async (url: string) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`The rewards file answered ${response.status}.`)
  return response.json()
}

/** What Kleros paid for the last settled month, read from the file it publishes. */
export const useLastRewards = () =>
  useQuery({
    queryKey: ['last-rewards'],
    staleTime: 60 * 60 * 1000,
    queryFn: async (): Promise<LastRewards> => {
      const files: string[] = await read(PAYOUT_FILES_URL)
      const { period, totals, entryCounts }: PayoutFile = await read(files[files.length - 1])
      if (!period?.label || !totals?.total || !totals.recipientCount || !entryCounts?.total)
        throw new Error('The rewards file is not in the expected shape.')
      return {
        month: period.label,
        paid: Number(BigInt(totals.total) / 10n ** 18n),
        people: totals.recipientCount,
        entries: entryCounts.total,
      }
    },
  })
