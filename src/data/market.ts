import type { Contract, FeedIn, Market } from '../calc/types';
import { COMPARED, COMPARED_CHECKED_AT, type ComparedSupplier } from './compared';
import { DYNAMIC, type DynamicSupplier } from './dynamic';
import { GRID_COSTS, type Operator } from './grid';

type Prices = Pick<Market, 'spotPower' | 'spotFeedIn' | 'spotGas'>;

/** The Belastingplan 2027, including VAT. */
const TAXES_2027 = {
    powerTax: 0.1065,
    gasTax: 0.7457,
    taxCredit: 628.69
};

/**
 * Power follows the forecast a supplier put in its offers of December 2026. Gas is a common one year rate less a markup
 * of 8 cents: what the market expects now, where the average of 2026 was lower.
 */
export const DEFAULT_PRICES: Prices = { spotPower: 0.188639, spotFeedIn: 0.0598, spotGas: 0.93 };

export function marketOf(operator: Operator, hasGas = true, prices: Prices = DEFAULT_PRICES): Market {
    const { power, gas } = GRID_COSTS[operator];

    return { ...TAXES_2027, ...prices, gridPower: power, gridGas: hasGas ? gas : 0 };
}

/** A rate checked before this day says little about an offer today. */
const FRESH_SINCE = '2026-10-01';

/** A contract the visitor filled in is theirs, whatever its date. */
export const isStale = ({ source }: Contract): boolean => source.kind !== 'personal' && source.checkedAt < FRESH_SINCE;

const hostOf = (url: string): string => new URL(url).hostname.replace('www.', '');

const middle = ([low, high]: readonly [number, number]): number => (low + high) / 2;

const offerName = (months: number | null): string => (months === null ? 'Variabel' : `${months / 12} jaar vast`);

function comparedContracts(entry: ComparedSupplier): readonly Contract[] {
    return entry.offers.map(([months, normal, gas, low = normal]): Contract => {
        const known = entry.feedIn[months ?? 'variable'];
        const [compensation, net] = known ?? entry.feedIn[12] ?? [0, 0];
        const lowestNet = known === undefined ? Math.min(0, entry.lowestNet ?? 0) : entry.lowestNet;
        const feedInAt = (yieldPerKwh: number): FeedIn => ({ kind: 'fixed', compensation, cost: compensation - yieldPerKwh });

        return {
            id: `${entry.slug}-${months ?? 'variable'}`,
            supplier: entry.supplier,
            name: offerName(months),
            kind: months === null ? 'variable' : 'fixed',
            months,
            power: { kind: 'fixed', normal: normal - TAXES_2027.powerTax, low: low - TAXES_2027.powerTax },
            gas: { kind: 'fixed', rate: gas - TAXES_2027.gasTax },
            feedIn: feedInAt(net),
            cautiousFeedIn: lowestNet !== undefined && lowestNet < net ? feedInAt(lowestNet) : undefined,
            standing: { power: middle(entry.standingPower), gas: middle(entry.standingGas) },
            bonus: months === null ? 0 : (entry.bonus?.[months] ?? 0),
            source: {
                kind: 'comparison',
                label: hostOf(entry.url),
                checkedAt: COMPARED_CHECKED_AT,
                url: entry.url
            },
            note: [
                'Vaste kosten zijn het midden van een bandbreedte.',
                known === undefined ? 'Teruglevering is onbekend voor deze looptijd en overgenomen van het contract van 1 jaar.' : '',
                entry.bonus !== undefined && months !== null ? 'De bonus komt van Keuze.nl en is niet bij de leverancier bevestigd.' : '',
                entry.note
            ]
                .filter(Boolean)
                .join(' ')
        };
    });
}

const DYNAMIC_OVERVIEW = 'https://www.energievergelijk.nl/onderwerpen/dynamisch-energiecontract';
const VAT = 1.21;

function dynamicContract(entry: DynamicSupplier): Contract {
    const url = entry.url ?? DYNAMIC_OVERVIEW;

    return {
        id: `${entry.slug}-dynamic`,
        supplier: entry.supplier,
        name: 'Dynamisch',
        kind: 'dynamic',
        months: null,
        power: { kind: 'dynamic', markup: entry.markupPower },
        gas: { kind: 'dynamic', markup: entry.markupGas },
        feedIn: { kind: 'dynamic', deduction: entry.deduction ?? entry.markupPower / VAT, bonusShare: entry.bonusShare },
        cautiousFeedIn: entry.cautious && { kind: 'dynamic', ...entry.cautious },
        standing: { power: entry.standing / 2, gas: entry.standing / 2 },
        bonus: entry.bonus,
        source: {
            kind: 'comparison',
            label: hostOf(url),
            checkedAt: entry.checkedAt ?? COMPARED_CHECKED_AT,
            url
        },
        note: [entry.note, entry.deduction === undefined ? 'De inhouding op teruglevering is een aanname.' : ''].filter(Boolean).join(' ')
    };
}

export const CONTRACTS: readonly Contract[] = [...COMPARED.flatMap(comparedContracts), ...DYNAMIC.map(dynamicContract)];
