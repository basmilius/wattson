export interface MonthShare {
    readonly month: string;
    readonly days: number;

    /** The part of a year that falls in this month. */
    readonly power: number;
    readonly gas: number;
    readonly solar: number;
}

/**
 * Power and gas are the average household of ECN (2017), by way of Pure Energie. Solar is the yield PVGIS gives for
 * panels on a south roof in the middle of the country.
 */
export const MONTH_SHARES: readonly MonthShare[] = [
    { month: 'jan', days: 31, power: 0.1, gas: 0.181, solar: 0.033 },
    { month: 'feb', days: 28, power: 0.086, gas: 0.156, solar: 0.05 },
    { month: 'mrt', days: 31, power: 0.089, gas: 0.13, solar: 0.088 },
    { month: 'apr', days: 30, power: 0.075, gas: 0.074, solar: 0.118 },
    { month: 'mei', days: 31, power: 0.079, gas: 0.029, solar: 0.126 },
    { month: 'jun', days: 30, power: 0.072, gas: 0.017, solar: 0.124 },
    { month: 'jul', days: 31, power: 0.071, gas: 0.015, solar: 0.123 },
    { month: 'aug', days: 31, power: 0.071, gas: 0.016, solar: 0.112 },
    { month: 'sep', days: 30, power: 0.076, gas: 0.021, solar: 0.094 },
    { month: 'okt', days: 31, power: 0.088, gas: 0.068, solar: 0.067 },
    { month: 'nov', days: 30, power: 0.09, gas: 0.123, solar: 0.038 },
    { month: 'dec', days: 31, power: 0.103, gas: 0.17, solar: 0.027 }
];

/** The part of their solar power a household uses itself. An assumption: 30% is common without a battery. */
export const SELF_USE = 0.3;
