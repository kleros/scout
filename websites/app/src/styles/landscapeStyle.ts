import {
  css,
  DefaultTheme,
  FlattenInterpolation,
  ThemeProps,
} from 'styled-components'

export const MAX_WIDTH_LANDSCAPE = '1344px'

export const BREAKPOINT_LANDSCAPE = 900

// From here up the navigation pill fits between the logo and the wallet; below, a menu button takes over.
export const BREAKPOINT_HEADER_DESKTOP = 1140

/**
 * `right` offset that lines a header panel (Help, Settings) up with the right edge of the header's content,
 * which is centred, capped at MAX_WIDTH_LANDSCAPE and never closer to the window than --page-padding.
 */
export const headerPanelRight = `max(var(--page-padding), calc((100vw - ${MAX_WIDTH_LANDSCAPE}) / 2))`

export const landscapeStyle = (
  styleFn: () => FlattenInterpolation<ThemeProps<DefaultTheme>>,
) => css`
  @media (min-width: ${BREAKPOINT_LANDSCAPE}px) {
    ${() => styleFn()}
  }
`
