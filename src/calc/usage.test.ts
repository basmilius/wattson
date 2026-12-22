import { describe, expect, test } from 'bun:test';
import { MEASURED } from '../data/household';
import { withBattery } from './battery';
import { totalUsage, wholeYear } from './usage';

describe('the measurements', () => {
    test('add up to the totals in Mijn Coolblue', () => {
        expect(totalUsage(MEASURED)).toEqual({ normal: 1307, low: 1684, feedIn: 3402, gas: 263 });
    });

    test('fill the missing winter weeks without touching a whole month', () => {
        const year = wholeYear(MEASURED);

        expect(year.reduce((days, month) => days + month.days, 0)).toBe(365);
        expect(year.find((month) => month.month === 'jun')).toEqual(MEASURED.find((month) => month.month === 'jun'));
        expect(totalUsage(year).normal).toBeGreaterThan(1307);
    });
});

describe('withBattery', () => {
    const year = wholeYear(MEASURED);
    const usage = totalUsage(year);

    test('never stores more than the household buys or delivers', () => {
        const stored = withBattery(usage, year, 1000);

        expect(stored.normal + stored.low).toBeGreaterThan(0);
        expect(stored.feedIn).toBeGreaterThan(0);
    });

    test('loses energy on the way through', () => {
        const stored = withBattery(usage, year, 5);
        const lessDelivered = usage.feedIn - stored.feedIn;
        const lessBought = usage.normal + usage.low - stored.normal - stored.low;

        expect(lessBought).toBeGreaterThan(0);
        expect(lessBought).toBeLessThan(lessDelivered);
    });
});
