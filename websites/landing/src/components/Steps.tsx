import React from 'react'
import styled from 'styled-components'

const List = styled.ol`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 32px 48px;
  margin: 40px 0 0;
  padding: 0;
  list-style: none;

  @media (max-width: 700px) {
    margin-top: 28px;
  }
`

const Step = styled.li`
  padding-top: 20px;
  border-top: 1px solid var(--line-strong);

  > span {
    color: var(--accent);
    font-family: var(--font-display);
    font-size: 22px;
    line-height: 28px;
  }

  h3 {
    margin-top: 12px;
    font-size: 20px;
    line-height: 26px;
    letter-spacing: -0.01em;
  }

  p {
    margin-top: 8px;
    color: var(--muted);
  }
`

export interface IStep {
  title: string
  text: string
}

/** Three steps, all of them in view. */
const Steps: React.FC<{ steps: IStep[] }> = ({ steps }) => (
  <List>
    {steps.map(({ title, text }, index) => (
      <Step key={title}>
        <span aria-hidden="true">{index + 1}</span>
        <h3>{title}</h3>
        <p>{text}</p>
      </Step>
    ))}
  </List>
)

export default Steps
