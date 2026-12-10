/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import type { FC, PropsWithChildren, ReactNode } from 'react';
import React, { useMemo, useState, useEffect } from 'react';
import { css } from '@emotion/react';
import { useEuiTheme } from '@elastic/eui';
import type { EuiFlyoutProps } from '@elastic/eui';
import { FlyoutTemplate } from '@kbn/flyout-template';
import { KibanaSectionErrorBoundary } from '@kbn/shared-ux-error-boundary';

import type { RuleResponse } from '../../../../../common/api/detection_engine/model/rule_schema';
import { RuleOverviewTab, useOverviewTabSections } from './rule_overview_tab';
import { RuleInvestigationGuideTab } from './rule_investigation_guide_tab';
import {
  DEFAULT_DESCRIPTION_LIST_COLUMN_WIDTHS,
  LARGE_DESCRIPTION_LIST_COLUMN_WIDTHS,
} from './constants';

import * as i18n from './translations';

export const TabContentPadding: FC<PropsWithChildren<unknown>> = ({ children }) => {
  const { euiTheme } = useEuiTheme();

  return (
    <div
      css={css`
        padding: 0 ${euiTheme.size.m} ${euiTheme.size.xl} ${euiTheme.size.m};
      `}
    >
      {children}
    </div>
  );
};

export interface RuleDetailsFlyoutTab {
  id: string;
  name: ReactNode;
  content: ReactNode;
}

interface RuleDetailsFlyoutProps {
  rule: RuleResponse;
  subHeader?: ReactNode;
  ruleActions?: React.ReactNode;
  size?: EuiFlyoutProps['size'];
  extraTabs?: RuleDetailsFlyoutTab[];
  dataTestSubj?: string;
  id?: string;
  closeFlyout: () => void;
  title?: string;
}

export function RuleDetailsFlyout({
  id,
  dataTestSubj,
  ...props
}: RuleDetailsFlyoutProps): JSX.Element {
  return (
    <KibanaSectionErrorBoundary sectionName={i18n.RULE_DETAILS_FLYOUT_LABEL}>
      <RuleDetailsFlyoutContent {...props} id={id} dataTestSubj={dataTestSubj} />
    </KibanaSectionErrorBoundary>
  );
}

const DEFAULT_EXTRA_TABS: RuleDetailsFlyoutTab[] = [];

type RuleDetailsFlyoutContentProps = RuleDetailsFlyoutProps;

function RuleDetailsFlyoutContent({
  id,
  dataTestSubj,
  rule,
  ruleActions,
  subHeader,
  size = 'm',
  extraTabs = DEFAULT_EXTRA_TABS,
  closeFlyout,
  title,
}: RuleDetailsFlyoutContentProps): JSX.Element {
  const { expandedOverviewSections, toggleOverviewSection } = useOverviewTabSections();
  const flyoutTitle = title ?? rule.name;

  const overviewTab: RuleDetailsFlyoutTab = useMemo(
    () => ({
      id: 'overview',
      name: i18n.OVERVIEW_TAB_LABEL,
      content: (
        <RuleOverviewTab
          rule={rule}
          columnWidths={
            size === 'l'
              ? LARGE_DESCRIPTION_LIST_COLUMN_WIDTHS
              : DEFAULT_DESCRIPTION_LIST_COLUMN_WIDTHS
          }
          expandedOverviewSections={expandedOverviewSections}
          toggleOverviewSection={toggleOverviewSection}
        />
      ),
    }),
    [rule, size, expandedOverviewSections, toggleOverviewSection]
  );

  const investigationGuideTab: RuleDetailsFlyoutTab = useMemo(
    () => ({
      id: 'investigationGuide',
      name: i18n.INVESTIGATION_GUIDE_TAB_LABEL,
      content: <RuleInvestigationGuideTab note={rule.note ?? ''} />,
    }),
    [rule.note]
  );

  const tabs = useMemo(() => {
    if (rule.note) {
      return [...extraTabs, overviewTab, investigationGuideTab];
    } else {
      return [...extraTabs, overviewTab];
    }
  }, [overviewTab, investigationGuideTab, rule.note, extraTabs]);

  const [selectedTabId, setSelectedTabId] = useState<string>(tabs[0].id);

  useEffect(() => {
    if (!tabs.find((tab) => tab.id === selectedTabId)) {
      // Switch to first tab if currently selected tab is not available for this rule
      setSelectedTabId(tabs[0].id);
    }
  }, [tabs, selectedTabId]);

  return (
    <FlyoutTemplate
      id={id}
      size={size}
      session="never"
      ownFocus
      onClose={closeFlyout}
      data-test-subj={dataTestSubj}
      aria-label={flyoutTitle}
      tabs={tabs.map(({ id: tabId, name }) => ({ id: tabId, label: name }))}
      selectedTabId={selectedTabId}
      onTabChange={setSelectedTabId}
    >
      <FlyoutTemplate.Header title={flyoutTitle} description={subHeader || undefined} />
      <FlyoutTemplate.Body>
        {tabs.map((tab) => (
          <FlyoutTemplate.Body.TabPanel key={tab.id} tabId={tab.id}>
            {tab.content}
          </FlyoutTemplate.Body.TabPanel>
        ))}
      </FlyoutTemplate.Body>
      <FlyoutTemplate.Footer>
        <FlyoutTemplate.Footer.SecondaryAction
          label={i18n.DISMISS_BUTTON_LABEL}
          onClick={closeFlyout}
        />
        {ruleActions}
      </FlyoutTemplate.Footer>
    </FlyoutTemplate>
  );
}
