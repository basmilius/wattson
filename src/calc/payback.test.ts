import { describe, expect, test } from 'bun:test';
import { MEASURED } from '../data/household';
import { CONTRACTS, COSTS_2027, DEFAULT_PRICES } from '../data/market';
import { PLUG_BATTERY } from './battery';
import { batteryBalance, batterySaving, paybackYears, type BatteryCase } from './payback';
import { totalUsage, wholeYear } from './usage';

const months = wholeYear(MEASURED);

const caseOf = (id: string, shiftGain = 0): BatteryCase => ({
    contract: CONTRACTS.find((entry) => entry.id === id)!,
    usage: totalUsage(months),
    months,
    market: { ...COSTS_2027, ...DEFAULT_PRICES, shiftGain },
    growth: 0
});

describe('batterySaving', () => {
    test('grows ever slower with the capacity', () => {
        const entry = caseOf('budget-energie-36');
        const [none, small, large] = [0, 5, 10].map((capacity) => batterySaving(entry, capacity)) as [number, number, number];

        expect(none).toBe(0);
        expect(small).toBeGreaterThan(0);
        expect(large).toBeGreaterThan(small);
        expect(large - small).toBeLessThan(small);
    });

    test('stops growing for a plug-in battery at what 800 watts can charge in a day', () => {
        const entry = { ...caseOf('budget-energie-36'), type: PLUG_BATTERY };

        expect(batterySaving(entry, 5)).toBeLessThan(batterySaving(caseOf('budget-energie-36'), 5));
        expect(batterySaving(entry, 10)).toBe(batterySaving(entry, 5));
    });

    test('counts cheap hours only under a dynamic contract', () => {
        expect(batterySaving(caseOf('budget-energie-36', 0.05), 10)).toBe(batterySaving(caseOf('budget-energie-36'), 10));
        expect(batterySaving(caseOf('budget-energie-dynamic', 0.05), 10)).toBeGreaterThan(batterySaving(caseOf('budget-energie-dynamic'), 10));
    });

    test('is worth little while net metering lasts', () => {
        const entry = caseOf('budget-energie-36');
        const before = { ...entry, market: { ...entry.market, netMetering: true } };

        expect(batterySaving(before, 10)).toBeLessThan(batterySaving(entry, 10) / 2);
    });
});

describe('paybackYears', () => {
    test('finds the moment within the year', () => {
        expect(paybackYears([-100, -50, 50])).toBe(1.5);
        expect(paybackYears([-100, 0])).toBe(1);
    });

    test('is null when the battery never earns itself back', () => {
        expect(paybackYears(batteryBalance(caseOf('budget-energie-36'), 5, 1_000_000))).toBeNull();
    });
});
