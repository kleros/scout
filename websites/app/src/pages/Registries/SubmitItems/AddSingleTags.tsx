import React, { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLocalStorage } from 'hooks/useLocalStorage'
import { useSubmissionChecks } from 'hooks/useSubmissionChecks'
import { useCurateSubmit } from 'hooks/useCurateSubmit'
import { parseCaip10 } from 'utils/parseCaip10'
import RichAddressForm, { NetworkOption } from './RichAddressForm'
import SubmitForm from './SubmitForm'
import SubmitFooter from './SubmitFooter'
import {
  StyledTextArea,
  StyledTextInput,
  FieldLabel,
  singleLineTextAreaProps,
} from './index'
import { ChecksPanel, FieldChecks, describeChecks } from 'components/SubmissionChecks'

// Help shown next to the labels. The `columns` descriptions are uploaded with the entry, so they
// are left as they are.
const ADDRESS_HELP =
  'The address of the contract being tagged. It is stored in CAIP-10 format with the chain you select.'
const PUBLIC_NOTE_HELP =
  'The Public Note is a short, mandatory comment field used to add a comment/information about the contract that could not fit in the public name tag (e.g. Official Ethereum 2.0 Beacon Chain deposit contract address).'

const columns = [
  {
    label: 'Contract Address',
    description:
      'The address of the smart contract being tagged. Will be store in CAIP-10 format if the chain is properly selected in the UI.',
    type: 'rich address',
    isIdentifier: true,
  },
  {
    label: 'Public Name Tag',
    description:
      'The Public Name tag of a contract address indicates a commonly-used name of the smart contract and clearly identifies it to avoid potential confusion. (e.g. Eth2 Deposit Contract).',
    type: 'text',
    isIdentifier: true,
  },
  {
    label: 'Project Name',
    description:
      'The name of the project that the contract belongs to. Can be omitted only for contracts which do not belong to a project',
    type: 'text',
    isIdentifier: true,
  },
  {
    label: 'UI/Website Link',
    description:
      'The URL of the most popular user interface used to interact with the contract tagged or the URL of the official website of the contract deployer (e.g. https://launchpad.ethereum.org/en/).',
    type: 'link',
    isIdentifier: true,
  },
  {
    label: 'Public Note',
    description:
      'The Public Note is a short, mandatory comment field used to add a comment/information about the contract that could not fit in the public name tag (e.g. Official Ethereum 2.0 Beacon Chain deposit contact address).',
    type: 'text',
  },
]

const DEFAULT_FORM = {
  network: { value: 'eip155:1', label: 'Ethereum Mainnet' } as NetworkOption,
  address: '',
  projectName: '',
  publicNameTag: '',
  publicNote: '',
  website: '',
}

