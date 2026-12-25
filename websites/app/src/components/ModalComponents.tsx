import styled from 'styled-components';

// Modal structure components
export const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: ${({ theme }) => theme.modalOverlay};

  @media (max-width: 700px) {
    align-items: flex-end;
    padding: 32px 0 0;
  }
`;

export const ModalWrapper = styled.div`
  position: relative;
  display: flex;
  width: 100%;
  max-width: 880px;
  max-height: 100%;
`;

export const ModalContainer = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 24px 28px 0;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-lg);
  background: var(--popover);
  box-shadow: ${({ theme }) => theme.shadowModal};

  @media (max-width: 700px) {
    padding: 20px 16px 0;
    border-width: 1px 0 0;
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  }
`;

export const ModalHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
`;

export const ModalTitle = styled.h2`
  margin: 0;
  color: var(--text);
  font-size: 22px;
  line-height: 28px;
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
  width: 36px;
  height: 36px;
  margin: -4px -8px 0 0;
  border-radius: 50%;
  transition: color 0.2s;

  &:hover {
    background: var(--raised);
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
  margin: 0;
  color: var(--text);
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 24px;
  font-weight: 500;
  letter-spacing: 0;
`;

export const ActionButton = styled.button.attrs({ type: 'button' })`
  background: none;
  border: none;
  color: ${({ theme }) => theme.accent};
  font-size: 13px;
  font-weight: 400;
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
  margin: 0 -8px;
  padding: 6px 8px;
  border-radius: 8px;
  transition: all 0.2s;
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.lightGrey};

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
  font-size: 13px;
  font-weight: 400;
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
  gap: 0 16px;
  margin: -8px 0 0;
`;

export const NetworkItem = styled.div`
  margin: 0 -8px;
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

/* The way out stays in sight however long the dialog is. */
export const FooterButtons = styled.div`
  position: sticky;
  bottom: 0;
  z-index: 1;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin: 0 -28px;
  padding: 16px 28px;
  border-top: 1px solid var(--line);
  background: var(--popover);

  @media (max-width: 700px) {
    margin: 0 -16px;
    padding: 14px 16px calc(14px + env(safe-area-inset-bottom));
  }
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
  color: ${({ $isSelected, theme }) => ($isSelected ? theme.primaryText : theme.secondaryText)};
  font-size: 13.5px;
  font-weight: ${({ $isSelected }) => ($isSelected ? 500 : 400)};
  font-family: var(--font-sans);
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;

  &:hover {
    border-color: ${({ theme }) => theme.secondaryBlue};
    color: ${({ theme }) => theme.secondaryBlue};
  }
`;
