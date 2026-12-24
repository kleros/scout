import React from 'react'
import styled from 'styled-components'
import { StyledButton } from 'components/Button'
import FiltersIcon from 'svgs/icons/filters.svg'

const Button = styled(StyledButton).attrs({ variant: 'secondary' })<{
  $active: boolean
}>`
  border-color: ${({ $active, theme }) =>
    $active ? theme.accent : theme.borderSubtle};
  font-weight: 400;

  svg {
    flex: none;
    width: 14px;
    height: 14px;
  }
`

const Count = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 9999px;
  background: ${({ theme }) => theme.accentFill};
  color: ${({ theme }) => theme.white};
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
`

interface FilterButtonProps {
  onClick: () => void
  /** How many filter groups differ from their defaults; shown on the button when above 0. */
  activeCount?: number
}

const FilterButton: React.FC<FilterButtonProps> = ({
  onClick,
  activeCount = 0,
}) => {
  const active = activeCount > 0
  return (
    <Button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      $active={active}
    >
      <FiltersIcon />
      Filters
      {active ? (
        <>
          <Count aria-hidden="true">{activeCount}</Count>
          <span className="visually-hidden">
            {`, ${activeCount} ${activeCount === 1 ? 'filter' : 'filters'} applied`}
          </span>
        </>
      ) : null}
    </Button>
  )
}

export default FilterButton
