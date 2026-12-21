/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import { fireEvent, render, screen, within } from '@testing-library/react';
import React from 'react';
import { Provider } from 'react-redux-v7';
import { parseDocument } from 'yaml';
import { I18nProvider } from '@kbn/i18n-react';
import { emptyWorkflowContextRegistry } from './empty_workflow_context_registry.mock';
import { StepConfigPanel } from './step_config_panel';
import { createMockStore } from '../../../entities/workflows/store/__mocks__/store.mock';
import { mockCodeEditorState } from '../test_utils/mock_code_editor';

jest.mock('@kbn/code-editor', () =>
  jest.requireActual('../test_utils/mock_code_editor').createCodeEditorModuleMock()
);
jest.mock('@kbn/monaco', () => ({
  XJSON_LANG_ID: 'xjson',
  YAML_LANG_ID: 'yaml',
  ESQL_LANG_ID: 'esql',
}));
// The form itself is covered where it lives; here it shows what the panel hands it.
jest.mock('@kbn/workflows-ui', () => ({
  ...jest.requireActual('../test_utils/mock_workflows_ui').createWorkflowsUiModuleMock(),
  WorkflowForm: ({ schema, ui }: { schema: unknown; ui: unknown }) =>
    jest
      .requireActual('react')
      .createElement(
        'pre',
        { 'data-test-subj': 'workflowFormPreviewStub' },
        JSON.stringify({ schema, ui })
      ),
}));
jest.mock('../../../shared/ui/step_icons/step_icon', () => ({
  StepIcon: () => null,
}));
jest.mock('../model/use_step_output_samples', () => ({
  useStepOutputSamples: () => ({ byStep: {}, isFullRunInProgress: false }),
}));

const FRAGMENT = [
  'name: ask',
  'type: waitForInput',
  'with:',
  '  message: "Add context for {{ steps.a.output.host }}"',
  '  schema:',
  '    type: object',
  '    properties:',
  '      note:',
  '        type: string',
  '        title: Note',
  '      urgent:',
  '        type: boolean',
  '    required:',
  '      - note',
  '  ui:',
  '    note:',
  '      ui:widget: textarea',
  '      ui:help: Be brief',
  '    ui:submitButtonOptions:',
  '      submitText: Send',
  '',
].join('\n');

const renderPanel = (initialFragment = FRAGMENT, readOnly = false) => {
  const onFragmentChange = jest.fn();
  render(
    <Provider store={createMockStore()}>
      <I18nProvider>
        <StepConfigPanel
          registry={emptyWorkflowContextRegistry}
          mode="edit"
          stepType="waitForInput"
          initialFragment={initialFragment}
          connectors={[]}
          onClose={jest.fn()}
          onRevert={jest.fn()}
          onFragmentChange={onFragmentChange}
          readOnly={readOnly}
        />
      </I18nProvider>
    </Provider>
  );
  return {
    written: (): Record<string, unknown> =>
      parseDocument(onFragmentChange.mock.calls.at(-1)?.[0] ?? '').toJS(),
  };
};

const openEditor = () =>
  fireEvent.click(screen.getByTestId('workflowStepConfigField-with.schema-edit'));

const openPreview = () => fireEvent.click(screen.getByTestId('workflowStepConfigPanelPreview'));

