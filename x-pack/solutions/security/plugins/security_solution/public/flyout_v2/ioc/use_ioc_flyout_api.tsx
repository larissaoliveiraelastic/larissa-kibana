/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import type { ReactNode } from 'react';
import React, { lazy, Suspense, useCallback, useMemo } from 'react';
import { useStore } from 'react-redux-v7';
import { useHistory } from 'react-router-dom';
import type { OverlayFlyoutTemplateOpenOptions } from '@kbn/core-overlays-browser';
import type { DataTableRecord } from '@kbn/discover-utils';
import {
  type Indicator,
  RawIndicatorFieldId,
} from '../../../common/threat_intelligence/types/indicator';
import { getIndicatorFieldAndValue } from '../../threat_intelligence/modules/indicators/utils/field_value';
import type { FlyoutOrigin, FlyoutSessionKind } from '../../common/lib/telemetry';
import { FLYOUT_SESSION_KIND, FLYOUT_SURFACE, FLYOUT_TYPE } from '../../common/lib/telemetry';
import type { CellActionRenderer } from '../shared/components/cell_actions';
import { cellActionRenderer } from '../shared/components/cell_actions';
import { flyoutProviders } from '../shared/components/flyout_provider';
import { FlyoutLoading } from '../shared/components/flyout_loading';
import { flyoutSettingsMenuAction } from '../shared/components/settings_menu';
import { useDefaultDocumentFlyoutProperties } from '../shared/hooks/use_default_flyout_properties';
import { trackFlyoutOpen } from '../shared/hooks/use_flyout_telemetry';
import { getStoredFlyoutType } from '../shared/hooks/use_flyout_push_vs_overlay';
import { getStoredFlyoutWidth, setStoredFlyoutWidth } from '../shared/hooks/use_flyout_width';
import { buildFlyoutNavTitle } from '../shared/utils/build_flyout_nav_title';
import { formatFlyoutTitle, IOC_TITLE } from '../shared/constants/flyout_titles';
import { useKibana } from '../../common/lib/kibana';
import { useIsInSecurityApp } from '../../common/hooks/is_in_security_app';
import { FlyoutSessionContextProvider, useFlyoutSessionContext } from '../session_context';
import { useFlyoutV2UrlWriter } from '../shared/url_state/flyout_v2_url_writer';
import {
  FLYOUT_DESCRIPTOR_KIND,
  urlParamKeyForHistoryKey,
} from '../shared/url_state/flyout_v2_url_param';

// Lazy-loaded so consumers of this hook don't statically pull the IOC flyout graph into their
// bundle; the chunk only loads when the flyout is actually opened.
const IOCDetails = lazy(() => import('./main').then((m) => ({ default: m.IOCDetails })));

/**
 * The `indicator` is an ES search hit, so at runtime it carries `_index` even though the
 * `Indicator` type only declares `_id`/`fields`. Persisting it in the URL descriptor lets the
 * restore hook re-fetch the indicator on refresh: it filters by `_index` against the default
 * security data view, which matches threat-intel indices (`logs-ti_*`) via its `logs-*` pattern.
 * Falls back to '' when unavailable (e.g. a case attachment without the source hit), in which case
 * the restore is gracefully skipped.
 */
const getIndicatorIndex = (indicator: Indicator): string => {
  const rawIndex = (indicator as { _index?: unknown })._index;
  return typeof rawIndex === 'string' ? rawIndex : '';
};

export interface OpenIocFlyoutParams {
  /** The indicator to render in the flyout. Its `_id`/`fields` are used to build the flyout's record. */
  indicator: Indicator;
  /** Renderer for cell actions in the flyout. Defaults to the standard `cellActionRenderer`. */
  renderCellActions?: CellActionRenderer;
  /** Which UI trigger opened this flyout, when known. */
  origin?: FlyoutOrigin;
}

