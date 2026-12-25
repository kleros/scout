import { css, keyframes } from 'styled-components'

/*
 * Light says one of three things here, and is on nothing else.
 * Look here: the main action is the accent with a lit edge, and the panel the page is about has a
 * lit rim, one per page. You are here: a lamp lies under the current page and the current tab.
 * This is running: a status dot has a halo while an entry can be challenged or is in court, and on
 * the home page a light runs from each address to the name Scout has for it.
 * The landing page keeps a copy of this file (websites/landing/src/styles/light.ts).
 */

const edge =
  'conic-gradient(from var(--edge-angle), var(--edge-1), var(--edge-2) 25%, var(--edge-3) 50%, color-mix(in srgb, var(--edge-1) 35%, transparent) 75%, var(--edge-1)) border-box'

/** The edge's turn under the pointer; add it to the element's transitions. */
export const edgeTransition =
  '--edge-angle 0.9s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.26s var(--ease)'

/** The accent inside a lit edge (needs a transparent border). White on it is 4.6:1 or more. */
export const litButton = css`
  --edge-angle: 210deg;
  background:
    linear-gradient(180deg, var(--cta-top), var(--cta-bottom)) padding-box,
    ${edge};
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 8px 24px -12px var(--glow);
`

/** Under the pointer the light runs round the edge and the glow opens. */
export const litButtonHover = css`
  --edge-angle: 570deg;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.24),
    0 0 0 4px color-mix(in srgb, var(--edge-1) 15%, transparent),
    0 12px 30px -10px var(--glow);
`

/** The header's button: the same edge on dark glass, so the page's own main button leads. */
export const glassButton = css`
  --edge-angle: 210deg;
  background:
    linear-gradient(180deg, var(--glass-top), var(--glass-bottom)) padding-box,
    ${edge};
  box-shadow:
    inset 0 -10px 18px -12px var(--glow),
    0 8px 24px -14px var(--glow);
`

/** Under the pointer the light runs round it, as on the main button. */
export const glassButtonHover = css`
  --edge-angle: 570deg;
  box-shadow:
    inset 0 -10px 18px -10px var(--glow),
    0 0 0 4px color-mix(in srgb, var(--edge-1) 12%, transparent),
    0 10px 26px -12px var(--glow);
`

/** The rim of the page's main panel (needs a border). */
export const litRim = (fill: string) => css`
  border-color: transparent;
  background:
    linear-gradient(${fill}, ${fill}) padding-box,
    linear-gradient(
        118deg,
        var(--edge-1),
        color-mix(in srgb, var(--edge-2) 40%, transparent) 26%,
        color-mix(in srgb, var(--edge-3) 28%, transparent) 58%,
        var(--edge-3)
      )
      border-box;
`

/** A short line of light under the current one of several. */
export const lamp = css`
  background: linear-gradient(
    90deg,
    transparent,
    var(--edge-1) 22%,
    var(--edge-2) 50%,
    var(--edge-3) 78%,
    transparent
  );
  box-shadow: 0 0 10px color-mix(in srgb, var(--edge-1) 70%, transparent);
`

const run = keyframes`
  from { transform: translateX(-100%); }
  45%, to { transform: translateX(100%); }
`

/** A light that runs along a line from an address to its name; it needs overflow: hidden around it. */
export const running = css`
  background: linear-gradient(90deg, transparent, var(--edge-2), transparent);
  animation: ${run} 5s cubic-bezier(0.4, 0, 0.2, 1) infinite;
`

const beat = keyframes`
  from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--court) 55%, transparent); }
  70%, to { box-shadow: 0 0 0 9px transparent; }
`

/** The dot of a case being decided right now. */
export const pulsing = css`
  animation: ${beat} 2.4s ease-out infinite;
`
