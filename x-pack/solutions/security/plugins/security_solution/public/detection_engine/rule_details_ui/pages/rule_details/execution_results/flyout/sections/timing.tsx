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

interface TimingSectionProps {
  gapSeconds: number | null;
  scheduleDelayMs: number | null;
  executionDurationMs: number | null;
}

export const TimingSection: React.FC<TimingSectionProps> = ({
  gapSeconds,
  scheduleDelayMs,
  executionDurationMs,
}) => (
  <ExecutionSection
    title={i18n.FLYOUT_ACCORDION_TIMING}
    tooltip={
      <Tooltip
        items={[
          { title: i18n.FLYOUT_GAP_DURATION, description: i18n.FLYOUT_TOOLTIP_GAP_DURATION },
          {
            title: i18n.FLYOUT_SCHEDULING_DELAY,
            description: i18n.FLYOUT_TOOLTIP_SCHEDULING_DELAY,
          },
          {
            title: i18n.DURATION,
            description: i18n.FLYOUT_TOOLTIP_EXECUTION_DURATION,
          },
        ]}
      />
    }
  >
    <EuiFlexGroup wrap>
      <EuiFlexItem>
        <FieldLabel label={i18n.FLYOUT_GAP_DURATION} />
        <EuiSpacer size="xs" />
        <EuiText size="s" data-test-subj="executionDetailsFlyoutGapDuration">
          {gapSeconds !== null && gapSeconds > 0 ? humanizeDuration(gapSeconds * 1000) : '—'}
        </EuiText>
      </EuiFlexItem>
      <SectionSeparator />
      <EuiFlexItem>
        <FieldLabel label={i18n.FLYOUT_SCHEDULING_DELAY} />
        <EuiSpacer size="xs" />
        <EuiText size="s" data-test-subj="executionDetailsFlyoutSchedulingDelay">
          {scheduleDelayMs !== null ? humanizeDuration(scheduleDelayMs) : '—'}
        </EuiText>
      </EuiFlexItem>
      <SectionSeparator />
      <EuiFlexItem>
        <FieldLabel label={i18n.DURATION} />
        <EuiSpacer size="xs" />
        <EuiText size="s" data-test-subj="executionDetailsFlyoutExecutionDuration">
          {executionDurationMs !== null ? humanizeDuration(executionDurationMs) : '—'}
        </EuiText>
      </EuiFlexItem>
    </EuiFlexGroup>
  </ExecutionSection>
);
