import React from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import SecuredByKlerosLogo from 'svgs/footer/secured-by-kleros.svg'
import { links } from 'consts/links'
import { external } from 'components/Page'

const Container = styled.footer`
  width: 100%;
  margin-top: auto;
  border-top: 1px solid var(--line);
`

const Inner = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 32px;
  max-width: var(--page-width);
  min-height: 80px;
  margin: 0 auto;
  padding: 20px var(--page-padding);
`

const KlerosLink = styled.a`
  display: inline-flex;
  padding: 6px 0;

  svg {
    width: auto;
    height: 24px;
  }

  path {
    fill: var(--muted);
    transition: fill 0.18s var(--ease);
  }

  &:hover path {
    fill: var(--text);
  }
`

const Links = styled.nav`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;
  font-size: 14px;

  a {
    padding: 8px 0;
    color: var(--muted);
  }

  a:hover {
    color: var(--text);
  }
`

const Footer: React.FC = () => (
  <Container>
    <Inner>
      <KlerosLink href="https://kleros.io" aria-label="Secured by Kleros" {...external}>
        <SecuredByKlerosLogo aria-hidden="true" focusable="false" />
      </KlerosLink>
      <Links aria-label="Footer">
        {links.map(({ name, link }) => (
          <a key={name} href={link} {...external}>
            {name}
          </a>
        ))}
        <Link to="/terms-of-service">Terms of service</Link>
      </Links>
    </Inner>
  </Container>
)

export default Footer
