import { useQuery } from '@tanstack/react-query'
import { gql } from 'graphql-request'
import { KLEROS_CDN_BASE } from 'consts/index'
import { fetchItemPropsFromIpfs, GraphItem, registryMap } from 'utils/items'
import { indexerRequest } from './useGraphqlBatcher'

const LIMIT = 200

const ADDRESS_ENTRIES_QUERY = gql`
  query AddressEntries($registries: [String!]!, $address: String!) {
    litems: LItem(
      where: { registry_id: { _in: $registries }, key0: { _ilike: $address } }
      limit: ${LIMIT}
      order_by: { latestRequestSubmissionTime: desc }
    ) {
      id
      latestRequestSubmissionTime
      registryAddress
      itemID
      status
      disputed
      data
      key0
      key1
      key2
      key3
      key4
      props {
        value
        type: itemType
        label
        description
        isIdentifier
      }
      requests(order_by: { submissionTime: desc }) {
        requestType
        disputed
        disputeID
        submissionTime
        resolved
        requester
        challenger
        resolutionTime
        deposit
        creationTx
        rounds(limit: 1, order_by: { creationTime: desc }) {
          appealPeriodStart
          appealPeriodEnd
          ruling
          hasPaidRequester
          hasPaidChallenger
          amountPaidRequester
          amountPaidChallenger
        }
      }
    }
  }
`

/** Every entry the token, tag and domain lists hold about one address, on any network, newest first. */
export const useAddressEntries = (address: string | undefined) =>
  useQuery({
    queryKey: ['address-entries', address?.toLowerCase()],
    enabled: !!address,
    staleTime: 30_000,
    queryFn: async (): Promise<GraphItem[]> => {
      const { litems } = await indexerRequest<{ litems: GraphItem[] }>(
        ADDRESS_ENTRIES_QUERY,
        {
          registries: [
            registryMap.tokens,
            registryMap.cdn,
            registryMap['single-tags'],
          ],
          address: `%:${address}`,
        },
      )
      return fetchItemPropsFromIpfs(litems, KLEROS_CDN_BASE)
    },
  })
