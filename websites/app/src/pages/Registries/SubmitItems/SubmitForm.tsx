import React, { useEffect, useState } from 'react'
import styled from 'styled-components'
import { PageLead, PageTitle, Panel } from 'components/Page'
import { getChainName } from 'utils/chains'
import { getChainIcon } from 'utils/chainIcons'

const Head = styled.header`
  margin: 20px 0 28px;
`

const Columns = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 368px;
  align-items: start;
  gap: 28px 40px;

  @media (max-width: 1000px) {
    grid-template-columns: minmax(0, 1fr);
  }
`

const Main = styled.div`
  display: grid;
  gap: 20px;
  min-width: 0;
`

const Fields = styled(Panel)`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 20px 24px;

  @media (max-width: 700px) {
    padding: 4px 16px 20px;
  }
`

/* What it costs stays in sight while the fields are filled in. */
const Side = styled(Panel)`
  position: sticky;
  top: calc(var(--header-height) + 16px);
  padding: 20px;

  @media (max-width: 1000px) {
    position: static;
  }

  @media (max-width: 700px) {
    padding: 20px 16px;
  }
`

const Preview = styled.div`
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--line);
`

const Picture = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  overflow: hidden;
  border-radius: 12px;
  background: var(--raised);

  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  svg {
    width: 26px;
    height: 26px;
  }
`

const Words = styled.span`
  display: grid;
  min-width: 0;
  font-size: 13px;
  line-height: 19px;
  color: var(--muted);

  b {
    overflow: hidden;
    color: var(--text);
    font-size: 15px;
    line-height: 21px;
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  b[data-empty] {
    color: var(--faint);
  }

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`

const SideTitle = styled.h2`
  margin: 0;
  font-size: 18px;
  line-height: 24px;
`

interface Props {
  title: string
  lead: string
  /** The form that suggests an entry to somebody else, without a deposit. */
  suggestionUrl?: string
  /** How the entry will look in the list. `empty` names what goes where nothing is written yet. */
  preview: {
    title: string
    empty: string
    detail?: string
    chainId?: string
    logo?: File | null
  }
  checks: React.ReactNode
  footer: React.ReactNode
}

/** A list's submission form: what to fill in, what the checks found, and what it costs. */
const SubmitForm: React.FC<React.PropsWithChildren<Props>> = ({
  title,
  lead,
  suggestionUrl,
  preview,
  checks,
  footer,
  children,
}) => {
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!preview.logo) {
      setLogoUrl(null)
      return
    }
    const url = URL.createObjectURL(preview.logo)
    setLogoUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [preview.logo])

  const ChainIcon = preview.chainId ? getChainIcon(preview.chainId) : null
  const chainName = preview.chainId ? getChainName(preview.chainId) : undefined
  const name = preview.title.trim()

  return (
    <>
      <Head>
        <PageTitle>{title}</PageTitle>
        <PageLead>
          {lead}
          {suggestionUrl ? (
            <>
              {' '}
              No deposit at hand?{' '}
              <a href={suggestionUrl} target="_blank" rel="noopener noreferrer">
                Suggest it instead
              </a>
              .
            </>
          ) : null}
        </PageLead>
      </Head>
      <Columns>
        <Main>
          <Fields aria-label="The entry">{children}</Fields>
          {checks}
        </Main>
        <Side aria-labelledby="submit-side">
          <SideTitle id="submit-side">Your entry</SideTitle>
          <Preview>
            <Picture aria-hidden="true">
              {logoUrl ? (
                <img src={logoUrl} alt="" />
              ) : ChainIcon ? (
                <ChainIcon />
              ) : null}
            </Picture>
            <Words>
              <b data-empty={name ? undefined : ''}>{name || preview.empty}</b>
              <span>
                {[preview.detail?.trim(), chainName]
                  .filter(Boolean)
                  .join(' · ') || 'No network yet'}
              </span>
            </Words>
          </Preview>
          {footer}
        </Side>
      </Columns>
    </>
  )
}

export default SubmitForm
