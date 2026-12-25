import React, { SetStateAction, Dispatch } from 'react'
import styled, { useTheme } from 'styled-components'
import Select, { components } from 'react-select'
import { chains, getChainName } from 'utils/chains'
import { getChainIcon } from 'utils/chainIcons'
import { StyledWholeField, FieldLabel, textFieldStyles } from './index'

const StyledAddressDiv = styled.div`
  display: grid;
  grid-template-columns: 232px minmax(0, 1fr);
  gap: 8px;

  @media (max-width: 700px) {
    grid-template-columns: minmax(0, 1fr);
  }
`

const StyledNetworkSelect = styled(Select)`
  min-width: 0;
`

// No local `outline: none`: the app-wide :focus-visible ring shows when the field has focus.
export const StyledAddressInput = styled.input`
  ${textFieldStyles}
`

const OptionIconWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 100%;

  svg {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
  }
`

const networkOptions = chains
  .filter((chain) => !chain.deprecated)
  .map((chain) => ({
    value: `${chain.namespace}:${chain.id}`,
    label: getChainName(chain.id) ?? chain.name,
    chainId: chain.id,
  }));

export interface NetworkOption {
  value: string
  label: string
  chainId?: string
}

// Custom Option component with icon
const CustomOption = (props: any) => {
  const ChainIcon = props.data.chainId ? getChainIcon(props.data.chainId) : null
  return (
    <components.Option {...props}>
      <OptionIconWrapper>
        {ChainIcon && <ChainIcon />}
        <span>{props.data.label}</span>
      </OptionIconWrapper>
    </components.Option>
  )
}

// Custom SingleValue component with icon
const CustomSingleValue = (props: any) => {
  // Extract chainId from value (format: "namespace:chainId")
  let chainId = props.data?.chainId
  if (!chainId && props.data?.value) {
    const parts = props.data.value.split(':')
    chainId = parts[1] // Get the chainId part after the namespace
  }

  const ChainIcon = chainId ? getChainIcon(chainId) : null

  return (
    <components.SingleValue {...props}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', height: '100%' }}>
        {ChainIcon && <ChainIcon style={{ width: '18px', height: '18px', flexShrink: 0 }} />}
        <span>{props.data?.label || props.children}</span>
      </div>
    </components.SingleValue>
  )
}

const getCustomSelectStyles = (theme: any) => ({
  menu: (provided: any) => ({
    ...provided,
    zIndex: 9999,
    backgroundColor: 'var(--popover)',
    border: '1px solid var(--line-strong)',
    borderRadius: '12px',
    marginTop: '4px',
    overflow: 'hidden',
    boxShadow: theme.shadowModal,
  }),
  menuPortal: (provided: any) => ({
    ...provided,
    zIndex: 9999,
  }),
  menuList: (provided: any) => ({
    ...provided,
    padding: '8px',
    backgroundColor: 'transparent',
  }),
  option: (provided: any, state: any) => ({
    ...provided,
    backgroundColor: state.isSelected
      ? theme.lightGrey
      : state.isFocused
      ? theme.backgroundFour
      : 'transparent',
    color: 'var(--text)',
    padding: '10px 12px',
    cursor: 'pointer',
    borderRadius: '8px',
    transition: 'all 0.2s ease',
    '&:hover': {
      backgroundColor: state.isSelected ? theme.lightGrey : theme.backgroundFour,
    },
  }),
  control: (provided: any, state: any) => ({
    ...provided,
    backgroundColor: 'var(--bg)',
    border: `1px solid ${theme.borderSubtle}`,
    borderRadius: '12px',
    // The search input inside has no outline of its own: ring the control while it has focus,
    // like the app-wide focus ring on the other fields.
    boxShadow: 'none',
    outline: state.isFocused ? `2px solid ${theme.klerosUIComponentsPrimaryBlue}` : 'none',
    outlineOffset: '2px',
    minHeight: '48px',
    height: '48px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    '&:hover': {
      borderColor: theme.borderHover,
    },
  }),
  singleValue: (provided: any) => ({
    ...provided,
    color: 'var(--text)',
    margin: 0,
    padding: 0,
  }),
  // What is typed to search the chains (react-select's default is a dark grey).
  input: (provided: any) => ({
    ...provided,
    color: theme.primaryText,
  }),
  valueContainer: (provided: any) => ({
    ...provided,
    padding: '0 14px',
    height: '46px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-start',
  }),
  indicatorSeparator: () => ({
    display: 'none',
  }),
  dropdownIndicator: (provided: any) => ({
    ...provided,
    padding: '8px',
    color: theme.primaryText,
  }),
})

const RichAddressForm: React.FC<{
  networkOption: NetworkOption // entire chain! ; namespace:reference , e.g. eip155:1
  setNetwork: Dispatch<SetStateAction<NetworkOption>>
  address: string
  setAddress: Dispatch<SetStateAction<string>>
  registry: string
  domain?: string // checks for dupe richAddress - domain pairs, in domains.
  tooltip?: string
  /** Id for the address input, so its label (and error message) can point at it. */
  inputId: string
  /** Attributes that point the input at what the checks say about it (`describeChecks`). */
  described?: { 'aria-describedby'?: string; 'aria-invalid'?: boolean }
}> = (p) => {
  const theme = useTheme()
  // Always show the chain under the name the list uses ("Ethereum Mainnet"), whichever label a
  // saved draft or a ?caip10Address= link carried. Only `value` is submitted.
  const selected =
    networkOptions.find((option) => option.value === p.networkOption.value) ??
    p.networkOption

  return (
    <StyledWholeField>
      <FieldLabel htmlFor={p.inputId} help={p.tooltip}>
        Address
      </FieldLabel>
      <StyledAddressDiv>
        <StyledNetworkSelect
          onChange={p.setNetwork}
          value={selected}
          options={networkOptions}
          menuPortalTarget={document.body}
          styles={getCustomSelectStyles(theme)}
          classNamePrefix="select"
          aria-label="Network"
          components={{
            Option: CustomOption,
            SingleValue: CustomSingleValue,
          }}
        />
        <StyledAddressInput
          id={p.inputId}
          onChange={(e) => p.setAddress(e.target.value)}
          value={p.address}
          placeholder="0x…"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          {...p.described}
        />
      </StyledAddressDiv>
    </StyledWholeField>
  )
}

export default RichAddressForm
