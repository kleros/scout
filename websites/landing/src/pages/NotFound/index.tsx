import React, { useEffect } from 'react'
import { ButtonRouterLink } from 'components/Button'
import { Actions, Lead, Page, PageTitle } from 'components/Page'
import { useDocumentTitle } from 'hooks/useDocumentTitle'

// The host answers every path with the app, so search engines are told here not to index this page.
const useNoIndex = () => {
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])
}

const NotFound: React.FC = () => {
  useDocumentTitle('Page not found')
  useNoIndex()

  return (
    <Page>
      <section>
        <PageTitle>Page not found</PageTitle>
        <Lead>This page doesn’t exist or has moved.</Lead>
        <Actions>
          <ButtonRouterLink to="/">Back to home</ButtonRouterLink>
        </Actions>
      </section>
    </Page>
  )
}

export default NotFound
