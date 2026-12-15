/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the "Elastic License
 * 2.0", the "GNU Affero General Public License v3.0 only", and the "Server Side
 * Public License v 1"; you may not use this file except in compliance with, at
 * your election, the "Elastic License 2.0", the "GNU Affero General Public
 * License v3.0 only", or the "Server Side Public License, v 1".
 */

import {
  EuiAccordion,
  EuiBadge,
  EuiFormRow,
  EuiRadio,
  EuiSuperSelect,
  EuiText,
  EuiTitle,
  useEuiTheme,
  useGeneratedHtmlId,
} from '@elastic/eui';
import React, { useEffect, useState } from 'react';
import { i18n } from '@kbn/i18n';
import { useKibana } from '../../../hooks/use_kibana';

export type WorkflowRunAsMode = 'owner' | 'serviceAccount' | 'initiator';

export interface WorkflowServiceAccountOption {
  readonly id: string;
  readonly name: string;
}

/**
 * Prototype stand-ins shaped like `GET /internal/security/service_account`, which is off on this
 * cluster. The select shows the name and saves the id.
 */
export const PROTOTYPE_SERVICE_ACCOUNTS: readonly WorkflowServiceAccountOption[] = [
  { id: 'kibana/soc-automation', name: 'soc-automation' },
  { id: 'kibana/endpoint-response', name: 'endpoint-response' },
  { id: 'kibana/nightly-reports', name: 'nightly-reports' },
];

export const getServiceAccountName = (id: string | undefined): string | undefined =>
  PROTOTYPE_SERVICE_ACCOUNTS.find((account) => account.id === id)?.name;

export interface WorkflowRunAsSectionProps {
  readonly mode: WorkflowRunAsMode;
  readonly onModeChange: (mode: WorkflowRunAsMode) => void;
  readonly ownerName?: string;
  readonly serviceAccountId?: string;
  readonly onServiceAccountChange?: (id: string) => void;
  readonly readOnly?: boolean;
}

/** Name shown for the workflow owner. The prototype treats the signed-in user as the owner. */
export const useWorkflowOwnerName = (): string | undefined => {
  const { security } = useKibana().services;
  const [ownerName, setOwnerName] = useState<string | undefined>();
  useEffect(() => {
    let cancelled = false;
    security.authc
      .getCurrentUser()
      .then((user) => {
        if (cancelled) return;
        setOwnerName(user.full_name?.trim() || user.username);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [security]);
  return ownerName;
};

export const getRunAsModeLabel = (mode: WorkflowRunAsMode): string => {
  if (mode === 'serviceAccount') {
    return i18n.translate('workflows.runAsSettings.serviceAccount', {
      defaultMessage: 'Service account',
    });
  }
  if (mode === 'initiator') {
    return i18n.translate('workflows.runAsSettings.initiator', { defaultMessage: 'Initiator' });
  }
  return i18n.translate('workflows.runAsSettings.owner', { defaultMessage: 'Owner' });
};

/**
 * Run as, shown under About in the General tab.
 */
export function WorkflowRunAsSection({
  mode,
  onModeChange,
  ownerName,
  serviceAccountId: selectedServiceAccountId = '',
  onServiceAccountChange,
  readOnly = false,
}: WorkflowRunAsSectionProps) {
  const { euiTheme } = useEuiTheme();
  const runAsAccordionId = useGeneratedHtmlId({ prefix: 'workflowRunAsAccordion' });
  const ownerId = useGeneratedHtmlId({ prefix: 'workflowRunAsOwner' });
  const serviceAccountId = useGeneratedHtmlId({ prefix: 'workflowRunAsServiceAccount' });
  const initiatorId = useGeneratedHtmlId({ prefix: 'workflowRunAsInitiator' });
  const runAsLabel = i18n.translate('workflows.runAsSettings.fieldLabel', {
    defaultMessage: 'Run as',
  });
  const choices: Array<{
    id: string;
    mode: WorkflowRunAsMode;
    title: string;
    description: string;
  }> = [
    {
      id: ownerId,
      mode: 'owner',
      title: getRunAsModeLabel('owner'),
      description: i18n.translate('workflows.runAsSettings.ownerDescription', {
        defaultMessage: "Uses the workflow creator's permissions, no matter who starts it.",
      }),
    },
    {
      id: serviceAccountId,
      mode: 'serviceAccount',
      title: getRunAsModeLabel('serviceAccount'),
      description: i18n.translate('workflows.runAsSettings.serviceAccountDescription', {
        defaultMessage: "Uses the selected account's permissions, no matter who starts it.",
      }),
    },
    {
      id: initiatorId,
      mode: 'initiator',
      title: getRunAsModeLabel('initiator'),
      description: i18n.translate('workflows.runAsSettings.initiatorDescription', {
        defaultMessage: 'Uses the permissions of whoever starts that run.',
      }),
    },
  ];

  return (
    <EuiAccordion
      id={runAsAccordionId}
      initialIsOpen
      paddingSize="none"
      buttonContent={
        <EuiTitle size="xxs">
          <h4>{runAsLabel}</h4>
        </EuiTitle>
      }
      data-test-subj="workflowRunAsAccordion"
    >
      <div
        role="radiogroup"
        aria-label={runAsLabel}
        data-test-subj="workflowRunAsChoices"
        css={{
          display: 'flex',
          flexDirection: 'column',
          gap: euiTheme.size.m,
          paddingTop: euiTheme.size.m,
        }}
      >
        {choices.map((choice) => (
          <div key={choice.mode}>
            <EuiRadio
              id={choice.id}
              name="workflowRunAs"
              checked={mode === choice.mode}
              disabled={readOnly}
              onChange={() => onModeChange(choice.mode)}
              data-test-subj={`workflowRunAs-${choice.mode}`}
              label={
                <span>
                  <span
                    css={{
                      display: 'flex',
                      alignItems: 'center',
                      height: euiTheme.size.l,
                      gap: euiTheme.size.s,
                    }}
                  >
                    <span css={{ fontWeight: euiTheme.font.weight.bold }}>{choice.title}</span>
                    {choice.mode === 'owner' && ownerName ? (
                      <EuiBadge
                        color="hollow"
                        data-test-subj="workflowRunAsOwnerName"
                        css={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          boxSizing: 'border-box',
                          height: euiTheme.size.base,
                          lineHeight: euiTheme.size.base,
                          margin: 0,
                        }}
                      >
                        {ownerName}
                      </EuiBadge>
                    ) : null}
                  </span>
                  <EuiText size="s" color="subdued" component="p" css={{ margin: 0 }}>
                    {choice.description}
                  </EuiText>
                </span>
              }
            />
            {choice.mode === 'serviceAccount' && mode === 'serviceAccount' ? (
              <div css={{ marginTop: euiTheme.size.s, marginLeft: euiTheme.size.l }}>
                <EuiFormRow fullWidth>
                  <EuiSuperSelect
                    options={PROTOTYPE_SERVICE_ACCOUNTS.map((account) => ({
                      value: account.id,
                      inputDisplay: account.name,
                    }))}
                    valueOfSelected={selectedServiceAccountId || undefined}
                    placeholder={i18n.translate('workflows.runAsSettings.accountPlaceholder', {
                      defaultMessage: 'Select a service account',
                    })}
                    disabled={readOnly}
                    onChange={(value) => onServiceAccountChange?.(value)}
                    fullWidth
                    aria-label={i18n.translate('workflows.runAsSettings.accountLabel', {
                      defaultMessage: 'Service account',
                    })}
                    data-test-subj="workflowRunAsServiceAccountSelect"
                  />
                </EuiFormRow>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </EuiAccordion>
  );
}
