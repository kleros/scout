import React from 'react'
import styled from 'styled-components'
import { tosTitle, tosIntro, tosSections } from 'shared/tosContent'
import { useDocumentTitle } from 'hooks/useDocumentTitle'

const Container = styled.div`
  width: 100%;
  max-width: var(--page-width);
  margin: 0 auto;
  padding: clamp(24px, 4vw, 48px) var(--page-padding) 96px;
`

const Title = styled.h1`
  margin: 0 0 20px;
  font-size: clamp(32px, 4vw, 48px);
  line-height: 1.08;
  letter-spacing: -0.03em;
`

const SectionTitle = styled.h2`
  margin: 40px 0 12px;
  font-size: 22px;
  line-height: 28px;
  letter-spacing: -0.01em;
`

const Paragraph = styled.p`
  /* About 80 characters a line: long lines are hard to follow back to their start. */
  max-width: 68ch;
  margin: 0 0 16px;
  color: var(--muted);
  font-size: 15px;
  line-height: 25px;
`

const List = styled.ul`
  max-width: 68ch;
  margin: 0 0 16px 20px;
  padding: 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 25px;
  list-style: disc outside;

  li {
    margin-bottom: 8px;
    color: inherit;
  }
`

const TermsOfService: React.FC = () => {
  useDocumentTitle('Terms of Service')

  return (
    <Container>
      <Title>{tosTitle}</Title>
      {tosIntro.map((text, i) => (
        <Paragraph key={i}>{text}</Paragraph>
      ))}
      {tosSections.map((section) => (
        <React.Fragment key={section.title}>
          <SectionTitle>{section.title}</SectionTitle>
          {section.content.map((block, i) =>
            block.type === 'paragraph' ? (
              <Paragraph key={i}>{block.text}</Paragraph>
            ) : (
              <List key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </List>
            ),
          )}
        </React.Fragment>
      ))}
    </Container>
  )
}

export default TermsOfService
