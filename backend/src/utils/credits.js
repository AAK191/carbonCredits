import { CREDIT_UNIT_SCALE } from '../config/constants.js';

// Rounds to the nearest unit so decimal input such as 0.1 + 0.2 never drifts.
export const toUnits = (quantity) => Math.round(quantity * CREDIT_UNIT_SCALE);
export const fromUnits = (units) => units / CREDIT_UNIT_SCALE;