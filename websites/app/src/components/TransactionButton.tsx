import React from 'react'
import styled from 'styled-components'
import { StyledButton } from 'components/Button'

const LoadingSpinner = styled.span`
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid currentColor;
  border-radius: 50%;
  border-top-color: transparent;
  animation: spin 0.6s linear infinite;

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
`

interface TransactionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean
  loadingText?: string
  variant?: 'primary' | 'secondary'
  size?: 'small' | 'medium' | 'large'
  children: React.ReactNode
}

/**
 * TransactionButton - A standardized button component for all blockchain transactions
 *
 * Features:
 * - Automatic disabled state when loading
 * - Loading spinner and customizable loading text
 * - Consistent styling across the application
 * - Two variants: primary (solid) and secondary (outlined)
 * - Three sizes: small, medium, large
 *
 * @example
 * ```tsx
 * <TransactionButton
 *   isLoading={isSubmitting}
 *   loadingText="Submitting..."
 *   onClick={handleSubmit}
 *   disabled={!isValid}
 * >
 *   Submit Transaction
 * </TransactionButton>
 * ```
 */
export const TransactionButton: React.FC<TransactionButtonProps> = ({
  isLoading = false,
  loadingText = 'Processing...',
  variant = 'primary',
  size = 'medium',
  disabled,
  children,
  ...props
}) => {
  return (
    <StyledButton
      variant={variant}
      size={size}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && <LoadingSpinner />}
      {isLoading ? loadingText : children}
    </StyledButton>
  )
}

export default TransactionButton
