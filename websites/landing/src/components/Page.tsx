import styled from 'styled-components'

/** The column every page sits in, with the same space between its sections. */
export const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: clamp(72px, 8vw, 120px);
  max-width: var(--page-width);
  margin: 0 auto;
  padding: clamp(24px, 4vw, 56px) var(--page-padding) clamp(80px, 9vw, 128px);
`

export const PageTitle = styled.h1`
  max-width: 16ch;
  font-size: clamp(38px, 5vw, 66px);
  line-height: 1.02;
  letter-spacing: -0.035em;
`

export const Lead = styled.p`
  max-width: 52ch;
  margin-top: 20px;
  color: var(--muted);
  font-size: 17px;
  line-height: 27px;

  @media (max-width: 700px) {
    margin-top: 16px;
    font-size: 16px;
    line-height: 25px;
  }
`

export const SectionTitle = styled.h2`
  font-size: clamp(26px, 2.8vw, 36px);
  line-height: 1.14;
  letter-spacing: -0.02em;
`

export const SectionLead = styled.p`
  max-width: 62ch;
  margin-top: 12px;
  color: var(--muted);
  font-size: 16px;
  line-height: 25px;
`

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;

  @media (max-width: 480px) {
    > * {
      flex: 1 1 100%;
    }
  }
`

/** External links open the app or another site in a new tab. */
export const external = { target: '_blank', rel: 'noopener noreferrer' } as const
