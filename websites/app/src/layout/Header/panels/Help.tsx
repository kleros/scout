import React from 'react'
import styled from 'styled-components'
import { useClickAway } from 'react-use'

import { useDialog } from 'hooks/useDialog'

import Guide from 'svgs/icons/book.svg'
import Bug from 'svgs/icons/bug.svg'
import Chat from 'svgs/icons/chat.svg'
import ETH from 'svgs/icons/eth.svg'
import Faq from 'svgs/menu-icons/help.svg'
import Telegram from 'svgs/socialmedia/telegram.svg'

import { IHelp } from '../types'
import Panel from './Panel'

const Container = styled(Panel)`
  width: 264px;
  padding: 8px;

  @media (max-width: 600px) {
    width: auto;
  }
`

const HelpLink = styled.a`
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 42px;
  padding: 0 12px;
  border-radius: var(--radius);
  color: var(--text);
  font-size: 14px;

  svg {
    flex: none;
    width: 16px;
    height: 16px;
    fill: var(--muted);
  }

  &:hover {
    background: var(--raised);
  }

  &:hover svg {
    fill: var(--text);
  }
`

const ITEMS = [
  { text: 'Ask on Telegram', Icon: Telegram, url: 'https://t.me/KlerosCurate' },
  {
    text: 'Report a bug',
    Icon: Bug,
    url: 'https://github.com/kleros/scout/issues',
  },
  {
    text: 'Give feedback',
    Icon: Chat,
    url: 'https://forms.gle/Qnr9QwqRjaYMyB3t6',
  },
  {
    text: 'Documentation',
    Icon: Guide,
    url: 'https://docs.kleros.io/products/scout',
  },
  {
    text: 'Common questions',
    Icon: Faq,
    url: 'https://docs.kleros.io/products/scout-faq',
  },
  {
    text: 'New to crypto wallets',
    Icon: ETH,
    url: 'https://ethereum.org/en/wallets/',
  },
]

const Help: React.FC<IHelp> = ({ toggleIsHelpOpen }) => {
  const close = () => toggleIsHelpOpen(false)
  // Focus moves into the panel, Tab stays inside, Escape closes it and focus goes back to the Help button.
  const { ref, dialogProps } = useDialog(true, close)
  useClickAway(ref, close)

  return (
    <Container {...dialogProps} aria-label="Help">
      {ITEMS.map(({ text, Icon, url }) => (
        <HelpLink
          href={url}
          key={text}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon aria-hidden="true" focusable="false" />
          {text}
        </HelpLink>
      ))}
    </Container>
  )
}
export default Help
