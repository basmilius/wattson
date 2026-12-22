import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { totalUsage, wholeYear } from '../calc/usage';
import type { BonusBasis, ContractKind, Usage } from '../calc/types';
import { COOLBLUE_ESTIMATE, MEASURED } from '../data/household';
import { DEFAULT_PRICES } from '../data/market';
import type { Period } from '../format';

export type Profile = 'measured' | 'coolblue';
export type Tab = 'overview' | 'contracts' | 'compare' | 'months' | 'split' | 'battery' | 'solar';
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
    | 'bought'
    | 'feedIn'
    | 'gas'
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

interface ScenarioState {
    readonly tab: Tab;
    readonly profile: Profile;
    readonly bought: number;
    readonly feedIn: number;
    readonly gas: number;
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

    pickProfile(profile: Profile): void;
    change(values: Partial<Pick<ScenarioState, Changeable>>): void;
    changeFilters(values: Partial<Filters>): void;
    changePrices(values: Partial<Prices>): void;
    reset(): void;
}

export const YEAR = wholeYear(MEASURED);

const PROFILES: Record<Profile, Usage> = { measured: totalUsage(YEAR), coolblue: COOLBLUE_ESTIMATE };

const amountsOf = (profile: Profile) => {
    const usage = PROFILES[profile];

    return { bought: usage.normal + usage.low, feedIn: usage.feedIn, gas: usage.gas };
};

const DEFAULTS = {
    profile: 'measured' as Profile,
    ...amountsOf('measured'),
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

interface OldScenario extends Partial<ScenarioState> {
    readonly batteryInUse?: BatteryKind | 'none';
    readonly batteryOn?: boolean;
    readonly plugOn?: boolean;
}

/** Version 1 counted a battery when it had a capacity, version 2 let one or none be picked, version 3 also both. */
function migrate(stored: unknown, version: number): Partial<ScenarioState> {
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
            tab: 'overview',
            selected: null,
            compared: ['coolblue-fixed-3'],
            folded: [],
            pickProfile: (profile) => set({ profile, ...amountsOf(profile) }),
            change: (values) => set(values),
            changeFilters: (values) => set((state) => ({ filters: { ...state.filters, ...values } })),
            changePrices: (values) => set((state) => ({ prices: { ...state.prices, ...values } })),
            reset: () => set(DEFAULTS)
        }),
        { name: 'energie-scenario', version: 4, migrate }
    )
);

/** Splits what is bought over the normal and low hours the way the picked profile does. */
export function usageOf(profile: Profile, bought: number, feedIn: number, gas: number): Usage {
    const { normal, low } = PROFILES[profile];
    const share = normal / (normal + low);

    return { normal: bought * share, low: bought * (1 - share), feedIn, gas };
}
