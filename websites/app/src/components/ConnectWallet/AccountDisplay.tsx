import React from "react";
import styled, { css } from "styled-components";

import Identicon from "react-identicons";
import { isAddress } from "viem";
import { useAccount, useChainId, useEnsName } from "wagmi";

import { getChain } from "consts/chains";
import { shortenAddress } from "utils/shortenAddress";
import CheckedImage from "components/CheckedImage";

import { landscapeStyle } from "styles/landscapeStyle";

const Container = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: auto;
  gap: 8px;
  background-color: ${({ theme }) => theme.whiteBackground};
  padding: 0px;
  cursor: pointer;

  &:hover {
    label {
      color: ${({ theme }) => theme.white} !important;
      transition: color 0.2s;
    }
  }

  ${landscapeStyle(
    () => css`
      background-color: ${({ theme }) => theme.whiteLowOpacitySubtle};
      &:hover {
        transition: background-color 0.1s;
        background-color: ${({ theme }) => theme.whiteLowOpacityStrong};
      }
      flex-direction: row;
      align-content: center;
      border-radius: 300px;
      gap: 0px;
      padding: 0 12px;
    `
  )}
`;

const AccountContainer = styled.div`
  min-height: 32px;
  display: flex;
  align-items: center;
  width: fit-content;
  gap: 8px;

  > label {
    font-size: 16px;
    font-weight: 600;
    color: ${({ theme }) => theme.white};
  }

  ${landscapeStyle(
    () => css`
      gap: 12px;
      > label {
        color: ${({ theme }) => theme.white}CC !important;
        font-weight: 400;
        font-size: 14px;
      }
    `
  )}
`;

const ChainConnectionContainer = styled.div`
  display: flex;
  width: fit-content;
  min-height: 32px;
  align-items: center;
  padding-left: 0px;
  > label {
    color: ${({ theme }) => theme.white};
    font-size: 16px;
    font-weight: 500;
  }

  :before {
    content: "";
    width: 8px;
    height: 8px;
    margin: 0px 13px 0px 3px;
    border-radius: 50%;
    background-color: ${({ theme }) => theme.success};
  }

  ${landscapeStyle(
    () => css`
      display: none;
    `
  )}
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

const AccountDisplay: React.FC = () => {
  return (
    <Container>
      <AccountContainer>
        <IdenticonOrAvatar size="20" />
        <AddressOrName />
      </AccountContainer>
      <ChainConnectionContainer>
        <ChainDisplay />
      </ChainConnectionContainer>
    </Container>
  );
};

export default AccountDisplay;
