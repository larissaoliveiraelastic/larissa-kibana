/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the "Elastic License
 * 2.0", the "GNU Affero General Public License v3.0 only", and the "Server Side
 * Public License v 1"; you may not use this file except in compliance with, at
 * your election, the "Elastic License 2.0", the "GNU Affero General Public
 * License v 1".
 */

import { EuiBadge, EuiIcon, useEuiShadow, useEuiTheme } from '@elastic/eui';
import type { Node, NodeProps } from '@xyflow/react';
import React, { memo } from 'react';
import { i18n } from '@kbn/i18n';
import type { WorkflowSettingsNodeKind } from './workflow_graph_actions_context';
import type { WorkflowSettingsRunAsSummary } from './build_settings_nodes';
import { useNodeHoverLift } from './use_node_hover_lift';
import { useWorkflowGraphActions } from './workflow_graph_actions_context';

interface PreviewRow {
  readonly name: string;
  readonly value: string;
}

export interface WorkflowGraphSettingsDividedCardData extends Record<string, unknown> {
  readonly workflowName: string;
  readonly description?: string;
  readonly tags: readonly string[];
  readonly constantsCount: number;
  readonly outputsCount: number;
  readonly constantsPreview: readonly PreviewRow[];
  readonly outputsPreview: readonly PreviewRow[];
  readonly selectedKind?: WorkflowSettingsNodeKind;
  readonly runAs?: WorkflowSettingsRunAsSummary;
}

/**
 * Option F. One Workflow data card: name, description, and tags, then Constants and Outputs.
 */
