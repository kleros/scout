import { useQuery } from '@tanstack/react-query'
import { Contract } from 'ethers'
import { gql } from 'graphql-request'
import { readGnosis } from 'utils/gnosisRpc'
import { registryList, registryMap } from 'utils/items'
import {
  OpenPrize,
  openPrize,
  OpenRequestRow,
  xdaiPrice,
} from 'utils/openPrize'
import { COUNTS_STALE_TIME, queryKeys } from './queries/consts'
import { indexerRequest } from './queries/useGraphqlBatcher'
import { ChallengePeriods } from './useRegistryChallengePeriods'

/** The most rows the indexer gives at once: with this many the sum is a lower bound. */
const LIMIT = 1000

const OPEN_REQUESTS = gql`
  query OpenRequests($registry: [String!], $limit: Int!) {
    LItem(
      where: {
        registry_id: { _in: $registry }
        status: { _in: ["RegistrationRequested", "ClearingRequested"] }
        disputed: { _eq: false }
      }
      limit: $limit
    ) {
      registryAddress
      latestRequestSubmissionTime
      requests(order_by: { submissionTime: desc }, limit: 1) {
        deposit
      }
    }
  }
`

/** Chainlink's DAI / USD on Gnosis: xDAI is DAI, and the peg is read rather than assumed. */
const DAI_USD = '0x678df3415fc31947dA4324eC63212874be5a82f8'
const FEED_ABI = [
  'function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
]
const PRICE_WAIT_MS = 4_000

const readPrice = () =>
  Promise.race([
    readGnosis(async (provider) => {
      const round = await new Contract(
        DAI_USD,
        FEED_ABI,
        provider,
      ).latestRoundData()
      return xdaiPrice(round.answer, round.updatedAt, Date.now() / 1000) ?? null
    }),
    new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), PRICE_WAIT_MS),
    ),
  ])

/**
 * What whoever finds the mistakes in the open entries can win, all lists together. The amount is
 * undefined while it loads and when it cannot be told in full; the price is null when there is none.
 */
export const useOpenPrize = (
  periods: ChallengePeriods,
): {
  prize?: OpenPrize & { capped: boolean }
  price?: number | null
} => {
  const rows = useQuery({
    queryKey: [...queryKeys.itemCounts(), 'open'],
    staleTime: COUNTS_STALE_TIME,
    queryFn: async () => {
      const { LItem } = await indexerRequest<{ LItem: OpenRequestRow[] }>(
        OPEN_REQUESTS,
        {
          registry: registryList.map(({ key }) => registryMap[key]),
          limit: LIMIT,
        },
      )
      return LItem
    },
  })
  const price = useQuery({
    queryKey: ['xdai-price'],
    staleTime: 10 * 60_000,
    retry: false,
    queryFn: readPrice,
  })
  const prize =
    rows.data && openPrize(rows.data, periods.byRegistry, Date.now() / 1000)
  return {
    prize: prize && { ...prize, capped: rows.data?.length === LIMIT },
    price: price.isError ? null : price.data,
  }
}
