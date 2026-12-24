import { formatEther } from 'viem'

/** An amount in full, never rounded: "51.6 xDAI". People pay these. */
export const formatXdai = (wei: bigint): string => {
  const [whole, fraction] = formatEther(wei).split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${grouped}${fraction ? `.${fraction}` : ''} xDAI`
}
