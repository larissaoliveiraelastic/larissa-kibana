/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import {
  EuiBadge,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFormRow,
  EuiIconTip,
  EuiPanel,
  EuiSpacer,
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import React, { useCallback, useRef, useState } from 'react';
import { i18n } from '@kbn/i18n';
import { useStepFormReadOnly } from './step_form_read_only_context';
import {
  answerTypeLabel,
  answerTypeOf,
  definitionToForm,
  type FormDefinition,
  formToDefinition,
  isFormEditable,
  type SchemaPropertyField,
  SchemaPropertyList,
} from '../../../shared/ui/schema_property_builder';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** How many questions a `schema` asks, whatever its shape; undefined when it is not a mapping of properties. */
export const countQuestions = (schema: unknown): number | undefined => {
  if (schema === undefined || schema === null) return 0;
  if (!isRecord(schema)) return undefined;
  return isRecord(schema.properties) ? Object.keys(schema.properties).length : 0;
};

export interface FormQuestionsFieldProps {
  readonly label: string;
  readonly description?: string;
  readonly schema: unknown;
  readonly ui: unknown;
  readonly onEdit: () => void;
  /** Drawn as the body of its own section: the section title stands for the label and the tag. */
  readonly inSection?: boolean;
  /** Edits the questions in place; without it the row only summarizes them. */
  readonly onChange?: (definition: FormDefinition) => void;
  readonly 'data-test-subj': string;
}

const asUi = (ui: unknown): Record<string, unknown> | undefined => (isRecord(ui) ? ui : undefined);

/** The questions, each one collapsible, with Add question at the end. */
const InlineQuestions = ({
  schema,
  ui,
  readOnly,
  onChange,
}: {
  readonly schema: unknown;
  readonly ui: unknown;
  readonly readOnly: boolean;
  readonly onChange: (definition: FormDefinition) => void;
}) => {
  const [fields, setFields] = useState<SchemaPropertyField[]>(() => {
    const initial = definitionToForm(schema, ui);
    return initial === 'unsupported' ? [] : initial;
  });
  // The step's `ui` as it was last written: what a write keeps of it (an order, the submit text).
  const uiRef = useRef(ui);
  uiRef.current = ui;

  const handleFieldsChange = useCallback(
    (next: readonly SchemaPropertyField[]) => {
      setFields([...next]);
      onChange(formToDefinition(next, asUi(uiRef.current)));
    },
    [onChange]
  );

  return (
    <div css={{ width: '100%' }} data-test-subj="workflowFormQuestionsInline">
      <SchemaPropertyList
        mode="form"
        properties={fields}
        onChange={handleFieldsChange}
        readOnly={readOnly}
        dataTestSubjPrefix="workflowFormQuestion"
        emptyTitle={i18n.translate('workflows.formEditor.emptyTitle', {
          defaultMessage: 'No questions yet',
        })}
        emptyBody={i18n.translate('workflows.formEditor.emptyBody', {
          defaultMessage:
            'Add the questions the person answers. Without any, they only see the message and a button.',
        })}
        addButtonLabel={i18n.translate('workflows.formEditor.addQuestion', {
          defaultMessage: 'Add question',
        })}
      />
    </div>
  );
};

/** The questions of a form as a row: how many there are, and a button that opens the form editor. */
export const FormQuestionsField = ({
  label,
  description,
  schema,
  ui,
  onEdit,
  inSection = false,
  onChange,
  'data-test-subj': dataTestSubj,
}: FormQuestionsFieldProps) => {
  const readOnly = useStepFormReadOnly();
  const count = countQuestions(schema);
  const editable = isFormEditable(schema, ui);
  const summary =
    count === undefined
      ? i18n.translate('workflows.formQuestionsField.notAMapping', {
          defaultMessage: 'Defined as text or a reference. Edit it as JSON.',
        })
      : count === 0
        ? i18n.translate('workflows.formQuestionsField.none', {
            defaultMessage: 'No questions yet. The person only sees the message.',
          })
        : i18n.translate('workflows.formQuestionsField.count', {
            defaultMessage: '{count, plural, one {# question} other {# questions}}',
            values: { count },
          });

  const fields = editable ? definitionToForm(schema, ui) : 'unsupported';
  const questions = fields === 'unsupported' ? [] : fields;
  const formTag = (
    <EuiBadge color="hollow">
      {i18n.translate('workflows.formQuestionsField.formTag', { defaultMessage: 'FORM' })}
    </EuiBadge>
  );

  if (editable && onChange) {
    if (inSection) {
      return (
        <div data-test-subj={dataTestSubj}>
          <EuiFlexGroup gutterSize="xs" alignItems="center" responsive={false}>
            <EuiFlexItem grow={false}>
              <EuiTitle size="xxxs">
                <h5>{label}</h5>
              </EuiTitle>
            </EuiFlexItem>
            {readOnly ? null : (
              <EuiFlexItem grow={false}>
                <EuiIconTip
                  type="info"
                  color="subdued"
                  content={i18n.translate('workflows.formEditor.yamlNote', {
                    defaultMessage: 'Changes are written to the workflow YAML as you type.',
                  })}
                  iconProps={{ 'data-test-subj': 'workflowFormEditorYamlNote' }}
                />
              </EuiFlexItem>
            )}
          </EuiFlexGroup>
          {description ? (
            <EuiText size="xs" color="subdued">
              {description}
            </EuiText>
          ) : null}
          <EuiSpacer size="s" />
          <InlineQuestions schema={schema} ui={ui} readOnly={readOnly} onChange={onChange} />
        </div>
      );
    }
    return (
      <EuiFormRow
        label={label}
        labelAppend={formTag}
        helpText={description}
        fullWidth
        data-test-subj={dataTestSubj}
      >
        <InlineQuestions schema={schema} ui={ui} readOnly={readOnly} onChange={onChange} />
      </EuiFormRow>
    );
  }

  return (
    <EuiFormRow
      label={inSection ? undefined : label}
      labelAppend={inSection ? undefined : formTag}
      helpText={description}
      fullWidth
      data-test-subj={dataTestSubj}
    >
      <EuiPanel hasBorder hasShadow={false} paddingSize="s">
        <EuiFlexGroup
          gutterSize="s"
          alignItems="center"
          justifyContent="spaceBetween"
          responsive={false}
        >
          <EuiFlexItem grow={false}>
            <EuiText size="s" data-test-subj={`${dataTestSubj}-summary`}>
              <strong>{summary}</strong>
            </EuiText>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty
              size="s"
              iconType="fullScreen"
              iconSide="right"
              onClick={onEdit}
              // A disabled step form makes native buttons inert, and looking at the questions is
              // not editing them; a link is not one of them.
              {...(readOnly
                ? {
                    href: '#',
                    onClick: (event: React.MouseEvent) => {
                      event.preventDefault();
                      onEdit();
                    },
                  }
                : {})}
              data-test-subj={`${dataTestSubj}-edit`}
            >
              {editable
                ? readOnly
                  ? i18n.translate('workflows.formQuestionsField.viewForm', {
                      defaultMessage: 'View form',
                    })
                  : i18n.translate('workflows.formQuestionsField.editForm', {
                      defaultMessage: 'Edit form',
                    })
                : readOnly
                  ? i18n.translate('workflows.formQuestionsField.viewJson', {
                      defaultMessage: 'View as JSON',
                    })
                  : i18n.translate('workflows.formQuestionsField.editJson', {
                      defaultMessage: 'Edit as JSON',
                    })}
            </EuiButtonEmpty>
          </EuiFlexItem>
        </EuiFlexGroup>
        {questions.length > 0 ? (
          <EuiFlexGroup
            gutterSize="xs"
            wrap
            responsive={false}
            data-test-subj={`${dataTestSubj}-chips`}
          >
            {questions.map((question) => (
              <EuiFlexItem grow={false} key={question.id}>
                <EuiBadge color="hollow">
                  <strong>{question.title?.trim() || question.name}</strong>
                  {` · ${answerTypeLabel(answerTypeOf(question)).toLowerCase()}`}
                  {question.required
                    ? ` · ${i18n.translate('workflows.formQuestionsField.required', {
                        defaultMessage: 'required',
                      })}`
                    : ''}
                </EuiBadge>
              </EuiFlexItem>
            ))}
          </EuiFlexGroup>
        ) : null}
        {!editable && count !== undefined ? (
          <EuiText size="xs" color="subdued" data-test-subj={`${dataTestSubj}-jsonHint`}>
            {i18n.translate('workflows.formQuestionsField.jsonHint', {
              defaultMessage:
                'It uses options the form editor does not cover, so it opens as JSON.',
            })}
          </EuiText>
        ) : null}
      </EuiPanel>
    </EuiFormRow>
  );
};