describe('StepConfigPanel form editor (waitForInput)', () => {
  it('shows the questions in the panel, and keeps the layout hints out of the fields', () => {
    renderPanel();

    expect(screen.getByTestId('workflowFormQuestionsInline')).toBeInTheDocument();
    expect(screen.getAllByTestId(/^workflowFormQuestion-label-/)).toHaveLength(2);
    expect(
      screen.queryByTestId('workflowStepConfigField-with.schema-edit')
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId('workflowStepConfigField-with.ui')).not.toBeInTheDocument();
  });

  it('titles each question with its label only, without answer-type or Required badges', () => {
    renderPanel();

    expect(screen.queryAllByTestId(/^workflowFormQuestion-answerBadge-/)).toHaveLength(0);
    const questions = screen.getByTestId('workflowStepConfigQuestions');
    expect(within(questions).queryByText('Required', { selector: '.euiBadge *' })).toBeNull();
  });

  it('puts the questions in Inputs, after Add optional input, under a Questions title', () => {
    renderPanel();

    const inputs = screen.getByTestId('workflowStepConfigPanelAccordion-inputs');
    const questions = within(inputs).getByTestId('workflowStepConfigQuestions');
    expect(within(questions).getByRole('heading', { name: 'Questions' })).toBeInTheDocument();
    expect(within(questions).getByTestId('workflowFormQuestionsInline')).toBeInTheDocument();
    expect(
      screen.queryByTestId('workflowStepConfigPanelAccordion-questions')
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId('workflowStepConfigQuestionsCount')).not.toBeInTheDocument();

    const addOptional = within(inputs).queryByTestId('workflowStepConfigAddOptionalField');
    if (addOptional) {
      expect(addOptional).toHaveTextContent('Add optional input');
      expect(
        addOptional.compareDocumentPosition(questions) === Node.DOCUMENT_POSITION_FOLLOWING
      ).toBe(true);
    }
  });

  it('ends the questions with Add question, and says by the description that edits go to the YAML', () => {
    renderPanel();

    expect(screen.getByTestId('workflowFormQuestion-add')).toHaveTextContent('Add question');
    expect(screen.getByTestId('workflowFormEditorYamlNote')).toBeInTheDocument();
    expect(screen.queryByTestId('workflowFormEditorEditAsYaml')).not.toBeInTheDocument();
  });

  it('writes both the schema and the ui when a question is added, and keeps the hints it does not own', () => {
    const { written } = renderPanel();

    fireEvent.click(screen.getByTestId('workflowFormQuestion-add'));

    const { with: step } = written() as { with: { schema: any; ui: any } };
    expect(Object.keys(step.schema.properties)).toEqual(['note', 'urgent', 'question_1']);
    expect(step.schema.required).toEqual(['note']);
    expect(step.ui).toEqual({
      note: { 'ui:widget': 'textarea', 'ui:help': 'Be brief' },
      'ui:submitButtonOptions': { submitText: 'Send' },
    });
  });

  it('removes the schema and the ui when the last question goes', () => {
    const { written } = renderPanel(
      'name: ask\ntype: waitForInput\nwith:\n  schema:\n    type: object\n    properties:\n      a:\n        type: string\n'
    );

    fireEvent.click(screen.getByTestId(/^workflowFormQuestion-remove-/));

    expect((written().with as Record<string, unknown>)?.schema).toBeUndefined();
  });

  describe('the preview', () => {
    it('shows the message and the form as it will be drawn, beside the step, and closes on its own', () => {
      renderPanel();
      openPreview();

      expect(screen.getByTestId('workflowFormPreviewSubFlyout')).toBeInTheDocument();
      expect(screen.getByTestId('workflowFormEditorMessage')).toHaveTextContent(
        'Add context for host'
      );
      expect(screen.getByTestId('workflowFormEditorMessageReference')).toHaveTextContent('host');
      expect(screen.getByTestId('workflowFormEditorMessageHint')).toBeInTheDocument();
      expect(screen.queryByTestId('workflowFormEditorEditMessage')).not.toBeInTheDocument();
      expect(screen.getByTestId('workflowFormEditorPreviewOnly')).toHaveTextContent(
        'Nothing is sent from here'
      );
      const preview = JSON.parse(screen.getByTestId('workflowFormPreviewStub').textContent ?? '');
      expect(Object.keys(preview.schema.properties)).toEqual(['note', 'urgent']);
      expect(preview.ui.note).toEqual({ 'ui:widget': 'textarea', 'ui:help': 'Be brief' });

      expect(
        within(screen.getByTestId('workflowFormPreviewSubFlyout')).getByRole('heading', {
          name: 'Preview',
        })
      ).toBeInTheDocument();
      expect(screen.getByTestId('workflowStepConfigPanel')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('workflowFormPreviewClose'));
      expect(screen.queryByTestId('workflowFormPreviewSubFlyout')).not.toBeInTheDocument();
      expect(screen.getByTestId('workflowStepConfigPanel')).toBeInTheDocument();
    });

    it('shows a question added in the panel', () => {
      renderPanel();
      fireEvent.click(screen.getByTestId('workflowFormQuestion-add'));
      openPreview();

      const preview = JSON.parse(screen.getByTestId('workflowFormPreviewStub').textContent ?? '');
      expect(Object.keys(preview.schema.properties)).toEqual(['note', 'urgent', 'question_1']);
    });

    it('notes the simpler form of Slack and email links only when a channel is set', () => {
      renderPanel(
        `${FRAGMENT}  channels:\n    email:\n      connector-id: mail\n      to:\n        - a@example.com\n`
      );
      openPreview();

      expect(screen.getByTestId('workflowFormEditorPreviewNote')).toHaveTextContent(
        'Slack and email links show a simpler form for now.'
      );
    });

    it('has no such note without a channel', () => {
      renderPanel();
      openPreview();

      expect(screen.queryByTestId('workflowFormEditorPreviewNote')).not.toBeInTheDocument();
    });
  });

  it('opens a schema the form editor cannot take as JSON', () => {
    renderPanel(
      'name: ask\ntype: waitForInput\nwith:\n  schema:\n    type: object\n    properties:\n      a:\n        type: string\n        minLength: 2\n'
    );

    expect(screen.getByTestId('workflowStepConfigField-with.schema-edit')).toHaveTextContent(
      'Edit as JSON'
    );
    openEditor();

    expect(screen.getByTestId('workflowFieldEditorSubFlyout')).toBeInTheDocument();
    expect(screen.queryByTestId('workflowFormEditorSubFlyout')).not.toBeInTheDocument();
  });

  describe('when the workflow cannot be edited', () => {
    it('shows the questions to look at, without a way to change them', () => {
      renderPanel(FRAGMENT, true);

      expect(screen.getByTestId('workflowFormQuestionsInline')).toBeInTheDocument();
      expect(screen.queryByTestId('workflowFormQuestion-add')).not.toBeInTheDocument();
      expect(screen.queryByTestId('workflowFormEditorYamlNote')).not.toBeInTheDocument();
      openPreview();
      expect(screen.getByTestId('workflowFormPreviewSubFlyout')).toBeInTheDocument();
    });

    it('opens a schema the form editor cannot take as JSON that cannot be typed in', () => {
      mockCodeEditorState.mountedOptions.length = 0;
      renderPanel(
        'name: ask\ntype: waitForInput\nwith:\n  schema:\n    type: object\n    properties:\n      a:\n        type: string\n        minLength: 2\n',
        true
      );

      expect(screen.getByTestId('workflowStepConfigField-with.schema-edit')).toHaveTextContent(
        'View as JSON'
      );
      openEditor();

      expect(screen.getByTestId('workflowFieldEditorSubFlyout')).toBeInTheDocument();
      expect(screen.queryByTestId('workflowDataReferenceCatalogTree')).not.toBeInTheDocument();
      expect(mockCodeEditorState.mountedOptions.at(-1)).toMatchObject({ readOnly: true });
    });
  });

  describe('the message of a step', () => {
    it('goes back to the step form from a message opened there', () => {
      renderPanel();
      const messageRow = screen
        .getByTestId('workflowStepConfigField-with.message')
        .closest('.workflowStepConfigFieldRow') as HTMLElement;
      fireEvent.click(within(messageRow).getByTestId('workflowStepConfigDataReferenceExpand'));

      expect(screen.getByTestId('workflowFieldEditorSubFlyoutBack')).toHaveTextContent('Back');
      fireEvent.click(screen.getByTestId('workflowFieldEditorSubFlyoutBack'));

      expect(screen.queryByTestId('workflowFieldEditorSubFlyout')).not.toBeInTheDocument();
      expect(screen.queryByTestId('workflowFormEditorSubFlyout')).not.toBeInTheDocument();
    });
  });
});
