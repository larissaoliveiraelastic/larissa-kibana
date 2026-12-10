/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import React, { memo, useEffect, useState } from 'react';
import { EuiPopover } from '@elastic/eui';
import { useIsInSecurityApp } from '../../../common/hooks/is_in_security_app';
import { useFlyoutSessionContext } from '../../session_context';
import { SettingsMenuPanel } from '../../shared/components/settings_menu';
import {
  FLYOUT_HEADER_SETTINGS_BUTTON_TEST_ID,
  FLYOUT_HEADER_SETTINGS_MENU_TEST_ID,
} from '../../shared/components/test_ids';

const SETTINGS_EVENT = 'securitySolutionFlyoutSettingsToggle';

/**
 * Popover for the gear in the FlyoutTemplate menu bar. The button is the menu-bar trailing action.
 */
export const MenuBarSettings = memo(() => {
  const isSecurityApp = useIsInSecurityApp();
  const { isChildFlyout } = useFlyoutSessionContext();
  const showGear = isSecurityApp && !isChildFlyout;
  const [isOpen, setIsOpen] = useState(false);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!showGear) {
      return;
    }
    const onToggle = () => {
      const button = document.querySelector<HTMLElement>(
        `[data-test-subj="${FLYOUT_HEADER_SETTINGS_BUTTON_TEST_ID}"]`
      );
      if (!button) {
        return;
      }
      setAnchor(button.getBoundingClientRect());
      setIsOpen((open) => !open);
    };
    document.addEventListener(SETTINGS_EVENT, onToggle);
    return () => document.removeEventListener(SETTINGS_EVENT, onToggle);
  }, [showGear]);

  if (!showGear || !isOpen || !anchor) {
    return null;
  }

  return (
    <EuiPopover
      aria-label="Flyout settings"
      button={
        <span
          style={{
            position: 'fixed',
            top: anchor.top,
            left: anchor.left,
            width: anchor.width,
            height: anchor.height,
            pointerEvents: 'none',
          }}
        />
      }
      isOpen
      closePopover={() => setIsOpen(false)}
      panelPaddingSize="s"
      anchorPosition="downLeft"
      data-test-subj={FLYOUT_HEADER_SETTINGS_MENU_TEST_ID}
    >
      <SettingsMenuPanel onClose={() => setIsOpen(false)} />
    </EuiPopover>
  );
});

MenuBarSettings.displayName = 'MenuBarSettings';
