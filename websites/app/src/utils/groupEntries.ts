import { getEntryName } from 'utils/entry'
import { GraphItem } from 'utils/items'

/**
 * The entries with the ones that repeat a name taken together: the same contract sent to one list for
 * several networks by one person reads as one row and its count, not as the same line four times over.
 * The order is that of the first of each.
 */
export const groupEntries = (
  items: GraphItem[],
): { item: GraphItem; count: number }[] => {
  const groups = new Map<string, { item: GraphItem; count: number }>()
  for (const item of items) {
    const { title, detail } = getEntryName(item)
    const key = [
      item.registryAddress,
      item.status,
      item.requests?.[0]?.requester,
      title,
      detail,
    ]
      .join('\n')
      .toLowerCase()
    const group = groups.get(key)
    if (group) group.count++
    else groups.set(key, { item, count: 1 })
  }
  return [...groups.values()]
}
