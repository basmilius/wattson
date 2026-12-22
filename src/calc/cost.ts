import type { BonusBasis, Contract, Market, Usage } from './types';

const VAT = 1.21;

export interface CostBreakdown {
    readonly power: number;
    readonly gas: number;

    /** What the supplier pays for the delivered power, as a negative number. */
    readonly compensation: number;

    readonly feedInCost: number;
    readonly standing: number;
    readonly grid: number;
    readonly tax: number;

    /** A year without the welcome bonus. */
    readonly total: number;

    /** The total less the bonus, counted the way the `BonusBasis` says. */
    readonly average: number;
}

function powerCost(contract: Contract, usage: Usage, market: Market): number {
    if (contract.power.kind === 'dynamic') {
        return (usage.normal + usage.low) * (market.spotPower + contract.power.markup) - (usage.shifted ?? 0) * (market.shiftGain ?? 0);
    }

    return usage.normal * contract.power.normal + usage.low * contract.power.low;
}

function gasCost(contract: Contract, usage: Usage, market: Market): number {
    const rate = contract.gas.kind === 'dynamic' ? market.spotGas + contract.gas.markup : contract.gas.rate;

    return usage.gas * rate;
}

export interface FeedInRates {
    /** Paid per delivered kWh. */
    readonly compensation: number;

    /** Charged per delivered kWh. */
    readonly cost: number;
}

/** A negative deduction is an extra on top of the exchange price, so it counts as compensation. */
export function feedInRates({ feedIn }: Contract, market: Market): FeedInRates {
    if (feedIn.kind === 'fixed') {
        return { compensation: feedIn.compensation, cost: feedIn.cost };
    }

    const price = market.spotFeedIn * (1 + (feedIn.bonusShare ?? 0));

    return { compensation: price - Math.min(feedIn.deduction, 0), cost: Math.max(feedIn.deduction, 0) };
}

/** What one kWh delivered to the grid earns, after the costs the supplier charges for it. */
export function feedInYield(contract: Contract, market: Market): number {
    const { compensation, cost } = feedInRates(contract, market);

    return compensation - cost;
}

/** The average price of one bought kWh, energy tax included. */
export function powerPrice(contract: Contract, usage: Usage, market: Market): number {
    const bought = usage.normal + usage.low;

    return bought === 0 ? 0 : powerCost(contract, usage, market) / bought + market.powerTax;
}

export function gasPrice(contract: Contract, market: Market): number {
    return (contract.gas.kind === 'dynamic' ? market.spotGas + contract.gas.markup : contract.gas.rate) + market.gasTax;
}

interface Netting {
    /** The kWh crossed off against each other. */
    readonly netted: number;

    /** What comes off the bill, in euros a year. */
    readonly power: number;
    readonly tax: number;
    readonly feedInCost: number;

    /** No longer paid, because those kWh were crossed off. */
    readonly compensation: number;
}

/**
 * The rules of 2026. Under a fixed price the supplier charges its feed-in cost over all power delivered, with or without
 * net metering; the deduction on an exchange price only applies to what is sold.
 */
function netting(contract: Contract, usage: Usage, market: Market): Netting {
    const netted = Math.min(usage.normal + usage.low, usage.feedIn);
    const { compensation, cost } = feedInRates(contract, market);
    const delivery =
        contract.power.kind === 'dynamic' ? market.spotFeedIn * VAT + contract.power.markup : powerPrice(contract, usage, market) - market.powerTax;

    return {
        netted,
        power: netted * delivery,
        tax: netted * market.powerTax,
        feedInCost: contract.feedIn.kind === 'dynamic' ? netted * cost : 0,
        compensation: netted * compensation
    };
}

const NO_NETTING: Netting = { netted: 0, power: 0, tax: 0, feedInCost: 0, compensation: 0 };

function countedBonus(contract: Contract, basis: BonusBasis): number {
    if (basis === 'none') {
        return 0;
    }

    return basis === 'first' ? contract.bonus : contract.bonus / Math.max(1, (contract.months ?? 12) / 12);
}

export function yearlyCost(contract: Contract, usage: Usage, market: Market, bonusBasis: BonusBasis = 'term'): CostBreakdown {
    const credit = market.netMetering ? netting(contract, usage, market) : NO_NETTING;
    const rates = feedInRates(contract, market);
    const power = powerCost(contract, usage, market) - credit.power;
    const gas = gasCost(contract, usage, market);
    const compensation = credit.compensation - usage.feedIn * rates.compensation;
    const feedInCost = usage.feedIn * rates.cost - credit.feedInCost;
    const standing = (contract.standing.power + contract.standing.gas) * 12;
    const grid = market.gridPower + market.gridGas;
    const tax = (usage.normal + usage.low) * market.powerTax + usage.gas * market.gasTax - market.taxCredit - credit.tax;
    const total = power + gas + compensation + feedInCost + standing + grid + tax;

    return { power, gas, compensation, feedInCost, standing, grid, tax, total, average: total - countedBonus(contract, bonusBasis) };
}

export interface NetMeteringLoss {
    /** The kWh that would have been crossed off against each other. */
    readonly netted: number;

    /** What the same year costs more without net metering, in euros. */
    readonly extra: number;
}

/** Compares the year with one under the rules of 2026, at the same rates. */
export function netMeteringLoss(contract: Contract, usage: Usage, market: Market): NetMeteringLoss {
    const { netted, power, tax, feedInCost, compensation } = netting(contract, usage, market);

    return { netted, extra: power + tax + feedInCost - compensation };
}
