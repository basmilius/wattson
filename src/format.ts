import { formatNumber, formatNumeral } from '@adecore/ui/format';

export type Period = 'year' | 'month';

export const PERIOD_LABELS: Readonly<Record<Period, string>> = { year: 'Per jaar', month: 'Per maand' };

/** Whole euros. */
export const euros = (value: number): string => `€ ${formatNumber(Math.round(value))}`;

/** A price per unit, always with three decimals so a column lines up. */
export const rate = (value: number): string => `€ ${formatNumeral(value.toFixed(3))}`;

/** Turns an amount per year into the period the page shows. */
export const perPeriod = (value: number, period: Period): number => (period === 'month' ? value / 12 : value);
