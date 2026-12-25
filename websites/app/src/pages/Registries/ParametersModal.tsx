import React, { useEffect, useId, useMemo, useRef } from 'react'
import styled from 'styled-components'
import { formatEther } from 'ethers'
import humanizeDuration from 'humanize-duration'
import { FocusedRegistry } from 'utils/itemCounts'
import { GNOSIS_CHAIN_ID, getAddressExplorerUrl } from 'utils/chains'
import { useItemCountsQuery } from 'hooks/queries'
import { useFocusOutside } from 'hooks/useFocusOutside'
import { useLockOverlayScroll } from 'hooks/useLockOverlayScroll'
import { useDialog } from 'hooks/useDialog'
import { Placeholder } from 'components/Page'
import { shortAddress } from 'utils/entry'
import ErrorState from 'components/ErrorState'
import { ModalButton } from 'components/ModalButtons'
import {
  ModalOverlay,
  ModalWrapper,
  ModalContainer,
  ModalHeader,
  ModalTitle,
  CloseButton,
  FooterButtons,
} from 'components/ModalComponents'

const Group = styled.section`
  h3 {
    margin: 0 0 4px;
    color: var(--text);
    font-family: var(--font-sans);
    font-size: 15px;
    line-height: 24px;
    font-weight: 500;
    letter-spacing: 0;
  }

  dl {
    margin: 0;
  }

  dl > div {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0 24px;
    padding: 11px 0;
    border-top: 1px solid var(--line);
    font-size: 14.5px;
    line-height: 21px;
  }

  dt small {
    display: block;
    max-width: 58ch;
    color: var(--muted);
    font-size: 13px;
    line-height: 19px;
  }

  dd {
    margin: 0;
    font-weight: 500;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  @media (max-width: 700px) {
    dd {
      max-width: 40vw;
    }
  }
`

/** One figure of the list, with what it means under its name: nothing to hover for. */
const Param: React.FC<{
  name: string
  about: string
  children: React.ReactNode
}> = ({ name, about, children }) => (
  <div>
    <dt>
      {name}
      <small>{about}</small>
    </dt>
    <dd>{children}</dd>
  </div>
)

const Narrow = styled(ModalWrapper)`
  max-width: 640px;
`

const formatDeposit = (base: bigint, arbitrationCost: bigint): string =>
  `${Number(formatEther(base + arbitrationCost))} xDAI`

const formatDuration = (seconds: number): string =>
  humanizeDuration(seconds * 1000, {
    largest: 2,
    round: true,
    units: ['d', 'h', 'm'],
  })

interface ParametersModalProps {
  registryName?: string
  onClose: () => void
}

