import { MONTH_SHARES } from '../data/profile';
import type { MonthUsage } from './types';

interface EnergyTotals {
    readonly electricity?: { readonly importedPeriod?: number | null; readonly exportedPeriod?: number | null } | null;
    readonly gas?: { readonly importedPeriod?: number | null } | null;
}

/** The part of an energy report of Homey that the import reads. */
export interface MonthReport {
    /** As `YYYY-MM`. */
    readonly yearMonth: string;

    /** Per day, as `YYYY-MM-DD`. */
    readonly subReports: Readonly<Record<string, EnergyTotals>>;
}

/**
 * Adds up the days on which the smart meter reported. A day without any power in or out is one it missed. Homey does
 * not split the normal and low hours, so `lowShare` does. Null when the meter reported on no day at all.
 */
export function monthOfReport({ yearMonth, subReports }: MonthReport, lowShare: number, today: string): MonthUsage | null {
    const share = MONTH_SHARES[Number(yearMonth.slice(5)) - 1];

    const days = Object.entries(subReports)
        .filter(([day]) => day < today)
        .map(([, { electricity, gas }]) => ({
            bought: electricity?.importedPeriod ?? 0,
            feedIn: electricity?.exportedPeriod ?? 0,
            gas: gas?.importedPeriod ?? 0
        }))
        .filter((day) => day.bought > 0 || day.feedIn > 0);

    if (share === undefined || days.length === 0) {
        return null;
    }

    const sum = (metric: 'bought' | 'feedIn' | 'gas'): number => days.reduce((total, day) => total + day[metric], 0);
    const rounded = (value: number): number => Math.round(value * 10) / 10;

    return {
        month: share.month,
        days: Math.min(days.length, share.days),
        normal: rounded(sum('bought') * (1 - lowShare)),
        low: rounded(sum('bought') * lowShare),
        feedIn: rounded(sum('feedIn')),
        gas: rounded(sum('gas'))
    };
}

export const isWhole = ({ month, days }: MonthUsage): boolean => days === MONTH_SHARES.find((share) => share.month === month)?.days;

/** Keeps the month with the most days when two years have the same one, and the first of them on a tie. */
export function fullestMonths(months: readonly MonthUsage[]): readonly MonthUsage[] {
    return MONTH_SHARES.flatMap(({ month }) => months.filter((entry) => entry.month === month).toSorted((a, b) => b.days - a.days)[0] ?? []);
}
