/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import React from 'react';
import { EuiCodeBlock } from '@elastic/eui';
import * as i18n from '../../translations';
import { ExecutionSection } from '../shared';

interface MessageSectionProps {
  message: string;
}

export const MessageSection: React.FC<MessageSectionProps> = ({ message }) => (
  <ExecutionSection
    title={i18n.FLYOUT_ACCORDION_MESSAGE}
    data-test-subj="executionDetailsFlyoutMessageSection"
  >
    <EuiCodeBlock isCopyable whiteSpace="pre-wrap" paddingSize="m">
      {message}
    </EuiCodeBlock>
  </ExecutionSection>
);
