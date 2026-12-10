/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import type { FC } from 'react';
import React, { memo, useCallback, useMemo } from 'react';
import { EuiFlexGroup, EuiFlexItem, EuiLink, EuiText } from '@elastic/eui';
import { FlyoutTemplate } from '@kbn/flyout-template';
import { DELETED_RULE } from '../../../detection_engine/rule_details_ui/pages/rule_details/translations';
import { CreatedBy, UpdatedBy } from '../../../detections/components/rules/rule_info';
import { useRuleAuthorDisplayNames } from '../../../detection_engine/rule_management/logic/use_rule_author_display_names';
import { useAgentBuilderAttachment } from '../../../agent_builder/hooks/use_agent_builder_attachment';
import { useAgentBuilderAvailability } from '../../../agent_builder/hooks/use_agent_builder_availability';
import { useReportAddToChat } from '../../../agent_builder/hooks/use_report_add_to_chat';
import {
  SECURITY_RULE_ATTACHMENT_ID,
  SecurityAgentBuilderAttachments,
} from '../../../../common/constants';
import { RULE_EXPLORATION_ATTACHMENT_PROMPT } from '../../../agent_builder/components/prompts';
import { stripServerFields } from '../../../detection_engine/common/ai_rule_creation_handler';
import { useKibana } from '../../../common/lib/kibana';
import { useRuleDetails } from './hooks/use_rule_details';
import { useRuleDetailsLink } from './hooks/use_rule_details_link';
import { Content } from './content';
import { MenuBarSettings } from './menu_bar_settings';
import { FlyoutLoading } from '../../shared/components/flyout_loading';
import { FlyoutError } from '../../shared/components/flyout_error';
import { RuleNotFound } from './rule_not_found';
import { RULE_TITLE } from '../../shared/constants/flyout_titles';
import {
  RULE_DETAILS_CREATED_BY_TEST_ID,
  RULE_DETAILS_LOADING_TEST_ID,
  RULE_DETAILS_SUPPRESSED_TEST_ID,
  RULE_DETAILS_TITLE_LINK_TEST_ID,
  RULE_DETAILS_TITLE_TEST_ID,
  RULE_DETAILS_UPDATED_BY_TEST_ID,
} from './test_ids';

const urlParamOverride = { timeline: { isOpen: false } };

export interface RuleDetailsTemplateProps {
  ruleId?: string;
  onClose: () => void;
}

/**
 * Rule details as the Flyout Template accordion-sections story: header, accordion body,
 * and the action in the template footer. `openFlyoutTemplate` owns the shell.
 */
export const RuleDetailsTemplate: FC<RuleDetailsTemplateProps> = memo(({ ruleId, onClose }) => {
  const { services } = useKibana();
  const { rule, loading, isExistingRule } = useRuleDetails({ ruleId });
  const href = useRuleDetailsLink({ ruleId: rule?.id ?? null }, urlParamOverride);
  const { createdBy, updatedBy } = useRuleAuthorDisplayNames({
    createdBy: rule?.created_by,
    createdByProfileUid: rule?.created_by_profile_uid,
    updatedBy: rule?.updated_by,
    updatedByProfileUid: rule?.updated_by_profile_uid,
  });
  const { isAgentChatExperienceEnabled } = useAgentBuilderAvailability();
  const reportAddToChatClick = useReportAddToChat();

  const ruleAttachment = useMemo(() => {
    const formattedRule = rule ? stripServerFields(rule) : undefined;
    const attachmentLabel = formattedRule?.name;
    return {
      attachmentId: SECURITY_RULE_ATTACHMENT_ID,
      attachmentType: SecurityAgentBuilderAttachments.rule,
      attachmentData: {
        text: JSON.stringify(formattedRule),
        attachmentLabel,
      },
      ...(rule?.id ? { origin: rule.id } : {}),
      attachmentDescription: attachmentLabel,
      attachmentPrompt: RULE_EXPLORATION_ATTACHMENT_PROMPT,
    };
  }, [rule]);
  const { openAgentBuilderFlyout } = useAgentBuilderAttachment(ruleAttachment);

  const onAddToChat = useCallback(() => {
    reportAddToChatClick({ pathway: 'alerts_table_rule_flyout', attachments: ['rule'] });
    services.aiRuleCreation.releaseBind();
    openAgentBuilderFlyout();
  }, [reportAddToChatClick, services.aiRuleCreation, openAgentBuilderFlyout]);

  if (loading || !rule) {
    return (
      <FlyoutTemplate onClose={onClose}>
        <FlyoutTemplate.Header title={RULE_TITLE} isLoading={loading} />
        <FlyoutTemplate.Body>
          {loading ? (
            <FlyoutLoading data-test-subj={RULE_DETAILS_LOADING_TEST_ID} />
          ) : isExistingRule ? (
            <FlyoutError />
          ) : (
            <RuleNotFound />
          )}
        </FlyoutTemplate.Body>
      </FlyoutTemplate>
    );
  }

  const title = href ? (
    <EuiLink
      href={href}
      target="_blank"
      external={false}
      data-test-subj={RULE_DETAILS_TITLE_LINK_TEST_ID}
    >
      <span data-test-subj={RULE_DETAILS_TITLE_TEST_ID}>{rule.name}</span>
    </EuiLink>
  ) : (
    <span data-test-subj={RULE_DETAILS_TITLE_TEST_ID}>{rule.name}</span>
  );

  return (
    <FlyoutTemplate onClose={onClose}>
      <FlyoutTemplate.Header
        title={title}
        titleText={rule.name}
        titleIcon="warning"
        description={
          <EuiFlexGroup gutterSize="xs" direction="column">
            <EuiFlexItem data-test-subj={RULE_DETAILS_CREATED_BY_TEST_ID}>
              <EuiText size="xs">
                <CreatedBy createdBy={createdBy} createdAt={rule.created_at} />
              </EuiText>
            </EuiFlexItem>
            <EuiFlexItem data-test-subj={RULE_DETAILS_UPDATED_BY_TEST_ID}>
              <EuiText size="xs">
                <UpdatedBy updatedBy={updatedBy} updatedAt={rule.updated_at} />
              </EuiText>
            </EuiFlexItem>
          </EuiFlexGroup>
        }
      >
        {!isExistingRule && (
          <FlyoutTemplate.Header.Badge data-test-subj={RULE_DETAILS_SUPPRESSED_TEST_ID}>
            {DELETED_RULE}
          </FlyoutTemplate.Header.Badge>
        )}
      </FlyoutTemplate.Header>
      <FlyoutTemplate.Body>
        <MenuBarSettings />
        <Content rule={rule} />
      </FlyoutTemplate.Body>
      {isAgentChatExperienceEnabled && (
        <FlyoutTemplate.Footer>
          <FlyoutTemplate.Footer.SecondaryAction
            variant="ai"
            iconType="addToChat"
            onClick={onAddToChat}
          />
        </FlyoutTemplate.Footer>
      )}
    </FlyoutTemplate>
  );
});

RuleDetailsTemplate.displayName = 'RuleDetailsTemplate';
