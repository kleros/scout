import styled from 'styled-components'

/** The header's round controls. Each needs an aria-label. */
const IconButton = styled.button.attrs({ type: 'button' })`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 40px;
  height: 40px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: none;
  color: var(--muted);
  cursor: pointer;
  transition:
    background 0.18s var(--ease),
    color 0.18s var(--ease);

  svg {
    width: 16px;
    height: 16px;
    fill: currentColor;
  }

  svg [fill]:not([fill='none']) {
    fill: currentColor;
  }

  svg [stroke] {
    stroke: currentColor;
  }

  &:hover,
  &[aria-expanded='true'] {
    background: rgba(255, 255, 255, 0.08);
    color: var(--text);
  }
`

export default IconButton
