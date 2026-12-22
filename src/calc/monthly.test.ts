import { describe, expect, test } from 'bun:test';
import { MEASURED } from '../data/household';
import { CONTRACTS, COSTS_2027, DEFAULT_PRICES } from '../data/market';
import { withBattery } from './battery';
import { costAtPrice, monthlyCost, monthlyUsage } from './monthly';
import { breakEvenPrice, rankContracts } from './ranking';
import { totalUsage, wholeYear } from './usage';

const YEAR = wholeYear(MEASURED);
const USAGE = totalUsage(YEAR);
const MARKET = { ...COSTS_2027, ...DEFAULT_PRICES };

const sum = (values: readonly number[]): number => values.reduce((total, value) => total + value, 0);

describe('monthlyUsage', () => {
    test.each([0, 8])('adds up to the year with a battery of %d kWh', (capacity) => {
        const months = monthlyUsage(USAGE, YEAR, capacity);
        const year = withBattery(USAGE, YEAR, capacity);

        expect(sum(months.map((month) => month.feedIn))).toBeCloseTo(year.feedIn, 1);
        expect(sum(months.map((month) => month.normal + month.low))).toBeCloseTo(year.normal + year.low, 1);
        expect(sum(months.map((month) => month.gas))).toBeCloseTo(year.gas, 1);
    });
});

describe('monthlyCost', () => {
    test.each([false, true])('adds up to the yearly cost with net metering %p', (netMetering) => {
        const market = { ...MARKET, netMetering };

        for (const entry of rankContracts(CONTRACTS, USAGE, market)) {
            expect(sum(monthlyCost(entry, monthlyUsage(USAGE, YEAR, 0), market))).toBeCloseTo(entry.cost.average);
        }
    });
});

describe('costAtPrice', () => {
    test('brings a dynamic and a fixed contract together at the break-even price', () => {
        const ranked = rankContracts(CONTRACTS, USAGE, MARKET);
        const dynamic = ranked.find((entry) => entry.contract.kind === 'dynamic')!;
        const fixed = ranked.find((entry) => entry.contract.kind === 'fixed')!;
        const price = breakEvenPrice(dynamic, fixed, USAGE, MARKET)!;

        expect(costAtPrice(dynamic, price, USAGE, MARKET)).toBeCloseTo(costAtPrice(fixed, price, USAGE, MARKET));
    });
});
