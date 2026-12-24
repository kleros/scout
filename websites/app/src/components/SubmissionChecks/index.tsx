import React from 'react'
import styled, { css, keyframes } from 'styled-components'
import type { CheckResult } from 'utils/checks'
import { statusLabel, summarize, toneOf, type Tone } from './status'

/** Read by screen readers, not shown. */
const VisuallyHidden = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`

const toneColor = css<{ $tone: Tone }>`
  color: ${({ theme, $tone }) =>
    $tone === 'error'
      ? theme.error
      : $tone === 'warning'
        ? theme.warning
        : theme.secondaryText};
`

const spin = keyframes`
  to { transform: rotate(360deg); }
`

const Spinner = styled.span`
  display: inline-block;
  width: 10px;
  height: 10px;
  border: 2px solid ${({ theme }) => theme.stroke};
  border-top-color: ${({ theme }) => theme.secondaryText};
  border-radius: 50%;
  animation: ${spin} 0.8s linear infinite;
`

const FixButton = styled.button`
  background: none;
  border: none;
  padding: 0;
  margin-left: 6px;
  font: inherit;
  font-weight: 600;
  color: ${({ theme }) => theme.secondaryBlue};
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 2px;
  word-break: break-all;

  &:hover {
    color: ${({ theme }) => theme.primaryBlue};
  }
`

const shorten = (value: string) =>
  value.length > 48 ? `${value.slice(0, 45)}…` : value

const Fix: React.FC<{
  result: CheckResult
  onApplyFix?: (field: string, value: string) => void
}> = ({ result, onApplyFix }) =>
  result.fix !== undefined && result.field && onApplyFix ? (
    <FixButton
      type="button"
      onClick={() => onApplyFix(result.field as string, result.fix as string)}
    >
      Use “{shorten(result.fixLabel ?? result.fix)}”
    </FixButton>
  ) : null

// ---------------------------------------------------------------------------
// Inline messages under a form field
// ---------------------------------------------------------------------------

const FieldMessage = styled.div<{ $tone: Tone }>`
  ${toneColor}
  margin-top: -6px;
  font-size: 14px;
  line-height: 1.45;
`

/** The messages shown under one column's input. */
const fieldMessages = (results: CheckResult[], field: string) =>
  results.filter(
    (r) =>
      r.field === field &&
      (r.outcome === 'fail' ||
        r.outcome === 'inconclusive' ||
        (r.outcome === 'pending' && r.message)),
  )

/** Attributes that tie an input to its `<FieldChecks id>` messages, for assistive technology. */
export const describeChecks = (
  id: string,
  results: CheckResult[],
  field: string,
) => {
  const messages = fieldMessages(results, field)
  if (messages.length === 0) return {}
  return {
    'aria-describedby': id,
    'aria-invalid': messages.some((r) => toneOf(r) === 'error') || undefined,
  }
}

const FieldMessages = styled.div`
  display: contents;
`

/** Problems, open questions and suggestions for one column, shown under its input. */
export const FieldChecks: React.FC<{
  /** Pass the same id to `describeChecks` on the input. */
  id: string
  results: CheckResult[]
  field: string
  onApplyFix?: (field: string, value: string) => void
}> = ({ id, results, field, onApplyFix }) => {
  const relevant = fieldMessages(results, field)
  if (relevant.length === 0) return null
  return (
    <FieldMessages id={id}>
      {relevant.map((result) => (
        <FieldMessage
          key={result.id}
          $tone={toneOf(result)}
          // Polite: these change while the person types.
          role={result.outcome === 'fail' ? 'status' : undefined}
        >
          {result.outcome === 'inconclusive' ? (
            "Couldn't verify: "
          ) : result.outcome === 'fail' ? (
            <VisuallyHidden>{statusLabel(result)}</VisuallyHidden>
          ) : null}
          {result.message ?? result.title}
          <Fix result={result} onApplyFix={onApplyFix} />
        </FieldMessage>
      ))}
    </FieldMessages>
  )
}

// ---------------------------------------------------------------------------
// Checklist panel above the submit button
// ---------------------------------------------------------------------------

const Panel = styled.section`
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 12px;
  padding: 16px;
  border: 1px solid ${({ theme }) => theme.stroke};
  border-radius: 12px;
  background: ${({ theme }) => theme.subtleBackground};
