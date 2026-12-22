import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { standardYear, wholeYear } from '../calc/usage';
import type { BonusBasis, ContractKind, MonthUsage, Usage } from '../calc/types';
import { DEFAULT_PRICES } from '../data/market';
import type { Period } from '../format';
import { amountsOf, EXAMPLE, type Amounts, type Household, type Profile } from './household';

export type Tab = 'household' | 'overview' | 'contracts' | 'compare' | 'months' | 'split' | 'battery' | 'solar';
export type Settings = 'view' | 'usage' | 'prices' | 'battery' | 'plug';
export type BatteryKind = 'home' | 'plug';
export type KindFilter = 'all' | ContractKind;

/** In months; `open` is a contract without an end date. */
export type TermFilter = 'all' | 'open' | '12' | '24' | '36';

export interface Filters {
    readonly kind: KindFilter;
    readonly term: TermFilter;
    readonly onePerSupplier: boolean;
    readonly onlyFresh: boolean;
}

export interface Prices {
    readonly spotPower: number;
    readonly spotFeedIn: number;
    readonly spotGas: number;
}

type Changeable =
    | 'tab'
    | 'battery'
    | 'batteryPrice'
    | 'plugBattery'
    | 'plugPrice'
    | 'batteryKind'
    | 'priceGrowth'
    | 'shiftGain'
    | 'netMetering'
    | 'cautious'
    | 'period'
    | 'bonusBasis'
    | 'selected'
    | 'compared'
    | 'folded';

interface ScenarioState extends Profile {
    readonly tab: Tab;

    /** Nothing was filled in yet, so the page shows the example. */
    readonly example: boolean;

    readonly prices: Prices;

    /** In kWh and euros, for a wired battery and for one with a plug. */
    readonly battery: number;
    readonly batteryPrice: number;
    readonly plugBattery: number;
    readonly plugPrice: number;

    /** The one that counts in every amount on the page and fills the battery tab. Never both. */
    readonly batteryKind: BatteryKind | 'none';

    /** In percent a year, for the years after the first. */
    readonly priceGrowth: number;

    /** In cents per kWh that the battery buys in a cheap hour. */
    readonly shiftGain: number;

    readonly netMetering: boolean;

    /** Reads uncertain feed-in terms at their worst. */
    readonly cautious: boolean;

    readonly period: Period;
    readonly bonusBasis: BonusBasis;
    readonly filters: Filters;
    readonly selected: string | null;

    /** The contracts next to the selected one. */
    readonly compared: readonly string[];

    /** The cards beside the page that are closed. */
    readonly folded: readonly Settings[];

    changeUsage(values: Partial<Amounts>): void;

    /** Measured months also set the totals of the year. */
    changeHousehold(values: Partial<Household>): void;

    loadProfile(profile: Profile): void;
    change(values: Partial<Pick<ScenarioState, Changeable>>): void;
    changeFilters(values: Partial<Filters>): void;
    changePrices(values: Partial<Prices>): void;

    /** Leaves the household alone, apart from totals that moved away from the measured months. */
    reset(): void;

    /** Forgets the household as well. */
    clear(): void;
}

const DEFAULTS = {
    prices: DEFAULT_PRICES,
    battery: 10,
    batteryPrice: 6000,
    plugBattery: 5,
    plugPrice: 1400,
    batteryKind: 'none' as BatteryKind | 'none',
    priceGrowth: 0,
    shiftGain: 0,
    netMetering: false,
    cautious: false,
    period: 'year' as Period,
    bonusBasis: 'term' as BonusBasis,
    filters: { kind: 'all', term: 'all', onePerSupplier: false, onlyFresh: false } as Filters
};

const PICKED = { selected: null, compared: [] as readonly string[] };

interface OldScenario extends Partial<ScenarioState> {
    readonly profile?: string;
    readonly bought?: number;
    readonly feedIn?: number;
    readonly gas?: number;
    readonly batteryInUse?: BatteryKind | 'none';
    readonly batteryOn?: boolean;
    readonly plugOn?: boolean;
}

/** What the page filled in for everyone until version 4, as kWh bought, kWh delivered and m³ of gas. */
const OLD_DEFAULTS = ['4048,3528,323', '3281,3597,693'];

/** The household only became the visitor's own in version 5. Before that only totals they had moved were theirs. */
export function migrate(stored: unknown, version: number): Partial<ScenarioState> {
    const { profile: _, bought, feedIn, gas, ...rest } = migrateBattery(stored, version);

    if (bought === undefined || feedIn === undefined || gas === undefined || OLD_DEFAULTS.includes([bought, feedIn, gas].join())) {
        return { ...rest, ...PICKED };
    }

    return { ...rest, ...PICKED, usage: { ...EXAMPLE.usage, bought, feedIn, gas }, example: false };
}

/** Version 1 counted a battery when it had a capacity, version 2 let one or none be picked, version 3 also both. */
function migrateBattery(stored: unknown, version: number): OldScenario {
    if (version === 4) {
        return stored as OldScenario;
    }

    const { battery = 0, batteryPrice, batteryInUse, batteryOn, plugOn, ...rest } = stored as OldScenario;
    const home = version === 1 || batteryInUse === 'home' || batteryOn === true;
    const plug = batteryInUse === 'plug' || plugOn === true;

    if (battery === 0) {
        return rest;
    }

    return {
        ...rest,
        battery,
        batteryPrice: batteryPrice ?? DEFAULTS.batteryPrice,
        batteryKind: plug ? 'plug' : home ? 'home' : 'none'
    };
}

export const useScenario = create<ScenarioState>()(
    persist(
        (set) => ({
            ...DEFAULTS,
            ...EXAMPLE,
            ...PICKED,
            example: true,
            tab: 'overview',
            folded: [],
            changeUsage: (values) => set((state) => ({ usage: { ...state.usage, ...values }, example: false })),
            changeHousehold: (values) =>
                set((state) => ({
                    household: { ...state.household, ...values },
                    example: false,
                    ...(values.months && { usage: amountsOf(values.months) })
                })),
            loadProfile: ({ usage, household }) => set({ usage, household, ...PICKED, example: false }),
            change: (values) => set(values),
            changeFilters: (values) => set((state) => ({ filters: { ...state.filters, ...values } })),
            changePrices: (values) => set((state) => ({ prices: { ...state.prices, ...values } })),
            reset: () => set(({ household: { months } }) => ({ ...DEFAULTS, ...(months !== null && { usage: amountsOf(months) }) })),
            clear: () => set({ ...DEFAULTS, ...EXAMPLE, ...PICKED, example: true })
        }),
        { name: 'energie-scenario', version: 5, migrate }
    )
);

export function usageOf({ usage: { bought, lowShare, feedIn, gas }, household }: Profile): Usage {
    return { normal: bought * (1 - lowShare), low: bought * lowShare, feedIn, gas: household.hasGas ? gas : 0 };
}

/** The months that say how the year is spread. They need not add up to the totals. */
export const yearOf = (profile: Profile): readonly MonthUsage[] =>
    profile.household.months === null ? standardYear(usageOf(profile)) : wholeYear(profile.household.months);
