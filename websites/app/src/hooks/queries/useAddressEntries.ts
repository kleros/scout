import { useQuery } from '@tanstack/react-query'
import { gql } from 'graphql-request'
import { KLEROS_CDN_BASE } from 'consts/index'
import { fetchItemPropsFromIpfs, GraphItem, registryMap } from 'utils/items'
import { indexerRequest } from './useGraphqlBatcher'

/** A router or a common contract can have hundreds of websites; its names must not fall off behind them. */
const SITES_LIMIT = 200
const NAMES_LIMIT = 200

const ADDRESS_ENTRIES_QUERY = gql`
  fragment AddressEntry on LItem {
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
  query AddressEntries(
    $names: [String!]!
    $sites: [String!]!
    $address: String!
  ) {
    names: LItem(
      where: { registry_id: { _in: $names }, key0: { _ilike: $address } }
      limit: ${NAMES_LIMIT}
      order_by: { latestRequestSubmissionTime: desc }
    ) {
      ...AddressEntry
    }
    sites: LItem(
      where: { registry_id: { _in: $sites }, key0: { _ilike: $address } }
      limit: ${SITES_LIMIT}
      order_by: { latestRequestSubmissionTime: desc }
    ) {
      ...AddressEntry
    }
  }
`

/** Every entry the token, tag and domain lists hold about one address, on any network, newest first. */
export const useAddressEntries = (address: string | undefined) =>
  useQuery({
    queryKey: ['address-entries', address?.toLowerCase()],
    enabled: !!address,
    staleTime: 30_000,
    queryFn: async (): Promise<{
      items: GraphItem[]
      sitesCapped: boolean
    }> => {
      const { names, sites } = await indexerRequest<{
        names: GraphItem[]
        sites: GraphItem[]
      }>(ADDRESS_ENTRIES_QUERY, {
        names: [registryMap.tokens, registryMap['single-tags']],
        sites: [registryMap.cdn],
        address: `%:${address}`,
      })
      return {
        items: await fetchItemPropsFromIpfs(
          [...names, ...sites],
          KLEROS_CDN_BASE,
        ),
        sitesCapped: sites.length === SITES_LIMIT,
      }
    },
  })
