/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import React, { useCallback } from 'react';
import { FlyoutTemplate } from '@kbn/flyout-template';

import { WorkflowExecutionDetails } from './workflow_execution_details';
import type { WorkflowExecutionDetailsProps } from './workflow_execution_details';
import * as i18n from './translations';

type WorkflowExecutionDetailsFlyoutProps = WorkflowExecutionDetailsProps;

const WorkflowExecutionDetailsFlyoutComponent: React.FC<WorkflowExecutionDetailsFlyoutProps> = (
  props
) => {
  const { onClose } = props;

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  return (
    <FlyoutTemplate
      aria-label={i18n.WORKFLOW_EXECUTION_DETAILS}
      data-test-subj="workflowExecutionDetailsFlyout"
      onClose={handleClose}
      session="never"
      size="m"
    >
      <FlyoutTemplate.Header title={i18n.WORKFLOW_EXECUTION_DETAILS} />
      <FlyoutTemplate.Body>
        <WorkflowExecutionDetails {...props} />
      </FlyoutTemplate.Body>
    </FlyoutTemplate>
  );
};

WorkflowExecutionDetailsFlyoutComponent.displayName = 'WorkflowExecutionDetailsFlyout';

export const WorkflowExecutionDetailsFlyout = React.memo(WorkflowExecutionDetailsFlyoutComponent);
