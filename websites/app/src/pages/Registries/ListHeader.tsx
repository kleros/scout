import React from 'react'
import styled, { css } from 'styled-components'
import { Link } from 'react-router-dom'
import { baseButtonStyles, primaryButtonStyles } from 'components/Button'
import { formatNumber, PageLead, PageTitle } from 'components/Page'
import { useItemCountsQuery } from 'hooks/queries'
import { useLastRewards } from 'hooks/useLastRewards'
import { formatXdai } from 'utils/formatXdai'
import { monthName } from 'utils/lastRewards'
import { listReaders } from 'utils/listReaders'
import { registryList } from 'utils/items'
import PolicyButton from './PolicyButton'

const Header = styled.header`
  display: grid;
  grid-template:
    'title submit' auto
    'about submit' auto / minmax(0, 1fr) auto;
  gap: 0 40px;
  align-items: start;

  > h1 {
    grid-area: title;
  }

  /* On a phone the button sits beside the title, so the list itself starts sooner. */
  @media (max-width: 700px) {
    grid-template:
      'title submit' auto
      'about about' auto / minmax(0, 1fr) auto;
    gap: 0 16px;
    align-items: center;
  }
`

const quietAction = css`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  padding: 0;
  border: none;
  background: none;
  color: var(--accent);
  font: inherit;
  font-size: 14px;
  line-height: 20px;
  cursor: pointer;
  transition: color 0.18s var(--ease);

  &:hover {
    color: var(--accent-hover);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

const About = styled.div`
  grid-area: about;
`

/* Why an entry here is worth a deposit: where it shows, and what the list paid. */
const Use = styled.p`
  display: flex;
  flex-wrap: wrap;
  gap: 2px 24px;
  margin: 10px 0 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 22px;

  a {
    color: var(--text);
  }

  a:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;
  margin-top: 14px;

  button {
    ${quietAction}
  }

  @media (max-width: 700px) {
    gap: 4px 10px;

    > *,
    button {
      font-size: 13px;
    }
  }
`

const Submit = styled.div`
  grid-area: submit;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  color: var(--faint);
  font-size: 13px;
  line-height: 18px;

  @media (max-width: 700px) {
    > span {
      display: none;
    }
  }
`

const SubmitLink = styled(Link)`
  ${baseButtonStyles}
  ${primaryButtonStyles}
  min-height: 44px;
  padding: 11px 22px;
  font-size: 15px;
  line-height: 20px;

  @media (max-width: 700px) {
    min-height: 40px;
    padding: 9px 16px;
    font-size: 14px;
  }
`

interface Props {
  registryName: string
  onOpenParameters: () => void
  onOpenExport: () => void
}

/** What the list is, its rules, and the way to add to it. */
const ListHeader: React.FC<Props> = ({
  registryName,
  onOpenParameters,
  onOpenExport,
}) => {
  const list = registryList.find(({ key }) => key === registryName)
  const { data } = useItemCountsQuery()
  const deposits = data?.[registryName as keyof typeof data]?.deposits
  const { data: rewards } = useLastRewards()
  const paid = rewards?.lists[registryName]
  const readers = listReaders[registryName] ?? []
  if (!list) return null
  return (
    <Header>
      <PageTitle>{list.displayName}</PageTitle>
      <About>
        <PageLead>{list.description}</PageLead>
        {readers.length > 0 || paid ? (
          <Use>
            {readers.length > 0 ? (
              <span>
                Shown in{' '}
                {readers.map(({ name, source }, index) => (
                  <React.Fragment key={name}>
                    {index === 0
                      ? null
                      : index === readers.length - 1
                        ? ' and '
                        : ', '}
                    <a href={source} target="_blank" rel="noopener noreferrer">
                      {name}
                    </a>
                  </React.Fragment>
                ))}
              </span>
            ) : null}
            {rewards && paid ? (
              <Link to="/rewards">
                {formatNumber(paid)} PNK in rewards for{' '}
                {monthName(rewards.month, false)}
              </Link>
            ) : null}
          </Use>
        ) : null}
        <Actions>
          <PolicyButton registryName={registryName} openInNewTab={false} />
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={onOpenParameters}
          >
            Deposits and times
          </button>
          <button type="button" aria-haspopup="dialog" onClick={onOpenExport}>
            Export
          </button>
        </Actions>
      </About>
      <Submit>
        <SubmitLink to={`/${registryName}/submit`}>
          Submit a {list.noun}
        </SubmitLink>
        {deposits ? (
          <span>
            {formatXdai(
              deposits.submissionBaseDeposit + deposits.arbitrationCost,
            )}
            , returned if accepted
          </span>
        ) : (
          <span>&nbsp;</span>
        )}
      </Submit>
    </Header>
  )
}

export default ListHeader
