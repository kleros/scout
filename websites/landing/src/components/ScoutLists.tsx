import React from 'react'
import styled from 'styled-components'
import { external } from 'components/Page'
import {
  ADDRESS_TAGS_REGISTRY_URL,
  CDN_REGISTRY_URL,
  TAG_QUERIES_REGISTRY_URL,
  TOKENS_REGISTRY_URL,
} from 'consts/urls'

const LISTS = [
  {
    name: 'Tokens',
    text: 'Tokens with their contract, name, symbol and logo, checked against the policy.',
    url: TOKENS_REGISTRY_URL,
  },
  {
    name: 'Domains',
    text: 'Which contracts a website really uses, so a hacked front end stands out.',
    url: CDN_REGISTRY_URL,
  },
  {
    name: 'Address tags',
    text: 'Readable names for contracts: the project behind an address, and what it does.',
    url: ADDRESS_TAGS_REGISTRY_URL,
  },
  {
    name: 'Tag queries',
    text: 'Open-source modules that name thousands of contracts of a project at once.',
    url: TAG_QUERIES_REGISTRY_URL,
  },
]

const List = styled.ul`
  margin: 32px 0 0;
  padding: 0;
  border-bottom: 1px solid var(--line);
  list-style: none;
`

const Row = styled.a`
  display: grid;
  grid-template-columns: minmax(160px, 0.32fr) minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 4px 32px;
  padding: 22px 0;
  border-top: 1px solid var(--line);
  color: var(--muted);

  strong {
    color: var(--text);
    font-family: var(--font-display);
    font-size: 20px;
    font-weight: 500;
    line-height: 26px;
    transition: color 0.18s var(--ease);
  }

  > span:last-child {
    color: var(--accent);
    font-weight: 500;
  }

  &:hover strong {
    color: var(--accent-hover);
  }

  @media (max-width: 700px) {
    grid-template-columns: minmax(0, 1fr) auto;
    padding: 18px 0;

    > span:nth-child(2) {
      grid-row: 2;
      grid-column: 1 / -1;
    }
  }
`

/** The four lists of Scout, each one a way into the app. */
const ScoutLists: React.FC = () => (
  <List>
    {LISTS.map(({ name, text, url }) => (
      <li key={name}>
        <Row href={url} {...external}>
          <strong>{name}</strong>
          <span>{text}</span>
          <span aria-hidden="true">Open</span>
        </Row>
      </li>
    ))}
  </List>
)

export default ScoutLists
