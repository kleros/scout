import React from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import { useAccount } from 'wagmi'

import {
  AddressOrName,
  IdenticonOrAvatar,
} from 'components/ConnectWallet/AccountDisplay'
import { ISettings } from '../../../types'

const Container = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;

  label {
    color: var(--text);
    font-size: 15px;
    font-weight: 500;
  }

  a {
    margin-left: auto;
    padding: 6px 0;
  }

  a:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

const WalletAndProfile: React.FC<ISettings> = ({ toggleIsSettingsOpen }) => {
  const { address } = useAccount()
  return (
    <Container>
      <IdenticonOrAvatar size="28" />
      <AddressOrName />
      <Link
        to={
          address
            ? `/profile/pending?address=${address.toLowerCase()}`
            : '/profile'
        }
        onClick={() => toggleIsSettingsOpen(false)}
      >
        View profile
      </Link>
    </Container>
  )
}
export default WalletAndProfile
