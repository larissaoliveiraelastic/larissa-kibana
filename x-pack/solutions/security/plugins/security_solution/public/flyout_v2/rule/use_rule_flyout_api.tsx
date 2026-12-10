/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import React, { lazy, Suspense, useCallback, useMemo } from 'react';
import { useStore } from 'react-redux-v7';
import { useHistory } from 'react-router-dom';
import type { OverlayFlyoutTemplateOpenOptions } from '@kbn/core-overlays-browser';
import type { FlyoutOrigin, FlyoutSessionKind } from '../../common/lib/telemetry';
import { FLYOUT_SESSION_KIND, FLYOUT_SURFACE, FLYOUT_TYPE } from '../../common/lib/telemetry';
import { useKibana } from '../../common/lib/kibana';
import { useIsInSecurityApp } from '../../common/hooks/is_in_security_app';
import { flyoutProviders } from '../shared/components/flyout_provider';
import { FlyoutLoading } from '../shared/components/flyout_loading';
import { useDefaultDocumentFlyoutProperties } from '../shared/hooks/use_default_flyout_properties';
import { trackFlyoutOpen } from '../shared/hooks/use_flyout_telemetry';
import { getStoredFlyoutType } from '../shared/hooks/use_flyout_push_vs_overlay';
import { getStoredFlyoutWidth, setStoredFlyoutWidth } from '../shared/hooks/use_flyout_width';
import { buildFlyoutNavTitle } from '../shared/utils/build_flyout_nav_title';
import { RULE_TITLE } from '../shared/constants/flyout_titles';
import { flyoutSettingsMenuAction } from '../shared/components/settings_menu';
import { FlyoutSessionContextProvider, useFlyoutSessionContext } from '../session_context';
import { useFlyoutV2UrlWriter } from '../shared/url_state/flyout_v2_url_writer';
import {
  FLYOUT_DESCRIPTOR_KIND,
  urlParamKeyForHistoryKey,
} from '../shared/url_state/flyout_v2_url_param';

// Lazy-loaded so consumers of this hook don't statically pull the rule flyout graph into their
// bundle; the chunk only loads when the flyout is actually opened.
const RuleDetailsTemplate = lazy(() =>
  import('./main/template').then((m) => ({ default: m.RuleDetailsTemplate }))
);

export interface OpenRuleFlyoutParams {
  /** The unique identifier of the rule to display. */
  ruleId: string;
  /** Which UI trigger opened this flyout, when known. */
  origin?: FlyoutOrigin;
  /**
   * Flyout-history title to use for this open, e.g. `formatFlyoutTitle(RULE_TITLE, ruleName)`.
   * Omitted falls back to the bare "Rule" title.
   */
  title?: string;
}

export interface RuleFlyoutApi {
  /**
   * Opens the rule details flyout as a new, top-level flyout (starting a fresh session).
   * Use this from outside any flyout — e.g. a case attachment, or a rule-name link that should
   * open its own flyout.
   */
  openRuleFlyout: (params: OpenRuleFlyoutParams) => void;
  /**
   * Opens the rule details flyout as a child of the currently open flyout (nested in its history
   * stack, so the back button returns to it). Use this from within an already-open flyout.
   */
  openRuleFlyoutAsChild: (params: OpenRuleFlyoutParams) => void;
}

/**
 * Developer-facing API to open the rule details flyout as a FlyoutTemplate, in the same mindset as
 * `useDocumentFlyoutApi`, `useAttackFlyoutApi`, `useNetworkFlyoutApi`, etc. It encapsulates the
 * provider wiring (`flyoutProviders` + `overlays.openFlyoutTemplate`) and the flyout properties so
 * call sites don't repeat them.
 *
 * Must be used within the Security Solution app shell (Redux store + router + Kibana services).
 */
