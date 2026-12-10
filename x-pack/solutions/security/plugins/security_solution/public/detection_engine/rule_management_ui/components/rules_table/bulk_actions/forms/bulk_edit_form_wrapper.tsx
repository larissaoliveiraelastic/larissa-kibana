/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import type { FC } from 'react';
import React from 'react';
import { EuiSpacer } from '@elastic/eui';
import type { EuiFlyoutSize } from '@elastic/eui';
import { FlyoutTemplate } from '@kbn/flyout-template';

import type { FormHook } from '../../../../../../shared_imports';
import { Form } from '../../../../../../shared_imports';

import * as i18n from '../../../../../common/translations';

interface BulkEditFormWrapperProps {
  form: FormHook;
  title: string;
  banner?: React.ReactNode;
  children: React.ReactNode;
  onClose: () => void;
  onSubmit: () => void;
  flyoutSize?: EuiFlyoutSize;
}

const BulkEditFormWrapperComponent: FC<BulkEditFormWrapperProps> = ({
  form,
  title,
  banner,
  children,
  onClose,
  onSubmit,
  flyoutSize = 's',
}) => {
  const { isValid } = form;
  return (
    <FlyoutTemplate
      ownFocus
      onClose={onClose}
      aria-label={title}
      size={flyoutSize}
      session="never"
    >
      <FlyoutTemplate.Header title={title} data-test-subj="rulesBulkEditFormTitle" />
      <FlyoutTemplate.Body>
        {banner}
        {banner != null && <EuiSpacer size="m" />}
        <Form form={form}>{children}</Form>
      </FlyoutTemplate.Body>
      <FlyoutTemplate.Footer>
        <FlyoutTemplate.Footer.SecondaryAction
          label={i18n.BULK_EDIT_FLYOUT_FORM_CANCEL}
          onClick={onClose}
          data-test-subj="rulesBulkEditFormCancelBtn"
        />
        <FlyoutTemplate.Footer.PrimaryAction
          label={i18n.BULK_EDIT_FLYOUT_FORM_SAVE}
          onClick={onSubmit}
          isDisabled={isValid === false}
          data-test-subj="rulesBulkEditFormSaveBtn"
        />
      </FlyoutTemplate.Footer>
    </FlyoutTemplate>
  );
};

export const BulkEditFormWrapper = React.memo(BulkEditFormWrapperComponent);

BulkEditFormWrapper.displayName = 'BulkEditFormWrapper';
