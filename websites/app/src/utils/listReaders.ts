/*
 * Who shows a list's entries outside Scout. Each one has a public page that says so, linked from its
 * name: the product's own where it says it, else the Kleros documentation. None is added from memory.
 */

export interface ListReader {
  name: string
  source: string
}

const DOCS = 'https://docs.kleros.io/developers/products/curate/registries'
const SNAP = 'https://snaps.metamask.io/snap/npm/kleros/scout-snap/'

/** By list key; a list nobody is known to read is not here. */
export const listReaders: Record<string, readonly ListReader[]> = {
  tokens: [
    { name: 'MetaMask', source: DOCS },
    { name: 'Ledger Live', source: DOCS },
    { name: 'Uniswap', source: DOCS },
  ],
  cdn: [
    {
      name: 'Ledger',
      source:
        'https://github.com/LedgerHQ/web3allowlist/blob/main/kleros_cdn_to_github.py',
    },
    { name: 'Etherscan', source: DOCS },
    { name: 'MetaMask', source: SNAP },
  ],
  'single-tags': [
    { name: 'Etherscan', source: DOCS },
    {
      name: 'Blockscout',
      source: 'https://docs.blockscout.com/about/partners-and-integrations',
    },
    { name: 'MetaMask', source: SNAP },
  ],
}
