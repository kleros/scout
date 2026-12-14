import React, { lazy, Suspense, useMemo } from "react";
import styled from "styled-components";

import { MAX_WIDTH_LANDSCAPE } from "styles/landscapeStyle";

import { useSearchParams, useParams } from "react-router-dom";
import { format } from "date-fns";

import NewTabIcon from "svgs/icons/new-tab.svg";
import WarningIcon from "svgs/icons/warning-outline.svg";

import LoadingGif from 'gifs/loading-icosahedron.gif'

import { registryAddresses, RegistryType } from "consts/contracts";
import { KLEROS_CDN_BASE } from "consts/index";
import { getAllowedAttachmentUrl } from "utils/url-validation";
import { usePolicyHistory } from "hooks/usePolicyHistory";

import AttachmentPreview from "./AttachmentPreview";
import Header from "./Header";

const FileViewer = lazy(() =>
  import("@kleros/ui-components-library").then((m) => ({ default: m.FileViewer }))
);

const Container = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: ${MAX_WIDTH_LANDSCAPE};
`;

const FileViewerSurface = styled.div`
  --klerosUIComponentsWhiteBackground: ${({ theme }) => theme.klerosUIComponentsWhiteBackground};
  --klerosUIComponentsLightBackground: ${({ theme }) => theme.backgroundFour};
  --klerosUIComponentsPrimaryText: ${({ theme }) => theme.klerosUIComponentsPrimaryText};
  --klerosUIComponentsSecondaryText: ${({ theme }) => theme.klerosUIComponentsSecondaryText};
  --klerosUIComponentsImageCheckerColor: ${({ theme }) => theme.klerosUIComponentsSkeletonHighlight};
  --color-klerosUIComponentsWhiteBackground: ${({ theme }) => theme.klerosUIComponentsWhiteBackground};
  --color-klerosUIComponentsLightBackground: ${({ theme }) => theme.backgroundFour};
  --color-klerosUIComponentsPrimaryText: ${({ theme }) => theme.klerosUIComponentsPrimaryText};
  --color-klerosUIComponentsSecondaryText: ${({ theme }) => theme.klerosUIComponentsSecondaryText};
`;

const LoaderContainer = styled.div`
  width: 100%;
  display: flex;
  justify-content: center;
`;

const NewTabInfo = styled.a`
  align-self: flex-end;
  display: flex;
  gap: 8px;
  align-items: center;
  color: ${({ theme }) => theme.secondaryBlue};
  text-decoration: none;
  transition: color 0.2s ease;

  &:hover {
    color: ${({ theme }) => theme.primaryBlue};
  }

  &:hover svg path {
    fill: ${({ theme }) => theme.primaryBlue};
  }
`;

const StyledNewTabIcon = styled(NewTabIcon)`
  path {
    fill: ${({ theme }) => theme.secondaryBlue};
    transition: fill 0.2s ease;
  }
`;

const LoadingImage = styled.img`
  height: 90px;
`

const PastPolicyBanner = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 12px;
  background: ${({ theme }) => theme.warning}14;
  border: 1px solid ${({ theme }) => theme.warning}40;
`;

const StyledWarningIcon = styled(WarningIcon)`
  width: 20px;
  height: 20px;
  flex-shrink: 0;
`;

const BannerText = styled.span`
  font-size: 13px;
  color: ${({ theme }) => theme.warning};
  font-weight: 600;
`;

const BannerDateRange = styled.span`
  font-size: 13px;
  color: ${({ theme }) => theme.secondaryText};
  font-weight: 400;
`;

const ViewCurrentButton = styled.button`
  font-size: 13px;
  color: ${({ theme }) => theme.secondaryBlue};
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  margin-left: auto;
  font-weight: 600;
  white-space: nowrap;
  transition: color 0.1s ease;

  &:hover {
    color: ${({ theme }) => theme.primaryBlue};
    text-decoration: underline;
  }
`;

