/** Somebody who did something on Scout, and when they last did, in unix seconds. */
export interface ActiveAddress {
  address: string
  at: number
}

export interface ActivityRows {
  requests: { requester: string; submissionTime: string }[]
  challenges: { challenger?: string | null; challengeTime?: string | null }[]
}

const ADDRESS = /^0x[0-9a-f]{40}$/
const NOBODY = `0x${'0'.repeat(40)}`

/** One line for each address that made a request or a challenge, the latest first. */
export const readActiveAddresses = ({
  requests,
  challenges,
}: ActivityRows): ActiveAddress[] => {
  const last = new Map<string, number>()
  const add = (party: string | null | undefined, time?: string | null) => {
    const address = party?.toLowerCase()
    if (!address || address === NOBODY || !ADDRESS.test(address)) return
    last.set(address, Math.max(last.get(address) ?? 0, Number(time) || 0))
  }
  for (const row of requests) add(row.requester, row.submissionTime)
  for (const row of challenges) add(row.challenger, row.challengeTime)
  return [...last]
    .map(([address, at]) => ({ address, at }))
    .sort((a, b) => b.at - a.at)
}

/** A part of an address, from the first character to the one after the last. */
export type Span = [start: number, end: number]

export interface AddressMatch extends ActiveAddress {
  /** The parts of the address that were typed. */
  marks: Span[]
}

const SHORTENED = /^(?:0x)?([0-9a-f]*)(?:…|\.{2,})([0-9a-f]*)$/
const PART = /^(?:0x)?([0-9a-f]*)$/

/**
 * Every address holding what was typed ("0x5512", "9a2b", or the short form pages show,
 * "0x5512…9a2b"): those that start with it, then those that end with it, then the rest, each group
 * in the order given. Null for a text no address can hold, such as a name.
 */
export const matchAddresses = (
  typed: string,
  people: ActiveAddress[],
): AddressMatch[] | null => {
  // "0" and "0x" are how every address starts.
  const text = typed.trim().toLowerCase().replace(/^0$/, '0x')
  if (!text) return null

  const ends = text.match(SHORTENED)
  if (ends) {
    const [, start, end] = ends
    const spans: Span[] = [
      [2, 2 + start.length],
      [42 - end.length, 42],
    ]
    return people
      .filter(
        ({ address }) => address.startsWith(start, 2) && address.endsWith(end),
      )
      .map((person) => ({
        ...person,
        marks: spans.filter(([from, to]) => to > from),
      }))
  }

  const part = text.match(PART)?.[1]
  if (part === undefined) return null
  if (!part) return people.map((person) => ({ ...person, marks: [] }))
  const groups: AddressMatch[][] = [[], [], []]
  for (const person of people) {
    const { address } = person
    const marks: Span[] = []
    let at = address.indexOf(part, 2)
    while (at >= 0) {
      marks.push([at, at + part.length])
      at = address.indexOf(part, at + part.length)
    }
    if (marks.length === 0) continue
    const group = address.startsWith(part, 2)
      ? 0
      : address.endsWith(part)
        ? 1
        : 2
    groups[group].push({ ...person, marks })
  }
  return groups.flat()
}

export interface Piece {
  text: string
  marked: boolean
}

/**
 * An address as pieces to draw, the typed ones marked. The short form keeps both ends and the first
 * typed part between them, so a row on a phone still shows why it is there.
 */
export const addressPieces = (
  address: string,
  marks: Span[],
  short = false,
): Piece[] => {
  const shown = new Array<boolean>(address.length).fill(!short)
  if (short) {
    const kept: Span[] = [[0, 6], ...marks.slice(0, 1), [38, 42]]
    for (const [from, to] of kept) shown.fill(true, from, to)
    // A gap of two characters or fewer is no shorter as "…".
    for (let i = 0; i < shown.length; i++) {
      if (shown[i]) continue
      let end = i
      while (!shown[end]) end++
      if (end - i <= 2) shown.fill(true, i, end)
      i = end
    }
  }
  const pieces: Piece[] = []
  const push = (text: string, marked: boolean) => {
    const last = pieces[pieces.length - 1]
    if (last?.marked === marked) last.text += text
    else pieces.push({ text, marked })
  }
  for (let i = 0; i < address.length; i++) {
    if (shown[i])
      push(
        address[i],
        marks.some(([from, to]) => i >= from && i < to),
      )
    else if (shown[i - 1]) push('…', false)
  }
  return pieces
}
