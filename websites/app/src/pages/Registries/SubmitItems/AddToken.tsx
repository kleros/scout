import React, { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Roles } from '@kleros/kleros-app'
import { useLocalStorage } from 'hooks/useLocalStorage'
import { useImageStorage } from 'hooks/useImageStorage'
import { useSubmissionChecks } from 'hooks/useSubmissionChecks'
import { useCurateSubmit } from 'hooks/useCurateSubmit'
import { parseCaip10 } from 'utils/parseCaip10'
import { errorToast } from 'utils/wrapWithToast'
import RichAddressForm, { NetworkOption } from './RichAddressForm'
import ImageUpload from './ImageUpload'
import SubmitForm from './SubmitForm'
import SubmitFooter from './SubmitFooter'
import {
  ErrorMessage,
  StyledTextInput,
  FieldLabel,
  FieldPair,
} from './index'
import { ChecksPanel, FieldChecks, describeChecks } from 'components/SubmissionChecks'

// Help shown next to the address label. The `columns` descriptions are uploaded with the entry,
// so they are left as they are.
const ADDRESS_HELP =
  "The token's contract address. It is stored in CAIP-10 format with the chain you select."

const columns = [
  {
    label: 'Address',
    description:
      'The address of the smart contract being tagged. Will be store in CAIP-10 format if the chain is properly selected in the UI.',
    type: 'rich address',
    isIdentifier: true,
  },
  {
    label: 'Name',
    description: 'The name of the token',
    type: 'text',
    isIdentifier: true,
  },
  {
    label: 'Symbol',
    description: 'The symbol/ticker of the token',
    type: 'text',
    isIdentifier: true,
  },
  {
    label: 'Decimals',
    description: 'The number of decimals applicable for this token',
    type: 'number',
  },
  {
    label: 'Logo',
    description:
      'The PNG logo of the token (at least 128px x 128px in size, max 1MB).',
    type: 'image',
    isIdentifier: false,
  },
  {
    label: 'Website',
    description:
      "The URL of the token project's official website. Its primary source for documentation, token specifications, and team information (e.g. https://chain.link).",
    type: 'link',
    isIdentifier: true,
  },
]

const DEFAULT_FORM = {
  network: { value: 'eip155:1', label: 'Ethereum Mainnet' } as NetworkOption,
  address: '',
  decimals: '',
  name: '',
  symbol: '',
  website: '',
}

const IMAGE_STORAGE_KEY = 'addTokenForm:image'