const UnsafeUrlContainer = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const UnsafeUrlMessage = styled.p`
  margin: 0;
  font-size: 16px;
  color: ${({ theme }) => theme.secondaryText};
`;

const UnsafeUrlBox = styled.div`
  width: 100%;
  padding: 8px 12px;
  border: 1px solid ${({ theme }) => theme.stroke};
  border-radius: 4px;
  background: ${({ theme }) => theme.backgroundFour};
  color: ${({ theme }) => theme.primaryText};
  font-family: monospace;
  font-size: 14px;
  word-break: break-all;
`;

const EvidenceAttachmentDisplay: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { registryName } = useParams<{ registryName: string }>();

  const url = searchParams.get("attachment");
  const safeUrl = getAllowedAttachmentUrl(url);

  const policyTx = searchParams.get("policyTx");

  const registryAddress = registryName
    ? registryAddresses[registryName as RegistryType]
    : undefined;
  // The full history is a scan of the chain (dozens of public RPC calls). Only the past-policy
  // banner needs it here, for a past policy (policyTx); the current policy and evidence files do not.
  const { data: historyData } = usePolicyHistory(policyTx ? registryAddress : undefined);

  const pastPolicyInfo = useMemo(() => {
    if (!url || !policyTx || !historyData) return null;

    // Find the exact entry by txHash
    const matchedEntry = historyData.find((e) => e.txHash === policyTx);
    if (!matchedEntry || matchedEntry.endDate === null) return null;

    // Find the current policy for the "View Current" button
    const currentEntry = historyData.find((e) => e.endDate === null);

    return {
      startDate: format(new Date(matchedEntry.startDate), 'MMM d, yyyy'),
      endDate: format(new Date(matchedEntry.endDate), 'MMM d, yyyy'),
      currentPolicyURI: currentEntry ? `${KLEROS_CDN_BASE}${currentEntry.policyURI}` : null,
    };
  }, [url, policyTx, historyData]);

  const handleViewCurrent = () => {
    if (!pastPolicyInfo?.currentPolicyURI) return;
    setSearchParams((prev) => {
      const newParams = new URLSearchParams(prev);
      newParams.set('attachment', pastPolicyInfo.currentPolicyURI!);
      newParams.delete('policyTx');
      newParams.set('isPolicy', 'true');
      return newParams;
    }, { replace: true });
  };

  return (
    <Container>
      <Header />
      {pastPolicyInfo && (
        <PastPolicyBanner>
          <StyledWarningIcon />
          <div>
            <BannerText>Past Policy</BannerText>
            {' '}
            <BannerDateRange>
              ({pastPolicyInfo.startDate} — {pastPolicyInfo.endDate})
            </BannerDateRange>
          </div>
          {pastPolicyInfo.currentPolicyURI && (
            <ViewCurrentButton onClick={handleViewCurrent}>
              View Current Policy
            </ViewCurrentButton>
          )}
        </PastPolicyBanner>
      )}
      {safeUrl ? (
        <>
          <NewTabInfo href={safeUrl} rel="noreferrer" target="_blank">
            Open in new tab
            <StyledNewTabIcon />
          </NewTabInfo>
          <AttachmentPreview
            url={safeUrl}
            loading={
              <LoaderContainer>
                <LoadingImage src={LoadingGif} />
              </LoaderContainer>
            }
            viewer={
              <Suspense
                fallback={
                  <LoaderContainer>
                    <LoadingImage src={LoadingGif} />
                  </LoaderContainer>
                }
              >
                <FileViewerSurface>
                  <FileViewer url={safeUrl} />
                </FileViewerSurface>
              </Suspense>
            }
          />
        </>
      ) : null}
      {url && !safeUrl ? (
        <UnsafeUrlContainer>
          <UnsafeUrlMessage>This link cannot be previewed here.</UnsafeUrlMessage>
          <UnsafeUrlBox>{url}</UnsafeUrlBox>
        </UnsafeUrlContainer>
      ) : null}
    </Container>
  );
};

export default EvidenceAttachmentDisplay;
