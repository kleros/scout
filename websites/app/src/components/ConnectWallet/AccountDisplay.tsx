import React from "react";
import styled from "styled-components";

import Identicon from "react-identicons";
import { isAddress } from "viem";
import { useAccount, useChainId, useEnsName } from "wagmi";

import { getChain } from "consts/chains";
import { shortenAddress } from "utils/shortenAddress";
import CheckedImage from "components/CheckedImage";

const Container = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  padding: 0 14px 0 9px;
  border: 1px solid var(--line-strong);
  border-radius: 9999px;
  transition: background 0.18s var(--ease);

  &:hover {
    background: var(--raised);
  }

  canvas {
    border-radius: 50%;
  }

  /* Long ENS names stay on one line (the whole name is in the account panel). */
  > label {
    max-width: 150px;
    overflow: hidden;
    color: var(--text);
    font-size: 14px;
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: inherit;
  }

  /* On a phone the picture alone: the name is one tap away. */
  @media (max-width: 480px) {
    width: 38px;
    padding: 0;
    justify-content: center;

    > label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
    }
  }
`;

const StyledIdenticon = styled(Identicon)<{ size: `${number}` }>`
  align-items: center;
  width: ${({ size }) => size + "px"} !important;
  height: ${({ size }) => size + "px"} !important;
`;

const StyledAvatar = styled(CheckedImage)<{ size: `${number}` }>`
  align-items: center;
  object-fit: cover;
  border-radius: 50%;
  width: ${({ size }) => size + "px"};
  height: ${({ size }) => size + "px"};
`;

const StyledSmallLabel = styled.label`
  font-size: 14px !important;
  cursor: pointer;
  color: ${({ theme }) => theme.white};
`;

interface IIdenticonOrAvatar {
  size?: `${number}`;
  address?: `0x${string}`;
}

export const IdenticonOrAvatar: React.FC<IIdenticonOrAvatar> = ({ size = "20", address: propAddress }) => {
  const { address: defaultAddress } = useAccount();
  const address = propAddress || defaultAddress;

  const { data: name } = useEnsName({
    address,
    chainId: 1,
  });
  const identicon = <StyledIdenticon size={size} string={address} />;

  return (
    <StyledAvatar
      url={name ? `https://metadata.ens.domains/mainnet/avatar/${encodeURIComponent(name)}` : null}
      alt="avatar"
      size={size}
      placeholder={identicon}
      fallback={identicon}
    />
  );
};

interface IAddressOrName {
  address?: `0x${string}`;
  smallDisplay?: boolean;
}

export const AddressOrName: React.FC<IAddressOrName> = ({ address: propAddress, smallDisplay }) => {
  const { address: defaultAddress } = useAccount();
  const address = propAddress || defaultAddress;

  const { data } = useEnsName({
    address,
    chainId: 1,
  });

  const content = data ?? (isAddress(address!) ? shortenAddress(address) : address);

  return smallDisplay ? <StyledSmallLabel>{content}</StyledSmallLabel> : <label>{content}</label>;
};

export const ChainDisplay: React.FC = () => {
  const chainId = useChainId();
  const chain = getChain(chainId);
  return <label>{chain?.name}</label>;
};

const AccountDisplay: React.FC = () => (
  <Container>
    <IdenticonOrAvatar size="20" />
    <AddressOrName />
  </Container>
);

export default AccountDisplay;
