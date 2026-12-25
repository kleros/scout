import React from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import {
  AddressOrName,
  IdenticonOrAvatar,
} from 'components/ConnectWallet/AccountDisplay'

const PersonLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 24px;
  max-width: 100%;
  color: var(--text);
  vertical-align: middle;

  canvas,
  img {
    flex: none;
    border-radius: 50%;
  }

  label {
    overflow: hidden;
    color: inherit;
    font-size: inherit !important;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
  }

  &:hover label {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

/** Somebody by their picture and their name or short address: opens what they did on Scout. */
export const Person: React.FC<{ address: string; size?: `${number}` }> = ({
  address,
  size = '18',
}) => (
  <PersonLink to={`/profile/pending?address=${address}`} title={address}>
    <IdenticonOrAvatar size={size} address={address as `0x${string}`} />
    <AddressOrName address={address as `0x${string}`} smallDisplay />
  </PersonLink>
)
