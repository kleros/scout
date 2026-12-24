import React, { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import { Link } from 'react-router-dom'
import { StyledButton } from 'components/Button'
import { StatusDot, type EntryTone } from 'components/Entry'
import { Page, PageLead, PageTitle } from 'components/Page'
import ScrollTop from 'components/ScrollTop'
import { Tabs } from 'components/Tabs'
import { useDocumentTitle } from 'hooks/useDocumentTitle'

const SCOUT_AGENT_ENTRY_URL = 'https://scout-app.kleros.io/llms-full.txt'
const SCOUT_AGENT_PROMPT = `Read ${SCOUT_AGENT_ENTRY_URL} and follow it before interacting with Kleros Scout.`

const Lead = styled(PageLead)`
  margin-bottom: 24px;
`

/* The heading stays beside its text, so the page can be scanned down its left edge. */
const Section = styled.section`
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 12px 40px;
  padding: 36px 0;

  & + & {
    border-top: 1px solid var(--line);
  }

  h2 {
    margin: 0;
    font-size: 22px;
    line-height: 28px;
  }

  h2 + div {
    max-width: 68ch;
  }

  p {
    margin: 0 0 14px;
    color: var(--muted);
    font-size: 15.5px;
    line-height: 25px;
  }

  p:last-child {
    margin-bottom: 0;
  }

  b {
    color: var(--text);
    font-weight: 500;
  }

  @media (max-width: 900px) {
    grid-template-columns: minmax(0, 1fr);
    padding: 28px 0;
  }
`

// A real numbered list: screen readers announce "list, 5 items" and each step's number.
const Steps = styled.ol`
  display: grid;
  gap: 12px;
  margin: 0 0 18px;
  padding: 0 0 0 26px;
  color: var(--muted);
  font-size: 15.5px;
  line-height: 25px;

  li {
    padding-left: 6px;
  }

  li::marker {
    color: var(--faint);
    font-variant-numeric: tabular-nums;
  }
`

const Statuses = styled.dl`
  margin: 0;

  > div {
    display: grid;
    grid-template-columns: 190px minmax(0, 1fr);
    gap: 2px 20px;
    padding: 12px 0;
    font-size: 15px;
    line-height: 23px;
  }

  > div + div {
    border-top: 1px solid var(--line);
  }

  dt {
    display: flex;
    align-items: center;
    gap: 9px;
  }

  dd {
    margin: 0;
    color: var(--muted);
  }

  @media (max-width: 700px) {
    > div {
      grid-template-columns: minmax(0, 1fr);
    }
  }
`

const copyTextToClipboard = async (text: string) => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall back below when clipboard permission is blocked.
  }

  let didCopy = false
  const handleCopy = (event: ClipboardEvent) => {
    event.clipboardData?.setData('text/plain', text)
    event.preventDefault()
    didCopy = true
  }

  document.addEventListener('copy', handleCopy)
  try {
    didCopy = document.execCommand('copy') || didCopy
  } finally {
    document.removeEventListener('copy', handleCopy)
  }

  if (didCopy) return true

  const textArea = document.createElement('textarea')
  textArea.value = text
  textArea.setAttribute('readonly', '')
  textArea.style.position = 'fixed'
  textArea.style.top = '-1000px'
  textArea.style.opacity = '0'
  document.body.appendChild(textArea)
  textArea.focus()
  textArea.select()

  try {
    return document.execCommand('copy')
  } finally {
    document.body.removeChild(textArea)
  }
}

const PromptRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  margin: 18px 0 0;
  padding: 18px 20px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius);
  background: var(--surface);

  /* The 240px basis lets the button wrap under the prompt on phones instead of squeezing it. */
  code {
    flex: 1 1 240px;
    min-width: 0;
    color: var(--text);
    font-family: var(--font-mono);
    font-size: 14px;
    line-height: 22px;
    overflow-wrap: anywhere;
  }

  svg {
    width: 15px;
    height: 15px;
  }
