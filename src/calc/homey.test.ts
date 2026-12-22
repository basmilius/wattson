import { describe, expect, test } from 'bun:test';
import { fullestMonths, monthOfReport } from './homey';

const day = (bought: number | null, feedIn: number | null, gas = 0) => ({
    electricity: { importedPeriod: bought, exportedPeriod: feedIn },
    gas: { importedPeriod: gas }
});

describe('monthOfReport', () => {
    test('counts only the days the meter reported, and not today', () => {
        const subReports = {
            '2026-11-01': day(0, 0),
            '2026-11-02': day(null, null),
            '2026-11-03': day(10, 0, 2),
            '2026-11-04': day(0, 5, 1),
            '2026-11-05': day(3, 0, 1)
        };

        expect(monthOfReport({ yearMonth: '2026-11', subReports }, 0.6, '2026-11-05')).toEqual({
            month: 'nov',
            days: 2,
            normal: 4,
            low: 6,
            feedIn: 5,
            gas: 3
        });
    });

    test('is null without a smart meter', () => {
        expect(monthOfReport({ yearMonth: '2026-11', subReports: { '2026-11-01': { electricity: null, gas: null } } }, 0.5, '2026-12-01')).toBeNull();
    });
});

describe('fullestMonths', () => {
    test('prefers a whole month of last year over a part of this year', () => {
        const amounts = { normal: 1, low: 1, feedIn: 1, gas: 1 };
        const picked = fullestMonths([
            { month: 'dec', days: 20, ...amounts },
            { month: 'nov', days: 30, ...amounts },
            { month: 'dec', days: 31, ...amounts },
            { month: 'nov', days: 30, ...amounts, gas: 9 }
        ]);

        expect(picked.map(({ month, days, gas }) => [month, days, gas])).toEqual([
            ['nov', 30, 1],
            ['dec', 31, 1]
        ]);
    });
});
