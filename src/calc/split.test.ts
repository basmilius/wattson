import { describe, expect, test } from 'bun:test';
import { MEASURED } from '../data/household';
import { CONTRACTS, COSTS_2027, DEFAULT_PRICES } from '../data/market';
import { monthlyCost } from './monthly';
import { rankContracts } from './ranking';
import { partCost } from './split';
import { totalUsage, wholeYear } from './usage';

const YEAR = wholeYear(MEASURED);
const USAGE = totalUsage(YEAR);

describe('partCost', () => {
    test.each([false, true])('splits months and years alike with net metering %p', (netMetering) => {
        const market = { ...COSTS_2027, ...DEFAULT_PRICES, netMetering };

        for (const entry of rankContracts(CONTRACTS, USAGE, market)) {
            const parts = (['power', 'gas'] as const).map((energy) => {
                const year = partCost(entry, energy, USAGE.gas, market);
                const months = monthlyCost(entry, YEAR, market, energy).reduce((total, value) => total + value, 0);

                // The usage of a year is rounded to whole m³.
                expect(Math.abs(months - year)).toBeLessThan(1);

                return year;
            });

            expect(parts[0]! + parts[1]!).toBeCloseTo(entry.cost.total);
        }
    });
});
