import React from 'react'
import styled from 'styled-components'
import { useLastRewards } from 'hooks/useLastRewards'

const Figures = styled.dl`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, auto));
  justify-content: start;
  gap: 24px clamp(40px, 6vw, 96px);
  margin: 32px 0 0;

  div {
    display: flex;
    flex-direction: column-reverse;
  }

  dt {
    color: var(--muted);
    font-size: 14px;
    line-height: 20px;
  }

  dd {
    margin: 0;
    font-family: var(--font-display);
    font-size: clamp(28px, 3.2vw, 40px);
    line-height: 1.2;
    letter-spacing: -0.02em;
    font-variant-numeric: lining-nums tabular-nums;
  }

  @media (max-width: 560px) {
    justify-content: space-between;
    gap: 16px;

    dt {
      font-size: 13px;
      line-height: 18px;
    }

    dd {
      font-size: 24px;
    }
  }
`

const format = (value: number) => value.toLocaleString('en-US')

const monthName = (label: string) =>
  new Date(`${label}-01T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })

/** The last month's payout. Nothing is drawn when the file cannot be read: no figure is better than a wrong one. */
const LastPayout: React.FC = () => {
  const { data, isError } = useLastRewards()
  if (isError) return null
  const figures: Array<[string, string | undefined]> = [
    [
      data ? `Paid for ${monthName(data.month)}` : 'Paid last month',
      data && `${format(data.paid)} PNK`,
    ],
    ['Entries rewarded', data && format(data.entries)],
    ['People paid', data && format(data.people)],
  ]
  return (
    <Figures aria-busy={!data}>
      {figures.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? '\u00a0'}</dd>
        </div>
      ))}
    </Figures>
  )
}

export default LastPayout
