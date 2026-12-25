import styled from 'styled-components'

export const ModalButton = styled.button<{ variant?: 'primary' | 'secondary' }>`
  min-height: 42px;
  padding: 10px 22px;
  border-radius: 9999px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  border: 1px solid;
  transition: all 0.2s;
  font-family: var(--font-sans);

  ${({ variant = 'secondary', theme }) =>
    variant === 'primary'
      ? `
      background: ${theme.accentFill};
      color: ${theme.white};
      border-color: ${theme.accentFill};

      &:hover {
        background: ${theme.accentFillHover};
        color: ${theme.white};
      }

      &:active {
        background: ${theme.accentFill};
      }

      &:disabled {
        background: ${theme.buttonDisabled};
        color: ${theme.buttonDisabledText};
        border-color: ${theme.buttonDisabled};
        cursor: not-allowed;
      }
    `
      : `
      background: transparent;
      color: ${theme.primaryText};
      border-color: ${theme.buttonSecondaryBorder};

      &:hover {
        background: ${theme.hoverBackground};
        border-color: ${theme.primaryText};
      }

      &:active {
        background: ${theme.activeBackground};
      }

      &:disabled {
        background: transparent;
        color: ${theme.buttonDisabledText};
        border-color: ${theme.buttonDisabled};
        cursor: not-allowed;
      }
    `}
`
