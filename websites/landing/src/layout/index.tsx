import React, { useLayoutEffect, useRef } from 'react'
import styled from 'styled-components'
import { Outlet, useLocation } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'

const Container = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  width: 100%;
`

const OutletContainer = styled.main`
  flex: 1;
`

// Client-side navigation keeps the previous page's scroll position; a new page should open at its top.
const useScrollToTopOnNavigation = () => {
  const { pathname } = useLocation()
  const previousPathname = useRef(pathname)

  useLayoutEffect(() => {
    if (previousPathname.current === pathname) return
    previousPathname.current = pathname
    window.scrollTo(0, 0)
  }, [pathname])
}

const Layout: React.FC = () => {
  useScrollToTopOnNavigation()

  return (
    <Container>
      <Header />
      <OutletContainer>
        <Outlet />
      </OutletContainer>
      <Footer />
    </Container>
  )
}

export default Layout
