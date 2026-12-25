import React, { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { useLocalStorage } from 'hooks/useLocalStorage'
import { useSubmissionChecks } from 'hooks/useSubmissionChecks'
import { useCurateSubmit } from 'hooks/useCurateSubmit'
import SubmitForm from './SubmitForm'
import SubmitFooter from './SubmitFooter'
import {
  StyledTextArea,
  StyledTextInput,
  FieldLabel,
  singleLineTextAreaProps,
} from './index'
import { ChecksPanel, FieldChecks, describeChecks } from 'components/SubmissionChecks'

const columns = [
  {
    label: 'Github Repository URL',
    description:
      'The URL of the repository containing the function that returns the Contract Tags.  The repository name must be in the kebab case (hyphen-case).',
    type: 'link',
    isIdentifier: true,
  },
  {
    label: 'Commit hash',
    description: 'The hash of the specific commit for this repository to be referenced.',
    type: 'text',
    isIdentifier: true,
  },
  {
    label: 'EVM Chain ID',
    description:
      'The integer EVM Chain ID of the chain of the contracts being retrieved by the function in this module.',
    type: 'number',
    isIdentifier: true,
  },
  {
    label: 'Description',
    description:
      'A field used to describe the range of contracts being curated here, specifying (if applicable) the version, type and purpose of the contracts that are returned. ',
    type: 'long text',
    isIdentifier: false,
  },
]

const DEFAULT_FORM = {
  githubRepository: '',
  commitHash: '',
  evmChainId: '',
  description: '',
}

const AddTagsQueries: React.FC = () => {
  const [formData, setFormData] = useLocalStorage('addTagsQueriesForm', DEFAULT_FORM)

  const [githubRepository, setGithubRepository] = useState<string>(formData.githubRepository)
  const [commitHash, setCommitHash] = useState<string>(formData.commitHash)
  const [evmChainId, setEvmChainId] = useState<string>(formData.evmChainId)
  const [description, setDescription] = useState<string>(formData.description)
  const id = useId()

  useEffect(() => {
    setFormData({ githubRepository, commitHash, evmChainId, description })
  }, [githubRepository, commitHash, evmChainId, description, setFormData])

  const values = useMemo(
    () => ({
      'Github Repository URL': githubRepository,
      'Commit hash': commitHash,
      'EVM Chain ID': evmChainId,
      Description: description,
    }),
    [githubRepository, commitHash, evmChainId, description],
  )
  const draft = useMemo(() => ({ registry: 'tags-queries' as const, values }), [values])
  const checks = useSubmissionChecks(draft)
  const applyFix = useCallback((field: string, value: string) => {
    if (field === 'Github Repository URL') setGithubRepository(value)
    else if (field === 'Commit hash') setCommitHash(value)
    else if (field === 'EVM Chain ID') setEvmChainId(value)
  }, [])

  const {
    submit,
    isSubmitting,
    deposits,
    depositsStatus,
    retryDeposits,
    retryingDeposits,
  } = useCurateSubmit({
    registryKey: 'tags-queries',
    localStorageKey: 'addTagsQueriesForm',
    columns,
    onResetForm: () => {
      setGithubRepository('')
      setCommitHash('')
      setEvmChainId('')
      setDescription('')
    },
  })

  const submittingDisabled =
    !githubRepository ||
    !commitHash ||
    !evmChainId ||
    !description ||
    checks.blocking ||
    checks.checking ||
    isSubmitting

  const handleSubmit = () => submit(values)

  return (
    <SubmitForm
      title="Submit a tag query"
      lead="Code that returns the tags of many contracts at once, for one network."
      preview={{ title: description, empty: 'What the query returns', chainId: evmChainId.trim() }}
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
        registryName="tags-queries"
        submitLabel="Submit"
      />
      }
    >
      <FieldLabel htmlFor={`${id}-repository`} help={columns[0].description}>
        GitHub repository
      </FieldLabel>
      <StyledTextInput
        id={`${id}-repository`}
        {...describeChecks(`${id}-repository-checks`, checks.results, 'Github Repository URL')}
        placeholder="e.g. https://github.com/kleros/scout-snap.git"
        inputMode="url"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={githubRepository}
        onChange={(e) => setGithubRepository(e.target.value)}
      />
      <FieldChecks id={`${id}-repository-checks`} results={checks.results} field="Github Repository URL" onApplyFix={applyFix} />
      <FieldLabel htmlFor={`${id}-commit`} help={columns[1].description}>
        Commit hash
      </FieldLabel>
      <StyledTextInput
        id={`${id}-commit`}
        {...describeChecks(`${id}-commit-checks`, checks.results, 'Commit hash')}
        placeholder="e.g. c8baafd"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={commitHash}
        onChange={(e) => setCommitHash(e.target.value)}
      />
      <FieldChecks id={`${id}-commit-checks`} results={checks.results} field="Commit hash" onApplyFix={applyFix} />
      <FieldLabel htmlFor={`${id}-chain`} help={columns[2].description}>
        Chain ID
      </FieldLabel>
      <StyledTextInput
        id={`${id}-chain`}
        {...describeChecks(`${id}-chain-checks`, checks.results, 'EVM Chain ID')}
        placeholder="e.g. 1 (for Ethereum Mainnet)"
        inputMode="numeric"
        value={evmChainId}
        onChange={(e) => setEvmChainId(e.target.value)}
      />
      <FieldChecks id={`${id}-chain-checks`} results={checks.results} field="EVM Chain ID" onApplyFix={applyFix} />
      <FieldLabel htmlFor={`${id}-description`} help={columns[3].description}>
        Description
      </FieldLabel>
      <StyledTextArea
        id={`${id}-description`}
        {...describeChecks(`${id}-description-checks`, checks.results, 'Description')}
        rows={3}
        placeholder="e.g. An item for retrieving SushiSwap v3 tags on..."
        value={description}
        {...singleLineTextAreaProps(setDescription)}
      />
      <FieldChecks id={`${id}-description-checks`} results={checks.results} field="Description" onApplyFix={applyFix} />
    </SubmitForm>
  )
}

export default AddTagsQueries
