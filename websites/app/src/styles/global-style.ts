import { createGlobalStyle } from 'styled-components'

export const GlobalStyle = createGlobalStyle`
  :root {
    /* The app is dark only: native scrollbars, select popups and autofill follow. */
    color-scheme: dark;

    /* Type: Urbanist for titles, Geist for text and figures, Geist Mono for addresses and hashes only. */
    --font-sans: "Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
    --font-display: "Urbanist", "Geist", -apple-system, BlinkMacSystemFont, sans-serif;
    --font-mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

    --page-width: 1344px;
    --page-padding: max(16px, min(4.6875vw, 56px));
    --header-height: 64px;

    --radius-sm: 8px;
    --radius: 12px;
    --radius-lg: 18px;
    --ease: cubic-bezier(0.2, 0.8, 0.2, 1);

    /* The theme's colours, for components written with plain CSS variables. */
    --bg: ${({ theme }) => theme.lightBackground};
    --surface: ${({ theme }) => theme.backgroundThree};
    --raised: ${({ theme }) => theme.hoverBackground};
    --popover: #151521;
    --text: ${({ theme }) => theme.primaryText};
    --muted: ${({ theme }) => theme.secondaryText};
    --faint: ${({ theme }) => theme.tertiaryText};
    --line: ${({ theme }) => theme.divider};
    --line-strong: ${({ theme }) => theme.borderSubtle};
    --accent: ${({ theme }) => theme.accent};
    --accent-hover: ${({ theme }) => theme.primaryBlue};
    --accent-fill: ${({ theme }) => theme.accentFill};
    --accent-fill-hover: ${({ theme }) => theme.accentFillHover};
    --accent-soft: ${({ theme }) => theme.accentSoft};
    /* The light: the hues of a lit edge, the main button, Connect's glass, the glow. */
    --edge-1: #8ea0ff;
    --edge-2: #5cd0ff;
    --edge-3: #b07bff;
    --cta-top: #5567f2;
    --cta-bottom: #3a44c9;
    --glass-top: #1f1c52;
    --glass-bottom: #0d0c22;
    --glow: rgba(104, 92, 255, 0.6);
    /* One meaning each: listed, open to challenge, in court, rejected or removed. */
    --listed: ${({ theme }) => theme.statusIncluded};
    --open: ${({ theme }) => theme.statusRegistrationRequested};
    --court: ${({ theme }) => theme.statusChallenged};
    --off: ${({ theme }) => theme.statusRejected};

    --toastify-color-info: ${({ theme }) => theme.klerosUIComponentsPrimaryBlue};
    --toastify-color-success: ${({ theme }) => theme.klerosUIComponentsSuccess};
    --toastify-color-warning: ${({ theme }) => theme.klerosUIComponentsWarning};
    --toastify-color-error: ${({ theme }) => theme.klerosUIComponentsError};
  }

  .react-loading-skeleton {
    z-index: 0;
    --base-color: ${({ theme }) => theme.klerosUIComponentsSkeletonBackground} !important;
    --highlight-color: ${({ theme }) => theme.klerosUIComponentsSkeletonHighlight} !important;
  }

  html {
    box-sizing: border-box;
    min-height: 100%;
    /* Keeps anchors and keyboard focus clear of the 64px header. */
    scroll-padding-top: 80px;
    scrollbar-color: ${({ theme }) => theme.borderSubtle} transparent;
    background-color: ${({ theme }) => theme.lightBackground};
  }

  /* The light at the top of the page is drawn in index.html, so that the first paint already has it. */
  body {
    margin: 0;
    font-family: var(--font-sans);
    font-size: 14px;
    line-height: 20px;
    color: ${({ theme }) => theme.primaryText};
    background-color: ${({ theme }) => theme.lightBackground};
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  button, input, select, textarea {
    font-family: inherit;
  }

  *, *:before, *:after {
    box-sizing: inherit;
  }

  /* Keyboard users get a visible ring on every focusable element; mouse and touch users do not. */
  :focus:not(:focus-visible) {
    outline: none;
  }

  :focus-visible {
    outline: 2px solid ${({ theme }) => theme.klerosUIComponentsPrimaryBlue};
    outline-offset: 2px;
  }

  ::selection {
    background: rgba(132, 146, 255, 0.35);
  }

  .visually-hidden {
    position: absolute !important;
    width: 1px !important;
    height: 1px !important;
    padding: 0 !important;
    margin: -1px !important;
    overflow: hidden !important;
    clip: rect(0, 0, 0, 0) !important;
    white-space: nowrap !important;
    border: 0 !important;
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }

  .ReactModal__Overlay {
    background-color: ${({ theme }) => theme.modalOverlay} !important;
  }

  h1, h2, h3, h4, h5, h6 {
    font-family: var(--font-display);
    color: ${({ theme }) => theme.primaryText};
    text-wrap: balance;
  }

  h1 {
    margin: 0 0 16px 0;
    font-weight: 500;
    font-size: 32px;
    line-height: 38px;
    letter-spacing: -0.02em;
  }

  h2 {
    margin: 0 0 16px 0;
    font-weight: 500;
    font-size: 22px;
    line-height: 28px;
    letter-spacing: -0.01em;
  }

  h3 {
    margin: 0 0 16px 0;
    font-weight: 500;
    font-size: 16px;
    line-height: 22px;
  }

  p {
    font-weight: 400;
    font-size: 15px;
    line-height: 23px;
    color: ${({ theme }) => theme.klerosUIComponentsPrimaryText};
  }

  textarea {
    font-size: 14px;
  }

  small {
    font-weight: 500;
    font-size: 13px;
    line-height: 18px;
    color: ${({ theme }) => theme.klerosUIComponentsPrimaryText};
  }

  label {
    font-weight: 400;
    font-size: 14px;
    line-height: 18px;
    color: ${({ theme }) => theme.klerosUIComponentsSecondaryText};
  }

  a {
    font-weight: 400;
    font-size: 14px;
    text-decoration: none;
    color: ${({ theme }) => theme.klerosUIComponentsPrimaryBlue};
  }

  hr {
    opacity: 1;
    border: none;
    border-top: 1px solid ${({ theme }) => theme.klerosUIComponentsStroke};
  }

  svg, img {
    display: inline-block;
    vertical-align: middle;
    visibility: visible;
  }

  ul, ol {
    li {
      color: ${({ theme }) => theme.klerosUIComponentsPrimaryText};
    }
  }

  [role="tooltip"] {
    background-color: ${({ theme }) => theme.tooltipBackground} !important;
    color: ${({ theme }) => theme.primaryText} !important;
    padding: 8px 12px !important;
    border-radius: 10px !important;
    font-size: 12px !important;
    line-height: 16px !important;
    font-weight: 400 !important;
    box-shadow: ${({ theme }) => theme.shadowTooltip} !important;
    z-index: 9999 !important;
    border: 1px solid ${({ theme }) => theme.divider} !important;
  }

  /* A lit edge's angle, registered so that it can turn under the pointer. */
  @property --edge-angle {
    syntax: '<angle>';
    inherits: false;
    initial-value: 210deg;
  }
`
