import React from 'react'
import { useParams } from 'react-router-dom'
import AddAddressTag from 'pages/Registries/SubmitItems/AddSingleTags'
import AddTagsQueries from 'pages/Registries/SubmitItems/AddTagsQueries'
import AddToken from 'pages/Registries/SubmitItems/AddToken'
import AddCDN from 'pages/Registries/SubmitItems/AddCDN'
import BackLink from 'components/BackLink'
import { Page, PageLead } from 'components/Page'
import ScrollTop from 'components/ScrollTop'
import { useDocumentTitle } from 'hooks/useDocumentTitle'
import { registryDisplayNames } from 'utils/items'

const SubmitPage: React.FC = () => {
  const { registryName } = useParams<{ registryName: string }>()
  const displayName = registryName
    ? registryDisplayNames[registryName]
    : undefined
  useDocumentTitle(displayName ? `Submit to ${displayName}` : undefined)

  const form =
    registryName === 'single-tags' ? (
      <AddAddressTag />
    ) : registryName === 'tags-queries' ? (
      <AddTagsQueries />
    ) : registryName === 'cdn' ? (
      <AddCDN />
    ) : registryName === 'tokens' ? (
      <AddToken />
    ) : (
      <PageLead>There is no list at this address.</PageLead>
    )

  const returnTo = displayName ? `/${registryName}` : '/home'

  return (
    <Page>
      <ScrollTop />
      <BackLink to={returnTo}>{displayName ?? 'Home'}</BackLink>
      {form}
    </Page>
  )
}

export default SubmitPage
