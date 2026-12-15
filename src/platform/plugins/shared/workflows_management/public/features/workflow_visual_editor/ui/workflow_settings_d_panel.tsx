/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the "Elastic License
 * 2.0", the "GNU Affero General Public License v3.0 only", and the "Server Side
 * Public License v 1"; you may not use this file except in compliance with, at
 * your election, the "Elastic License 2.0", the "GNU Affero General Public
 * License v3.0 only", or the "Server Side Public License, v 1".
 */

import type { EuiComboBoxOptionOption } from '@elastic/eui';
import {
  EuiAccordion,
  EuiButton,
  EuiButtonEmpty,
  EuiButtonIcon,
  EuiComboBox,
  EuiFieldText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFormRow,
  EuiHorizontalRule,
  EuiSpacer,
  EuiTab,
  EuiTabs,
  EuiText,
  EuiTextArea,
  EuiTitle,
  EuiToolTip,
  useEuiTheme,
  useGeneratedHtmlId,
} from '@elastic/eui';
import React, { useCallback, useMemo, useState } from 'react';
import { i18n } from '@kbn/i18n';
import { FormattedMessage } from '@kbn/i18n-react';
import { useWorkflowSettingsDraft } from './use_workflow_settings_draft';
import type { WorkflowRunAsMode } from './workflow_run_as_section';
import { WorkflowRunAsSection } from './workflow_run_as_section';
import { WorkflowConstantsEditor } from '../../../pages/workflow_detail/ui/workflow_constants_editor';
import { WorkflowOutputsEditor } from '../../../pages/workflow_detail/ui/workflow_outputs_editor';

type SettingsTab = 'general' | 'constants' | 'outputs';

export type { SettingsTab as WorkflowSettingsDTab };

export interface WorkflowSettingsDPanelProps {
  readonly readOnly?: boolean;
  readonly onClose: () => void;
  /**
   * Use case B already shows name, description, and tags on the canvas card,
   * so that surface omits the General tab.
   */
  readonly includeGeneral?: boolean;
  /** Option G names the first tab Description. The fields stay name, description, and tags. */
  readonly firstTabLabel?: 'general' | 'description';
  /** When set, Run as sits under the workflow fields in the first tab. */
  readonly runAs?: {
    readonly mode: WorkflowRunAsMode;
    readonly onModeChange: (mode: WorkflowRunAsMode) => void;
    readonly ownerName?: string;
    readonly serviceAccountId?: string;
    readonly onServiceAccountChange?: (id: string) => void;
  };
  /** Option H stacks the same sections as collapse items. Option G keeps tabs. */
  readonly sectionLayout?: 'tabs' | 'collapses';
  /** Section selected when the panel opens. */
  readonly initialTab?: SettingsTab;
  /** Option A titles this panel with the workflow name. */
  readonly title?: string;
}

const TABS: Array<{ id: SettingsTab; label: string }> = [
  {
    id: 'general',
    label: i18n.translate('workflows.settingsSurface.d.tab.general', {
      defaultMessage: 'General',
    }),
  },
  {
    id: 'constants',
    label: i18n.translate('workflows.settingsSurface.d.tab.constants', {
      defaultMessage: 'Constants',
    }),
  },
  {
    id: 'outputs',
    label: i18n.translate('workflows.settingsSurface.d.tab.outputs', {
      defaultMessage: 'Outputs',
    }),
  },
];

/**
 * Option D: one canvas node opens the step config panel with the three
 * workflow-settings tabs (General, Constants, Outputs).
 */