export interface IocFlyoutApi {
  /**
   * Opens the indicator (IOC) details flyout as a new, top-level flyout (starting a fresh session).
   * Use this from outside any flyout — e.g. a table row, a case attachment.
   */
  openIocFlyout: (params: OpenIocFlyoutParams) => void;
  /**
   * Opens the indicator (IOC) details flyout as a child of the currently open flyout (nested in its
   * history stack, so the back button returns to it). Use this from within an already-open flyout.
   */
  openIocFlyoutAsChild: (params: OpenIocFlyoutParams) => void;
}

/**
 * Developer-facing API to open the new (EUI-based) IOC flyout, in the same mindset as
 * `useDocumentFlyoutApi`, `useNetworkFlyoutApi`, etc. It encapsulates the provider wiring
 * (`flyoutProviders` + `overlays.openFlyoutTemplate`), the flyout properties, and building the
 * `IOCDetails` record from the indicator, so call sites don't repeat them.
 *
 * Must be used within the Security Solution app shell (Redux store + router + Kibana services).
 */
export const useIocFlyoutApi = (): IocFlyoutApi => {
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
      content: ReactNode,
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
          'data-test-subj': 'securitySolutionFlyoutIocDetails',
        } as OverlayFlyoutTemplateOpenOptions,
        ({ onClose: dismiss }) =>
          flyoutProviders({
            services,
            store,
            history,
            children: (
              <FlyoutSessionContextProvider value={{ session, historyKey, isChildFlyout }}>
                <Suspense fallback={<FlyoutLoading />}>
                  {React.cloneElement(content as React.ReactElement<{ onClose?: () => void }>, {
                    onClose: dismiss,
                  })}
                </Suspense>
              </FlyoutSessionContextProvider>
            ),
          })
      );
      trackFlyoutOpen(services.telemetry, ref, {
        surface: FLYOUT_SURFACE.FLYOUT,
        flyoutType: FLYOUT_TYPE.IOC,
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

  // Builds the flyout content (an `IOCDetails` element with a record derived from the indicator),
  // shared by both the main and child open methods.
  const buildContent = useCallback(
    ({ indicator, renderCellActions = cellActionRenderer }: OpenIocFlyoutParams): ReactNode => {
      const hit: DataTableRecord = {
        id: indicator._id as string,
        raw: { _id: indicator._id as string, fields: indicator.fields },
        flattened: indicator.fields as Record<string, unknown>,
      };
      return <IOCDetails hit={hit} renderCellActions={renderCellActions} />;
    },
    []
  );

  const getTitle = useCallback(
    ({ indicator }: OpenIocFlyoutParams) =>
      formatFlyoutTitle(
        IOC_TITLE,
        getIndicatorFieldAndValue(indicator, RawIndicatorFieldId.Name).value
      ),
    []
  );

  const openIocFlyout = useCallback(
    (params: OpenIocFlyoutParams) => {
      writeOnOpen({
        kind: FLYOUT_DESCRIPTOR_KIND.ioc,
        indicatorId: params.indicator._id as string,
        indicatorIndex: getIndicatorIndex(params.indicator),
      });
      const onClose = buildOnClose(null);
      open(buildContent(params), sessionMode, getTitle(params), onClose, params.origin);
    },
    [open, buildContent, sessionMode, getTitle, writeOnOpen, buildOnClose]
  );

  const openIocFlyoutAsChild = useCallback(
    (params: OpenIocFlyoutParams) => {
      const parentDescriptor = readRootDescriptor();
      writeOnOpen(
        {
          kind: FLYOUT_DESCRIPTOR_KIND.ioc,
          indicatorId: params.indicator._id as string,
          indicatorIndex: getIndicatorIndex(params.indicator),
        },
        'inherit'
      );
      const onClose = buildOnClose(parentDescriptor);
      open(
        buildContent(params),
        FLYOUT_SESSION_KIND.INHERIT,
        buildFlyoutNavTitle(getTitle(params)),
        onClose,
        params.origin
      );
    },
    [open, buildContent, getTitle, readRootDescriptor, writeOnOpen, buildOnClose]
  );

  return useMemo(
    () => ({ openIocFlyout, openIocFlyoutAsChild }),
    [openIocFlyout, openIocFlyoutAsChild]
  );
};
