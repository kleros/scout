import React from 'react'
import styled from 'styled-components'
import { SCOUT_APP_URL, SCOUT_REWARDS_URL } from 'consts/urls'
import { ButtonLink } from 'components/Button'
import InstallSnap from 'components/InstallSnap'
import LastPayout from 'components/LastPayout'
import {
  Actions,
  external,
  Lead,
  Page,
  PageTitle,
  SectionLead,
  SectionTitle,
} from 'components/Page'
import ScoutLists from 'components/ScoutLists'
import Steps from 'components/Steps'
import { useDocumentTitle } from 'hooks/useDocumentTitle'

const Ways = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  gap: 20px;

  > div {
    padding: clamp(24px, 3vw, 36px);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }

  h2 {
    font-size: 24px;
    line-height: 30px;
    letter-spacing: -0.015em;
  }

  p {
    margin-top: 10px;
    color: var(--muted);
  }
`

const STEPS = [
  {
    title: 'Pick a list and read its policy',
    text: 'It says what an entry must contain, and it is what jurors go by if yours is challenged.',
  },
  {
    title: 'Submit with a deposit',
    text: 'Fill in the form and Scout checks it as you type. You see the exact deposit before you confirm.',
  },
  {
    title: 'Wait for the challenge period to end',
    text: 'If nobody challenges the entry it is accepted, your deposit comes back, and the entry can count for rewards.',
  },
]

const ForUsers: React.FC = () => {
  useDocumentTitle('For users')

  return (
    <Page>
      <section>
        <PageTitle>Name contracts, earn PNK</PageTitle>
        <Lead>
          Kleros shares a pool of PNK every month among the people who add good entries to Scout and
          remove wrong ones.
        </Lead>
        <LastPayout />
        <Actions>
          <ButtonLink href={SCOUT_APP_URL} {...external}>
            Open Scout
          </ButtonLink>
          <ButtonLink $secondary href={SCOUT_REWARDS_URL} {...external}>
            See this month’s rewards
          </ButtonLink>
        </Actions>
      </section>
      <Ways>
        <div>
          <h2>Submit entries</h2>
          <p>
            Name a contract, a token or the contracts behind a website. Accepted entries share the
            monthly pool, and your deposit comes back.
          </p>
        </div>
        <div>
          <h2>Challenge wrong ones</h2>
          <p>
            Found an entry that breaks the policy? Challenge it. When jurors agree with you, your
            deposit comes back with part of the submitter’s on top.
          </p>
        </div>
      </Ways>
      <section>
        <SectionTitle>How to submit</SectionTitle>
        <Steps steps={STEPS} />
      </section>
      <section>
        <SectionTitle>Where to start</SectionTitle>
        <SectionLead>Each list has its own policy and its own form.</SectionLead>
        <ScoutLists />
      </section>
      <InstallSnap />
    </Page>
  )
}

export default ForUsers
