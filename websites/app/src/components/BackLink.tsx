import React from 'react'
import styled from 'styled-components'
import { Link, LinkProps } from 'react-router-dom'
import ArrowLeftIcon from 'svgs/icons/arrow-left.svg'

const Back = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  color: var(--muted);
  font-size: 14px;

  svg {
    width: 13px;
    height: 13px;
  }

  svg path {
    fill: currentColor;
  }

  &:hover {
    color: var(--text);
  }
`

/** The way back to the list a page belongs to, named after it. */
const BackLink: React.FC<LinkProps> = ({ children, ...props }) => (
  <Back {...props}>
    <ArrowLeftIcon aria-hidden="true" />
    {children}
  </Back>
)

export default BackLink
