/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import { renderHook } from '@testing-library/react';
import { DOC_VIEWER_FLYOUT_HISTORY_KEY } from '@kbn/unified-doc-viewer';
import { useRuleFlyoutApi } from './use_rule_flyout_api';
import { useKibana } from '../../common/lib/kibana';
import { useIsInSecurityApp } from '../../common/hooks/is_in_security_app';
import { flyoutProviders } from '../shared/components/flyout_provider';
import { documentFlyoutHistoryKey } from '../shared/constants/flyout_history';
import {
  FlyoutV2EventTypes,
  FLYOUT_ORIGIN,
  FLYOUT_SURFACE,
  FLYOUT_TYPE,
  FLYOUT_SESSION_KIND,
} from '../../common/lib/telemetry';

jest.mock('react-redux-v7', () => ({
  ...jest.requireActual('react-redux-v7'),
  useStore: jest.fn(() => ({})),
}));
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useHistory: jest.fn(() => ({})),
}));
jest.mock('../../common/lib/kibana');
jest.mock('../../common/hooks/is_in_security_app');
jest.mock('../shared/components/flyout_provider', () => ({
  flyoutProviders: jest.fn(() => 'FLYOUT_CONTENT'),
}));
jest.mock('../shared/hooks/use_default_flyout_properties', () => ({
  useDefaultDocumentFlyoutProperties: jest.fn(() => ({ size: 's' })),
}));

const mockOpenFlyoutTemplate = jest.fn();
const mockReportEvent = jest.fn();
const ruleId = 'rule-1';

describe('useRuleFlyoutApi', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockOpenFlyoutTemplate.mockReturnValue({ onClose: Promise.resolve(), close: jest.fn() });
    (useKibana as jest.Mock).mockReturnValue({
      services: {
        overlays: { openFlyoutTemplate: mockOpenFlyoutTemplate },
        storage: { get: jest.fn(), set: jest.fn(), remove: jest.fn() },
        telemetry: { reportEvent: mockReportEvent },
      },
    });
    (useIsInSecurityApp as jest.Mock).mockReturnValue(true);
  });

  it('openRuleFlyout opens a FlyoutTemplate, defaulting to a new session', () => {
    const { result } = renderHook(() => useRuleFlyoutApi());
    result.current.openRuleFlyout({ ruleId });

    const content = mockOpenFlyoutTemplate.mock.calls[0][1];
    content({ onClose: jest.fn() });
    expect(flyoutProviders).toHaveBeenCalledTimes(1);
    expect(mockOpenFlyoutTemplate).toHaveBeenCalledWith(
      expect.objectContaining({
        size: 's',
        session: 'start',
        historyKey: documentFlyoutHistoryKey,
      }),
      expect.any(Function)
    );
    expect(mockReportEvent).toHaveBeenCalledWith(FlyoutV2EventTypes.FlyoutOpened, {
      surface: FLYOUT_SURFACE.FLYOUT,
      flyoutType: FLYOUT_TYPE.RULE,
      tool: undefined,
      session: FLYOUT_SESSION_KIND.START,
      origin: undefined,
    });
  });

  it('openRuleFlyout forwards the given origin', () => {
    const { result } = renderHook(() => useRuleFlyoutApi());
    result.current.openRuleFlyout({ ruleId, origin: FLYOUT_ORIGIN.FLYOUT_FIELD_LINK });

    expect(mockReportEvent).toHaveBeenCalledWith(FlyoutV2EventTypes.FlyoutOpened, {
      surface: FLYOUT_SURFACE.FLYOUT,
      flyoutType: FLYOUT_TYPE.RULE,
      tool: undefined,
      session: FLYOUT_SESSION_KIND.START,
      origin: FLYOUT_ORIGIN.FLYOUT_FIELD_LINK,
    });
  });

  it('openRuleFlyoutAsChild opens a FlyoutTemplate that inherits the current session', () => {
    const { result } = renderHook(() => useRuleFlyoutApi());
    result.current.openRuleFlyoutAsChild({ ruleId });

    mockOpenFlyoutTemplate.mock.calls[0][1]({ onClose: jest.fn() });
    expect(flyoutProviders).toHaveBeenCalledTimes(1);
    expect(mockOpenFlyoutTemplate).toHaveBeenCalledWith(
      expect.objectContaining({
        size: 's',
        session: 'inherit',
        historyKey: documentFlyoutHistoryKey,
      }),
      expect.any(Function)
    );
    expect(mockReportEvent).toHaveBeenCalledWith(FlyoutV2EventTypes.FlyoutOpened, {
      surface: FLYOUT_SURFACE.FLYOUT,
      flyoutType: FLYOUT_TYPE.RULE,
      tool: undefined,
      session: FLYOUT_SESSION_KIND.INHERIT,
      origin: undefined,
    });
  });

  it('uses the doc-viewer history key when outside the security app', () => {
    (useIsInSecurityApp as jest.Mock).mockReturnValue(false);
    const { result } = renderHook(() => useRuleFlyoutApi());
    result.current.openRuleFlyout({ ruleId });

    expect(mockOpenFlyoutTemplate.mock.calls[0][0].historyKey).toBe(DOC_VIEWER_FLYOUT_HISTORY_KEY);
  });
});
