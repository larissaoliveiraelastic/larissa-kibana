/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import React, { useState, useMemo, useCallback } from 'react';
import { FlyoutAccordion } from '@kbn/flyout-sections';
import type { EuiDescriptionListProps } from '@elastic/eui';
import type { RuleResponse } from '../../../../../common/api/detection_engine/model/rule_schema';
import { RuleAboutSection, Description } from './rule_about_section';
import { RuleDefinitionSection } from './rule_definition_section';
import { RuleScheduleSection } from './rule_schedule_section';
import { RuleSetupGuideSection } from './rule_setup_guide_section';
import { DEFAULT_DESCRIPTION_LIST_COLUMN_WIDTHS } from './constants';

import * as i18n from './translations';

const defaultOverviewOpenSections = {
  about: true,
  definition: true,
  schedule: true,
  setup: true,
} as const;

type OverviewTabSectionName = keyof typeof defaultOverviewOpenSections;

export const useOverviewTabSections = () => {
  const [expandedOverviewSections, setOpenOverviewSections] = useState(defaultOverviewOpenSections);

  const toggleSection = useCallback((sectionName: OverviewTabSectionName) => {
    setOpenOverviewSections((prevOpenSections) => ({
      ...prevOpenSections,
      [sectionName]: !prevOpenSections[sectionName],
    }));
  }, []);

  const toggleOverviewSection = useMemo(
    () => ({
      about: () => toggleSection('about'),
      definition: () => toggleSection('definition'),
      schedule: () => toggleSection('schedule'),
      setup: () => toggleSection('setup'),
    }),
    [toggleSection]
  );

  return { expandedOverviewSections, toggleOverviewSection };
};

interface ExpandableSectionProps {
  title: string;
  isOpen: boolean;
  children: React.ReactNode;
}

const ExpandableSection = ({ title, isOpen, children }: ExpandableSectionProps) => (
  <FlyoutAccordion title={title} initialIsOpen={isOpen}>
    {children}
  </FlyoutAccordion>
);

interface RuleOverviewTabProps {
  rule: Partial<RuleResponse>;
  columnWidths?: EuiDescriptionListProps['columnWidths'];
  expandedOverviewSections: Record<keyof typeof defaultOverviewOpenSections, boolean>;
  toggleOverviewSection: Record<keyof typeof defaultOverviewOpenSections, () => void>;
}

export const RuleOverviewTab = ({
  rule,
  columnWidths = DEFAULT_DESCRIPTION_LIST_COLUMN_WIDTHS,
  expandedOverviewSections,
}: RuleOverviewTabProps) => {
  return (
    <>
      <ExpandableSection title={i18n.ABOUT_SECTION_LABEL} isOpen={expandedOverviewSections.about}>
        {rule.description && <Description description={rule.description} />}
        <RuleAboutSection rule={rule} columnWidths={columnWidths} hideDescription hideName />
      </ExpandableSection>
      <ExpandableSection
        title={i18n.DEFINITION_SECTION_LABEL}
        isOpen={expandedOverviewSections.definition}
      >
        <RuleDefinitionSection rule={rule} columnWidths={columnWidths} />
      </ExpandableSection>
      <ExpandableSection
        title={i18n.SCHEDULE_SECTION_LABEL}
        isOpen={expandedOverviewSections.schedule}
      >
        <RuleScheduleSection rule={rule} columnWidths={columnWidths} />
      </ExpandableSection>
      {rule.setup && (
        <ExpandableSection
          title={i18n.SETUP_GUIDE_SECTION_LABEL}
          isOpen={expandedOverviewSections.setup}
        >
          <RuleSetupGuideSection setup={rule.setup} />
        </ExpandableSection>
      )}
    </>
  );
};
