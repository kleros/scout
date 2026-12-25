import React, { Suspense, useEffect, useRef } from 'react'
import styled from 'styled-components'
import { Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import { ErrorBoundary } from 'react-error-boundary'
import ErrorFallback from 'components/ErrorFallback'
import Footer from './Footer'
import Header from './Header'

const Container = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  width: 100%;
  /* clip (not hidden) keeps the header sticky: hidden would make this box the sticky scroll container. */
  overflow-x: hidden;
  @supports (overflow-x: clip) {
    overflow-x: clip;
  }
`

const ContentArea = styled.main`
  display: flex;
  flex: 1;
  width: 100%;

  /* Focused only by the skip link: no ring around the whole page. */
  &:focus {
    outline: none;
  }
`

const SkipLink = styled.a`
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 10000;
  padding: 8px 16px;
  border-radius: 9999px;
  background: var(--accent-fill);
  color: #ffffff;
  font-size: 14px;
  font-weight: 500;
  transform: translateY(-200%);

  &:focus {
    transform: none;
  }
`

const Notifications = styled(ToastContainer)`
  padding: 16px;
  padding-top: 70px;
  pointer-events: none;

  /* Every message on the same dark card; its icon and its progress line carry the colour. */
  --toastify-font-family: var(--font-sans);
  --toastify-toast-width: 360px;
  --toastify-toast-bd-radius: var(--radius);
  --toastify-color-light: var(--popover);
  --toastify-text-color-light: var(--text);
  --toastify-text-color-info: var(--text);
  --toastify-text-color-success: var(--text);
  --toastify-text-color-warning: var(--text);
  --toastify-text-color-error: var(--text);
  --toastify-icon-color-info: var(--accent);
  --toastify-icon-color-success: var(--listed);
  --toastify-icon-color-warning: var(--court);
  --toastify-icon-color-error: var(--off);
  --toastify-spinner-color: var(--accent);
  --toastify-spinner-color-empty-area: var(--line-strong);

  .Toastify__toast {
    pointer-events: auto;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius);
    background: var(--popover);
    color: var(--text);
    font-family: var(--font-sans);
    font-size: 14px;
    line-height: 20px;
    box-shadow: ${({ theme }) => theme.shadowDropdown};
  }

  .Toastify__toast .Toastify__close-button {
    color: var(--muted);
    opacity: 1;
  }

  .Toastify__progress-bar--info {
    background: var(--accent);
  }

  .Toastify__progress-bar--success {
    background: var(--listed);
  }

  .Toastify__progress-bar--error {
    background: var(--off);
  }

  .Toastify__progress-bar--warning {
    background: var(--court);
  }
`

/* A line under the header while a page's code arrives; most arrive before it shows. */
const LoadingLine = styled.div`
  position: fixed;
  top: var(--header-height);
  left: 0;
  right: 0;
  height: 2px;
  overflow: hidden;
  animation: appear 0.2s 0.25s both;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    width: 30%;
    border-radius: 2px;
    background: var(--accent);
    animation: slide 1.1s infinite ease-in-out;
  }

  @keyframes appear {
    from {
      opacity: 0;
    }
  }

  @keyframes slide {
    from {
      transform: translateX(-110%);
    }
    to {
      transform: translateX(450%);
    }
  }
`

const LoadingFallback: React.FC = () => (
  <LoadingLine role="status">
    <span className="visually-hidden">Loading…</span>
  </LoadingLine>
)

/**
 * A new page opens at the top. Back and Forward keep the position the browser restores, a ?section= link is
 * left to the page's ScrollTop, and the profile tabs count as one page so switching tab does not jump.
 * A passive effect on purpose: it runs after the header menus release their scroll lock (which puts back the
 * position from before the menu opened).
 */
const useScrollToTopOnNavigate = () => {
  const { pathname, search } = useLocation()
  const navigationType = useNavigationType()
  const pageKey = pathname.startsWith('/profile/') ? '/profile' : pathname
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    if (navigationType === 'POP' || new URLSearchParams(search).has('section'))
      return
    window.scrollTo(0, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageKey])
}

// main is focusable only while the skip link uses it: a permanent tabindex would make every click on page text
// focus it, and the next Tab would then start again from the top of the page.
const skipToContent = (event: React.MouseEvent<HTMLAnchorElement>) => {
  const main = document.getElementById('main')
  if (!main) return
  event.preventDefault()
  main.setAttribute('tabindex', '-1')
  main.addEventListener('blur', () => main.removeAttribute('tabindex'), {
    once: true,
  })
  main.focus()
}

const Layout: React.FC = () => {
  const { pathname } = useLocation()
  useScrollToTopOnNavigate()

  return (
    <>
      <SkipLink href="#main" onClick={skipToContent}>
        Skip to content
      </SkipLink>
      <Notifications />
      <Container>
        <Header />
        <ContentArea id="main">
          {/* A page that fails (or whose code no longer loads after a deploy) keeps the header and footer;
              moving to another page clears the error. */}
          <ErrorBoundary
            FallbackComponent={ErrorFallback}
            resetKeys={[pathname]}
          >
            <Suspense fallback={<LoadingFallback />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </ContentArea>
        <Footer />
      </Container>
    </>
  )
}

export default Layout
