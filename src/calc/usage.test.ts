import { describe, expect, test } from 'bun:test';
import { withBattery } from './battery';
import type { Usage } from './types';
import { standardYear, totalUsage, wholeYear } from './usage';

const USAGE: Usage = { normal: 1500, low: 1800, feedIn: 3500, gas: 700 };
const YEAR = standardYear(USAGE);

const pick = (...names: string[]) => YEAR.filter((month) => names.includes(month.month));

describe('standardYear', () => {
    test.each([
        ['with panels', USAGE],
        ['without panels', { ...USAGE, feedIn: 0 }],
        ['with far more solar than usage', { ...USAGE, feedIn: 12_000 }],
        ['without any usage', { normal: 0, low: 0, feedIn: 0, gas: 0 }]
    ])('adds up to the totals %s', (_, usage) => {
        const year = standardYear(usage);

        expect(year.reduce((days, month) => days + month.days, 0)).toBe(365);
        expect(totalUsage(year)).toEqual(usage);
    });

    test('buys less in summer with panels than without', () => {
        const bought = (year: typeof YEAR): number => year[5]!.normal + year[5]!.low;

        expect(bought(YEAR)).toBeLessThan(bought(standardYear({ ...USAGE, feedIn: 0 })));
    });
});

describe('wholeYear', () => {
    test('keeps a fully measured month and adds the days that are missing', () => {
        const half = { month: 'dec', days: 20, normal: 185, low: 187, feedIn: 7, gas: 17 };
        const year = wholeYear([...pick('jun'), half]);

        expect(year.find((month) => month.month === 'jun')).toEqual(pick('jun')[0]!);
        expect(year.at(-1)!.days).toBe(31);
        expect(year.at(-1)!.normal).toBeGreaterThan(half.normal);
    });

    test.each([[['jun', 'jul', 'aug']], [['jan', 'feb']], [['apr', 'okt']]])('finds the year back from only %p', (names) => {
        const { normal, low, feedIn, gas } = totalUsage(wholeYear(pick(...names)));

        expect(Math.abs(normal + low - 3300)).toBeLessThan(35);
        expect(Math.abs(feedIn - 3500)).toBeLessThan(35);
        expect(Math.abs(gas - 700)).toBeLessThan(7);
    });
});

describe('withBattery', () => {
    test('never stores more than the household buys or delivers', () => {
        const stored = withBattery(USAGE, YEAR, 1000);

        expect(stored.normal + stored.low).toBeGreaterThan(0);
        expect(stored.feedIn).toBeGreaterThan(0);
    });

    test('loses energy on the way through', () => {
        const stored = withBattery(USAGE, YEAR, 5);
        const lessDelivered = USAGE.feedIn - stored.feedIn;
        const lessBought = USAGE.normal + USAGE.low - stored.normal - stored.low;

        expect(lessBought).toBeGreaterThan(0);
        expect(lessBought).toBeLessThan(lessDelivered);
    });
});
