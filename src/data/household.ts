import type { Usage } from '../calc/types';

export interface MonthUsage {
    readonly month: string;
    readonly days: number;
    readonly normal: number;
    readonly low: number;
    readonly feedIn: number;
    readonly gas: number;
}

/**
 * Read from the charts in Mijn Coolblue, February 18th to December 20th, 2026. The totals (2,991 kWh, 3,402 kWh and
 * 263 m³) are exact, a single month can be a few kWh off.
 */
export const MEASURED: readonly MonthUsage[] = [
    { month: 'feb', days: 11, normal: 90, low: 96, feedIn: 52, gas: 14 },
    { month: 'mrt', days: 31, normal: 174, low: 243, feedIn: 354, gas: 29 },
    { month: 'apr', days: 30, normal: 95, low: 180, feedIn: 482, gas: 25 },
    { month: 'mei', days: 31, normal: 78, low: 142, feedIn: 457, gas: 23 },
    { month: 'jun', days: 30, normal: 82, low: 113, feedIn: 418, gas: 17 },
    { month: 'jul', days: 31, normal: 69, low: 83, feedIn: 438, gas: 16 },
    { month: 'aug', days: 31, normal: 40, low: 92, feedIn: 478, gas: 7 },
    { month: 'sep', days: 30, normal: 76, low: 94, feedIn: 347, gas: 14 },
    { month: 'okt', days: 31, normal: 145, low: 164, feedIn: 255, gas: 19 },
    { month: 'nov', days: 30, normal: 273, low: 290, feedIn: 114, gas: 82 },
    { month: 'dec', days: 20, normal: 185, low: 187, feedIn: 7, gas: 17 }
];

/** What Coolblue based its renewal offer on. */
export const COOLBLUE_ESTIMATE: Usage = { normal: 1497, low: 1784, feedIn: 3597, gas: 693 };

export const CONTRACT_END = '2027-02-17';
export const PANELS = 10;
