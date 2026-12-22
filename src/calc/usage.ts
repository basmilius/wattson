import { MONTH_SHARES, SELF_USE, type MonthShare } from '../data/profile';
import type { MonthUsage, Usage } from './types';

type Metric = 'normal' | 'low' | 'feedIn' | 'gas';

const sumOf = <T>(entries: readonly T[], valueOf: (entry: T) => number): number => entries.reduce((total, entry) => total + valueOf(entry), 0);

const part = (value: number, total: number): number => (total === 0 ? 0 : value / total);

/** What the panels yield on top of what they deliver, in kWh a year. */
const selfUsed = (feedIn: number): number => (feedIn * SELF_USE) / (1 - SELF_USE);

/** What a month takes from the grid: its share of all power used, less what the panels cover. */
const boughtIn = (share: MonthShare, consumed: number, covered: number): number => Math.max(0, consumed * share.power - covered * share.solar);

/** Spreads the totals of a year over the months of an average household. */
export function standardYear(usage: Usage): readonly MonthUsage[] {
    const bought = usage.normal + usage.low;
    const covered = selfUsed(usage.feedIn);
    const spread = MONTH_SHARES.map((share) => boughtIn(share, bought + covered, covered));
    const total = sumOf(spread, (value) => value);

    return MONTH_SHARES.map(({ month, days, gas, solar }, index): MonthUsage => {
        const share = part(spread[index]!, total);

        return { month, days, normal: usage.normal * share, low: usage.low * share, feedIn: usage.feedIn * solar, gas: usage.gas * gas };
    });
}

/**
 * Completes measurements to twelve whole months. The days without one follow an average household of the same size: its
 * yearly usage is what makes the measured days add up.
 */
export function wholeYear(measured: readonly MonthUsage[]): readonly MonthUsage[] {
    const known = new Map(measured.map((month) => [month.month, month]));
    const coverage = (metric: 'power' | 'gas' | 'solar'): number =>
        sumOf(MONTH_SHARES, (share) => share[metric] * ((known.get(share.month)?.days ?? 0) / share.days));

    const sum = (metric: Metric): number => sumOf(measured, (month) => month[metric]);
    const normal = sum('normal');
    const low = sum('low');
    const yearlyFeedIn = part(sum('feedIn'), coverage('solar'));
    const yearlyGas = part(sum('gas'), coverage('gas'));
    const covered = selfUsed(yearlyFeedIn);
    const consumed = part(normal + low + covered * coverage('solar'), coverage('power'));
    const normalShare = part(normal, normal + low);

    return MONTH_SHARES.map((share): MonthUsage => {
        const month = known.get(share.month);
        const missing = 1 - (month?.days ?? 0) / share.days;

        if (month !== undefined && missing <= 0) {
            return month;
        }

        const bought = boughtIn(share, consumed, covered) * missing;

        return {
            month: share.month,
            days: share.days,
            normal: (month?.normal ?? 0) + bought * normalShare,
            low: (month?.low ?? 0) + bought * (1 - normalShare),
            feedIn: (month?.feedIn ?? 0) + yearlyFeedIn * share.solar * missing,
            gas: (month?.gas ?? 0) + yearlyGas * share.gas * missing
        };
    });
}

export function totalUsage(months: readonly MonthUsage[]): Usage {
    const sum = (metric: Metric): number => Math.round(sumOf(months, (month) => month[metric]));

    return { normal: sum('normal'), low: sum('low'), feedIn: sum('feedIn'), gas: sum('gas') };
}
