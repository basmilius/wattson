import { describe, expect, test } from 'bun:test';
import { CONTRACTS, marketOf } from '../data/market';
import { monthlyCost } from './monthly';
import { rankContracts } from './ranking';
import { partCost } from './split';
import type { Usage } from './types';
import { standardYear } from './usage';

const USAGE: Usage = { normal: 1500, low: 1800, feedIn: 3500, gas: 700 };
const YEAR = standardYear(USAGE);

describe('partCost', () => {
    test.each([false, true])('splits months and years alike with net metering %p', (netMetering) => {
        const market = { ...marketOf('liander'), netMetering };

        for (const entry of rankContracts(CONTRACTS, USAGE, market)) {
            const parts = (['power', 'gas'] as const).map((energy) => {
                const year = partCost(entry, energy, USAGE.gas, market);
                const months = monthlyCost(entry, YEAR, market, energy).reduce((total, value) => total + value, 0);

                expect(months).toBeCloseTo(year);

                return year;
            });

            expect(parts[0]! + parts[1]!).toBeCloseTo(entry.cost.total);
        }
    });
});