const AddToken: React.FC = () => {
  const [formData, setFormData] = useLocalStorage('addTokenForm', DEFAULT_FORM)
  const [image, setImage] = useImageStorage(IMAGE_STORAGE_KEY, () =>
    errorToast(
      "Couldn't save image to browser storage. You can still submit now, but it won't survive a refresh.",
    ),
  )

  const [network, setNetwork] = useState<NetworkOption>(formData.network)
  const [address, setAddress] = useState<string>(formData.address)
  const [decimals, setDecimals] = useState<string>(formData.decimals)
  const [name, setName] = useState<string>(formData.name)
  const [symbol, setSymbol] = useState<string>(formData.symbol)
  const [website, setWebsite] = useState<string>(formData.website)
  const [imageError, setImageError] = useState<string | null>(null)
  const [searchParams] = useSearchParams()
  const id = useId()

  useEffect(() => {
    const caip10 = searchParams.get('caip10Address')
    if (caip10) {
      const parsed = parseCaip10(caip10)
      setNetwork(parsed.network)
      setAddress(parsed.address)
    }
    const decimalsParam = searchParams.get('decimals')
    const nameParam = searchParams.get('name')
    const symbolParam = searchParams.get('symbol')
    const websiteParam = searchParams.get('website')
    if (decimalsParam) setDecimals(decimalsParam)
    if (nameParam) setName(nameParam)
    if (symbolParam) setSymbol(symbolParam)
    if (websiteParam) setWebsite(websiteParam)
  }, [searchParams])

  useEffect(() => {
    setFormData({ network, address, decimals, name, symbol, website })
  }, [network, address, decimals, name, symbol, website, setFormData])

  const values = useMemo(
    () => ({
      Address: `${network.value}:${address}`,
      Name: name,
      Symbol: symbol,
      Decimals: decimals,
      Logo: '',
      Website: website,
    }),
    [network.value, address, name, symbol, decimals, website],
  )
  const draft = useMemo(
    () => ({ registry: 'tokens' as const, values, files: { Logo: image } }),
    [values, image],
  )
  const checks = useSubmissionChecks(draft)
  const applyFix = useCallback((field: string, value: string) => {
    if (field === 'Address') setAddress(value.slice(value.lastIndexOf(':') + 1))
    else if (field === 'Name') setName(value)
    else if (field === 'Symbol') setSymbol(value)
    else if (field === 'Decimals') setDecimals(value)
    else if (field === 'Website') setWebsite(value)
  }, [])

  const {
    submit,
    isSubmitting,
    deposits,
    depositsStatus,
    retryDeposits,
    retryingDeposits,
  } = useCurateSubmit({
    registryKey: 'tokens',
    localStorageKey: 'addTokenForm',
    columns,
    onResetForm: () => {
      setNetwork(DEFAULT_FORM.network)
      setAddress('')
      setDecimals('')
      setName('')
      setSymbol('')
      setWebsite('')
      setImage(null)
    },
  })

  const submittingDisabled =
    !address ||
    !decimals ||
    !name ||
    !symbol ||
    checks.blocking ||
    checks.checking ||
    !image ||
    !website ||
    !!imageError ||
    isSubmitting

  const handleSubmit = () =>
    submit(
      values,
      image ? { Logo: { file: image, role: Roles.Logo } } : undefined,
    )

  return (
    <SubmitForm
      title="Submit a token"
      lead="Its contract, name and logo, so that wallets and explorers show the right one."
      suggestionUrl="https://docs.google.com/forms/d/e/1FAIpQLSchZ5RBd1Y8RNpGCUGY9tZyQZSBgnN_4B9oLfKeKuer9oxGnA/viewform"
      preview={{ title: name, empty: 'Token name', detail: symbol, chainId: network.value.split(':')[1], logo: image }}
      checks={
        <ChecksPanel
        results={checks.results}
        checking={checks.checking}
        onRetry={checks.retry}
        onApplyFix={applyFix}
      />
      }
      footer={
        <SubmitFooter
        deposits={deposits}
        depositsStatus={depositsStatus}
        onRetryDeposits={retryDeposits}
        retryingDeposits={retryingDeposits}
        disabled={submittingDisabled}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit}
        registryName="tokens"
        submitLabel="Submit"
      />
      }
    >
      <RichAddressForm
        networkOption={network}
        setNetwork={setNetwork}
        address={address}
        setAddress={setAddress}
        registry="tokens"
        tooltip={ADDRESS_HELP}
        inputId={`${id}-address`}
        described={describeChecks(`${id}-address-checks`, checks.results, 'Address')}
      />
      <FieldChecks
        id={`${id}-address-checks`}
        results={checks.results}
        field="Address"
        onApplyFix={applyFix}
      />
      <FieldLabel htmlFor={`${id}-name`} help={columns[1].description}>
        Name
      </FieldLabel>
      <StyledTextInput
        id={`${id}-name`}
        {...describeChecks(`${id}-name-checks`, checks.results, 'Name')}
        placeholder="e.g. Pinakion"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <FieldChecks
        id={`${id}-name-checks`}
        results={checks.results}
        field="Name"
        onApplyFix={applyFix}
      />
      <FieldPair>
        <div>
          <FieldLabel htmlFor={`${id}-symbol`} help={columns[2].description}>
            Symbol
          </FieldLabel>
          <StyledTextInput
            id={`${id}-symbol`}
            {...describeChecks(`${id}-symbol-checks`, checks.results, 'Symbol')}
            placeholder="e.g. PNK"
            autoCorrect="off"
            spellCheck={false}
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
          />
          <FieldChecks
            id={`${id}-symbol-checks`}
            results={checks.results}
            field="Symbol"
            onApplyFix={applyFix}
          />
        </div>
        <div>
          <FieldLabel htmlFor={`${id}-decimals`} help={columns[3].description}>
            Decimals
          </FieldLabel>
          <StyledTextInput
            id={`${id}-decimals`}
            {...describeChecks(`${id}-decimals-checks`, checks.results, 'Decimals')}
            placeholder="e.g. 18"
            inputMode="numeric"
            value={decimals}
            onChange={(e) => {
              const value = e.target.value
              if (/^\d*$/.test(value)) setDecimals(value)
            }}
          />
          <FieldChecks
            id={`${id}-decimals-checks`}
            results={checks.results}
            field="Decimals"
            onApplyFix={applyFix}
          />
        </div>
      </FieldPair>
      <ImageUpload
        value={image}
        onChange={setImage}
        registry="tokens"
        role={Roles.Logo}
        label="Logo"
        buttonLabel="Choose a logo"
        hint="PNG, at least 128 × 128 px, max 1 MB."
        setImageError={setImageError}
        errorId={imageError ? `${id}-image-error` : undefined}
      />
      {imageError && (
        <ErrorMessage id={`${id}-image-error`}>{imageError}</ErrorMessage>
      )}
      <FieldChecks id={`${id}-logo-checks`} results={checks.results} field="Logo" />
      <FieldLabel htmlFor={`${id}-website`} help={columns[5].description}>
        Website
      </FieldLabel>
      <StyledTextInput
        id={`${id}-website`}
        {...describeChecks(`${id}-website-checks`, checks.results, 'Website')}
        placeholder="e.g. https://kleros.io"
        inputMode="url"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
      />
      <FieldChecks
        id={`${id}-website-checks`}
        results={checks.results}
        field="Website"
        onApplyFix={applyFix}
      />
    </SubmitForm>
  )
}

export default AddToken
