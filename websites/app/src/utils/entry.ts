import {
  getChainId,
  getItemAddress,
  getPropText,
  revRegistryMap,
} from 'utils/items'
import { getChainName } from 'utils/chains'

interface EntryLike {
  registryAddress: string
  itemID?: string
  key0?: string
  key1?: string
  key2?: string
  props?: Array<{ label: string; value: string }>
}

/** "0x60b1…4847": enough to recognise an address, never enough to verify one. */
export const shortAddress = (address: string): string =>
  address.length > 14 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address

/** The contract an entry is about, without its chain: "0x60b1…" in full. Tag queries have none. */
export const getEntryContract = (item: EntryLike): string | undefined => {
  const caip = getItemAddress(item, revRegistryMap[item.registryAddress] ?? '')
  return caip?.split(':').pop()?.trim() || undefined
}

const repositoryName = (url: string): string => {
  try {
    return new URL(url).pathname.replace(/^\/|\/$|\.git$/g, '')
  } catch {
    return url
  }
}

/**
 * What an entry is called, and the detail that tells it apart from its neighbours: a token's
 * symbol, a tag's project, a query's repository.
 */
export const getEntryName = (
  item: EntryLike,
): { title: string; detail?: string } => {
  const text = (label: string) => getPropText(item, label)
  switch (revRegistryMap[item.registryAddress]) {
    case 'tokens': {
      const name = text('Name')
      const symbol = text('Symbol')
      return {
        title: name || symbol || 'Unnamed token',
        detail: symbol && symbol !== name ? symbol : undefined,
      }
    }
    case 'cdn':
      return { title: text('Domain name') || 'Unnamed domain' }
    case 'single-tags': {
      const project = text('Project Name')
      const tag = text('Public Name Tag')
      return {
        title: tag || project || 'Unnamed tag',
        detail: project && project !== tag ? project : undefined,
      }
    }
    case 'tags-queries': {
      const repository = text('Github Repository URL')
      return {
        title:
          text('Description') ||
          (repository ? repositoryName(repository) : 'Unnamed query'),
        detail: repository ? repositoryName(repository) : undefined,
      }
    }
    default:
      return { title: 'Unnamed entry' }
  }
}

/** "Polygon", or "Chain 81" for one Scout does not list, or undefined when the entry has none. */
export const getEntryChain = (
  item: EntryLike,
): { id: string; name: string } | undefined => {
  const id = getChainId(item)
  if (!id) return undefined
  return { id, name: getChainName(id) ?? `Chain ${id}` }
}
