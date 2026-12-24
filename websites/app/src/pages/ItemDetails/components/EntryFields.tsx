import React, { useState } from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import Copyable from 'components/Copyable'
import { useCheckedImage } from 'components/CheckedImage'
import { Mono } from 'components/Entry'
import { ImageNotPreviewedCard } from 'components/ImageNotPreviewed'
import { Panel, Placeholder } from 'components/Page'
import SafeLink from 'components/SafeLink'
import { useAttachment } from 'hooks/useAttachment'
import { getAddressExplorerUrl } from 'utils/chains'
import { getChainIcon } from 'utils/chainIcons'
import { getEntryChain, getEntryContract } from 'utils/entry'
import {
  getItemThumbnailUrl,
  getItemThumbnailValue,
  getPropText,
  revRegistryMap,
} from 'utils/items'

const Rows = styled.dl`
  margin: 0;
  padding: 6px 20px;

  > div {
    display: grid;
    grid-template-columns: 136px minmax(0, 1fr);
    gap: 20px;
    padding: 13px 0;
  }

  > div + div {
    border-top: 1px solid var(--line);
  }

  dt {
    color: var(--faint);
    font-size: 14px;
    line-height: 22px;
  }

  dd {
    margin: 0;
    min-width: 0;
    color: var(--text);
    font-size: 15px;
    line-height: 22px;
    overflow-wrap: anywhere;
  }

  @media (max-width: 700px) {
    padding: 4px 16px;

    > div {
      grid-template-columns: minmax(0, 1fr);
      gap: 2px;
    }
  }
`

const Links = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 2px 18px;
  margin-top: 4px;
  font-size: 14px;

  a {
    display: inline-flex;
    align-items: center;
    min-height: 24px;
    color: var(--accent);
  }

  a:hover {
    color: var(--accent-hover);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

const Site = styled(SafeLink)`
  color: var(--accent);

  &:hover {
    color: var(--accent-hover);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

const Whole = styled(Copyable)`
  display: inline;

  > div {
    margin-left: 4px;
    color: var(--muted);
    vertical-align: middle;
  }
`

const Network = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;

  svg {
    width: 18px;
    height: 18px;
    border-radius: 50%;
  }
`

const Quiet = styled.span`
  color: var(--faint);
`

const Shot = styled.button`
  display: flex;
  justify-content: center;
  width: 100%;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
  cursor: zoom-in;

  img {
    display: block;
    max-width: 100%;
    max-height: 460px;
  }

  &:hover {
    border-color: var(--line-strong);
  }
`

const LogoShot = styled(Shot)`
  width: auto;
  padding: 12px;

  img {
    width: 120px;
    height: 120px;
    object-fit: contain;
  }
`

/** A stored picture at a size that can be judged; pressing it opens the file. */
const Picture: React.FC<{ item: any; alt: string; logo?: boolean }> = ({
  item,
  alt,
  logo,
}) => {
  const openAttachment = useAttachment()
  const url = getItemThumbnailUrl(item)
  const value = getItemThumbnailValue(item)
  const image = useCheckedImage(url)
  const [broken, setBroken] = useState(false)
  if (!value) return <Quiet>None given</Quiet>
  if (image.status === 'failed' || broken)
    return <ImageNotPreviewedCard url={url ?? value} width={240} height={96} />
  if (image.status === 'loading')
    return (
      <span ref={image.ref}>
        <Placeholder
          $width={logo ? '146px' : '100%'}
          $height={logo ? 146 : 300}
          $radius={12}
        />
      </span>
    )
  const Frame = logo ? LogoShot : Shot
  return (
    <Frame
      type="button"
      aria-label={`Open the ${alt.toLowerCase()}`}
      onClick={() => url && openAttachment(url)}
    >
      <img src={image.src} alt={alt} onError={() => setBroken(true)} />
    </Frame>
  )
}

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <div>
    <dt>{label}</dt>
    <dd>{children}</dd>
  </div>
)

/** Everything the entry says, whole: an address nobody can check is worth nothing here. */
const EntryFields: React.FC<{ item: any }> = ({ item }) => {
  const list = revRegistryMap[item.registryAddress]
  const chain = getEntryChain(item)
  const contract = getEntryContract(item)
  const Icon = getChainIcon(chain?.id ?? '')
  const explorer =
    chain && contract ? getAddressExplorerUrl(chain.id, contract) : undefined
  const text = (label: string) => getPropText(item, label)
  const site = (label: string, url: string) => (
    <Row label={label}>
      {url ? <Site url={url}>{url}</Site> : <Quiet>None given</Quiet>}
    </Row>
  )
  const plain = (label: string, value: string) => (
    <Row label={label}>{value || <Quiet>None given</Quiet>}</Row>
  )

  const repository = text('Github Repository URL')
  const commit = text('Commit hash')

  return (
    <Panel as="div">
      <Rows>
        {contract ? (
          <Row label="Address">
            <Whole copyableContent={contract} info="Copy address">
              <Mono>{contract}</Mono>
            </Whole>
            <Links>
              <Link to={`/address/${contract}`}>
                Everything about this address
              </Link>
              {explorer ? (
                <a href={explorer} target="_blank" rel="noopener noreferrer">
                  Block explorer
                </a>
              ) : null}
            </Links>
          </Row>
        ) : null}
        {chain ? (
          <Row label="Network">
            <Network>
              {Icon ? <Icon aria-hidden="true" focusable="false" /> : null}
              {chain.name}
            </Network>
          </Row>
        ) : null}
        {list === 'tokens' ? (
          <>
            {plain('Name', text('Name'))}
            {plain('Symbol', text('Symbol'))}
            {plain('Decimals', text('Decimals'))}
            {site('Website', text('Website'))}
            <Row label="Logo">
              <Picture item={item} alt="Logo" logo />
            </Row>
          </>
        ) : null}
        {list === 'single-tags' ? (
          <>
            {plain('Project', text('Project Name'))}
            {plain('Tag', text('Public Name Tag'))}
            {plain('Note', text('Public Note'))}
            {site('Website', text('UI/Website Link'))}
          </>
        ) : null}
        {list === 'cdn' ? (
          <>
            {site('Domain', text('Domain name'))}
            <Row label="Proof">
              <Picture item={item} alt="Visual proof" />
            </Row>
          </>
        ) : null}
        {list === 'tags-queries' ? (
          <>
            {plain('Description', text('Description'))}
            {site('Repository', repository)}
            <Row label="Commit">
              {commit ? (
                <>
                  <Whole copyableContent={commit} info="Copy commit">
                    <Mono>{commit}</Mono>
                  </Whole>
                  {repository ? (
                    <Links>
                      <SafeLink
                        url={`${repository.replace(/\.git$/, '')}/commit/${commit}`}
                      >
                        Read the code at this commit
                      </SafeLink>
                    </Links>
                  ) : null}
                </>
              ) : (
                <Quiet>None given</Quiet>
              )}
            </Row>
          </>
        ) : null}
      </Rows>
    </Panel>
  )
}

export default EntryFields
