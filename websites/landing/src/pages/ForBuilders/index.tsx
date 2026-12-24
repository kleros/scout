import React from 'react'
import Examples from './Examples'
import PoweredBy from './PoweredBy'
import { ButtonLink } from 'components/Button'
import {
  Actions,
  external,
  Lead,
  Page,
  PageTitle,
  SectionLead,
  SectionTitle,
} from 'components/Page'
import ProjectsUsingScout from 'components/ProjectsUsingScout'
import Steps from 'components/Steps'
import { SUBGRAPH_URL } from 'consts/urls'
import { useDocumentTitle } from 'hooks/useDocumentTitle'

const STEPS = [
  {
    title: 'A deposit behind every entry',
    text: 'Whoever adds an entry risks money on it being right, so careless and dishonest entries cost their author.',
  },
  {
    title: 'A public challenge period',
    text: 'An entry is accepted only after a few days in the open, when anyone can challenge it against the policy.',
  },
  {
    title: 'A ruling when people disagree',
    text: 'Kleros jurors decide disputes, and the evidence and their decision stay public. Accepted entries can still be removed later.',
  },
]

const ForBuilders: React.FC = () => {
  useDocumentTitle('For builders')

  return (
    <Page>
      <section>
        <PageTitle>Contract names for your product</PageTitle>
        <Lead>
          Show people what they are about to interact with. Scout’s lists of names, domains and
          tokens are open to read from one subgraph.
        </Lead>
        <Actions>
          <ButtonLink href={SUBGRAPH_URL} {...external}>
            Open the subgraph
          </ButtonLink>
          <ButtonLink $secondary href="https://docs.kleros.io/products/scout" {...external}>
            Read the docs
          </ButtonLink>
        </Actions>
      </section>
      <ProjectsUsingScout />
      <Examples />
      <section>
        <SectionTitle>Why you can rely on it</SectionTitle>
        <SectionLead>Every entry passes the same public test.</SectionLead>
        <Steps steps={STEPS} />
      </section>
      <PoweredBy />
    </Page>
  )
}

export default ForBuilders
