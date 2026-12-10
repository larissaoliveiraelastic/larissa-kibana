/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import React from 'react';
import { css } from '@emotion/react';
import { EuiFlexGroup, EuiFlexItem, EuiText, useEuiTheme } from '@elastic/eui';
import { FlyoutAccordion } from '@kbn/flyout-sections';

const tooltipListCss = css`
  list-style: disc;
  padding-left: 16px;
  margin: 0;

  li + li {
    margin-top: 4px;
  }
`;

interface TooltipItem {
  title: string;
  description: string;
}

export const Tooltip: React.FC<{ items: TooltipItem[] }> = ({ items }) => (
  <ul css={tooltipListCss}>
    {items.map(({ title, description }) => (
      <li key={title}>
        <strong>
          {title}
          {':'}
        </strong>{' '}
        {description}
      </li>
    ))}
  </ul>
);

export const ExecutionSection: React.FC<{
  title: string;
  tooltip?: React.ReactNode;
  'data-test-subj'?: string;
  children: React.ReactNode;
}> = ({ title, tooltip, children, 'data-test-subj': dataTestSubj }) => (
  <FlyoutAccordion
    title={title}
    tooltip={tooltip}
    icon={tooltip ? 'question' : undefined}
    initialIsOpen
    data-test-subj={dataTestSubj}
  >
    {children}
  </FlyoutAccordion>
);

export const FieldLabel: React.FC<{ label: string }> = ({ label }) => (
  <EuiText size="s">
    <strong>{label}</strong>
  </EuiText>
);

export const SectionSeparator: React.FC = () => {
  const { euiTheme } = useEuiTheme();
  const separatorCss = css`
    border-left: ${euiTheme.border.thin};
  `;
  return <EuiFlexItem grow={false} css={separatorCss} />;
};
