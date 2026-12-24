import React from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'

import SecuredByKlerosLogo from 'svgs/footer/secured-by-kleros.svg'

import { socialmedia } from 'consts/socialmedia'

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
    height: 24px;
    width: auto;
  }

  path {
    fill: var(--muted);
    transition: fill 0.18s var(--ease);
  }

  &:hover path {
    fill: var(--text);
  }
`

const Links = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 24px;

  a {
    padding: 8px 0;
    color: var(--muted);
  }

  a:hover {
    color: var(--text);
  }
`

/** One link per network, a round 36px target like the header's buttons. */
const Social = styled.div`
  display: flex;
  margin: 0 -10px;

  a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
  }

  svg {
    width: 16px;
    height: 16px;
    fill: var(--muted);
  }

  a:hover {
    background: var(--raised);
  }

  a:hover svg {
    fill: var(--text);
  }
`

const Footer: React.FC = () => (
  <Container>
    <Inner>
      <KlerosLink
        href="https://kleros.io"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Secured by Kleros"
      >
        <SecuredByKlerosLogo aria-hidden="true" focusable="false" />
      </KlerosLink>
      <Links>
        <Link to="/guide">Guide</Link>
        <Link to="/terms-of-service">Terms of service</Link>
        <a
          href="/llms.txt"
          rel="help"
          title="Instructions for AI agents that use Scout"
        >
          For agents
        </a>
      </Links>
      <Social>
        {Object.values(socialmedia).map(({ name, url, icon: Icon }) => (
          <a
            key={url}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={name}
            title={name}
          >
            <Icon aria-hidden="true" focusable="false" />
          </a>
        ))}
      </Social>
    </Inner>
  </Container>
)

export default Footer