export const useRuleFlyoutApi = (): RuleFlyoutApi => {
  const { services } = useKibana();
  const isSecurityApp = useIsInSecurityApp();
  const store = useStore();
  const history = useHistory();
  const { session: sessionMode, historyKey, type: mainType, size: mainSize } =
    useFlyoutSessionContext();
  const defaultDocumentFlyoutProperties = useDefaultDocumentFlyoutProperties();
  const urlParamKey = urlParamKeyForHistoryKey(historyKey);
  const { writeOnOpen, buildOnClose, readRootDescriptor } = useFlyoutV2UrlWriter(
    urlParamKey,
    historyKey
  );

  const open = useCallback(
    (
      ruleId: string,
      session: FlyoutSessionKind,
      title: string,
      onClose: () => void,
      origin?: FlyoutOrigin
    ) => {
      const isChildFlyout = session === FLYOUT_SESSION_KIND.INHERIT;
      const type = isChildFlyout ? 'overlay' : mainType ?? getStoredFlyoutType(services.storage);
      const storedWidth = !isChildFlyout ? getStoredFlyoutWidth(services.storage) : undefined;
      const pinnedSize = !isChildFlyout ? mainSize : undefined;
      const ref = services.overlays.openFlyoutTemplate(
        {
          ...defaultDocumentFlyoutProperties,
          historyKey,
          session,
          type,
          size: pinnedSize ?? storedWidth ?? defaultDocumentFlyoutProperties.size,
          defaultSize: defaultDocumentFlyoutProperties.size,
          onResize: isChildFlyout
            ? undefined
            : (width: number) => setStoredFlyoutWidth(services.storage, width),
          flyoutMenuProps: {
            title,
            ...(isSecurityApp && !isChildFlyout
              ? { trailingActions: [flyoutSettingsMenuAction()] }
              : {}),
          },
          onClose,
          'data-test-subj': 'securitySolutionFlyoutRuleDetails',
        } as OverlayFlyoutTemplateOpenOptions,
        ({ onClose: dismiss }) =>
          flyoutProviders({
            services,
            store,
            history,
            children: (
              <FlyoutSessionContextProvider
                value={{ session, historyKey, isChildFlyout }}
              >
                <Suspense fallback={<FlyoutLoading />}>
                  <RuleDetailsTemplate ruleId={ruleId} onClose={dismiss} />
                </Suspense>
              </FlyoutSessionContextProvider>
            ),
          })
      );
      trackFlyoutOpen(services.telemetry, ref, {
        surface: FLYOUT_SURFACE.FLYOUT,
        flyoutType: FLYOUT_TYPE.RULE,
        session,
        origin,
      });
    },
    [
      services,
      store,
      history,
      defaultDocumentFlyoutProperties,
      historyKey,
      mainType,
      mainSize,
      isSecurityApp,
    ]
  );

  const openRuleFlyout = useCallback(
    ({ ruleId, title, origin }: OpenRuleFlyoutParams) => {
      writeOnOpen({ kind: FLYOUT_DESCRIPTOR_KIND.rule, ruleId });
      const onClose = buildOnClose(null);
      open(ruleId, sessionMode, title ?? RULE_TITLE, onClose, origin);
    },
    [open, sessionMode, writeOnOpen, buildOnClose]
  );

  const openRuleFlyoutAsChild = useCallback(
    ({ ruleId, title, origin }: OpenRuleFlyoutParams) => {
      const parentDescriptor = readRootDescriptor();
      writeOnOpen({ kind: FLYOUT_DESCRIPTOR_KIND.rule, ruleId }, 'inherit');
      const onClose = buildOnClose(parentDescriptor);
      open(
        ruleId,
        FLYOUT_SESSION_KIND.INHERIT,
        buildFlyoutNavTitle(title ?? RULE_TITLE),
        onClose,
        origin
      );
    },
    [open, readRootDescriptor, writeOnOpen, buildOnClose]
  );

  return useMemo(
    () => ({ openRuleFlyout, openRuleFlyoutAsChild }),
    [openRuleFlyout, openRuleFlyoutAsChild]
  );
};
