import React from 'react'
import styled from 'styled-components'
import etherscan from 'pngs/projects-using-scout/etherscan.png'
import metamask from 'pngs/projects-using-scout/metamask.png'
import ledger from 'pngs/projects-using-scout/ledger.png'
import blockscout from 'pngs/projects-using-scout/blockscout.png'
import routescan from 'pngs/projects-using-scout/routescan.png'
import otterscan from 'pngs/projects-using-scout/otterscan.png'
import openscan from 'pngs/projects-using-scout/openscan.png'

const Container = styled.section`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px 40px;
  padding: 24px 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);

  p {
    color: var(--muted);
  }
`

const Logos = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 18px 36px;

  img {
    width: auto;
    opacity: 0.78;
  }

  /* Its logo is a mark without a name. */
  > span {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: #c6c7cf;
    font-size: 17px;
    font-weight: 500;
  }
`

const LOGOS: Array<[name: string, src: string, height: number]> = [
  ['Etherscan', etherscan, 24],
  ['MetaMask', metamask, 32],
  ['Ledger', ledger, 24],
  ['Blockscout', blockscout, 19],
  ['Routescan', routescan, 21],
  ['Otterscan', otterscan, 26],
]

const ProjectsUsingScout = () => (
  <Container aria-label="Where Scout's names appear">
    <p>Scout’s names show up in</p>
    <Logos>
      {LOGOS.map(([name, src, height]) => (
        <img key={name} src={src} alt={name} style={{ height }} />
      ))}
      <span>
        <img src={openscan} alt="" style={{ height: 24 }} />
        Openscan
      </span>
    </Logos>
  </Container>
)

export default ProjectsUsingScout