const ParametersModal: React.FC<ParametersModalProps> = ({
  registryName,
  onClose,
}) => {
  const {
    data: countsData,
    isLoading,
    isFetching,
    refetch,
  } = useItemCountsQuery()
  const { ref: modalRef, dialogProps } = useDialog<HTMLDivElement>(
    true,
    onClose,
  )
  const titleId = useId()

  useFocusOutside(modalRef, onClose)
  useLockOverlayScroll(true)

  const registry: FocusedRegistry | undefined = useMemo(() => {
    if (!registryName || !countsData) return undefined
    return countsData[registryName]
  }, [registryName, countsData])

  const deposits = registry?.deposits

  // "Try again" disappears when the parameters load; keep keyboard focus in the dialog, not on the
  // page behind it.
  const showsError = !deposits && !isLoading
  const showedErrorRef = useRef(false)
  useEffect(() => {
    const node = modalRef.current
    if (
      showedErrorRef.current &&
      !showsError &&
      node &&
      !node.contains(document.activeElement)
    ) {
      node.focus({ preventScroll: true })
    }
    showedErrorRef.current = showsError
  }, [showsError, modalRef])

  const disputeDuration = deposits?.timesPerPeriod
    ? deposits.timesPerPeriod[0] +
      deposits.timesPerPeriod[1] +
      deposits.timesPerPeriod[2]
    : 0
  const appealDuration = deposits?.timesPerPeriod?.[3] ?? 0

  return (
    <ModalOverlay>
      <Narrow>
        <ModalContainer {...dialogProps} aria-labelledby={titleId}>
          <ModalHeader>
            <ModalTitle id={titleId}>Deposits and times</ModalTitle>
            <CloseButton onClick={onClose}>×</CloseButton>
          </ModalHeader>

          {!deposits && isLoading ? (
            <Group aria-busy="true" aria-label="Loading">
              <dl>
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} aria-hidden="true">
                    <dt>
                      <Placeholder $width="140px" />
                      <small>
                        <Placeholder $width="78%" $height={11} />
                      </small>
                    </dt>
                    <dd>
                      <Placeholder $width="72px" />
                    </dd>
                  </div>
                ))}
              </dl>
            </Group>
          ) : !deposits ? (
            // The read settled without the registry's settings (data service or chain RPC failed).
            <ErrorState
              compact
              title="The deposits and times did not load."
              message="Gnosis Chain or the data service did not answer. Check your connection and try again."
              onRetry={() => refetch()}
              retrying={isFetching}
            />
          ) : (
            <>
              <Group>
                <h3>What each step costs</h3>
                <dl>
                  <Param
                    name="Submit an entry"
                    about="Comes back when the entry is accepted."
                  >
                    {formatDeposit(
                      deposits.submissionBaseDeposit,
                      deposits.arbitrationCost,
                    )}
                  </Param>
                  <Param
                    name="Challenge a submission"
                    about={`Comes back if the jurors agree with you, with at least ${Number(
                      formatEther(deposits.submissionBaseDeposit),
                    )} xDAI on top.`}
                  >
                    {formatDeposit(
                      deposits.submissionChallengeBaseDeposit,
                      deposits.arbitrationCost,
                    )}
                  </Param>
                  <Param
                    name="Ask for a removal"
                    about="Comes back if nobody objects in time, or if the jurors agree with you."
                  >
                    {formatDeposit(
                      deposits.removalBaseDeposit,
                      deposits.arbitrationCost,
                    )}
                  </Param>
                  <Param
                    name="Challenge a removal"
                    about="Comes back if the jurors keep the entry on the list."
                  >
                    {formatDeposit(
                      deposits.removalChallengeBaseDeposit,
                      deposits.arbitrationCost,
                    )}
                  </Param>
                </dl>
              </Group>
              <Group>
                <h3>How long it takes</h3>
                <dl>
                  <Param
                    name="Challenge period"
                    about="The time anybody has to challenge a request before it goes through."
                  >
                    {formatDuration(Number(deposits.challengePeriodDuration))}
                  </Param>
                  <Param
                    name="First ruling"
                    about="Evidence, then the jurors’ votes."
                  >
                    {disputeDuration > 0
                      ? formatDuration(disputeDuration)
                      : 'Not known'}
                  </Param>
                  <Param
                    name="Appeal"
                    about="After each ruling. The losing side has the first half to pay for an appeal, the winning side all of it."
                  >
                    {appealDuration > 0
                      ? formatDuration(appealDuration)
                      : 'Not known'}
                  </Param>
                </dl>
              </Group>
              <Group>
                <h3>Who decides</h3>
                <dl>
                  <Param
                    name="Court"
                    about="An appeal can move the case to a higher court."
                  >
                    {deposits.courtName}
                  </Param>
                  <Param
                    name="Jurors in the first round"
                    about="Each appeal draws more."
                  >
                    {deposits.numberOfJurors}
                  </Param>
                  <Param
                    name="Governor"
                    about="The address that can change the policy and every figure here."
                  >
                    <a
                      href={getAddressExplorerUrl(
                        GNOSIS_CHAIN_ID,
                        deposits.governor,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={deposits.governor}
                    >
                      {shortAddress(deposits.governor)}
                    </a>
                  </Param>
                </dl>
              </Group>
            </>
          )}

          <FooterButtons>
            <ModalButton type="button" variant="secondary" onClick={onClose}>
              Done
            </ModalButton>
          </FooterButtons>
        </ModalContainer>
      </Narrow>
    </ModalOverlay>
  )
}

export default ParametersModal