const AddAddressTag: React.FC = () => {
  const [formData, setFormData] = useLocalStorage('addTagForm', DEFAULT_FORM)

  const [network, setNetwork] = useState<NetworkOption>(formData.network)
  const [address, setAddress] = useState<string>(formData.address)
  const [projectName, setProjectName] = useState<string>(formData.projectName)
  const [publicNameTag, setPublicNameTag] = useState<string>(formData.publicNameTag)
  const [publicNote, setPublicNote] = useState<string>(formData.publicNote)
  const [website, setWebsite] = useState<string>(formData.website)
  const [searchParams] = useSearchParams()
  const id = useId()

  useEffect(() => {
    const caip10 = searchParams.get('caip10Address')
    if (caip10) {
      const parsed = parseCaip10(caip10)
      setNetwork(parsed.network)
      setAddress(parsed.address)
    }
    const projectNameParam = searchParams.get('projectName')
    const publicNameTagParam = searchParams.get('publicNameTag')
    const publicNoteParam = searchParams.get('publicNote')
    const websiteParam = searchParams.get('website')
    if (projectNameParam) setProjectName(projectNameParam)
    if (publicNameTagParam) setPublicNameTag(publicNameTagParam)
    if (publicNoteParam) setPublicNote(publicNoteParam)
    if (websiteParam) setWebsite(websiteParam)
  }, [searchParams])

  useEffect(() => {
    setFormData({ network, address, projectName, publicNameTag, publicNote, website })
  }, [network, address, projectName, publicNameTag, publicNote, website, setFormData])

  const values = useMemo(
    () => ({
      'Contract Address': `${network.value}:${address}`,
      'Public Name Tag': publicNameTag,
      'Project Name': projectName,
      'UI/Website Link': website,
      'Public Note': publicNote,
    }),
    [network.value, address, publicNameTag, projectName, website, publicNote],
  )
  const draft = useMemo(() => ({ registry: 'single-tags' as const, values }), [values])
  const checks = useSubmissionChecks(draft)
  const applyFix = useCallback((field: string, value: string) => {
    if (field === 'Contract Address') setAddress(value.slice(value.lastIndexOf(':') + 1))
    else if (field === 'Public Name Tag') setPublicNameTag(value)
    else if (field === 'Project Name') setProjectName(value)
    else if (field === 'UI/Website Link') setWebsite(value)
  }, [])

  const {
    submit,
    isSubmitting,
    deposits,
    depositsStatus,
    retryDeposits,
    retryingDeposits,
  } = useCurateSubmit({
    registryKey: 'single-tags',
    localStorageKey: 'addTagForm',
    columns,
    onResetForm: () => {
      setNetwork(DEFAULT_FORM.network)
      setAddress('')
      setProjectName('')
      setPublicNameTag('')
      setPublicNote('')
      setWebsite('')
    },
  })

  const submittingDisabled =
    !address ||
    !projectName ||
    !publicNameTag ||
    !publicNote ||
    !website ||
    checks.blocking ||
    checks.checking ||
    isSubmitting

  const handleSubmit = () => submit(values)

  return (
    <SubmitForm
      title="Submit an address tag"
      lead="Say what a contract is and whose it is, so that people know what they are signing."
      suggestionUrl="https://docs.google.com/forms/d/e/1FAIpQLSdTwlrcbbPOkSCMKuUj42d_koSAEkWjMLz5hhTc5lB6aGCO9w/viewform"
      preview={{ title: publicNameTag, empty: 'Contract name', detail: projectName, chainId: network.value.split(':')[1] }}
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
        registryName="single-tags"
        submitLabel="Submit"
      />
      }
    >
      <RichAddressForm
        networkOption={network}
        setNetwork={setNetwork}
        address={address}
        setAddress={setAddress}
        registry="single-tags"
        tooltip={ADDRESS_HELP}
        inputId={`${id}-address`}
        described={describeChecks(`${id}-address-checks`, checks.results, 'Contract Address')}
      />
      <FieldChecks id={`${id}-address-checks`} results={checks.results} field="Contract Address" onApplyFix={applyFix} />
      <FieldLabel htmlFor={`${id}-project`} help={columns[2].description}>
        Project
      </FieldLabel>
      <StyledTextInput
        id={`${id}-project`}
        {...describeChecks(`${id}-project-checks`, checks.results, 'Project Name')}
        placeholder="e.g. Kleros"
        value={projectName}
        onChange={(e) => setProjectName(e.target.value)}
      />
      <FieldChecks id={`${id}-project-checks`} results={checks.results} field="Project Name" onApplyFix={applyFix} />
      <FieldLabel htmlFor={`${id}-name-tag`} help={columns[1].description}>
        Name of the contract
      </FieldLabel>
      <StyledTextInput
        id={`${id}-name-tag`}
        {...describeChecks(`${id}-name-tag-checks`, checks.results, 'Public Name Tag')}
        placeholder="e.g. PNK Merkle Drop"
        value={publicNameTag}
        onChange={(e) => setPublicNameTag(e.target.value)}
      />
      <FieldChecks id={`${id}-name-tag-checks`} results={checks.results} field="Public Name Tag" onApplyFix={applyFix} />
      <FieldLabel htmlFor={`${id}-note`} help={PUBLIC_NOTE_HELP}>
        Public note
      </FieldLabel>
      <StyledTextArea
        id={`${id}-note`}
        {...describeChecks(`${id}-note-checks`, checks.results, 'Public Note')}
        rows={2}
        placeholder="e.g. This contract is used for..."
        value={publicNote}
        {...singleLineTextAreaProps(setPublicNote)}
      />
      <FieldChecks id={`${id}-note-checks`} results={checks.results} field="Public Note" onApplyFix={applyFix} />
      <FieldLabel htmlFor={`${id}-website`} help={columns[3].description}>
        Website
      </FieldLabel>
      <StyledTextInput
        id={`${id}-website`}
        {...describeChecks(`${id}-website-checks`, checks.results, 'UI/Website Link')}
        placeholder="e.g. https://kleros.io"
        inputMode="url"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
      />
      <FieldChecks id={`${id}-website-checks`} results={checks.results} field="UI/Website Link" onApplyFix={applyFix} />
    </SubmitForm>
  )
}

export default AddAddressTag
