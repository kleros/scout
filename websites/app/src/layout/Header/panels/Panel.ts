import styled from "styled-components";

import { headerPanelRight } from "styles/landscapeStyle";

/** The box every header panel opens in: under the bar, against its right edge; the full width of a phone. */
const Panel = styled.div`
  position: absolute;
  top: calc(var(--header-height) + 8px);
  right: ${headerPanelRight};
  display: flex;
  flex-direction: column;
  max-width: calc(100vw - 2 * var(--page-padding));
  max-height: calc(100dvh - var(--header-height) - 24px);
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-lg);
  background: var(--popover);
  box-shadow: ${({ theme }) => theme.shadowDropdown};

  &:focus {
    outline: none;
  }

  @media (max-width: 600px) {
    left: var(--page-padding);
    right: var(--page-padding);
  }
`;

export default Panel;