export function WorkflowSettingsDPanel({
  readOnly = false,
  onClose,
  includeGeneral = true,
  firstTabLabel = 'general',
  sectionLayout = 'tabs',
  initialTab,
  title,
  runAs,
}: WorkflowSettingsDPanelProps) {
  const { euiTheme } = useEuiTheme();
  const titleId = useGeneratedHtmlId({ prefix: 'workflowSettingsDPanel' });
  const aboutAccordionId = useGeneratedHtmlId({ prefix: 'workflowSettingsAbout' });
  const tabs = useMemo(() => {
    const firstLabel =
      firstTabLabel === 'description'
        ? i18n.translate('workflows.settingsSurface.g.tab.description', {
            defaultMessage: 'Description',
          })
        : undefined;
    return TABS.filter((item) => (item.id === 'general' ? includeGeneral : true)).map((item) =>
      item.id === 'general' && firstLabel ? { ...item, label: firstLabel } : item
    );
  }, [firstTabLabel, includeGeneral]);
  const [tab, setTab] = useState<SettingsTab>(
    initialTab ?? (includeGeneral ? 'general' : 'constants')
  );
  const activeTab = !includeGeneral && tab === 'general' ? 'constants' : tab;
  const openedSection = initialTab ?? (includeGeneral ? 'general' : 'constants');
  const [openSections, setOpenSections] = useState<Record<SettingsTab, boolean>>({
    general: openedSection === 'general',
    constants: openedSection === 'constants',
    outputs: openedSection === 'outputs',
  });
  const toggleSection = useCallback((id: SettingsTab) => {
    setOpenSections((current) => ({ ...current, [id]: !current[id] }));
  }, []);
  const draft = useWorkflowSettingsDraft({ hydrateKey: 'd', readOnly });

  const tagOptions = useMemo(
    (): Array<EuiComboBoxOptionOption<string>> => draft.tags.map((label) => ({ label })),
    [draft.tags]
  );

  const closeLabel = i18n.translate('workflows.settingsSurface.d.close', {
    defaultMessage: 'Close',
  });

  const handleNameBlur = useCallback(() => {
    const next = draft.name.trim();
    if (!next) {
      draft.setName(typeof draft.definition?.name === 'string' ? draft.definition.name : '');
      return;
    }
    draft.applyYamlPatch({ name: next });
  }, [draft]);

  const handleDescriptionBlur = useCallback(() => {
    draft.applyYamlPatch({ description: draft.description.trim() });
  }, [draft]);

  const sectionBody = (id: SettingsTab) => {
    if (id === 'constants') {
      return (
        <WorkflowConstantsEditor
          fields={draft.constantFields}
          onChange={draft.handleConstantsChange}
          findReferencingSteps={draft.findConstRefs}
          readOnly={readOnly}
        />
      );
    }
    if (id === 'outputs') {
      return (
        <WorkflowOutputsEditor
          fields={draft.outputFields}
          onChange={draft.handleOutputsChange}
          workflowDefinition={draft.definition}
          connectors={draft.connectors}
          findReferencingSteps={draft.findOutputRefs}
          readOnly={readOnly}
        />
      );
    }
    const generalFields = (
      <>
        <EuiFormRow
          fullWidth
          compressed
          label={i18n.translate('workflows.settingsSurface.d.nameLabel', {
            defaultMessage: 'Workflow name',
          })}
        >
          <EuiFieldText
            fullWidth
            compressed
            value={draft.name}
            disabled={readOnly}
            onChange={(e) => draft.setName(e.target.value)}
            onBlur={handleNameBlur}
            data-test-subj="workflowSettingsDNameInput"
          />
        </EuiFormRow>
        <EuiSpacer size="m" />
        <EuiFormRow
          fullWidth
          compressed
          label={i18n.translate('workflows.settingsSurface.d.descriptionLabel', {
            defaultMessage: 'Description',
          })}
        >
          <EuiTextArea
            fullWidth
            compressed
            rows={6}
            value={draft.description}
            disabled={readOnly}
            onChange={(e) => draft.setDescription(e.target.value)}
            onBlur={handleDescriptionBlur}
            data-test-subj="workflowSettingsDDescriptionInput"
          />
        </EuiFormRow>
        <EuiSpacer size="m" />
        <EuiFormRow
          fullWidth
          compressed
          label={i18n.translate('workflows.settingsSurface.d.tagsLabel', {
            defaultMessage: 'Tags',
          })}
          helpText={i18n.translate('workflows.settingsSurface.d.tagsHelp', {
            defaultMessage: 'Words and phrases that help categorize this workflow.',
          })}
        >
          <EuiComboBox
            fullWidth
            compressed
            selectedOptions={tagOptions}
            onChange={(selected) => {
              const next = selected.map((o) => o.label);
              draft.setTags(next);
              draft.applyYamlPatch({ tags: next });
            }}
            onCreateOption={(searchValue) => {
              const normalized = searchValue.trim();
              if (!normalized || draft.tags.includes(normalized)) return;
              const next = [...draft.tags, normalized];
              draft.setTags(next);
              draft.applyYamlPatch({ tags: next });
            }}
            isDisabled={readOnly}
            data-test-subj="workflowSettingsDTagsInput"
          />
        </EuiFormRow>
        <EuiSpacer size="l" />
        <EuiText size="s" color="subdued" data-test-subj="workflowSettingsDInputsHint">
          <FormattedMessage
            id="workflows.settingsSurface.d.inputsOnManualHint"
            defaultMessage="Run inputs are defined on the Manual trigger on the canvas — not here."
          />
        </EuiText>
      </>
    );
    if (!runAs) return generalFields;
    return (
      <>
        <EuiAccordion
          id={aboutAccordionId}
          initialIsOpen
          paddingSize="none"
          buttonContent={
            <EuiTitle size="xxs">
              <h4>
                {i18n.translate('workflows.settingsSurface.g.aboutSection', {
                  defaultMessage: 'About',
                })}
              </h4>
            </EuiTitle>
          }
          data-test-subj="workflowSettingsAboutAccordion"
        >
          <div css={{ paddingTop: euiTheme.size.m }}>{generalFields}</div>
        </EuiAccordion>
        <EuiHorizontalRule margin="m" />
        <WorkflowRunAsSection
          mode={runAs.mode}
          onModeChange={runAs.onModeChange}
          ownerName={runAs.ownerName}
          serviceAccountId={runAs.serviceAccountId}
          onServiceAccountChange={runAs.onServiceAccountChange}
          readOnly={readOnly}
        />
      </>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      data-test-subj="workflowSettingsDPanel"
      css={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        position: 'relative',
        background: euiTheme.colors.backgroundBasePlain,
      }}
    >
      <div
        css={{
          flex: '0 0 auto',
          borderBottom: `${euiTheme.border.width.thin} solid ${euiTheme.colors.borderBaseSubdued}`,
          paddingBottom: 0,
        }}
      >
        <div
          css={{
            display: 'flex',
            alignItems: 'center',
            gap: euiTheme.size.m,
            padding: `${euiTheme.size.base} ${euiTheme.size.xl} 0 ${euiTheme.size.base}`,
          }}
        >
          <EuiTitle size="xxs">
            <h2 id={titleId} css={{ margin: 0 }}>
              {title?.trim()
                ? title.trim()
                : includeGeneral
                  ? i18n.translate('workflows.settingsSurface.d.title', {
                      defaultMessage: 'Workflow settings',
                    })
                  : i18n.translate('workflows.settingsSurface.b.constantsAndOutputsTitle', {
                      defaultMessage: 'Constants and outputs',
                    })}
            </h2>
          </EuiTitle>
        </div>
        <EuiToolTip content={closeLabel} disableScreenReaderOutput>
          <EuiButtonIcon
            iconType="cross"
            color="text"
            aria-label={closeLabel}
            onClick={onClose}
            data-test-subj="workflowSettingsDPanelClose"
            css={{
              position: 'absolute',
              top: euiTheme.size.s,
              right: euiTheme.size.s,
              zIndex: 1,
            }}
          />
        </EuiToolTip>
        {sectionLayout === 'tabs' ? (
          <EuiTabs
            size="s"
            bottomBorder={false}
            css={{ paddingInline: euiTheme.size.base, marginBlockStart: 0 }}
          >
            {tabs.map((item) => (
              <EuiTab
                key={item.id}
                isSelected={activeTab === item.id}
                onClick={() => setTab(item.id)}
                data-test-subj={`workflowSettingsDTab-${item.id}`}
              >
                {item.label}
              </EuiTab>
            ))}
          </EuiTabs>
        ) : (
          <div css={{ height: euiTheme.size.base }} />
        )}
      </div>

      <div
        css={{
          flex: '1 1 auto',
          minHeight: 0,
          overflow: 'auto',
          padding: sectionLayout === 'collapses' ? 0 : euiTheme.size.base,
        }}
      >
        {sectionLayout === 'collapses'
          ? tabs.map((item, index) => (
              <div
                key={item.id}
                css={{
                  borderTop:
                    index === 0
                      ? 'none'
                      : `${euiTheme.border.width.thin} solid ${euiTheme.colors.borderBaseSubdued}`,
                  padding: `${euiTheme.size.s} ${euiTheme.size.base}`,
                }}
              >
                <EuiAccordion
                  id={`workflowSettingsHSection-${item.id}`}
                  forceState={openSections[item.id] ? 'open' : 'closed'}
                  onToggle={() => toggleSection(item.id)}
                  arrowDisplay="left"
                  paddingSize="none"
                  buttonContent={
                    <EuiTitle size="xxs">
                      <h3>{item.label}</h3>
                    </EuiTitle>
                  }
                  data-test-subj={`workflowSettingsHSection-${item.id}`}
                >
                  <div css={{ paddingBlock: euiTheme.size.m }}>{sectionBody(item.id)}</div>
                </EuiAccordion>
              </div>
            ))
          : sectionBody(activeTab)}
      </div>

      <div
        css={{
          flex: '0 0 auto',
          borderTop: `${euiTheme.border.width.thin} solid ${euiTheme.colors.borderBaseSubdued}`,
          padding: euiTheme.size.base,
        }}
      >
        <EuiFlexGroup justifyContent="flexEnd" gutterSize="m" responsive={false}>
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={onClose} data-test-subj="workflowSettingsDPanelCancel">
              {i18n.translate('workflows.settingsSurface.d.cancel', { defaultMessage: 'Cancel' })}
            </EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton fill onClick={onClose} data-test-subj="workflowSettingsDPanelDone">
              {i18n.translate('workflows.settingsSurface.d.done', { defaultMessage: 'Done' })}
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </div>
    </div>
  );
}
