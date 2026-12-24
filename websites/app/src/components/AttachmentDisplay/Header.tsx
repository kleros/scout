import React, { useMemo, useState } from 'react'
import styled from 'styled-components'
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'

import BackLink from 'components/BackLink'
import { StyledButton } from 'components/Button'
import { PageTitle } from 'components/Page'
import { isAttachmentOpenedInApp } from 'hooks/useAttachment'
import { registryDisplayNames } from 'utils/items'

import PolicyHistoryModal from './PolicyHistoryModal'

const ATTACHMENT_PARAMS = ['attachment', 'policyTx', 'isPolicy']

const Top = styled.div`
  margin-bottom: 8px;
`

const Line = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 24px;
  margin-top: 12px;
`

const Header: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { registryName } = useParams<{ registryName: string }>()
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const isPolicy = searchParams.has('isPolicy') || searchParams.has('policyTx')
  const registryDisplayName = registryName
    ? registryDisplayNames[registryName]
    : undefined
  const title =
    isPolicy && registryDisplayName
      ? `${registryDisplayName} policy`
      : isPolicy
        ? 'Policy'
        : 'File'

  // The page without the attachment: the target of Return, also for a new tab or window.
  const returnTo = useMemo(() => {
    const params = new URLSearchParams(searchParams)
    ATTACHMENT_PARAMS.forEach((key) => params.delete(key))
    const search = params.toString()
    return { pathname: location.pathname, search: search ? `?${search}` : '' }
  }, [searchParams, location.pathname])

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Check if user is trying to open in new tab (Ctrl+Click, Cmd+Click, or middle click)
    if (e.ctrlKey || e.metaKey || e.button === 1) {
      return
    }

    e.preventDefault()

    // Opened by the app: step back to the entry it was opened from, as the browser Back button does.
    if (isAttachmentOpenedInApp(location.state)) {
      navigate(-1)
      return
    }

    // Deep link or new tab: there is no entry to go back to, so remove the attachment params.
    setSearchParams(
      (prev) => {
        const newParams = new URLSearchParams(prev)
        ATTACHMENT_PARAMS.forEach((key) => newParams.delete(key))
        return newParams
      },
      { replace: true },
    )
  }

  return (
    <>
      <Top>
        <BackLink to={returnTo} onClick={handleClick}>
          Back
        </BackLink>
        <Line>
          <PageTitle>{title}</PageTitle>
          {isPolicy ? (
            <StyledButton
              type="button"
              variant="secondary"
              size="small"
              aria-haspopup="dialog"
              onClick={() => setIsHistoryOpen(true)}
            >
              Earlier versions
            </StyledButton>
          ) : null}
        </Line>
      </Top>
      {isHistoryOpen && (
        <PolicyHistoryModal onClose={() => setIsHistoryOpen(false)} />
      )}
    </>
  )
}

export default Header
