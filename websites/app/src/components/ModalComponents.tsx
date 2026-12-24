import styled from 'styled-components';

// Modal structure components
export const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: ${({ theme }) => theme.modalOverlay};
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 50;
`;

export const ModalWrapper = styled.div`
  position: relative;
  width: 90vw;
  max-width: 900px;
  max-height: 90vh;
  border-radius: var(--radius-lg);
`;

export const ModalContainer = styled.div`
  background: ${({ theme }) => theme.modalBackground};
  border-radius: var(--radius-lg);
  border: 1px solid var(--line-strong);
  width: 100%;
  height: 100%;
  max-height: 90vh;
  overflow-y: auto;
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  position: relative;
  box-shadow: ${({ theme }) => theme.shadowModal};
`;

export const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

export const ModalTitle = styled.h2`
  color: ${({ theme }) => theme.primaryText};
  font-size: 20px;
  font-weight: 600;
  margin: 0;
`;

export const CloseButton = styled.button.attrs((props: { 'aria-label'?: string }) => ({
  type: 'button',
  'aria-label': props['aria-label'] ?? 'Close',
}))`
  background: none;
  border: none;
  color: ${({ theme }) => theme.secondaryText};
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
  padding: 4px;
  min-width: 32px;
  min-height: 32px;
  border-radius: 6px;
  transition: color 0.2s;

  &:hover {
    color: ${({ theme }) => theme.primaryText};
  }
`;

// Filter section components
export const FilterSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const FilterGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

export const GroupHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

export const FilterGroupTitle = styled.h3`
  color: ${({ theme }) => theme.secondaryBlue};
  font-size: 14px;
  font-weight: 600;
  line-height: normal;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;

  svg {
    width: 14px;
    height: 14px;
    fill: ${({ theme }) => theme.secondaryBlue};
  }
`;

export const ActionButton = styled.button.attrs({ type: 'button' })`
  background: none;
  border: none;
  color: ${({ theme }) => theme.accent};
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  padding: 2px 6px;
  min-height: 24px;
  min-width: 24px;
  border-radius: 4px;
  transition: all 0.2s;

  &:hover {
    background: ${({ theme }) => theme.lightGrey};
    opacity: 1;
  }
`;

// Checkbox components
export const CheckboxGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0;
`;

export const CheckboxItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: ${({ theme }) => theme.primaryText};
  font-size: 14px;
  padding: 6px 8px;
  border-radius: 8px;
  transition: all 0.2s;
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.lightGrey};
    color: ${({ theme }) => theme.accent};

    .only-button {
      opacity: 1;
    }
  }
`;

export const CheckboxLabel = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  flex: 1;
  padding: 8px 0;
  margin: -8px 0;
`;

export const OnlyButton = styled.button.attrs({ type: 'button' })`
  background: none;
  border: none;
  color: ${({ theme }) => theme.accent};
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  padding: 2px 6px;
  min-height: 24px;
  border-radius: 4px;
  transition: all 0.2s;

  /* Revealed on hover where there is a mouse. On touch screens and for keyboard focus it is always
     visible, because a control nobody can see must not be tappable. */
  @media (hover: hover) {
    opacity: 0;
  }

  &:focus-visible {
    opacity: 1;
  }

  &:hover {
    background: ${({ theme }) => theme.lightGrey};
  }
`;

// Network components
export const NetworkGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 0;
  margin-top: -4px;
`;

export const NetworkItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: ${({ theme }) => theme.primaryText};
  font-size: 14px;
  padding: 6px 8px;
  border-radius: 8px;
  transition: all 0.2s;
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.lightGrey};
    color: ${({ theme }) => theme.accent};

    .only-button {
      opacity: 1;
    }
  }
`;

export const NetworkLabel = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  flex: 1;
  padding: 8px 0;
  margin: -8px 0;

  svg {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }
`;

export const FooterButtons = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 20px;
  border-top: 1px solid ${({ theme }) => theme.stroke};
`;

// Date range preset components
export const DateRangeOptions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

export const DateRangeChip = styled.button<{ $isSelected: boolean }>`
  display: flex;
  align-items: center;
  padding: 6px 14px;
  border-radius: 9999px;
  border: 1px solid ${({ $isSelected, theme }) => ($isSelected ? theme.secondaryBlue : theme.stroke)};
  background: ${({ $isSelected, theme }) => ($isSelected ? theme.secondaryBlue + '18' : 'transparent')};
  color: ${({ $isSelected, theme }) => ($isSelected ? theme.secondaryBlue : theme.secondaryText)};
  font-size: 13px;
  font-weight: ${({ $isSelected }) => ($isSelected ? 600 : 400)};
  font-family: var(--font-sans);
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;

  &:hover {
    border-color: ${({ theme }) => theme.secondaryBlue};
    color: ${({ theme }) => theme.secondaryBlue};
  }
`;