function WorkflowGraphSettingsDividedCardInner(
  node: NodeProps<Node<WorkflowGraphSettingsDividedCardData>>
) {
  const {
    workflowName,
    description = '',
    tags,
    constantsCount,
    outputsCount,
    selectedKind,
    runAs,
  } = node.data;
  const { euiTheme } = useEuiTheme();
  const cardShadow = useEuiShadow('xs', { border: 'none' });
  const hoverLift = useNodeHoverLift();
  const { onSettingsNodeSelect } = useWorkflowGraphActions();
  const borderRadius = euiTheme.border.radius.medium ?? 6;
  const name =
    workflowName.trim() ||
    i18n.translate('workflowsUi.graph.settings.cardFallbackName', {
      defaultMessage: 'Workflow',
    });
  const descriptionLine = description.replace(/\s+/g, ' ').trim();
  const runAsText = runAs ? [runAs.mode, runAs.detail].filter(Boolean).join(' · ') : '';
  const divider = `${euiTheme.border.width.thin} solid ${euiTheme.colors.borderBaseSubdued}`;

  const select = (kind: WorkflowSettingsNodeKind) => {
    onSettingsNodeSelect?.(kind);
  };
  const selected =
    selectedKind === 'info' || selectedKind === 'constants' || selectedKind === 'outputs';

  return (
    <div
      data-test-subj="workflowGraphSettingsDivided"
      data-selected={selected ? 'true' : 'false'}
      css={[
        {
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius,
          // Match step nodes: the ring sits outside and must not be clipped.
          overflow: 'visible',
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: 0,
            borderRadius,
            pointerEvents: 'none',
            boxShadow: selected ? `0 0 0 2px ${euiTheme.colors.primary}` : 'none',
            transition: 'box-shadow 120ms ease',
            zIndex: 1,
          },
        },
        hoverLift,
      ]}
    >
      <div
        css={[
          {
            width: '100%',
            height: '100%',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            background: euiTheme.colors.backgroundBasePlain,
            border: divider,
            borderRadius,
            overflow: 'hidden',
          },
          cardShadow,
        ]}
      >
      <div
        data-test-subj="workflowGraphSettingsInfoArea"
        css={{
          flex: '0 0 auto',
          minHeight: 0,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
      <div
        css={{
          display: 'flex',
          alignItems: 'center',
          gap: euiTheme.size.xs,
          minWidth: 0,
          padding: `${euiTheme.size.m} ${euiTheme.size.m} 0 ${euiTheme.size.m}`,
        }}
      >
      <button
        type="button"
        data-test-subj="workflowGraphSettingsNode-info"
        aria-pressed={selectedKind === 'info'}
        onClick={(event) => {
          event.stopPropagation();
          select('info');
        }}
        css={{
          flex: '1 1 auto',
          minWidth: 0,
          margin: 0,
          padding: 0,
          border: 'none',
          background: 'transparent',
          cursor: 'pointer',
          textAlign: 'left',
          font: 'inherit',
          color: 'inherit',
        }}
      >
        <span
          css={{
            display: 'flex',
            alignItems: 'center',
            gap: euiTheme.size.s,
            minWidth: 0,
          }}
        >
          <span
            title={name}
            css={{
              minWidth: 0,
              flex: '0 1 auto',
              fontFamily: euiTheme.font.family,
              fontSize: 16,
              fontWeight: euiTheme.font.weight.bold,
              lineHeight: '24px',
              color: euiTheme.colors.textHeading,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {name}
          </span>
          {tags.length > 0 ? (
            <span
              data-test-subj="workflowSettingsDataCardTags"
              css={{
                display: 'flex',
                flexWrap: 'nowrap',
                alignItems: 'center',
                gap: euiTheme.size.xs,
                flex: '0 0 auto',
              }}
            >
              {tags.map((tag) => (
                <EuiBadge key={tag} color="hollow">
                  {tag}
                </EuiBadge>
              ))}
            </span>
          ) : null}
        </span>
      </button>
      </div>
      {descriptionLine ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            select('info');
          }}
          css={{
            margin: 0,
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            textAlign: 'left',
            font: 'inherit',
            padding: `${euiTheme.size.s} ${euiTheme.size.m} ${
              runAs ? euiTheme.size.xs : euiTheme.size.s
            }`,
            fontFamily: euiTheme.font.family,
            fontSize: 14,
            fontWeight: euiTheme.font.weight.regular,
            lineHeight: '20px',
            color: euiTheme.colors.textParagraph,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
          title={descriptionLine}
        >
          {descriptionLine}
        </button>
      ) : (
        <div css={{ height: euiTheme.size.s }} />
      )}
      {runAs ? (
        <button
          type="button"
          data-test-subj="workflowGraphSettingsRunAs"
          onClick={(event) => {
            event.stopPropagation();
            select('info');
          }}
          css={{
            display: 'flex',
            alignItems: 'center',
            gap: euiTheme.size.s,
            minWidth: 0,
            margin: 0,
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            textAlign: 'left',
            padding: `0 ${euiTheme.size.m} ${euiTheme.size.s}`,
            fontFamily: euiTheme.font.family,
            fontSize: 14,
            lineHeight: '20px',
            whiteSpace: 'nowrap',
          }}
          aria-label={i18n.translate('workflowsUi.graph.settings.runAsAriaLabel', {
            defaultMessage: 'Run as {value}',
            values: { value: runAsText },
          })}
        >
          <span
            css={{
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              color: euiTheme.colors.textSubdued,
            }}
          >
            {runAsText}
          </span>
        </button>
      ) : null}
      </div>
      <div
        css={{
          flex: '0 0 auto',
          display: 'flex',
          alignItems: 'stretch',
          borderTop: divider,
          minHeight: 44,
        }}
      >
        <FooterCell
          kind="constants"
          selected={selectedKind === 'constants'}
          label={i18n.translate('workflowsUi.graph.settings.constantsLabel', {
            defaultMessage: 'Constants',
          })}
          count={constantsCount}
          showDivider={true}
          onSelect={() => select('constants')}
        />
        <FooterCell
          kind="outputs"
          selected={selectedKind === 'outputs'}
          label={i18n.translate('workflowsUi.graph.settings.outputsLabel', {
            defaultMessage: 'Outputs',
          })}
          count={outputsCount}
          showDivider={false}
          onSelect={() => select('outputs')}
        />
      </div>
      </div>
    </div>
  );
}

function FooterCell({
  kind,
  selected,
  label,
  count,
  showDivider,
  onSelect,
}: {
  readonly kind: 'constants' | 'outputs';
  readonly selected: boolean;
  readonly label: string;
  readonly count: number;
  readonly showDivider: boolean;
  readonly onSelect: () => void;
}) {
  const { euiTheme } = useEuiTheme();

  return (
    <button
      type="button"
      data-test-subj={`workflowGraphSettingsNode-${kind}`}
      aria-label={i18n.translate('workflowsUi.graph.settings.dividedFooterLabel', {
        defaultMessage: '{label} {count}',
        values: { label, count },
      })}
      aria-pressed={selected}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
      css={{
        flex: '1 1 0',
        minWidth: 0,
        margin: 0,
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        gap: euiTheme.size.s,
        padding: `${euiTheme.size.s} ${euiTheme.size.m}`,
        border: 'none',
        borderRight: showDivider
          ? `${euiTheme.border.width.thin} solid ${euiTheme.colors.borderBaseSubdued}`
          : 'none',
        background: 'transparent',
        cursor: 'pointer',
        textAlign: 'left',
        font: 'inherit',
        color: 'inherit',
      }}
    >
      <EuiIcon
        type={kind === 'constants' ? 'key' : 'logstashOutput'}
        size="m"
        color="subdued"
        aria-hidden={true}
      />
      <span
        css={{
          flex: '0 1 auto',
          minWidth: 0,
          fontFamily: euiTheme.font.family,
          fontSize: 14,
          fontWeight: euiTheme.font.weight.medium,
          lineHeight: '20px',
          color: euiTheme.colors.textHeading,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {label}
      </span>
      <span
        data-test-subj={`workflowGraphSettingsCount-${kind}`}
        css={{
          flex: '0 0 auto',
          minWidth: 20,
          padding: `0 ${euiTheme.size.xs}`,
          borderRadius: euiTheme.border.radius.small,
          background: euiTheme.colors.backgroundBaseSubdued,
          fontFamily: euiTheme.font.family,
          fontSize: 12,
          fontWeight: euiTheme.font.weight.medium,
          lineHeight: '18px',
          textAlign: 'center',
          color: euiTheme.colors.textSubdued,
        }}
      >
        {count}
      </span>
    </button>
  );
}

export const WorkflowGraphSettingsDividedCard = memo(WorkflowGraphSettingsDividedCardInner);
