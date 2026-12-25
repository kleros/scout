import React from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import CheckedImage from 'components/CheckedImage'
import { EntryFacts, EntryLogo, EntryStatus } from 'components/Entry'
import { ImageNotPreviewed } from 'components/ImageNotPreviewed'
import { Placeholder } from 'components/Page'
import SafeLink from 'components/SafeLink'
import { getEntryName } from 'utils/entry'
import {
  buildItemPath,
  getItemThumbnailUrl,
  getItemThumbnailValue,
  getPropText,
  GraphItem,
} from 'utils/items'
import { EntryMoment } from './EntryMoment'
import { ListKey, siteName } from './EntryTable'

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
  gap: 16px;
`

const Card = styled.article`
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: rgba(16, 16, 27, 0.72);
  transition:
    border-color 0.18s var(--ease),
    background 0.18s var(--ease);

  &:hover {
    border-color: var(--line-strong);
    background: var(--raised);
  }
`

const Shot = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border-bottom: 1px solid var(--line);
  background: var(--surface);
  color: var(--faint);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top;
  }
`

const Body = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  padding: 16px;
`

const Head = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  margin-bottom: 9px;
`

const Names = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
`

const Title = styled(Link)`
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  color: var(--text);
  font-size: 15px;
  line-height: 21px;
  font-weight: 500;
  overflow-wrap: anywhere;

  &::after {
    content: '';
    position: absolute;
    inset: 0;
  }

  &:focus-visible {
    outline: none;
  }

  &:focus-visible::after {
    border-radius: var(--radius-lg);
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
`

const Detail = styled.span`
  overflow: hidden;
  color: var(--muted);
  font-size: 13px;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
`

const Site = styled(SafeLink)`
  position: relative;
  z-index: 1;
  align-self: flex-start;
  max-width: 100%;
  overflow: hidden;
  color: var(--muted);
  font-size: 13px;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    color: var(--text);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

const Foot = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 2px 12px;
  margin-top: auto;
  padding-top: 14px;
`

const EntryCard: React.FC<{
  item: GraphItem
  list: ListKey
  period: number | null
}> = ({ item, list, period }) => {
  const { title, detail } = getEntryName(item)
  const site =
    list === 'tokens'
      ? getPropText(item, 'Website')
      : list === 'single-tags'
        ? getPropText(item, 'UI/Website Link')
        : list === 'cdn'
          ? getPropText(item, 'Domain name')
          : getPropText(item, 'Github Repository URL')
  return (
    <Card>
      {list === 'cdn' ? (
        <Shot aria-hidden="true">
          <CheckedImage
            url={getItemThumbnailUrl(item)}
            alt=""
            loading="lazy"
            placeholder={<span />}
            fallback={
              getItemThumbnailValue(item) ? (
                <ImageNotPreviewed width={120} height={60} />
              ) : (
                <span>No picture</span>
              )
            }
          />
        </Shot>
      ) : null}
      <Body>
        <Head>
          {list === 'tokens' ? (
            <EntryLogo item={item} size={56} />
          ) : (
            <EntryLogo item={item} size={36} />
          )}
          <Names>
            <Title
              to={buildItemPath(item.id)}
              state={{ fromApp: true }}
              title={title}
            >
              {title}
            </Title>
            {detail && list !== 'tags-queries' ? (
              <Detail title={detail}>{detail}</Detail>
            ) : null}
          </Names>
        </Head>
        <EntryFacts item={item} list={false} />
        {site ? (
          <Site url={site} title={site}>
            {list === 'cdn' ? 'Open the website' : siteName(site)}
          </Site>
        ) : null}
        <Foot>
          <EntryStatus item={item} />
          <EntryMoment item={item} period={period} />
        </Foot>
      </Body>
    </Card>
  )
}

/** The same entries with their pictures large: the proof of a domain, the logo of a token. */
export const EntryCards: React.FC<{
  items: GraphItem[]
  list: ListKey
  period: number | null
}> = ({ items, list, period }) => (
  <Grid>
    {items.map((item) => (
      <EntryCard key={item.id} item={item} list={list} period={period} />
    ))}
  </Grid>
)

export const LoadingCards: React.FC<{ list: ListKey; count: number }> = ({
  list,
  count,
}) => (
  <Grid aria-hidden="true">
    {Array.from({ length: count }, (_, index) => (
      <Card key={index}>
        {list === 'cdn' ? <Shot /> : null}
        <Body>
          <Head>
            <Placeholder
              $width={list === 'tokens' ? '56px' : '36px'}
              $height={list === 'tokens' ? 56 : 36}
              $radius={12}
            />
            <Placeholder $width="50%" />
          </Head>
          <Placeholder $width="70%" $height={11} />
          <Foot style={{ paddingTop: 34 }}>
            <Placeholder $width="35%" $height={11} />
            <Placeholder $width="30%" $height={11} />
          </Foot>
        </Body>
      </Card>
    ))}
  </Grid>
)
