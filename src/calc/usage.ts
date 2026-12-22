import type { MonthUsage } from '../data/household';
import type { Usage } from './types';

type Metric = 'normal' | 'low' | 'feedIn' | 'gas';

const DECEMBER_DAYS = 31;
const JANUARY_DAYS = 31;
const FEBRUARY_DAYS = 28;

const perDay = (month: MonthUsage, metric: Metric): number => month[metric] / month.days;

function monthNamed(months: readonly MonthUsage[], name: string): MonthUsage {
    const month = months.find((entry) => entry.month === name);

    if (month === undefined) {
        throw new Error(`No measurements for ${name}.`);
    }

    return month;
}

/**
 * Completes the measurements to twelve whole months. The rest of December runs on at its own daily average, January
 * and the start of February at the average of the December and February days.
 */
export function wholeYear(measured: readonly MonthUsage[]): readonly MonthUsage[] {
    const december = monthNamed(measured, 'dec');
    const february = monthNamed(measured, 'feb');
    const winterDay = (metric: Metric): number => (perDay(december, metric) + perDay(february, metric)) / 2;

    const january: MonthUsage = {
        month: 'jan',
        days: JANUARY_DAYS,
        normal: winterDay('normal') * JANUARY_DAYS,
        low: winterDay('low') * JANUARY_DAYS,
        feedIn: winterDay('feedIn') * JANUARY_DAYS,
        gas: winterDay('gas') * JANUARY_DAYS
    };

    const completed = measured.map((month): MonthUsage => {
        if (month !== december && month !== february) {
            return month;
        }

        const days = month === december ? DECEMBER_DAYS : FEBRUARY_DAYS;
        const missing = days - month.days;
        const rate = (metric: Metric): number => (month === december ? perDay(month, metric) : winterDay(metric));

        return {
            month: month.month,
            days,
            normal: month.normal + rate('normal') * missing,
            low: month.low + rate('low') * missing,
            feedIn: month.feedIn + rate('feedIn') * missing,
            gas: month.gas + rate('gas') * missing
        };
    });

    return [january, ...completed];
}

export function totalUsage(months: readonly MonthUsage[]): Usage {
    const sum = (metric: Metric): number => Math.round(months.reduce((total, month) => total + month[metric], 0));

    return { normal: sum('normal'), low: sum('low'), feedIn: sum('feedIn'), gas: sum('gas') };
}
