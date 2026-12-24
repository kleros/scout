import { useQuery } from '@tanstack/react-query'
import { CURATE_REWARDS_SNAPSHOTS_URL } from 'consts/index'
import { LastRewards, readRewardsFile } from 'utils/lastRewards'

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
      return readRewardsFile(await read(files[files.length - 1]))
    },
  })
