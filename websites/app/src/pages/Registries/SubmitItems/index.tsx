import React from 'react'
import styled, { css } from 'styled-components'
import Tooltip from 'components/Tooltip'
import InfoIcon from 'svgs/icons/info.svg'

// Shared styled primitives used by the four submission forms (AddToken,
// AddSingleTags, AddTagsQueries, AddCDN) rendered inside SubmitPage.

/** Two short fields side by side. */
export const FieldPair = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 16px;

  > div {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }
`

export const StyledWholeField = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`

const LabelRow = styled.div`
  display: flex;
  align-items: center;
  gap: 2px;
  min-height: 24px;
  margin-top: 14px;
`

const LabelText = styled.label`
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.primaryText};
`

/** The help icon after a label: a 24px target that shows the field's rules on hover, focus and tap. */
const HelpTrigger = styled(Tooltip)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  color: ${({ theme }) => theme.secondaryText};

  svg {
    width: 16px;
    height: 16px;

    path {
      fill: currentColor;
      fill-opacity: 1;
    }
  }

  &:hover {
    color: ${({ theme }) => theme.primaryText};
  }
`

const HelpIcon = styled.span`
  display: inline-flex;
`

interface FieldLabelProps {
  children: string
  /** Id of the input this label names. Omit when the control is named another way. */
  htmlFor?: string
  id?: string
  /** The field's rules, shown from an info icon next to the label. */
  help?: string
}

/**
 * A field's visible label, tied to its input, with an optional info icon that shows the field's
 * rules. The icon sits outside the <label> so that tapping it shows the help instead of moving
 * focus into the input.
 */
export const FieldLabel: React.FC<FieldLabelProps> = ({
  children,
  htmlFor,
  id,
  help,
}) => (
  <LabelRow>
    <LabelText htmlFor={htmlFor} id={id}>
      {children}
    </LabelText>
    {help ? (
      <HelpTrigger data-tooltip={help}>
        <HelpIcon aria-hidden="true">
          <InfoIcon />
        </HelpIcon>
        <span className="visually-hidden">About {children}</span>
      </HelpTrigger>
    ) : null}
  </LabelRow>
)

// No local `outline: none`: the app-wide :focus-visible ring shows which field has focus.
export const textFieldStyles = css`
  width: 100%;
  min-height: 48px;
  padding: 11px 14px;
  border: 1px solid ${({ theme }) => theme.borderSubtle};
  border-radius: 12px;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 24px;
  transition: border-color 0.18s var(--ease);

  &:hover {
    border-color: ${({ theme }) => theme.borderHover};
  }

  &::placeholder {
    color: var(--faint);
    opacity: 1;
  }
`

export const StyledTextInput = styled.input`
  ${textFieldStyles}
`

/** For long single-line values: wraps the text so all of it stays readable while it is written. */
export const StyledTextArea = styled.textarea`
  ${textFieldStyles}
  resize: vertical;
  min-height: 72px;
`

/**
 * Line breaks are not part of these values (an <input> never had them): typing Enter does
 * nothing and pasted line breaks become spaces.
 */
export const singleLineTextAreaProps = (setValue: (value: string) => void) => ({
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) =>
    setValue(e.target.value.replace(/\r?\n|\r/g, ' ')),
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') e.preventDefault()
  },
})

/** Attributes that tie an input to its error message, for assistive technology. */
export const describeIssue = (errorId: string, hasIssue: boolean) =>
  hasIssue
    ? { 'aria-invalid': true as const, 'aria-describedby': errorId }
    : {}

export const ErrorMessage = styled.div.attrs({ role: 'alert' })`
  color: ${({ theme }) => theme.error};
  font-size: 13.5px;
  line-height: 20px;
`
