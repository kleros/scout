import React from 'react'
import styled from 'styled-components'
import ScoutMark from 'svgs/header/scout-mark.svg'

/*
 * Scout's winged horse, large and faint, on the pages that have room for it: behind an entry's
 * details, and where there is nothing to show. It stands under everything and is only for the eye.
 */
const Drawing = styled.div`
  position: absolute;
  z-index: -1;
  right: 0;
  bottom: 24px;
  left: 0;
  display: flex;
  justify-content: center;
  overflow: hidden;
  color: var(--edge-1);
  opacity: 0.09;
  pointer-events: none;

  svg {
    display: block;
    width: min(620px, 88%);
    height: auto;
  }
`

/** What it stands behind; needs its own layer so that the drawing stays under it. */
export const HorseGround = styled.div`
  position: relative;
  isolation: isolate;
`

export const WingedHorse: React.FC<{ className?: string }> = ({
  className,
}) => (
  <Drawing className={className} aria-hidden="true">
    <ScoutMark />
  </Drawing>
)
