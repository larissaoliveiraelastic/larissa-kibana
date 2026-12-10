/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import type { FC } from 'react';
import React, { memo, useCallback, useMemo, useState } from 'react';
import { EuiFlexGroup, EuiSpacer, EuiText, EuiTitle } from '@elastic/eui';
import { css } from '@emotion/react';
import { i18n } from '@kbn/i18n';
import { FormattedMessage } from '@kbn/i18n-react';
import { buildDataTableRecord, type DataTableRecord, type EsHitRecord } from '@kbn/discover-utils';
import { FlyoutTemplate } from '@kbn/flyout-template';
import { FieldTypesProvider } from '../../../threat_intelligence/containers/field_types_provider';
import type { Indicator } from '../../../../common/threat_intelligence/types/indicator';
import { RawIndicatorFieldId } from '../../../../common/threat_intelligence/types/indicator';
import { getIndicatorFieldAndValue } from '../../../threat_intelligence/modules/indicators/utils/field_value';
import { unwrapValue } from '../../../threat_intelligence/modules/indicators/utils/unwrap_value';
import { IndicatorFieldLabel } from '../../../threat_intelligence/modules/indicators/components/common/field_label';
import { IndicatorFieldValue } from '../../../threat_intelligence/modules/indicators/components/common/field_value';
import { BlockListFlyout } from '../../../threat_intelligence/modules/block_list/containers/flyout';
import { canAddToBlockList } from '../../../threat_intelligence/modules/block_list/utils/can_add_to_block_list';
import { AddToBlockListContextMenu } from '../../../threat_intelligence/modules/block_list/components/add_to_block_list';
import { IndicatorAddToCaseContextMenuItem } from '../../../cases/attachments/indicator/components/add_to_case_context_menu_item';
import { InvestigateInTimelineContextMenu } from '../../../threat_intelligence/modules/timeline/components/investigate_in_timeline';
import { useIsInSecurityApp } from '../../../common/hooks/is_in_security_app';
import type { CellActionRenderer } from '../../shared/components/cell_actions';
import { Timestamp } from '../../shared/components/timestamp';
import { MenuBarSettings } from '../../rule/main/menu_bar_settings';
import { useTabs } from '../../shared/hooks/use_tabs';
import { FLYOUT_TYPE } from '../../../common/lib/telemetry';
import { getTabsDisplayed, type RightPanelPaths, validTabIds } from './tabs';
import { FLYOUT_STORAGE_KEYS } from './constants/local_storage';
import {
  ADD_TO_BLOCK_LIST_TEST_ID,
  ADD_TO_CASE_TEST_ID,
  INVESTIGATE_IN_TIMELINE_TEST_ID,
  TAKE_ACTION_BUTTON_TEST_ID,
} from './components/take_action';
import { HEADER_BLOCK_ITEM_TEST_ID } from './components/header_block';
import {
  IOC_DETAILS_BODY_TEST_ID,
  IOC_DETAILS_FOOTER_TEST_ID,
  IOC_DETAILS_SUBTITLE_TEST_ID,
  IOC_DETAILS_TITLE_TEST_ID,
} from './test_ids';
import { INDICATORS_FLYOUT_OVERVIEW_TITLE } from './header';

const highLevelFields = [
  RawIndicatorFieldId.Feed,
  RawIndicatorFieldId.Type,
  RawIndicatorFieldId.MarkingTLP,
  RawIndicatorFieldId.Confidence,
] as const;

const jsonTabCss = css({
  height: '100%',
  '.react-monaco-editor-container': { height: '100% !important' },
});

const TAKE_ACTION_LABEL = i18n.translate(
  'xpack.securitySolution.threatIntelligence.indicators.flyout.take-action.button',
  { defaultMessage: 'Take action' }
);

const PANEL_TITLE = i18n.translate('xpack.securitySolution.flyout.iocDetails.panelTitle', {
  defaultMessage: 'Indicator details',
});

export interface IOCDetailsProps {
  /**
   * The indicator document, as a Discover data table record
   */
  hit: DataTableRecord;
  /**
   * Renderer for cell actions
   */
  renderCellActions: CellActionRenderer;
  /** Closes the flyout. The managed template supplies this. */
  onClose?: () => void;
}

/**
 * Indicator details as the FlyoutTemplate Tabs story. `openFlyoutTemplate` owns the shell.
 */