`

const CopyError = styled.p`
  margin: 0;
  font-size: 14px;
  line-height: 1.4;
  color: ${({ theme }) => theme.error};
`

const CheckIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M3 8.5 6.5 12 13 4.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const CopyIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <rect
      x="5.5"
      y="2.5"
      width="8"
      height="10"
      rx="1.5"
      stroke="currentColor"
    />
    <path
      d="M3.5 5.5H3A1.5 1.5 0 0 0 1.5 7v6A1.5 1.5 0 0 0 3 14.5h5A1.5 1.5 0 0 0 9.5 13v-.5"
      stroke="currentColor"
      strokeLinecap="round"
    />
  </svg>
)

const SIGN_IN_STEP =
  'Tick “I have read the policy”. The first time, Scout asks you to sign a message to upload your files: it is free and sends no transaction.'

const STATUSES: { name: string; tone: EntryTone; text: string }[] = [
  {
    name: 'Submitted',
    tone: 'open',
    text: 'Waiting to join the list. Anyone can challenge it until its time runs out.',
  },
  {
    name: 'Registered',
    tone: 'listed',
    text: 'On the list: nobody challenged it in time, or the jurors accepted it.',
  },
  {
    name: 'Challenged',
    tone: 'court',
    text: 'Somebody says it breaks the policy. Kleros jurors decide.',
  },
  {
    name: 'Removal requested',
    tone: 'open',
    text: 'Still on the list, but somebody asked to take it off. That can be challenged too.',
  },
  {
    name: 'Rejected or removed',
    tone: 'off',
    text: 'Not on the list. Do not rely on what it says.',
  },
]

const HumanGuide = () => (
  <>
    <Section>
      <h2>How it works</h2>
      <div>
        <p>
          Scout keeps four public lists: tokens, the domains that contracts are
          used on, name tags for contracts, and queries that return many tags at
          once. Wallets and explorers read them to tell people what they are
          dealing with.
        </p>
        <p>
          Anybody can add an entry by leaving a deposit. For a few days, anybody
          else can challenge it by leaving one too. If nobody does, the entry
          joins the list and the deposit goes back. If somebody does,{' '}
          <b>
            Kleros jurors decide, and whoever was right gets paid by whoever was
            wrong
          </b>
          .
        </p>
      </div>
    </Section>
    <Section>
      <h2>Submit an entry</h2>
      <div>
        <Steps>
          <li>
            Connect your wallet. Scout runs on Gnosis Chain, and deposits are
            paid in xDAI.
          </li>
          <li>
            Open a list, for example <Link to="/tokens">Tokens</Link>, and read
            its policy, linked under the list’s name.
          </li>
          <li>
            Press the submit button and fill in the form. Scout checks what it
            can while you type.
          </li>
          <li>{SIGN_IN_STEP}</li>
          <li>Press “Submit” and confirm the deposit in your wallet.</li>
        </Steps>
        <p>
          The deposit comes back when the entry is accepted.{' '}
          <b>
            If it breaks the policy and somebody challenges it, you can lose it.
          </b>{' '}
          Entries can also <Link to="/rewards">earn a monthly reward</Link>.
        </p>
      </div>
    </Section>
    <Section>
      <h2>Challenge an entry</h2>
      <div>
        <Steps>
          <li>
            Open a list and choose “Open requests”. Each row says how long is
            left and what a successful challenge pays.
          </li>
          <li>
            Open an entry and compare it with the policy, the block explorer and
            the website it names.
          </li>
          <li>
            If something is wrong, press “Challenge”. The button shows the
            deposit.
          </li>
          <li>
            Say what is wrong, and attach a file if it helps: the jurors will
            read it.
          </li>
          <li>{SIGN_IN_STEP}</li>
          <li>Confirm the deposit in your wallet.</li>
        </Steps>
        <p>
          If the jurors agree with you, your deposit comes back with part of the
          submitter’s on top.{' '}
          <b>If they side with the submitter, you lose yours.</b>
        </p>
      </div>
    </Section>
    <Section>
      <h2>Add evidence</h2>
      <div>
        <p>
          While a request is open, anybody can help the jurors. Open the entry,
          go to its “Evidence” tab, and write what you know. Evidence needs no
          deposit, only the network fee.
        </p>
      </div>
    </Section>
    <Section>
      <h2>What the words mean</h2>
      <Statuses>
        {STATUSES.map(({ name, tone, text }) => (
          <div key={name}>
            <dt>
              <StatusDot $tone={tone} aria-hidden="true" />
              {name}
            </dt>
            <dd>{text}</dd>
          </div>
        ))}
      </Statuses>
    </Section>
    <Section>
      <h2>Read more</h2>
      <div>
        <p>
          The{' '}
          <a
            href="https://docs.kleros.io/products/scout"
            target="_blank"
            rel="noopener noreferrer"
          >
            documentation
          </a>{' '}
          has the details. Questions are welcome in the{' '}
          <a
            href="https://t.me/KlerosCurate"
            target="_blank"
            rel="noopener noreferrer"
          >
            Telegram group
          </a>
          .
        </p>
      </div>
    </Section>
  </>
)

type CopyState = 'idle' | 'copied' | 'failed'

const AgentGuide = () => {
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const resetTimer = useRef<number>()

  useEffect(() => () => window.clearTimeout(resetTimer.current), [])

  const handleCopyAgentPrompt = async () => {
    let copied = false
    try {
      copied = await copyTextToClipboard(SCOUT_AGENT_PROMPT)
    } catch {
      copied = false
    }
    window.clearTimeout(resetTimer.current)
    setCopyState(copied ? 'copied' : 'failed')
    // "Copied" stays long enough to be seen, then the button reads "Copy prompt" again.
    if (copied)
      resetTimer.current = window.setTimeout(() => setCopyState('idle'), 2000)
  }

  return (
    <Section>
      <h2>Give your agent the Scout skill</h2>
      <div>
        <p>
          A skill is a set of instructions an AI agent reads before it acts.
          This line sends yours to Scout’s agent guide, which has it load the
          Kleros Curate skill and the rules of each list before it submits,
          challenges or studies an entry. It works in any agent.
        </p>
        <PromptRow>
          <code>{SCOUT_AGENT_PROMPT}</code>
          <StyledButton
            type="button"
            variant="secondary"
            data-agent-instructions-url={SCOUT_AGENT_ENTRY_URL}
            data-agent-prompt={SCOUT_AGENT_PROMPT}
            onClick={handleCopyAgentPrompt}
          >
            {copyState === 'copied' ? <CheckIcon /> : <CopyIcon />}
            {copyState === 'copied' ? 'Copied' : 'Copy'}
          </StyledButton>
        </PromptRow>
        <span className="visually-hidden" aria-live="polite">
          {copyState === 'copied' ? 'Copied to the clipboard.' : ''}
        </span>
        {copyState === 'failed' && (
          <CopyError role="alert">
            It could not be copied. Select the text and copy it instead.
          </CopyError>
        )}
      </div>
    </Section>
  )
}

type Audience = 'human' | 'agent'

const QuickGuidePage: React.FC = () => {
  const [audience, setAudience] = useState<Audience>('human')
  useDocumentTitle('Guide')

  return (
    <Page>
      <ScrollTop />
      <PageTitle>Guide</PageTitle>
      <Lead>
        How to add to Scout’s lists, how to catch what does not belong, and what
        each pays.
      </Lead>
      <Tabs<Audience>
        label="Who is reading"
        items={[
          { key: 'human', label: 'For people' },
          { key: 'agent', label: 'For AI agents' },
        ]}
        value={audience}
        onChange={setAudience}
      />
      {audience === 'agent' ? <AgentGuide /> : <HumanGuide />}
    </Page>
  )
}

export default QuickGuidePage
