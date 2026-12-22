import type { Contract, Market, Source } from '../calc/types';

const OFFER: Source = { kind: 'personal', label: 'Verlengaanbod in Mijn Coolblue', checkedAt: '2026-12-22' };

export const COOLBLUE_CONTRACTS: readonly Contract[] = [
    {
        id: 'coolblue-fixed-1',
        supplier: 'Coolblue Energie',
        name: '1 jaar vast',
        kind: 'fixed',
        months: 12,
        power: { kind: 'fixed', normal: 0.230263, low: 0.202312 },
        gas: { kind: 'fixed', rate: 1.00672 },
        feedIn: { kind: 'fixed', compensation: 0.0925, cost: 0.087495 },
        standing: { power: 9.99, gas: 8.49 },
        bonus: 0,
        source: OFFER
    },
    {
        id: 'coolblue-fixed-2',
        supplier: 'Coolblue Energie',
        name: '2 jaar vast',
        kind: 'fixed',
        months: 24,
        power: { kind: 'fixed', normal: 0.206789, low: 0.181742 },
        gas: { kind: 'fixed', rate: 0.951423 },
        feedIn: { kind: 'fixed', compensation: 0.081, cost: 0.076 },
        standing: { power: 9.99, gas: 8.49 },
        bonus: 100,
        source: OFFER
    },
    {
        id: 'coolblue-fixed-3',
        supplier: 'Coolblue Energie',
        name: '3 jaar vast',
        kind: 'fixed',
        months: 36,
        power: { kind: 'fixed', normal: 0.191543, low: 0.169279 },
        gas: { kind: 'fixed', rate: 0.90508 },
        feedIn: { kind: 'fixed', compensation: 0.0775, cost: 0.072503 },
        standing: { power: 10.99, gas: 8.99 },
        bonus: 200,
        source: OFFER
    },
    {
        id: 'coolblue-dynamic-1',
        supplier: 'Coolblue Energie',
        name: 'Dynamisch, gas 1 jaar vast',
        kind: 'dynamic',
        months: 12,
        power: { kind: 'dynamic', markup: 0.019999 },
        gas: { kind: 'fixed', rate: 1.00672 },
        feedIn: { kind: 'dynamic', deduction: 0.016528 },
        standing: { power: 7.49, gas: 8.49 },
        bonus: 0,
        source: OFFER
    },
    {
        id: 'coolblue-dynamic-2',
        supplier: 'Coolblue Energie',
        name: 'Dynamisch, gas 2 jaar vast',
        kind: 'dynamic',
        months: 24,
        power: { kind: 'dynamic', markup: 0.019999 },
        gas: { kind: 'fixed', rate: 0.951423 },
        feedIn: { kind: 'dynamic', deduction: 0.016528 },
        standing: { power: 7.49, gas: 8.49 },
        bonus: 100,
        source: OFFER
    },
    {
        id: 'coolblue-dynamic-3',
        supplier: 'Coolblue Energie',
        name: 'Dynamisch, gas 3 jaar vast',
        kind: 'dynamic',
        months: 36,
        power: { kind: 'dynamic', markup: 0.019999 },
        gas: { kind: 'fixed', rate: 0.90508 },
        feedIn: { kind: 'dynamic', deduction: 0.016528 },
        standing: { power: 7.49, gas: 8.99 },
        bonus: 200,
        source: OFFER
    }
];

/** The contract that runs until February 17th, 2027, from its PDF. The feed-in rates are those from January 1st, 2027. */
export const CURRENT_CONTRACT: Contract = {
    id: 'coolblue-current',
    supplier: 'Coolblue Energie',
    name: '1 jaar Zeker (huidig)',
    kind: 'fixed',
    months: 12,
    power: { kind: 'fixed', normal: 0.134552, low: 0.118338 },
    gas: { kind: 'fixed', rate: 0.501182 },
    feedIn: { kind: 'fixed', compensation: 0.07, cost: 0.064977 },
    standing: { power: 9.489909, gas: 8.489965 },
    bonus: 0,
    source: { kind: 'personal', label: 'Contract 2026', checkedAt: '2026-12-22' }
};

/** The taxes, Liander's costs and the price forecast Coolblue calculated its offer with. */
export const COOLBLUE_MARKET: Market = {
    powerTax: 0.110848,
    gasTax: 0.726799,
    taxCredit: 628.96,
    gridPower: 478.04,
    gridGas: 266.62,
    spotPower: 0.188639,
    spotFeedIn: 0.0598,
    spotGas: 0
};
