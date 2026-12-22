import type { MonthUsage } from '../data/household';
import { withBattery, type BatteryType } from './battery';
import { gasPrice, yearlyCost } from './cost';
import type { Ranked } from './ranking';
import { gasPart, type Energy } from './split';
import type { Contract, Market, Usage } from './types';

const NOTHING: Usage = { normal: 0, low: 0, feedIn: 0, gas: 0 };

/** Spreads a year of usage over the months the way it was measured, with the battery at work in each month. */
export function monthlyUsage(usage: Usage, measured: readonly MonthUsage[], capacity: number, type?: BatteryType): readonly (MonthUsage & Usage)[] {
    const spread = (metric: 'normal' | 'low' | 'feedIn' | 'gas'): ((month: MonthUsage) => number) => {
        const total = measured.reduce((sum, month) => sum + month[metric], 0);

        return (month) => (total === 0 ? 0 : (month[metric] / total) * usage[metric]);
    };

    const normal = spread('normal');
    const low = spread('low');
    const feedIn = spread('feedIn');
    const gas = spread('gas');

    return measured.map((month) => {
        const plain = { ...month, normal: normal(month), low: low(month), feedIn: feedIn(month), gas: gas(month) };

        return { ...plain, ...withBattery(plain, [plain], capacity, type) };
    });
}

/**
 * The cost of each month at the average price of the year. What does not follow the usage of a month is spread evenly:
 * standing charges, the tax credit, the bonus and what net metering takes off. Adds up to the yearly
 * average, or to the `partCost` of one kind of energy.
 */
export function monthlyCost({ contract, cost }: Ranked, months: readonly MonthUsage[], market: Market, energy: Energy = 'both'): readonly number[] {
    const fixedGas = gasPart(contract, 0, market) / months.length;
    const gas = months.map((month) => month.gas * gasPrice(contract, market) + fixedGas);

    if (energy === 'gas') {
        return gas;
    }

    const plain: Market = { ...market, netMetering: false };
    const fixed = yearlyCost(contract, NOTHING, plain).total;
    const used = months.map((month) => yearlyCost(contract, month, plain).total - fixed);
    const rest = (cost.average - used.reduce((sum, value) => sum + value, 0)) / months.length;

    if (energy === 'power') {
        const bonus = (cost.total - cost.average) / months.length;

        return used.map((value, index) => value + rest + bonus - gas[index]!);
    }

    return used.map((value) => value + rest);
}

/** What the year costs at another average exchange price for the power that is bought. */
export function costAtPrice({ contract, cost }: Ranked, spotPower: number, usage: Usage, market: Market): number {
    const at = (price: number): number => yearlyCost(contract, usage, { ...market, spotPower: price }).total;

    return cost.average + at(spotPower) - at(market.spotPower);
}

/** The first contract of each supplier, so the cheapest when the list starts with the cheapest. */
export function firstPerSupplier(ranked: readonly Ranked[]): readonly Ranked[] {
    const seen = new Set<Contract['supplier']>();

    return ranked.filter(({ contract }) => {
        if (seen.has(contract.supplier)) {
            return false;
        }

        seen.add(contract.supplier);

        return true;
    });
}
