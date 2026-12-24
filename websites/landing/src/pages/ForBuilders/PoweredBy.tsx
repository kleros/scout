import React from 'react'
import styled from 'styled-components'
import CurateBackground from 'pngs/curate-background.jpg'
import { ButtonLink } from 'components/Button'
import { Actions, external, SectionLead, SectionTitle } from 'components/Page'
import { CONTACT_URL } from 'consts/urls'

const Container = styled.section`
  overflow: hidden;
  padding: clamp(32px, 5vw, 72px);
  border: 1px solid var(--line);
  border-radius: 24px;
  /* The drawing keeps to the right; a veil on the left lets the text read at every width. */
  background:
    linear-gradient(90deg, rgba(7, 7, 13, 0.92) 30%, rgba(7, 7, 13, 0.1) 75%),
    url(${CurateBackground}) right center / cover no-repeat;

  > div {
    max-width: 540px;
  }

  @media (max-width: 860px) {
    padding: 32px 20px;
    background:
      linear-gradient(rgba(7, 7, 13, 0.84), rgba(7, 7, 13, 0.84)),
      url(${CurateBackground}) right center / cover no-repeat;
  }
`

const PoweredBy: React.FC = () => (
  <Container>
    <div>
      <SectionTitle>Need a list of your own?</SectionTitle>
      <SectionLead>
        Scout runs on Kleros Curate, which can hold a list of anything: content or profile tags on a
        social platform, validators to trust, contract metadata. People keep it honest with
        deposits, and jurors settle the disputes.
      </SectionLead>
      <Actions>
        <ButtonLink href={CONTACT_URL} {...external}>
          Talk to us on Telegram
        </ButtonLink>
        <ButtonLink $secondary href="https://curate.kleros.io" {...external}>
          Open Curate
        </ButtonLink>
      </Actions>
    </div>
  </Container>
)

export default PoweredBy
