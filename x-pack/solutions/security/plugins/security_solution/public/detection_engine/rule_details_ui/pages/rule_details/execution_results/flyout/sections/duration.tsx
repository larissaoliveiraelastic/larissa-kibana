/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import React from 'react';
import { EuiFlexGroup, EuiFlexItem, EuiSpacer, EuiText } from '@elastic/eui';
import { humanizeDuration } from '../../utils';
import * as i18n from '../../translations';
import { ExecutionSection, FieldLabel, SectionSeparator, Tooltip } from '../shared';

interface DurationBreakdownSectionProps {
  totalSearchDurationMs: number | null;
  totalIndexingDurationMs: number | null;
}

export const DurationBreakdownSection: React.FC<DurationBreakdownSectionProps> = ({
  totalSearchDurationMs,
  totalIndexingDurationMs,
}) => (
  <ExecutionSection
    title={i18n.FLYOUT_ACCORDION_DURATION_BREAKDOWN}
    tooltip={
      <Tooltip
        items={[
          {
            title: i18n.FLYOUT_SEARCH_DURATION,
            description: i18n.FLYOUT_TOOLTIP_SEARCH_DURATION,
          },
          {
            title: i18n.FLYOUT_INDEX_DURATION,
            description: i18n.FLYOUT_TOOLTIP_INDEXING_TOTAL,
          },
        ]}
      />
    }
  >
    <EuiFlexGroup>
      <EuiFlexItem>
        <FieldLabel label={i18n.FLYOUT_SEARCH_DURATION} />
        <EuiSpacer size="xs" />
        <EuiText size="s" data-test-subj="executionDetailsFlyoutSearchDuration">
          {totalSearchDurationMs !== null ? humanizeDuration(totalSearchDurationMs) : '—'}
        </EuiText>
      </EuiFlexItem>
      <SectionSeparator />
      <EuiFlexItem>
        <FieldLabel label={i18n.FLYOUT_INDEX_DURATION} />
        <EuiSpacer size="xs" />
        <EuiText size="s" data-test-subj="executionDetailsFlyoutIndexDuration">
          {totalIndexingDurationMs !== null ? humanizeDuration(totalIndexingDurationMs) : '—'}
        </EuiText>
      </EuiFlexItem>
    </EuiFlexGroup>
  </ExecutionSection>
);
