import { createGlobalStyle } from 'styled-components'

/* The same type, colours and shapes as the Scout app (websites/app/src/styles). */
export const GlobalStyle = createGlobalStyle`
  :root {
    color-scheme: dark;

    /* Urbanist for titles, Geist for text, Geist Mono for code only. */
    --font-sans: "Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
    --font-display: "Urbanist", "Geist", -apple-system, BlinkMacSystemFont, sans-serif;
    --font-mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

    --page-width: 1344px;
    --page-padding: max(16px, min(4.6875vw, 56px));
    --header-height: 64px;

    --radius: 12px;
    --radius-lg: 18px;
    --ease: cubic-bezier(0.2, 0.8, 0.2, 1);

    --bg: #07070d;
    --surface: #0e0e18;
    --raised: rgba(255, 255, 255, 0.06);
    --text: #f4f4fb;
    --muted: #abadc2;
    --faint: #8b8da6;
    --line: rgba(255, 255, 255, 0.075);
    --line-strong: rgba(255, 255, 255, 0.16);
    --accent: #8492ff;
    --accent-hover: #a3aeff;
    --accent-fill: #4f5fea;
    --accent-fill-hover: #5e6df4;
    /* The light: the hues of a lit edge, the main button, Connect's glass, the glow. */
    --edge-1: #8ea0ff;
    --edge-2: #5cd0ff;
    --edge-3: #b07bff;
    --cta-top: #5567f2;
    --cta-bottom: #3a44c9;
    --glass-top: #1f1c52;
    --glass-bottom: #0d0c22;
    --glow: rgba(104, 92, 255, 0.6);
  }

  html {
    box-sizing: border-box;
    min-height: 100%;
    scroll-padding-top: 80px;
    background-color: var(--bg);
  }

  *, *::before, *::after {
    box-sizing: inherit;
  }

  /* The light at the top of the page is drawn in index.html, so that the first paint already has it. */
  body {
    margin: 0;
    font-family: var(--font-sans);
    font-size: 15px;
    line-height: 23px;
    color: var(--text);
    background-color: var(--bg);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  button {
    font-family: inherit;
  }

  h1, h2, h3 {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 500;
    color: var(--text);
    text-wrap: balance;
  }

  p {
    margin: 0;
  }

  a {
    color: var(--accent);
    text-decoration: none;
  }

  img, svg {
    vertical-align: middle;
  }

  :focus:not(:focus-visible) {
    outline: none;
  }

  :focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  ::selection {
    background: rgba(132, 146, 255, 0.35);
  }

  /* Text that only assistive technology reads */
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

  /* A lit edge's angle, registered so that it can turn under the pointer. */
  @property --edge-angle {
    syntax: '<angle>';
    inherits: false;
    initial-value: 210deg;
  }
`