export const IOCDetails: FC<IOCDetailsProps> = memo(({ hit, renderCellActions, onClose = () => {} }) => {
  const isSecurityApp = useIsInSecurityApp();
  const [blockListIndicatorValue, setBlockListIndicatorValue] = useState('');
  const indicator = useMemo<Indicator>(
    () => ({ _id: hit.raw._id, fields: hit.flattened as Indicator['fields'] }),
    [hit]
  );

  const { selectedTabId, setSelectedTabId } = useTabs<RightPanelPaths>({
    validTabIds,
    storageKey: FLYOUT_STORAGE_KEYS.SELECTED_TAB,
    flyoutType: FLYOUT_TYPE.IOC,
  });

  const onViewAllFieldsInTable = useCallback(() => {
    setSelectedTabId('table');
  }, [setSelectedTabId]);

  const tabs = useMemo(
    () => getTabsDisplayed({ indicator, onViewAllFieldsInTable, renderCellActions }),
    [indicator, onViewAllFieldsInTable, renderCellActions]
  );

  const record = useMemo(
    () =>
      buildDataTableRecord({
        _id: String(indicator._id ?? ''),
        fields: indicator.fields,
      } as unknown as EsHitRecord),
    [indicator]
  );

  const indicatorName = getIndicatorFieldAndValue(indicator, RawIndicatorFieldId.Name).value;
  const indicatorDescription = unwrapValue(indicator, RawIndicatorFieldId.Description);

  const takeActionItems = useMemo(
    () => [
      ...(isSecurityApp
        ? [
            {
              key: 'investigateInTimeline',
              renderItem: ({ closeMenu }: { closeMenu: () => void }) => (
                <InvestigateInTimelineContextMenu
                  data={indicator}
                  onClick={closeMenu}
                  data-test-subj={INVESTIGATE_IN_TIMELINE_TEST_ID}
                />
              ),
            },
          ]
        : []),
      {
        key: 'addToCase',
        renderItem: ({ closeMenu }: { closeMenu: () => void }) => (
          <IndicatorAddToCaseContextMenuItem
            indicator={indicator}
            onClick={closeMenu}
            data-test-subj={ADD_TO_CASE_TEST_ID}
          />
        ),
      },
      {
        key: 'addToBlockList',
        renderItem: ({ closeMenu }: { closeMenu: () => void }) => (
          <AddToBlockListContextMenu
            data={canAddToBlockList(indicator)}
            onClick={closeMenu}
            data-test-subj={ADD_TO_BLOCK_LIST_TEST_ID}
            setBlockListIndicatorValue={setBlockListIndicatorValue}
          />
        ),
      },
    ],
    [indicator, isSecurityApp]
  );

  return (
    <FieldTypesProvider>
      <FlyoutTemplate
        onClose={onClose}
        aria-label={PANEL_TITLE}
        tabs={tabs.map((tab) => ({
          id: tab.id,
          label: tab.name,
          'data-test-subj': tab['data-test-subj'],
        }))}
        selectedTabId={selectedTabId}
        onTabChange={(id) => setSelectedTabId(id as RightPanelPaths)}
      >
        <FlyoutTemplate.Header
          title={<span data-test-subj={`${IOC_DETAILS_TITLE_TEST_ID}Text`}>{PANEL_TITLE}</span>}
          titleText={PANEL_TITLE}
          description={
            <EuiFlexGroup
              alignItems="center"
              gutterSize="xs"
              responsive={false}
              data-test-subj={IOC_DETAILS_SUBTITLE_TEST_ID}
            >
              <FormattedMessage
                id="xpack.securitySolution.flyout.iocDetails.panelSubTitle"
                defaultMessage="First seen:"
              />
              <Timestamp hit={record} field={RawIndicatorFieldId.FirstSeen} size="xs" />
            </EuiFlexGroup>
          }
        >
          {highLevelFields.map((field) => {
            const { key, value } = getIndicatorFieldAndValue(indicator, field);
            return (
              <FlyoutTemplate.Header.InfoBlock
                key={field}
                title={<IndicatorFieldLabel field={field} />}
              >
                {renderCellActions({
                  field: key,
                  value: value ?? [],
                  scopeId: '',
                  children: (
                    <div data-test-subj={HEADER_BLOCK_ITEM_TEST_ID}>
                      <EuiText size="s">
                        <IndicatorFieldValue indicator={indicator} field={field} />
                      </EuiText>
                    </div>
                  ),
                })}
              </FlyoutTemplate.Header.InfoBlock>
            );
          })}
        </FlyoutTemplate.Header>
        <FlyoutTemplate.Body data-test-subj={IOC_DETAILS_BODY_TEST_ID}>
          {tabs.map((tab) => (
            <FlyoutTemplate.Body.TabPanel key={tab.id} tabId={tab.id}>
              {tab.id === 'overview' && (
                <>
                  {indicatorName && (
                    <EuiTitle size="xs">
                      <h3 data-test-subj={INDICATORS_FLYOUT_OVERVIEW_TITLE}>{indicatorName}</h3>
                    </EuiTitle>
                  )}
                  {indicatorDescription && (
                    <>
                      <EuiSpacer size="xs" />
                      <EuiText>{indicatorDescription}</EuiText>
                    </>
                  )}
                  {(indicatorName || indicatorDescription) && <EuiSpacer size="m" />}
                </>
              )}
              {tab.id === 'json' ? <div css={jsonTabCss}>{tab.content}</div> : tab.content}
            </FlyoutTemplate.Body.TabPanel>
          ))}
        </FlyoutTemplate.Body>
        <FlyoutTemplate.Footer data-test-subj={IOC_DETAILS_FOOTER_TEST_ID}>
          <FlyoutTemplate.Footer.PrimaryActionMenu
            label={TAKE_ACTION_LABEL}
            data-test-subj={TAKE_ACTION_BUTTON_TEST_ID}
            panels={[{ id: 0, items: takeActionItems }]}
          />
        </FlyoutTemplate.Footer>
      </FlyoutTemplate>
      <MenuBarSettings />
      {blockListIndicatorValue && (
        <BlockListFlyout
          indicatorFileHash={blockListIndicatorValue}
          setBlockListIndicatorValue={setBlockListIndicatorValue}
        />
      )}
    </FieldTypesProvider>
  );
});

IOCDetails.displayName = 'IOCDetails';
