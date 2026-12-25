import React, { useRef, useState } from 'react'
import styled from 'styled-components'
import ScoutBackground from 'pngs/scout-background.jpg'
import MetamaskPopupDarkMode from 'pngs/metamask-popup-dark-mode.webp'
import MetamaskLogo from 'svgs/promo-banner/metamask.svg'
import { Button } from 'components/Button'
import { external, SectionLead, SectionTitle } from 'components/Page'
import {
  METAMASK_DOWNLOAD_URL,
  SNAP_DIRECTORY_URL,
  SnapInstallResult,
  installScoutSnap,
} from 'utils/snap'

const Container = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 40px 72px;
  position: relative;
  overflow: hidden;
  padding: clamp(32px, 5vw, 72px);
  border-radius: 24px;
  /* A veil on the side of the text, so it reads over the picture at every width. */
  background:
    linear-gradient(90deg, rgba(7, 7, 13, 0.78), rgba(7, 7, 13, 0.4) 60%, rgba(7, 7, 13, 0)),
    url(${ScoutBackground}) center 72% / cover no-repeat;

  /* The lit rim of the page's main panel, over the picture. */
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    padding: 1px;
    border-radius: inherit;
    background: linear-gradient(
      118deg,
      var(--edge-1),
      color-mix(in srgb, var(--edge-2) 40%, transparent) 26%,
      color-mix(in srgb, var(--edge-3) 28%, transparent) 58%,
      var(--edge-3)
    );
    mask:
      linear-gradient(#000 0 0) content-box exclude,
      linear-gradient(#000 0 0);
    pointer-events: none;
  }

  > img {
    width: clamp(240px, 24vw, 330px);
    height: auto;
    border-radius: 14px;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
  }

  @media (max-width: 860px) {
    grid-template-columns: minmax(0, 1fr);
    padding: 32px 20px;

    > img {
      justify-self: center;
      width: min(100%, 300px);
    }
  }
`

const InstallButton = styled(Button)`
  margin-top: 28px;

  @media (max-width: 480px) {
    width: 100%;
  }
`

const Status = styled.div`
  max-width: 52ch;
  margin-top: 16px;
  color: var(--text);
  font-size: 14px;
  line-height: 21px;

  &:empty {
    display: none;
  }

  a {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

const SnapPageLink: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <a href={SNAP_DIRECTORY_URL} {...external}>
    {children}
  </a>
)

type StatusKind = SnapInstallResult | 'waiting'

const statusMessage = (status: StatusKind | undefined) => {
  switch (status) {
    case 'waiting':
      return 'Confirm the installation in MetaMask.'
    case 'installed':
      return 'The Scout Snap is installed. MetaMask now shows its insights when you confirm a transaction.'
    case 'pending':
      return 'MetaMask already has a request from this site open. Finish it in MetaMask, then try again.'
    case 'no-metamask':
      return (
        <>
          MetaMask was not found in this browser. Snaps need the MetaMask browser extension:{' '}
          <a href={METAMASK_DOWNLOAD_URL} {...external}>
            get MetaMask
          </a>
          , then add the Snap from its{' '}
          <SnapPageLink>page in the MetaMask Snaps Directory</SnapPageLink>.
        </>
      )
    case 'failed':
      return (
        <>
          Your wallet could not install the Snap. Snaps need the MetaMask browser extension, version
          11 or later. You can also add it from its{' '}
          <SnapPageLink>page in the MetaMask Snaps Directory</SnapPageLink>.
        </>
      )
    default:
      // Declined in MetaMask ('rejected'): nothing to say.
      return null
  }
}

const InstallSnap: React.FC = () => {
  const [status, setStatus] = useState<StatusKind>()
  const isInstalling = useRef(false)

  const handleInstall = async () => {
    if (isInstalling.current) return
    isInstalling.current = true
    setStatus('waiting')
    const result = await installScoutSnap()
    isInstalling.current = false
    setStatus(result)
  }

  return (
    <Container id="snap" aria-labelledby="snap-title">
      <div>
        <SectionTitle id="snap-title">See it in MetaMask, before you confirm</SectionTitle>
        <SectionLead>
          The Scout Snap adds a tab to MetaMask’s confirmation window: the project behind the
          contract, what the contract does, and whether the website you are on really uses it.
        </SectionLead>
        <InstallButton type="button" onClick={handleInstall}>
          <MetamaskLogo aria-hidden="true" focusable="false" /> Add Scout to MetaMask
        </InstallButton>
        {/* The region stays in the page: a message put in it later is read out. */}
        <div role="status">
          <Status>{statusMessage(status)}</Status>
        </div>
      </div>
      <img
        src={MetamaskPopupDarkMode}
        width={794}
        height={1160}
        loading="lazy"
        alt="MetaMask transaction popup with a Kleros Scout tab showing contract insights"
      />
    </Container>
  )
}

export default InstallSnap
