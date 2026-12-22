import type { MonthUsage } from '../data/household';
import { withBattery, type BatteryType } from './battery';
import { yearlyCost } from './cost';
import type { Contract, Market, Usage } from './types';

/** What a battery loses of its capacity each year. An assumption: about 80% is left after ten years. */
const WEAR = 0.02;

/** Past this many years a battery is unlikely to still run. */
export const HORIZON = 20;

export interface BatteryCase {
    readonly contract: Contract;
    readonly usage: Usage;
    readonly months: readonly MonthUsage[];
    readonly market: Market;

    /** A wired battery when left out. */
    readonly type?: BatteryType;

    /** How much the energy prices rise each year, as a part of the price. */
    readonly growth: number;
}

/** Euros saved in the first year, under the same contract. */
export function batterySaving({ contract, usage, months, market, type }: BatteryCase, capacity: number): number {
    return yearlyCost(contract, usage, market).total - yearlyCost(contract, withBattery(usage, months, capacity, type), market).total;
}

/** The balance after each year, starting with the purchase as a negative amount. */
export function batteryBalance(entry: BatteryCase, capacity: number, price: number): readonly number[] {
    const saving = batterySaving(entry, capacity);
    const balance = [-price];

    for (let year = 0; year < HORIZON; year++) {
        balance.push(balance[year]! + saving * ((1 - WEAR) * (1 + entry.growth)) ** year);
    }

    return balance;
}

/** The years until the balance reaches zero, or null when that takes longer than the horizon. */
export function paybackYears(balance: readonly number[]): number | null {
    const year = balance.findIndex((amount) => amount >= 0);

    if (year === -1) {
        return null;
    }

    if (year === 0) {
        return 0;
    }

    const before = balance[year - 1]!;

    return year - 1 + before / (before - balance[year]!);
}
