/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import React from 'react';
import { EuiButtonIcon, EuiCopy, EuiFlexGroup, EuiFlexItem } from '@elastic/eui';
import { FlyoutTemplate } from '@kbn/flyout-template';
import type { UnifiedExecutionResult } from '../../../../../../../common/api/detection_engine/rule_monitoring';
import { ExecutionStatusIndicator } from '../../../../../rule_monitoring';
import { FormattedDate } from '../../../../../../common/components/formatted_date';
import {
  RULE_EXECUTION_TYPE_BACKFILL,
  RULE_EXECUTION_TYPE_STANDARD,
} from '../../../../../../common/translations';
import * as i18n from '../translations';
import { UNIFIED_TO_RULE_STATUS } from '../columns';
import { shortenUuid } from '../utils';
import { FlyoutBody } from './body';

const EXECUTION_DETAILS_FLYOUT_WIDTH = 600;

interface ExecutionDetailsFlyoutProps {
  item: UnifiedExecutionResult;
  onClose: () => void;
}

export const ExecutionDetailsFlyout: React.FC<ExecutionDetailsFlyoutProps> = ({
  item,
  onClose,
}) => {
  const title = i18n.FLYOUT_TITLE(shortenUuid(item.execution_uuid) ?? '—');

  return (
    <FlyoutTemplate
      onClose={onClose}
      size={EXECUTION_DETAILS_FLYOUT_WIDTH}
      session="never"
      ownFocus
      aria-label={title}
      data-test-subj="executionDetailsFlyout"
    >
      <FlyoutTemplate.Header
        title={
          <EuiFlexGroup alignItems="center" gutterSize="s" responsive={false}>
            <EuiFlexItem grow={false}>{title}</EuiFlexItem>
            {item.execution_uuid !== null && (
              <EuiFlexItem grow={false}>
                <EuiCopy
                  textToCopy={item.execution_uuid}
                  beforeMessage={i18n.FLYOUT_COPY_EXECUTION_ID}
                  tooltipProps={{ disableScreenReaderOutput: true }}
                >
                  {(copy) => (
                    <EuiButtonIcon
                      onClick={copy}
                      iconType="copy"
                      color="text"
                      aria-label={i18n.FLYOUT_COPY_EXECUTION_ID}
                    />
                  )}
                </EuiCopy>
              </EuiFlexItem>
            )}
          </EuiFlexGroup>
        }
        titleText={title}
        description={<FormattedDate value={item.execution_start} fieldName="execution_start" />}
      >
        <FlyoutTemplate.Header.InfoBlock title={i18n.FLYOUT_HEADER_STATUS}>
          <span data-test-subj="executionDetailsFlyoutHeaderStatus">
            <ExecutionStatusIndicator
              status={UNIFIED_TO_RULE_STATUS[item.outcome.status]}
              showTooltip={false}
            />
          </span>
        </FlyoutTemplate.Header.InfoBlock>
        <FlyoutTemplate.Header.InfoBlock title={i18n.FLYOUT_HEADER_RUN_TYPE}>
          <span data-test-subj="executionDetailsFlyoutHeaderRunType">
            {item.backfill ? RULE_EXECUTION_TYPE_BACKFILL : RULE_EXECUTION_TYPE_STANDARD}
          </span>
        </FlyoutTemplate.Header.InfoBlock>
      </FlyoutTemplate.Header>
      <FlyoutTemplate.Body>
        <FlyoutBody item={item} />
      </FlyoutTemplate.Body>
    </FlyoutTemplate>
  );
};
