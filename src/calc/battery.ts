import type { MonthUsage } from '../data/household';
import type { Usage } from './types';

export interface BatteryType {
    /** Of what goes in, this much comes out again. */
    readonly efficiency: number;

    /** The part of the bought power that stays within what the battery can deliver at once. */
    readonly reach: number;

    /** The most it can take in on one day, in kWh. */
    readonly chargePerDay: number;
}

/** Wired to its own group, so its power is no limit for a household. */
export const HOME_BATTERY: BatteryType = { efficiency: 0.9, reach: 1, chargePerDay: Infinity };

/**
 * On a normal group it may deliver 800 watts. In a week of December 2026, 93% of what this household bought stayed under
 * that. It charges at the same power, for about six hours of good sun. The efficiency lies between the 83% and 89% of
 * the tests.
 */
export const PLUG_BATTERY: BatteryType = { efficiency: 0.85, reach: 0.93, chargePerDay: 0.8 * 6 };

/** Not every sunny day fills the battery and not every night empties it. */
const USABLE_SHARE = 0.85;

const share = (part: number, total: number): number => (total === 0 ? 0 : part / total);

/**
 * Moves solar power from the day to the evening. Each month is limited by the battery, by what was delivered to the grid
 * and by what was bought, so a full summer battery does not count toward the winter. The room that is left, mostly in
 * winter, can move bought power to a cheap hour, as far as the household still buys any.
 */
export function withBattery(usage: Usage, months: readonly MonthUsage[], capacity: number, type: BatteryType = HOME_BATTERY): Usage {
    const { efficiency, reach, chargePerDay } = type;
    const bought = usage.normal + usage.low;

    if (capacity <= 0 || bought === 0) {
        return usage;
    }

    const measuredFeedIn = months.reduce((total, month) => total + month.feedIn, 0);
    const measuredBought = months.reduce((total, month) => total + month.normal + month.low, 0);

    let stored = 0;
    let shifted = 0;

    for (const month of months) {
        const feedIn = share(month.feedIn, measuredFeedIn) * usage.feedIn;
        const need = share(month.normal + month.low, measuredBought) * bought * reach;
        const room = Math.min(capacity, chargePerDay) * month.days;
        const solar = Math.min(room, feedIn, need / efficiency) * USABLE_SHARE;

        stored += solar;
        shifted += Math.min(room * USABLE_SHARE - solar, need - solar * efficiency);
    }

    const remaining = 1 - (stored * efficiency) / bought;

    return { ...usage, normal: usage.normal * remaining, low: usage.low * remaining, feedIn: usage.feedIn - stored, shifted };
}
