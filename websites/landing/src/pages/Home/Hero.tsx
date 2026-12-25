import React from 'react'
import styled from 'styled-components'
import { SCOUT_APP_URL } from 'consts/urls'
import EtherscanAndMetamaskImage from 'pngs/hero/etherscan-and-metamask.webp'
import { ButtonLink } from 'components/Button'
import { Actions, external, Lead, PageTitle } from 'components/Page'

const Section = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.04fr);
  align-items: center;
  gap: 40px 64px;

  > img {
    width: 100%;
    height: auto;
  }

  @media (max-width: 1000px) {
    grid-template-columns: minmax(0, 1fr);

    > img {
      max-width: 640px;
    }
  }
`

const Hero: React.FC = () => (
  <Section>
    <div>
      <PageTitle>Know the contract before you sign</PageTitle>
      <Lead>
        Scout gives smart contracts readable, verified names, right where you meet them: in your
        block explorer and in your wallet. Anyone can add an entry with a deposit, and anyone can
        challenge a wrong one.
      </Lead>
      <Actions>
        <ButtonLink href={SCOUT_APP_URL} {...external}>
          Open Scout
        </ButtonLink>
        <ButtonLink $secondary href="#snap">
          Add it to MetaMask
        </ButtonLink>
      </Actions>
    </div>
    <img
      src={EtherscanAndMetamaskImage}
      width={1122}
      height={693}
      alt="Etherscan contract page showing a name tag submitted by Kleros Curate, and a MetaMask transaction popup with Kleros Scout contract insights"
    />
  </Section>
)

export default Hero
