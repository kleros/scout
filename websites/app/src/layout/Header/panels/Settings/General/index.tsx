import React from 'react'
import styled from 'styled-components'
import { useAccount, useDisconnect } from 'wagmi'

import { StyledButton } from 'components/Button'
import ConnectWallet, { SwitchChainButton } from 'components/ConnectWallet'
import { ChainDisplay } from 'components/ConnectWallet/AccountDisplay'
import { DEFAULT_CHAIN } from 'consts/chains'
import { ISettings } from '../../../types'
import WalletAndProfile from './WalletAndProfile'

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 20px;
`

const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 40px;
`

const Network = styled.span`
  display: flex;
  align-items: center;
  gap: 8px;

  &::before {
    content: '';
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--listed);
  }

  > label {
    color: var(--text);
  }
`

const Hint = styled.p`
  margin: 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 20px;
`

const General: React.FC<ISettings> = ({ toggleIsSettingsOpen }) => {
  const { address, chainId } = useAccount()
  const { disconnect } = useDisconnect()

  if (!address)
    return (
      <Container>
        <Hint>
          Connect a wallet to submit, challenge and follow your entries.
        </Hint>
        <ConnectWallet />
      </Container>
    )
  return (
    <Container>
      <WalletAndProfile {...{ toggleIsSettingsOpen }} />
      <Row>
        {/* On another network the account and Disconnect stay; only the network line becomes the switch. */}
        {chainId === DEFAULT_CHAIN ? (
          <Network>
            <ChainDisplay />
          </Network>
        ) : (
          <SwitchChainButton />
        )}
        <StyledButton
          type="button"
          variant="secondary"
          size="small"
          onClick={() => disconnect()}
        >
          Disconnect
        </StyledButton>
      </Row>
    </Container>
  )
}

export default General
