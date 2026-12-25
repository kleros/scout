import React from 'react'
import styled from 'styled-components'
import { EntryLogo, EntryStatus } from 'components/Entry'
import { PageTitle } from 'components/Page'
import { getEntryChain, getEntryName } from 'utils/entry'
import { GraphItem } from 'utils/items'

const Head = styled.header`
  display: flex;
  align-items: center;
  gap: 20px;
  min-width: 0;

  @media (max-width: 700px) {
    align-items: flex-start;
    gap: 14px;
  }
`

const Words = styled.div`
  min-width: 0;
`

const Title = styled(PageTitle)<{ $long: boolean }>`
  overflow-wrap: anywhere;
  font-size: ${({ $long }) => ($long ? 22 : 30)}px;
  line-height: ${({ $long }) => ($long ? 30 : 36)}px;

  @media (max-width: 700px) {
    font-size: ${({ $long }) => ($long ? 18 : 24)}px;
    line-height: ${({ $long }) => ($long ? 25 : 30)}px;
  }
`

const Line = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 8px;
  margin-top: 6px;
  color: var(--muted);
  font-size: 14px;
  line-height: 20px;

  > span {
    display: inline-flex;
    align-items: center;
  }

  /* The separator closes a fact, so a line that wraps never begins with one. */
  > span:not(:last-child)::after {
    content: '·';
    margin-left: 8px;
    color: var(--faint);
  }
`

const Status = styled(EntryStatus)`
  font-size: 14px;
`

/** What the entry is called, and where it stands. */
const EntryHead: React.FC<{ item: GraphItem }> = ({ item }) => {
  const { title, detail } = getEntryName(item)
  const chain = getEntryChain(item)
  return (
    <Head>
      <EntryLogo item={item} size={64} />
      <Words>
        <Title $long={title.length > 60}>{title}</Title>
        <Line>
          {detail ? <span>{detail}</span> : null}
          {chain ? <span>{chain.name}</span> : null}
          <span>
            <Status item={item} />
          </span>
        </Line>
      </Words>
    </Head>
  )
}

export default EntryHead
