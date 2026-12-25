import styled, { css } from 'styled-components'
import { edgeTransition, litButton, litButtonHover } from 'styles/light'
import { responsiveSize } from 'styles/responsiveSize'

// What every button shares. A button is a pill; nothing else in the app is.
export const baseButtonStyles = css`
  font-family: var(--font-sans);
  font-weight: 500;
  border-radius: 9999px;
  cursor: pointer;
  transition: background 0.18s var(--ease), border-color 0.18s var(--ease), color 0.18s var(--ease),
    ${edgeTransition};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  white-space: nowrap;
  text-decoration: none;
`

// The one thing to do next: the accent with a lit edge.
export const primaryButtonStyles = css`
  color: ${({ theme }) => theme.white};
  border: 1px solid transparent;
  ${litButton}

  &:hover:not(:disabled) {
    ${litButtonHover}
  }

  &:disabled {
    background: ${({ theme }) => theme.hoverBackground};
    color: ${({ theme }) => theme.tertiaryText};
    box-shadow: none;
    cursor: not-allowed;
  }
`

// Everything else that can be pressed: a hairline, filled on hover.
export const secondaryButtonStyles = css`
  background: transparent;
  color: ${({ theme }) => theme.primaryText};
  border: 1px solid ${({ theme }) => theme.borderSubtle};

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.hoverBackground};
    border-color: ${({ theme }) => theme.borderHover};
  }

  &:active:not(:disabled) {
    background: ${({ theme }) => theme.activeBackground};
  }

  &:disabled {
    background: transparent;
    color: ${({ theme }) => theme.tertiaryText};
    border-color: ${({ theme }) => theme.divider};
    cursor: not-allowed;
  }
`

// Default primary button component
const Button = styled.button`
  ${baseButtonStyles}
  ${primaryButtonStyles}
  font-size: 14px;
  line-height: 20px;
  min-height: 40px;
  padding: 9px ${responsiveSize(16, 20)};
`

// Variant button component with size and variant options
export const StyledButton = styled.button<{
  variant?: 'primary' | 'secondary'
  size?: 'small' | 'medium' | 'large'
}>`
  ${baseButtonStyles}
  ${({ variant = 'primary' }) => variant === 'primary' ? primaryButtonStyles : secondaryButtonStyles}

  ${({ size = 'medium' }) => {
    switch (size) {
      case 'small':
        return css`
          font-size: 13px;
          line-height: 18px;
          min-height: 36px;
          padding: 8px 14px;
        `
      case 'large':
        return css`
          font-size: 15px;
          line-height: 22px;
          min-height: 48px;
          padding: 12px 24px;
        `
      default: // medium
        return css`
          font-size: 14px;
          line-height: 20px;
          min-height: 40px;
          padding: 9px 18px;
        `
    }
  }}
`

export default Button
