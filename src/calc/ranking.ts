import type { MonthUsage } from '../data/household';
import { yearlyCost, type CostBreakdown } from './cost';
import type { BonusBasis, Contract, Market, Usage } from './types';

export interface Ranked {
    readonly contract: Contract;
    readonly cost: CostBreakdown;
}

export function rankContracts(contracts: readonly Contract[], usage: Usage, market: Market, bonusBasis?: BonusBasis): readonly Ranked[] {
    return contracts
        .map((contract) => ({ contract, cost: yearlyCost(contract, usage, market, bonusBasis) }))
        .toSorted((a, b) => a.cost.average - b.cost.average);
}

/**
 * The exchange price at which a dynamic contract costs as much as the other one, including VAT. Null when nothing is
 * bought at an exchange price.
 */
export function breakEvenPrice(dynamic: Ranked, other: Ranked, usage: Usage, market: Market): number | null {
    const bought = usage.normal + usage.low;

    if (dynamic.contract.power.kind !== 'dynamic' || bought === 0) {
        return null;
    }

    return market.spotPower + (other.cost.average - dynamic.cost.average) / bought;
}

/** What one winter day costs extra under the new contract, on the usage of January. */
export function extraPerWinterDay(current: Contract, next: Contract, january: MonthUsage, market: Market): number {
    const scale = 365 / january.days;
    const usage: Usage = { normal: january.normal * scale, low: january.low * scale, feedIn: january.feedIn * scale, gas: january.gas * scale };

    return (yearlyCost(next, usage, market).total - yearlyCost(current, usage, market).total) / 365;
}
