import { useEffect, useState } from 'react'
import { useChallengePeriodDuration } from 'hooks/countdown'
import { registryMap } from 'utils/items'

/** How long a row keeps a placeholder for its countdown before it stops waiting (the RPC did not answer). */
const COUNTDOWN_WAIT_MS = 10_000

export interface ChallengePeriods {
  /** Challenge period in seconds, by registry address; null while unknown. */
  byRegistry: Record<string, number | null>
  /** True once we stopped waiting for a period that never arrived. */
  gaveUp: boolean
}

/**
 * The challenge period of each registry, read once for a whole list instead of once per row
 * (a row used to open its own RPC connection for the same four numbers).
 */
export const useRegistryChallengePeriods = (): ChallengePeriods => {
  const tokens = useChallengePeriodDuration(registryMap['tokens'])
  const cdn = useChallengePeriodDuration(registryMap['cdn'])
  const singleTags = useChallengePeriodDuration(registryMap['single-tags'])
  const tagQueries = useChallengePeriodDuration(registryMap['tags-queries'])
  const [gaveUp, setGaveUp] = useState(false)
  const allKnown = [tokens, cdn, singleTags, tagQueries].every(
    (value) => value !== null,
  )

  useEffect(() => {
    if (allKnown) return
    const timer = setTimeout(() => setGaveUp(true), COUNTDOWN_WAIT_MS)
    return () => clearTimeout(timer)
  }, [allKnown])

  return {
    byRegistry: {
      [registryMap['tokens']]: tokens,
      [registryMap['cdn']]: cdn,
      [registryMap['single-tags']]: singleTags,
      [registryMap['tags-queries']]: tagQueries,
    },
    gaveUp,
  }
}
