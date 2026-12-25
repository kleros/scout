import React, { useId, useState } from 'react'
import styled from 'styled-components'
import { formatEther, parseEther } from 'viem'
import { useAccount } from 'wagmi'
import humanizeDuration from 'humanize-duration'
import { EnsureChain } from 'components/EnsureChain'
import EnsureAuth from 'components/EnsureAuth'
import ErrorState from 'components/ErrorState'
import PolicyAcknowledgement from 'components/PolicyAcknowledgement'
import PayoutWarning from 'components/PayoutWarning'
import type { DepositParams } from 'utils/fetchRegistryDeposits'
import type { DepositsStatus } from 'hooks/useCurateSubmit'
import { formatValue } from 'utils/formatValue'
import { registryMap } from 'utils/items'
import useNativeBalance from 'hooks/useNativeBalance'
import { StyledButton } from 'components/Button'
import { Placeholder } from 'components/Page'

const InsufficientBalanceText = styled.div`
  color: ${({ theme }) => theme.error};
  font-size: 13.5px;
  line-height: 20px;
`

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin-top: 20px;
`

/* What is paid now, what it is made of, and when it comes back. */
const DepositSummary = styled.dl`
  display: grid;
  gap: 6px;
  margin: 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 20px;

  > div {
    display: flex;
    justify-content: space-between;
    gap: 16px;
  }

  > div:first-child {
    align-items: baseline;
    color: var(--text);
    font-size: 15px;

    dd {
      font-size: 24px;
      line-height: 32px;
      font-weight: 500;
      letter-spacing: -0.02em;
    }
  }

  dd {
    margin: 0;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
`

const DepositDetail = styled.p`
  margin: 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 21px;
`

const DepositError = styled(ErrorState)`
  align-items: flex-start;
  padding: 8px 0;
  text-align: left;
`

const Actions = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;

  button {
    width: 100%;
    min-height: 46px;
  }
`

const Missing = styled.p`
  margin: 0;
  color: var(--faint);
  font-size: 13px;
  line-height: 18px;
  text-align: center;
`

const xdai = (value: bigint) => `${formatEther(value)} xDAI`

/**
 * The network fee is paid on top of the deposit. On Gnosis it is a fraction of a cent, so 0.01 xDAI
 * is ample: a balance between the deposit and the deposit plus this margin is warned about (the
 * wallet would refuse the transaction after the uploads), without blocking the button.
 */
const FEE_MARGIN = parseEther('0.01')

const formatPeriod = (seconds: number) =>
  humanizeDuration(seconds * 1000, {
    largest: 2,
    round: true,
    units: ['d', 'h', 'm'],
    delimiter: ' and ',
  })

interface Props {
  deposits?: DepositParams
  depositsStatus: DepositsStatus
  onRetryDeposits: () => void
  retryingDeposits: boolean
  disabled: boolean
  isSubmitting: boolean
  onSubmit: () => void
  registryName?: string
  submitLabel: string
}

const SubmitFooter: React.FC<Props> = ({
  deposits,
  depositsStatus,
  onRetryDeposits,
  retryingDeposits,
  disabled,
  isSubmitting,
  onSubmit,
  registryName,
  submitLabel,
}) => {
  const [acknowledged, setAcknowledged] = useState(false)
  const { address } = useAccount()
  const depositId = useId()
  const { balance: nativeBalance } = useNativeBalance()
  const requiredValue = deposits
    ? deposits.arbitrationCost + deposits.submissionBaseDeposit
    : undefined
  const insufficientBalance =
    nativeBalance !== undefined &&
    requiredValue !== undefined &&
    nativeBalance < requiredValue
  const feeMayNotBeCovered =
    nativeBalance !== undefined &&
    requiredValue !== undefined &&
    nativeBalance >= requiredValue &&
    nativeBalance < requiredValue + FEE_MARGIN
  const challengePeriod = Number(deposits?.challengePeriodDuration ?? 0)

  return (
    <Wrapper>
      {deposits && requiredValue !== undefined ? (
        <>
          <DepositSummary id={depositId}>
            <div>
              <dt>Deposit</dt>
              <dd>{xdai(requiredValue)}</dd>
            </div>
            <div>
              <dt>For whoever proves it wrong</dt>
              <dd>{xdai(deposits.submissionBaseDeposit)}</dd>
            </div>
            <div>
              <dt>Jurors’ fee, if it is challenged</dt>
              <dd>{xdai(deposits.arbitrationCost)}</dd>
            </div>
          </DepositSummary>
          <DepositDetail>
            All of it comes back when the entry is accepted: after{' '}
            {challengePeriod > 0
              ? formatPeriod(challengePeriod)
              : 'the challenge period'}{' '}
            without a challenge, or when the jurors side with you. If they do
            not, you lose it.
          </DepositDetail>
        </>
      ) : depositsStatus === 'loading' ? (
        <DepositSummary aria-busy="true">
          <div>
            <dt>Deposit</dt>
            <dd>
              <Placeholder $width="96px" $height={22} />
            </dd>
          </div>
        </DepositSummary>
      ) : (
        <DepositError
          compact
          title="The deposit amount did not load."
          message="You can submit once it loads. Check your connection and try again."
          onRetry={onRetryDeposits}
          retrying={retryingDeposits}
        />
      )}
      <PolicyAcknowledgement
        registryName={registryName}
        checked={acknowledged}
        onCheckedChange={setAcknowledged}
      />
      <PayoutWarning
        address={address}
        registry={registryName ? registryMap[registryName] : undefined}
        stake="Your deposit refund"
      />
      <Actions>
        <EnsureChain>
          <EnsureAuth>
            <StyledButton
              type="button"
              disabled={
                disabled || !acknowledged || insufficientBalance || !deposits
              }
              onClick={onSubmit}
              aria-describedby={deposits ? depositId : undefined}
            >
              {isSubmitting ? 'Submitting…' : submitLabel}
            </StyledButton>
          </EnsureAuth>
        </EnsureChain>
        {insufficientBalance && (
          <InsufficientBalanceText role="alert">
            You have {formatValue(nativeBalance!)} xDAI and need{' '}
            {formatValue(requiredValue!)} xDAI.
          </InsufficientBalanceText>
        )}
        {feeMayNotBeCovered && (
          <InsufficientBalanceText role="alert">
            Your {formatValue(nativeBalance!)} xDAI covers the deposit but may
            not cover the network fee. Add a little xDAI (0.01 is plenty) before
            submitting.
          </InsufficientBalanceText>
        )}
        {!isSubmitting && (disabled || !acknowledged) ? (
          <Missing>
            {disabled
              ? 'The checks say what is still missing.'
              : 'Confirm that you have read the policy.'}
          </Missing>
        ) : null}
      </Actions>
    </Wrapper>
  )
}

export default SubmitFooter
