import { useQuery } from '@tanstack/react-query'
import { gql } from 'graphql-request'
import { ActivityRows, readActiveAddresses } from 'utils/activeAddresses'
import { registryMap } from 'utils/items'
import { indexerRequest } from './queries/useGraphqlBatcher'

/**
 * Lists that came before today's four. Kleros paid rewards on them too, so with these everybody who
 * was ever paid is found, without the reward files themselves (54 of them, 4.7 MB).
 */
const EARLIER_LISTS = [
  '0x76944a2678a0954a610096ee78e8ceb8d46d5922', // Address Tags, to June 2023
  '0x70533554fe5c17caf77fe530f77eab933b92af60', // Kleros Tokens, to October 2023
  '0x6e31d83b0c696f7d57241d3dffd0f2b628d14c67', // Address Tags on Ethereum, to April 2024
  '0xd5994f15be9987104d9821aa99d1c97227c7c08c', // Authentic NFT Registry, 2022
  '0x2f19f817bbf800b487b7f2e51f24ad5ea0222463', // Authentic NFT Collection Registry, 2022
]

/** One row for each address, its latest: about 150 today, and the indexer gives up to 1,000. */
const ACTIVE_ADDRESSES = gql`
  query ActiveAddresses($registries: [String!]) {
    requests: LRequest(
      distinct_on: requester
      order_by: [{ requester: asc }, { submissionTime: desc }]
      where: { registryAddress: { _in: $registries } }
      limit: 1000
    ) {
      requester
      submissionTime
    }
    challenges: LRequest(
      distinct_on: challenger
      order_by: [{ challenger: asc }, { challengeTime: desc }]
      where: { registryAddress: { _in: $registries }, disputed: { _eq: true } }
      limit: 1000
    ) {
      challenger
      challengeTime
    }
  }
`

/** Everybody who submitted, asked for a removal or challenged on Scout's lists, the latest first. */
export const useActiveAddresses = () =>
  useQuery({
    queryKey: ['active-addresses'],
    staleTime: 5 * 60_000,
    queryFn: async () =>
      readActiveAddresses(
        await indexerRequest<ActivityRows>(ACTIVE_ADDRESSES, {
          registries: [...Object.values(registryMap), ...EARLIER_LISTS],
        }),
      ),
  })
