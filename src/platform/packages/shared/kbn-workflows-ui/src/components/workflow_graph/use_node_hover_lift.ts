/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the "Elastic License
 * 2.0", the "GNU Affero General Public License v3.0 only", and the "Server Side
 * Public License v 1"; you may not use this file except in compliance with, at
 * your election, the "Elastic License 2.0", the "GNU Affero General Public
 * License v3.0 only", or the "Server Side Public License, v 1".
 */

import { css } from '@emotion/react';
import { euiCanAnimate, useEuiShadow } from '@elastic/eui';

/**
 * Hover state shared by canvas nodes: the card comes slightly forward. A scale instead of a
 * translate keeps the card centered on its ports, so edges stay attached.
 */
export const useNodeHoverLift = () => {
  const hoverShadow = useEuiShadow('s', { border: 'none' });
  return css`
    ${euiCanAnimate} {
      transition: border-color 120ms ease, background 120ms ease, box-shadow 150ms ease,
        transform 150ms ease;
    }
    &:hover {
      ${hoverShadow}
      ${euiCanAnimate} {
        transform: scale(1.01);
      }
    }
  `;
};
