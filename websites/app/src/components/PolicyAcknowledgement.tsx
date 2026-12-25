import React from 'react'
import styled from 'styled-components'
import Checkbox from 'components/Checkbox'
import PolicyButton from 'pages/Registries/PolicyButton'

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`

const Terms = styled.p`
  margin: 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 21px;
`

const PolicyRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 16px;
`

const ConfirmLabel = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 24px;
  cursor: pointer;
  font-size: 14px;
  color: ${({ theme }) => theme.primaryText};
  user-select: none;
`

interface Props {
  registryName?: string
  warningText?: React.ReactNode
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

const PolicyAcknowledgement: React.FC<Props> = ({
  registryName,
  warningText,
  checked,
  onCheckedChange,
}) => (
  <Wrapper>
    {warningText ? <Terms>{warningText}</Terms> : null}
    <PolicyRow>
      <ConfirmLabel>
        <Checkbox
          checked={checked}
          onChange={(e) => onCheckedChange(e.target.checked)}
        />
        I have read the policy.
      </ConfirmLabel>
      <PolicyButton registryName={registryName} />
    </PolicyRow>
  </Wrapper>
)

export default PolicyAcknowledgement
