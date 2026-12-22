import { describe, expect, test } from 'bun:test';
import { COOLBLUE_CONTRACTS, COOLBLUE_MARKET } from './coolblue.fixture';
import { netMeteringLoss, yearlyCost } from './cost';
import type { Usage } from './types';

/* What Coolblue bills after netting the last days of 2026. */
const BILLED: Usage = { normal: 1494, low: 1780, feedIn: 3590, gas: 693 };

describe('yearlyCost', () => {
    test.each([
        ['coolblue-fixed-1', 2588.6],
        ['coolblue-fixed-2', 2478.53],
        ['coolblue-fixed-3', 2419.45],
        ['coolblue-dynamic-3', 2335.01]
    ])('matches the yearly amount Coolblue quotes for %s within a euro', (id, quoted) => {
        const contract = COOLBLUE_CONTRACTS.find((entry) => entry.id === id);

        expect(contract).toBeDefined();
        expect(Math.abs(yearlyCost(contract!, BILLED, COOLBLUE_MARKET).total - quoted)).toBeLessThan(1);
    });

    test('spreads the bonus over the years of the contract', () => {
        const contract = COOLBLUE_CONTRACTS.find((entry) => entry.id === 'coolblue-fixed-3')!;
        const { total, average } = yearlyCost(contract, BILLED, COOLBLUE_MARKET);

        expect(total - average).toBeCloseTo(200 / 3);
    });

    test.each([
        ['first', 200],
        ['none', 0]
    ] as const)('counts the bonus on the basis "%s" as %d euros', (basis, counted) => {
        const contract = COOLBLUE_CONTRACTS.find((entry) => entry.id === 'coolblue-fixed-3')!;
        const { total, average } = yearlyCost(contract, BILLED, COOLBLUE_MARKET, basis);

        expect(total - average).toBe(counted);
    });

    test('bills only the surplus under net metering', () => {
        const contract = COOLBLUE_CONTRACTS.find((entry) => entry.id === 'coolblue-fixed-3')!;
        const usage: Usage = { normal: 1000, low: 0, feedIn: 1200, gas: 0 };
        const { power, tax, compensation, feedInCost } = yearlyCost(contract, usage, { ...COOLBLUE_MARKET, netMetering: true });

        expect(power).toBeCloseTo(0);
        expect(tax).toBeCloseTo(-COOLBLUE_MARKET.taxCredit);
        expect(compensation).toBeCloseTo(-200 * 0.0775);
        expect(feedInCost).toBeCloseTo(1200 * 0.072503);
    });
});

describe('netMeteringLoss', () => {
    const contract = COOLBLUE_CONTRACTS.find((entry) => entry.id === 'coolblue-fixed-3')!;

    test('charges the full price less the compensation for each netted kWh', () => {
        const usage: Usage = { normal: 1000, low: 0, feedIn: 400, gas: 0 };
        const { netted, extra } = netMeteringLoss(contract, usage, COOLBLUE_MARKET);

        expect(netted).toBe(400);
        expect(extra).toBeCloseTo(400 * (0.302391 - 0.0775));
    });

    test('nets no more than was bought', () => {
        expect(netMeteringLoss(contract, { normal: 100, low: 100, feedIn: 900, gas: 0 }, COOLBLUE_MARKET).netted).toBe(200);
    });
});
