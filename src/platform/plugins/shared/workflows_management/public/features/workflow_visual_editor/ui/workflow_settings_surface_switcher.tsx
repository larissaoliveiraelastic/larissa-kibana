/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the "Elastic License
 * 2.0", the "GNU Affero General Public License v3.0 only", and the "Server Side
 * Public License v 1"; you may not use this file except in compliance with, at
 * your election, the "Elastic License 2.0", the "GNU Affero General Public
 * License v3.0 only", or the "Server Side Public License, v 1".
 */

import {
  EuiButton,
  EuiFlyout,
  EuiFlyoutBody,
  EuiFlyoutHeader,
  EuiRadio,
  EuiTitle,
  useEuiTheme,
  useGeneratedHtmlId,
} from '@elastic/eui';
import React, { useCallback, useEffect, useState } from 'react';
import { i18n } from '@kbn/i18n';
import { FormattedMessage } from '@kbn/i18n-react';
import { useKibana } from '../../../hooks/use_kibana';
import {
  getWorkflowSettingsSurfaceVariant,
  setWorkflowSettingsSurfaceVariant,
  subscribeWorkflowSettingsSurfaceVariant,
  type WorkflowSettingsSurfaceVariant,
} from './workflow_settings_surface_variant';

const SettingsSurfacePrototypeNavControl = () => {
  const { euiTheme } = useEuiTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [value, setValue] = useState<WorkflowSettingsSurfaceVariant>(() =>
    getWorkflowSettingsSurfaceVariant()
  );
  const titleId = useGeneratedHtmlId({ prefix: 'workflowSettingsSurfacePrototype' });
  const radioAId = useGeneratedHtmlId({ prefix: 'settingsSurfaceOptionA' });

  useEffect(
    () =>
      subscribeWorkflowSettingsSurfaceVariant(() => {
        setValue(getWorkflowSettingsSurfaceVariant());
      }),
    []
  );

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  return (
    <>
      <EuiButton
        size="s"
        iconType="controls"
        onClick={open}
        data-test-subj="workflowSettingsSurfaceSwitcherButton"
      >
        {i18n.translate('workflows.settingsSurface.switcher.button', {
          defaultMessage: 'Prototype',
        })}
      </EuiButton>
      {isOpen ? (
        <EuiFlyout
          type="push"
          size="s"
          maxWidth={false}
          style={{ width: 440 }}
          onClose={close}
          aria-labelledby={titleId}
          data-test-subj="workflowSettingsSurfaceSwitcher"
        >
          <EuiFlyoutHeader hasBorder>
            <EuiTitle size="s">
              <h2 id={titleId}>
                <FormattedMessage
                  id="workflows.settingsSurface.switcher.flyoutTitle"
                  defaultMessage="Prototype · Settings"
                />
              </h2>
            </EuiTitle>
          </EuiFlyoutHeader>
          <EuiFlyoutBody>
            <div
              role="radiogroup"
              aria-label={i18n.translate('workflows.settingsSurface.switcher.legend', {
                defaultMessage: 'Options',
              })}
              data-test-subj="workflowSettingsSurfaceSwitcherOptions"
              css={{
                display: 'flex',
                flexDirection: 'column',
                gap: euiTheme.size.m,
              }}
            >
              <EuiRadio
                id={radioAId}
                checked={value === 'g'}
                onChange={() => setWorkflowSettingsSurfaceVariant('g')}
                label={i18n.translate('workflows.settingsSurface.switcher.optionATitle', {
                  defaultMessage: 'Option A',
                })}
                data-test-subj="workflowSettingsSurfaceOptionA"
              />
            </div>
          </EuiFlyoutBody>
        </EuiFlyout>
      ) : null}
    </>
  );
};

export interface WorkflowSettingsSurfaceSwitcherProps {
  readonly value: WorkflowSettingsSurfaceVariant;
  readonly onChange: (next: WorkflowSettingsSurfaceVariant) => void;
}

/**
 * Prototype-only control: mounts a Prototype button in the global header
 * (after the profile menu) that opens a push flyout with the options.
 */
export function WorkflowSettingsSurfaceSwitcher(_props: WorkflowSettingsSurfaceSwitcherProps) {
  const { chrome } = useKibana().services;

  useEffect(() => {
    chrome.controls.appendRight.set(<SettingsSurfacePrototypeNavControl />);
    return () => {
      chrome.controls.appendRight.set(undefined);
    };
  }, [chrome]);

  return null;
}
