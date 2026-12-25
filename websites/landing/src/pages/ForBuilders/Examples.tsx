import React, { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import EtherscanImg from 'pngs/subgraph-section/etherscan.png'
import MetamaskPopup from 'pngs/subgraph-section/metamask-popup.png'
import KlerosTokensImg from 'pngs/subgraph-section/kleros-tokens.png'

const Example = styled.article`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 420px);
  align-items: center;
  gap: 32px clamp(40px, 7vw, 112px);
  padding: clamp(36px, 5vw, 64px) 0;

  & + & {
    border-top: 1px solid var(--line);
  }

  &:first-child {
    padding-top: 0;
  }

  &:last-child {
    padding-bottom: 0;
  }

  > img {
    justify-self: center;
    width: auto;
    max-width: 100%;
    height: auto;
    max-height: 420px;
    border-radius: 10px;
  }

  h2 {
    font-size: clamp(24px, 2.4vw, 30px);
    line-height: 1.2;
    letter-spacing: -0.02em;
  }

  h2 + p {
    max-width: 56ch;
    margin-top: 10px;
    color: var(--muted);
    font-size: 16px;
    line-height: 25px;
  }

  @media (max-width: 860px) {
    grid-template-columns: minmax(0, 1fr);

    > img {
      justify-self: start;
      max-height: 380px;
    }
  }
`

const Code = styled.div`
  margin-top: 24px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 8px 6px 16px;
    border-bottom: 1px solid var(--line);
    color: var(--muted);
    font-size: 13px;
  }

  button {
    min-height: 32px;
    padding: 0 12px;
    border: none;
    border-radius: 9999px;
    background: none;
    color: var(--text);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
  }

  button:hover {
    background: var(--raised);
  }

  pre {
    margin: 0;
    padding: 14px 16px 16px;
    overflow-x: auto;
    font-family: var(--font-mono);
    font-size: 13px;
    line-height: 20px;
  }

  pre:focus-visible {
    outline-offset: -2px;
  }
`

const registryQuery = (registryId: string) => `{
  lregistry(id: "${registryId}") {
    numberOfRegistered
    items {
      status
      metadata {
        props {
          label
          value
        }
      }
    }
  }
}`

const EXAMPLES = [
  {
    title: 'Name the contract',
    text: 'Show the project and the purpose of a contract where people would otherwise see an address.',
    query: registryQuery('0x66260c69d03837016d88c9877e61e08ef74c59f2'),
    image: EtherscanImg,
    alt: 'Etherscan contract page showing a name tag submitted by Kleros Curate',
  },
  {
    title: 'Catch a hacked website',
    text: 'Check that the website asking for a signature really uses the contract. When its front end is hijacked, the pair is not on the list.',
    query: registryQuery('0x957a53a994860be4750810131d9c876b2f52d6e1'),
    image: MetamaskPopup,
    alt: 'MetaMask transaction popup whose Kleros Scout tab warns that the site’s domain is not verified for this contract',
  },
  {
    title: 'Show real tokens only',
    text: 'Use the Kleros Tokens list for names, symbols and logos that have been checked against a public policy.',
    query: registryQuery('0xee1502e29795ef6c2d60f8d7120596abe3bad990'),
    image: KlerosTokensImg,
    alt: 'Token Lists directory page of the Kleros Tokens list',
  },
]

const Query: React.FC<{ title: string; query: string }> = ({ title, query }) => {
  const [state, setState] = useState<'copied' | 'failed'>()
  const timer = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async () => {
    let result: 'copied' | 'failed' = 'copied'
    try {
      await navigator.clipboard.writeText(query)
    } catch {
      result = 'failed'
    }
    clearTimeout(timer.current)
    setState(result)
    timer.current = setTimeout(() => setState(undefined), result === 'failed' ? 5000 : 2000)
  }

  return (
    <Code>
      <header>
        <span>Subgraph query</span>
        <button type="button" aria-label={`Copy the query: ${title}`} onClick={copy}>
          {state === 'copied' ? 'Copied' : 'Copy'}
        </button>
      </header>
      <pre tabIndex={0} role="region" aria-label={`Subgraph query: ${title}`}>
        {query}
      </pre>
      <span className="visually-hidden" role="status">
        {state === 'copied'
          ? 'Query copied'
          : state === 'failed'
            ? 'Copy failed. Select the query to copy it.'
            : ''}
      </span>
    </Code>
  )
}

/** The three ways products use Scout, all in view, each with the query behind it. */
const Examples: React.FC = () => (
  <div>
    {EXAMPLES.map(({ title, text, query, image, alt }) => (
      <Example key={title}>
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
          <Query title={title} query={query} />
        </div>
        <img src={image} alt={alt} loading="lazy" />
      </Example>
    ))}
  </div>
)

export default Examples
