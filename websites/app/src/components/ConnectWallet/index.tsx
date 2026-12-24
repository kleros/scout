import React, { useCallback } from "react";
import styled from "styled-components";
import { useAppKit, useAppKitState } from "@reown/appkit/react";
import { useAccount, useSwitchChain } from "wagmi";

import { StyledButton } from "components/Button";

import { SUPPORTED_CHAINS, DEFAULT_CHAIN } from "consts/chains";
import { isUserRejection } from "utils/parseWagmiError";
import { errorToast } from "utils/wrapWithToast";
import { glassButton, glassButtonHover } from "styles/light";

import AccountDisplay from "./AccountDisplay";

export const SwitchChainButton: React.FC<{ className?: string }> = ({ className }) => {
  const { switchChain, isPending } = useSwitchChain();
  const chainName = SUPPORTED_CHAINS[DEFAULT_CHAIN].name;
  const handleSwitch = useCallback(() => {
    switchChain(
      { chainId: DEFAULT_CHAIN },
      {
        onError: (error) => {
          console.error(error);
          // Declining in the wallet is a choice; anything else gets a way forward.
          if (!isUserRejection(error))
            errorToast(`Could not switch to ${chainName}. Switch the network in your wallet, then try again.`);
        },
      }
    );
  }, [switchChain, chainName]);
  return (
    <StyledButton
      type="button"
      size="small"
      className={className}
      disabled={isPending}
      onClick={handleSwitch}
    >
      {isPending ? "Switching…" : `Switch to ${chainName}`}
    </StyledButton>
  );
};

// On every page, so on glass: the page's own main button is the one that is filled.
const GlassButton = styled(StyledButton)`
  ${glassButton}

  &:hover:not(:disabled) {
    ${glassButtonHover}
  }
`;

const ConnectButton: React.FC<{ className?: string }> = ({ className }) => {
  const { open } = useAppKit();
  const { open: isOpen } = useAppKitState();
  return (
    <GlassButton
      type="button"
      size="small"
      className={className}
      disabled={isOpen}
      onClick={async () => open({ view: "Connect" })}
    >
      Connect
    </GlassButton>
  );
};

const ConnectWallet: React.FC<{ className?: string }> = ({ className }) => {
  const { isConnected, chainId } = useAccount();

  if (isConnected) {
    if (chainId !== DEFAULT_CHAIN) {
      return <SwitchChainButton {...{ className }} />;
    } else return <AccountDisplay />;
  } else return <ConnectButton {...{ className }} />;
};

export default ConnectWallet;