`

const PanelHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`

const PanelTitle = styled.h3`
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: ${({ theme }) => theme.primaryText};
`

const Summary = styled.span<{ $tone: Tone }>`
  ${toneColor}
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
`

const Explainer = styled.p`
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: ${({ theme }) => theme.secondaryText};
`

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
`

const Row = styled.li`
  display: grid;
  grid-template-columns: 18px 1fr;
  gap: 8px;
  font-size: 14px;
  line-height: 1.45;
  color: ${({ theme }) => theme.primaryText};
`

const Icon = styled.span<{ $tone: Tone }>`
  ${toneColor}
  display: inline-flex;
  justify-content: center;
  font-weight: 700;
`

const Detail = styled.div<{ $tone: Tone }>`
  ${toneColor}
  font-size: 13px;
`

const TextButton = styled.button`
  align-self: flex-start;
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  color: ${({ theme }) => theme.secondaryBlue};
  cursor: pointer;

  &:hover {
    color: ${({ theme }) => theme.primaryBlue};
  }
`

const ICONS: Record<Tone, string> = {
  error: '✕',
  warning: '!',
  muted: '?',
}

const CheckRow: React.FC<{
  result: CheckResult
  onApplyFix?: (field: string, value: string) => void
}> = ({ result, onApplyFix }) => {
  const tone = toneOf(result)
  return (
    <Row>
      <Icon $tone={tone} aria-hidden>
        {result.outcome === 'pending' ? (
          result.message ? (
            '○'
          ) : (
            <Spinner />
          )
        ) : result.outcome === 'note' ? (
          'i'
        ) : (
          ICONS[tone]
        )}
      </Icon>
      <div>
        <VisuallyHidden>{statusLabel(result)}</VisuallyHidden>
        {result.title}
        {result.message ? (
          <Detail $tone={tone}>
            {result.outcome === 'inconclusive' ? "Couldn't verify: " : null}
            {result.message}
            <Fix result={result} onApplyFix={onApplyFix} />
          </Detail>
        ) : null}
      </div>
    </Row>
  )
}

const rank = (result: CheckResult) => {
  if (result.outcome === 'fail') return result.severity === 'violation' ? 0 : 1
  if (result.outcome === 'inconclusive') return 2
  if (result.outcome === 'note') return 3
  return 4
}

interface ChecksPanelProps {
  results: CheckResult[]
  checking: boolean
  /** Re-runs the network checks that failed or could not run; omit when none did. */
  onRetry?: () => void
  onApplyFix?: (field: string, value: string) => void
}

/**
 * What the pre-submission checks found. Passed checks are not listed: a green
 * tick reads as a promise the checks can't make. Failing `violation` rules break the
 * registry policy's mechanical rules, so they block submission.
 */
export const ChecksPanel: React.FC<ChecksPanelProps> = ({
  results,
  checking,
  onRetry,
  onApplyFix,
}) => {
  const open = results
    .filter((r) => r.outcome !== 'pass')
    .sort((a, b) => rank(a) - rank(b))
  const summary = summarize(results, checking)

  return (
    <Panel aria-labelledby="submission-checks-title">
      <PanelHeader>
        <PanelTitle id="submission-checks-title">
          Pre-submission checks
        </PanelTitle>
        {/* Only the summary is announced, not every row as it changes. */}
        <Summary $tone={summary.tone} role="status">
          {checking && summary.tone !== 'error' ? (
            <Spinner aria-hidden />
          ) : null}
          {summary.text}
        </Summary>
      </PanelHeader>
      <Explainer>
        <strong>These checks are a helper, not a guarantee.</strong> They only
        catch problems that can be detected automatically. Items with a problem
        in red are very likely to be challenged and lose their deposit, so you
        can’t submit until it’s fixed. If nothing is flagged, your item can
        still be rejected: read the full policy and look for duplicates
        yourself. You’re responsible for what you submit.
      </Explainer>
      {open.length > 0 ? (
        <List>
          {open.map((result) => (
            <CheckRow key={result.id} result={result} onApplyFix={onApplyFix} />
          ))}
        </List>
      ) : null}
      {onRetry ? (
        <TextButton type="button" onClick={onRetry}>
          Check again
        </TextButton>
      ) : null}
    </Panel>
  )
}
