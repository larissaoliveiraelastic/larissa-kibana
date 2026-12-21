/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the "Elastic License
 * 2.0", the "GNU Affero General Public License v3.0 only", and the "Server Side
 * Public License v 1"; you may not use this file except in compliance with, at
 * your election, the "Elastic License 2.0", the "GNU Affero General Public
 * License v3.0 only", or the "Server Side Public License, v 1".
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { I18nProvider } from '@kbn/i18n-react';
import type { FormInputs } from '@kbn/workflows/spec/schema/triggers/form_trigger_schema';
import { WorkflowForm } from './lazy_workflow_form';
import type { WorkflowFormProps } from './workflow_form';

const schema = {
  properties: {
    severity: { type: 'string', title: 'Severity', enum: ['low', 'high'] },
    notes: { type: 'string', title: 'Analyst notes' },
  },
  required: ['severity'],
} as FormInputs;

const renderForm = (props: Partial<WorkflowFormProps> = {}) => {
  const onChange = jest.fn();
  const onSubmit = jest.fn();
  render(
    <I18nProvider>
      <WorkflowForm
        schema={schema}
        formData={{}}
        onChange={onChange}
        onSubmit={onSubmit}
        {...props}
      />
    </I18nProvider>
  );
  return { onChange, onSubmit };
};

describe('WorkflowForm', () => {
  it('draws one field per question, with the required mark', async () => {
    renderForm();

    expect(await screen.findByText('Severity')).toBeInTheDocument();
    expect(screen.getByText('Analyst notes')).toBeInTheDocument();
    expect(screen.getByText('Required')).toBeInTheDocument();
  });

  it('asks a yes / no question once, with Yes and No as the answers', async () => {
    const { onChange } = renderForm({
      schema: {
        properties: { approved: { type: 'boolean', title: 'Do you approve?' } },
        required: ['approved'],
      } as FormInputs,
    });

    expect(await screen.findByRole('radio', { name: 'Yes' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'No' })).toBeInTheDocument();
    expect(screen.getAllByText('Do you approve?')).toHaveLength(1);
    // Nothing is picked for the person: the answer is theirs to give.
    expect(screen.getByRole('radio', { name: 'Yes' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'No' })).not.toBeChecked();

    fireEvent.click(screen.getByRole('radio', { name: 'No' }));
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith({ approved: false }));
  });

  it('does not submit a required yes / no that has no answer', async () => {
    const { onSubmit } = renderForm({
      schema: {
        properties: { approved: { type: 'boolean', title: 'Do you approve?' } },
        required: ['approved'],
      } as FormInputs,
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(screen.getByRole('radio', { name: 'Yes' })).toBeInTheDocument());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('uses the ui hint to pick the widget', async () => {
    renderForm({ ui: { notes: { 'ui:widget': 'textarea' } } });

    expect(await screen.findByLabelText('Analyst notes')).toBeInstanceOf(HTMLTextAreaElement);
  });

  it('reports the typed value', async () => {
    const { onChange } = renderForm({ ui: { notes: { 'ui:widget': 'textarea' } } });

    fireEvent.change(await screen.findByLabelText('Analyst notes'), {
      target: { value: 'same burst as Tuesday' },
    });

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ notes: 'same burst as Tuesday' })
    );
  });

  it('does not submit while a required answer is missing, and says so under the field', async () => {
    const { onSubmit } = renderForm({ formId: 'answer-form' });
    await screen.findByText('Severity');

    fireEvent.submit(document.getElementById('answer-form') as HTMLFormElement);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(await screen.findByText('This field is required')).toBeInTheDocument();
  });

  it('submits the validated values', async () => {
    const { onSubmit } = renderForm({ formData: { severity: 'high' }, formId: 'answer-form' });
    await screen.findByText('Severity');

    fireEvent.submit(document.getElementById('answer-form') as HTMLFormElement);

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ severity: 'high' }))
    );
  });

  it('checks the answers on submit in a preview, and sends nothing', async () => {
    const { onSubmit } = renderForm({ isPreview: true });

    const submit = await screen.findByRole('button', { name: 'Submit' });
    expect(submit).toBeEnabled();
    fireEvent.click(submit);

    expect(await screen.findByText('This field is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('sends nothing from a preview, also when every answer is given', async () => {
    const { onSubmit } = renderForm({ isPreview: true, formData: { severity: 'high' } });

    fireEvent.click(await screen.findByRole('button', { name: 'Submit' }));

    await waitFor(() => expect(screen.queryByText('This field is required')).toBeNull());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows an enabled submit button by default', async () => {
    renderForm();

    expect(await screen.findByRole('button', { name: 'Submit' })).toBeEnabled();
  });

  it('hides its own submit button for a host that renders its own', async () => {
    renderForm({ hideSubmit: true });
    await screen.findByText('Severity');

    expect(screen.queryByRole('button', { name: 'Submit' })).not.toBeInTheDocument();
  });
});
