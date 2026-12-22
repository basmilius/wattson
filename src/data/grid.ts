export type Operator = 'coteq' | 'enexis' | 'liander' | 'rendo' | 'stedin' | 'westland';

interface GridCosts {
    readonly label: string;

    /** Euros a year. */
    readonly power: number;
    readonly gas: number;
}

/**
 * The 2027 tariffs for a connection up to 3x25A and gas between 500 and 4,000 m³, including VAT and the meter. From
 * huisenergiewijzer.nl, December 22nd, 2026; other sites differ by up to 25 euros.
 */
export const GRID_COSTS: Readonly<Record<Operator, GridCosts>> = {
    coteq: { label: 'Coteq', power: 453.97, gas: 319.16 },
    enexis: { label: 'Enexis', power: 550.2, gas: 314.23 },
    liander: { label: 'Liander', power: 582.45, gas: 296.35 },
    rendo: { label: 'Rendo', power: 494.72, gas: 305.39 },
    stedin: { label: 'Stedin', power: 556.86, gas: 357.62 },
    westland: { label: 'Westland Infra', power: 493.32, gas: 248.74 }
};
