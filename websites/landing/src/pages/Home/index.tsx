import React from 'react'
import Hero from './Hero'
import InstallSnap from 'components/InstallSnap'
import { ButtonRouterLink } from 'components/Button'
import { Actions, Page, SectionLead, SectionTitle } from 'components/Page'
import ProjectsUsingScout from 'components/ProjectsUsingScout'
import ScoutLists from 'components/ScoutLists'
import Steps from 'components/Steps'
import { useDocumentTitle } from 'hooks/useDocumentTitle'

const STEPS = [
  {
    title: 'Someone adds an entry',
    text: 'They follow the list’s policy and put down a deposit, which comes back when the entry is accepted.',
  },
  {
    title: 'Anyone can challenge it',
    text: 'For a few days everybody can check the entry. Whoever finds a mistake challenges it with a deposit of their own.',
  },
  {
    title: 'Jurors settle the doubts',
    text: 'A challenged entry goes to Kleros, where jurors read the evidence and vote. The side that is right gets its deposit back, plus part of the other’s.',
  },
]

const Home: React.FC = () => {
  useDocumentTitle()

  return (
    <Page>
      <Hero />
      <ProjectsUsingScout />
      <section>
        <SectionTitle>Four lists, kept by the people who use them</SectionTitle>
        <ScoutLists />
      </section>
      <section>
        <SectionTitle>How a name gets verified</SectionTitle>
        <Steps steps={STEPS} />
      </section>
      <InstallSnap />
      <section>
        <SectionTitle>Put these names in your own product</SectionTitle>
        <SectionLead>
          Scout’s lists are open. Explorers and wallets read them, and so can you.
        </SectionLead>
        <Actions>
          <ButtonRouterLink $secondary to="/for-builders">
            See how builders use it
          </ButtonRouterLink>
        </Actions>
      </section>
    </Page>
  )
}

export default Home
