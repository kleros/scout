import React, { useEffect, useId, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import styled from 'styled-components';
import { useLocation, useParams, useSearchParams, Link } from 'react-router-dom';
import { format } from 'date-fns';
import { registryAddresses, RegistryType } from 'consts/contracts';
import { KLEROS_CDN_BASE } from 'consts/index';
import { getAllowedAttachmentUrl } from 'utils/url-validation';
import { PolicyHistoryEntry } from 'utils/fetchPolicyHistory';
import { usePolicyHistory } from 'hooks/usePolicyHistory';
import { useFocusOutside } from 'hooks/useFocusOutside';
import { useLockOverlayScroll } from 'hooks/useLockOverlayScroll';
import { useDialog } from 'hooks/useDialog';
import { ModalButton } from 'components/ModalButtons';
import ErrorState from 'components/ErrorState';
import {
  ModalOverlay,
  ModalWrapper,
  ModalContainer,
  ModalHeader,
  ModalTitle,
  CloseButton,
  FooterButtons,
} from 'components/ModalComponents'
import { Placeholder } from 'components/Page'
import UnverifiedLink from 'components/UnverifiedLink'
import { toGatewayUrl } from 'utils/imageGuard'

const StyledModalWrapper = styled(ModalWrapper)`
  max-width: 700px;
`

const HistoryList = styled.div``

const HistoryItem = styled.div`
  padding: 12px 0;
  border-top: 1px solid var(--line);
`

const ItemHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 2px 16px;
  font-size: 15px;
  line-height: 22px;

  small {
    color: var(--muted);
    font-size: 13px;
  }
`

const ItemLinks = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 2px 20px;

  a,
  button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 28px;
    padding: 0;
    border: none;
    background: none;
    color: var(--accent);
    font: inherit;
    font-size: 14px;
    cursor: pointer;
  }

  a:hover,
  button:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

const EmptyState = styled.div`
  text-align: center;
  padding: 24px 16px;
  color: ${({ theme }) => theme.secondaryText};
  font-size: 14px;
`

const formatDate = (iso: string): string => {
  return format(new Date(iso), 'MMM d, yyyy')
}

interface PolicyHistoryModalProps {
  onClose: () => void
}

const PolicyHistoryModal: React.FC<PolicyHistoryModalProps> = ({ onClose }) => {
  const { ref: modalRef, dialogProps } = useDialog<HTMLDivElement>(true, onClose);
  const titleId = useId();
  const { registryName } = useParams<{ registryName: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  useFocusOutside(modalRef, onClose);
  useLockOverlayScroll(true);

  const currentPolicyTx = searchParams.get('policyTx')
  const currentAttachmentUrl = searchParams.get('attachment')
  const currentIpfsPath = currentAttachmentUrl
    ? currentAttachmentUrl.replace(KLEROS_CDN_BASE, '')
    : null

  const registryAddress = registryName
    ? registryAddresses[registryName as RegistryType]
    : undefined

  const { data: historyData, isLoading, isError, isFetching, refetch } =
    usePolicyHistory(registryAddress);

  // "Try again" disappears when it is pressed (the list reloads); keep keyboard focus in the dialog,
  // not on the page behind it.
  const showsError = isError && !historyData?.length;
  const showedErrorRef = useRef(false);
  useEffect(() => {
    const node = modalRef.current;
    if (showedErrorRef.current && !showsError && node && !node.contains(document.activeElement)) {
      node.focus({ preventScroll: true });
    }
    showedErrorRef.current = showsError;
  }, [showsError, modalRef]);

  const history = useMemo(() => {
    if (!historyData) return []
    // Show newest first
    return [...historyData].reverse()
  }, [historyData])

  const handleViewPolicy = (entry: PolicyHistoryEntry) => {
    const url = `${KLEROS_CDN_BASE}${entry.policyURI}`;
    // Replaces the viewer's entry but keeps its router state, so Return still knows whether the
    // viewer was opened in the app.
    setSearchParams((prev) => {
      const newParams = new URLSearchParams(prev);
      newParams.set('attachment', url);
      newParams.set('policyTx', entry.txHash);
      newParams.set('isPolicy', 'true');
      return newParams;
    }, { replace: true, state: location.state });
    onClose();
  };

  // Rendered at the top of the document so it covers the site header like the other modals
  // (inside the page it was trapped under the header's stacking order).
  return createPortal(
    <ModalOverlay>
      <StyledModalWrapper>
        <ModalContainer {...dialogProps} aria-labelledby={titleId}>
          <ModalHeader>
            <ModalTitle id={titleId}>
              Versions of the policy
            </ModalTitle>
            <CloseButton onClick={onClose}>×</CloseButton>
          </ModalHeader>

          <HistoryList aria-busy={isLoading && history.length === 0 ? true : undefined}>
            {isLoading && history.length === 0
              ? Array.from({ length: 4 }).map((_, i) => (
                  <HistoryItem key={i} aria-hidden="true">
                    <Placeholder $width="220px" />
                    <Placeholder $width="300px" $height={11} />
                  </HistoryItem>
                ))
              : null}
            {isError && history.length === 0 ? (
              <ErrorState
                compact
                title="The earlier versions did not load."
                message="Gnosis Chain or IPFS did not answer. Check your connection and try again."
                onRetry={() => refetch()}
                retrying={isFetching}
              />
            ) : null}
            {!isLoading && !isError && history.length === 0 ? (
              <EmptyState>
                This policy has not changed.
              </EmptyState>
            ) : null}
            {history.map((entry) => {
              const isCurrent = entry.endDate === null
              // If policyTx is set, match by txHash (exact entry).
              // Otherwise, the user opened from the registry page — mark the current entry as viewing.
              const isViewing = currentPolicyTx
                ? entry.txHash === currentPolicyTx
                : isCurrent && currentIpfsPath === entry.policyURI
              const policyHref = getAllowedAttachmentUrl(
                `${KLEROS_CDN_BASE}${entry.policyURI}`,
              )
              return (
                <HistoryItem
                  key={entry.txHash}
                >
                  <ItemHeader>
                    <span>
                      {formatDate(entry.startDate)} to {isCurrent ? 'today' : formatDate(entry.endDate!)}
                    </span>
                    {isViewing || isCurrent ? (
                      <small>{isViewing ? 'You are reading this one' : 'The current one'}</small>
                    ) : null}
                  </ItemHeader>
                  <ItemLinks>
                    {isViewing ? null : (
                      <button type="button" onClick={() => handleViewPolicy(entry)}>
                        Read it
                      </button>
                    )}
                    {policyHref ? (
                      <a href={policyHref} target="_blank" rel="noopener noreferrer">
                        Open in a new tab
                      </a>
                    ) : typeof entry.policyURI === 'string' &&
                      entry.policyURI.trim() &&
                      !toGatewayUrl(entry.policyURI) ? (
                      <UnverifiedLink value={entry.policyURI} label="Policy" />
                    ) : null}
                    <Link to={`/tx/${entry.txHash}`} title={entry.txHash}>
                      Transaction
                    </Link>
                  </ItemLinks>
                </HistoryItem>
              )
            })}
          </HistoryList>

          <FooterButtons>
            <ModalButton type="button" variant="secondary" onClick={onClose}>
              Done
            </ModalButton>
          </FooterButtons>
        </ModalContainer>
      </StyledModalWrapper>
    </ModalOverlay>,
    document.body,
  );
};

export default PolicyHistoryModal
