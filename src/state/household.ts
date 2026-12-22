import { totalUsage, wholeYear } from '../calc/usage';
import type { Contract, FeedIn, GasRate, MonthUsage, PowerRate } from '../calc/types';
import { GRID_COSTS, type Operator } from '../data/grid';
import { MONTH_SHARES } from '../data/profile';

export interface CurrentContract {
    readonly contract: Contract;

    /** A day as `YYYY-MM-DD`, or null for a contract that can end any day. */
    readonly endsOn: string | null;
}

export interface Household {
    /** Measured months, also when some are missing or incomplete. Null when only the totals of a year are known. */
    readonly months: readonly MonthUsage[] | null;

    readonly operator: Operator;
    readonly hasGas: boolean;
    readonly current: CurrentContract | null;
    readonly offers: readonly Contract[];
}

/** The totals of a year. */
export interface Amounts {
    readonly bought: number;

    /** The part of `bought` that falls in the low hours. */
    readonly lowShare: number;

    readonly feedIn: number;
    readonly gas: number;
}

export interface Profile {
    readonly usage: Amounts;
    readonly household: Household;
}

/** An average household with panels, to have something to show before anything is filled in. */
export const EXAMPLE: Profile = {
    usage: { bought: 2000, lowShare: 0.55, feedIn: 2200, gas: 1000 },
    household: { months: null, operator: 'liander', hasGas: true, current: null, offers: [] }
};

export function amountsOf(months: readonly MonthUsage[]): Amounts {
    const { normal, low, feedIn, gas } = totalUsage(wholeYear(months));
    const bought = normal + low;

    return { bought, lowShare: bought === 0 ? EXAMPLE.usage.lowShare : low / bought, feedIn, gas };
}

type Fields = Readonly<Record<string, unknown>>;

const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);
const isAmount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isPositive = (value: unknown): value is number => isAmount(value) && value >= 0;
const isDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

function isMonth(value: unknown): value is MonthUsage {
    if (!isFields(value)) {
        return false;
    }

    const share = MONTH_SHARES.find((entry) => entry.month === value.month);

    return (
        share !== undefined &&
        isAmount(value.days) &&
        value.days >= 1 &&
        value.days <= share.days &&
        [value.normal, value.low, value.feedIn, value.gas].every(isPositive)
    );
}

function isMonths(value: unknown): value is readonly MonthUsage[] {
    return Array.isArray(value) && value.length > 0 && value.every(isMonth) && new Set(value.map((entry) => entry.month)).size === value.length;
}

const isPowerRate = (value: unknown): value is PowerRate =>
    isFields(value) && (value.kind === 'fixed' ? isAmount(value.normal) && isAmount(value.low) : value.kind === 'dynamic' && isAmount(value.markup));

const isGasRate = (value: unknown): value is GasRate =>
    isFields(value) && (value.kind === 'fixed' ? isAmount(value.rate) : value.kind === 'dynamic' && isAmount(value.markup));

const isFeedIn = (value: unknown): value is FeedIn =>
    isFields(value) && (value.kind === 'fixed' ? isAmount(value.compensation) && isAmount(value.cost) : value.kind === 'dynamic' && isAmount(value.deduction));

function isOwnContract(value: unknown): value is Contract {
    return (
        isFields(value) &&
        typeof value.id === 'string' &&
        value.id.startsWith('own-') &&
        typeof value.supplier === 'string' &&
        typeof value.name === 'string' &&
        ['fixed', 'variable', 'dynamic'].includes(String(value.kind)) &&
        (value.months === null || (isAmount(value.months) && value.months >= 1)) &&
        isPowerRate(value.power) &&
        isGasRate(value.gas) &&
        isFeedIn(value.feedIn) &&
        isFields(value.standing) &&
        isAmount(value.standing.power) &&
        isAmount(value.standing.gas) &&
        isPositive(value.bonus) &&
        isFields(value.source) &&
        value.source.kind === 'personal' &&
        typeof value.source.label === 'string' &&
        isDay(value.source.checkedAt) &&
        value.source.url === undefined
    );
}

const isCurrent = (value: unknown): value is CurrentContract =>
    isFields(value) && isOwnContract(value.contract) && (value.endsOn === null || isDay(value.endsOn));

function isHousehold(value: unknown): value is Household {
    return (
        isFields(value) &&
        (value.months === null || isMonths(value.months)) &&
        typeof value.operator === 'string' &&
        Object.hasOwn(GRID_COSTS, value.operator) &&
        typeof value.hasGas === 'boolean' &&
        (value.current === null || isCurrent(value.current)) &&
        Array.isArray(value.offers) &&
        value.offers.every(isOwnContract)
    );
}

const isAmounts = (value: unknown): value is Amounts =>
    isFields(value) && [value.bought, value.feedIn, value.gas, value.lowShare].every(isPositive) && Number(value.lowShare) <= 1;

const FILE = { app: 'wattson', version: 1 } as const;

export function writeProfile({ usage, household }: Profile): string {
    return JSON.stringify({ ...FILE, usage, household }, null, 4);
}

/** Null when the text is no profile this version can read. */
export function readProfile(text: string): Profile | null {
    let value: unknown;

    try {
        value = JSON.parse(text);
    } catch {
        return null;
    }

    if (!isFields(value) || value.app !== FILE.app || value.version !== FILE.version || !isAmounts(value.usage) || !isHousehold(value.household)) {
        return null;
    }

    return { usage: value.usage, household: value.household };
}
