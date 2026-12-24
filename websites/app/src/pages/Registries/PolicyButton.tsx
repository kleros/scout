import React, { useMemo } from 'react';
import styled from 'styled-components';
import { useItemCountsQuery } from 'hooks/queries';
import { usePolicyHistory } from 'hooks/usePolicyHistory';
import { useAttachment } from 'hooks/useAttachment';
import { registryMap } from 'utils/items';
import { formatUpdatedAgo, POLICY_RECENT_THRESHOLD_DAYS } from 'utils/date';
import { formatTimestamp } from 'utils/formatTimestamp';
import { KLEROS_CDN_BASE } from 'consts/index';

type Status = 'idle' | 'fetching' | 'recent' | 'old' | 'unavailable';

const StyledLink = styled.a<{ $disabled: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  color: ${({ $disabled }) => ($disabled ? 'var(--muted)' : 'var(--accent)')};
  font-size: 14px;
  line-height: 20px;
  cursor: ${({ $disabled }) => ($disabled ? 'default' : 'pointer')};
  transition: color 0.18s var(--ease);

  &:not([aria-disabled]):hover {
    color: var(--accent-hover);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;

/* A policy that changed lately is worth a second read; an old date is only a fact. */
const Suffix = styled.span<{ $recent?: boolean }>`
  color: ${({ $recent }) => ($recent ? 'var(--open)' : 'var(--faint)')};
`;

interface PolicyButtonProps {
  registryName?: string;
  openInNewTab?: boolean;
}

const PolicyButton: React.FC<PolicyButtonProps> = ({
  registryName,
  openInNewTab = true,
}) => {
  const { data: countsData, isLoading: countsLoading } = useItemCountsQuery();
  const openAttachment = useAttachment();
  const registryAddress = registryName ? registryMap[registryName] : undefined;
  const { data: historyData, isLoading, isFetching } = usePolicyHistory(
    registryAddress,
    'latest',
  );

  const policyURI = useMemo(() => {
    if (!registryName || !countsData) return undefined;
    return countsData[registryName]?.metadata?.policyURI;
  }, [registryName, countsData]);

  const current = historyData?.[0];
  const updatedInfo = useMemo(() => {
    if (!current) return null;
    return formatUpdatedAgo(current.startDate);
  }, [current]);

  const policyUrl =
    registryName && policyURI ? `${KLEROS_CDN_BASE}${policyURI}` : undefined;

  const status: Status = useMemo(() => {
    // Without the policy's address there is nothing to open: say whether it is still loading or
    // whether the registry data could not be read (the registry query keeps retrying on its own).
    if (!policyUrl) return countsLoading ? 'fetching' : 'unavailable';
    if (updatedInfo) {
      return updatedInfo.days < POLICY_RECENT_THRESHOLD_DAYS ? 'recent' : 'old';
    }
    if (registryAddress && (isLoading || isFetching)) return 'fetching';
    return 'idle';
  }, [policyUrl, countsLoading, updatedInfo, registryAddress, isLoading, isFetching]);

  // A real address in both modes, so the link can be focused, middle-clicked and opened in a new
  // tab. In the toolbar a plain click still opens the viewer in place.
  const href = policyUrl
    ? `/${registryName}?attachment=${encodeURIComponent(policyUrl)}&isPolicy=true`
    : undefined;

  const startedAt = current ? Date.parse(current.startDate) : NaN;

  return (
    <StyledLink
      $disabled={!href}
      href={href}
      role={href ? undefined : 'link'}
      aria-disabled={href ? undefined : true}
      title={
        status === 'unavailable'
          ? 'The policy could not be loaded. Check your connection; Scout keeps trying.'
          : undefined
      }
      target={openInNewTab && href ? '_blank' : undefined}
      rel={openInNewTab && href ? 'noopener noreferrer' : undefined}
      onClick={(e) => {
        if (!href || !policyUrl) {
          e.preventDefault();
          return;
        }
        if (openInNewTab) return;
        // Modified clicks (new tab or window) follow the href.
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        openAttachment(policyUrl, true);
      }}
    >
      Policy
      {status === 'unavailable' && <Suffix>unavailable</Suffix>}
      {(status === 'recent' || status === 'old') && updatedInfo && (
        <Suffix $recent={status === 'recent'}>
          {Number.isFinite(startedAt) ? (
            <time dateTime={current!.startDate} title={formatTimestamp(startedAt / 1000, true)}>
              {updatedInfo.text}
            </time>
          ) : (
            updatedInfo.text
          )}
        </Suffix>
      )}
    </StyledLink>
  );
};

export default PolicyButton;
