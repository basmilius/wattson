import type { Contract, FeedIn, Market } from '../calc/types';
import { COMPARED, COMPARED_CHECKED_AT, type ComparedSupplier } from './compared';
import { COOLBLUE_CONTRACTS, COOLBLUE_MARKET } from './coolblue';
import { DYNAMIC, type DynamicSupplier } from './dynamic';

/**
 * Taxes of the Belastingplan 2027 and the 2027 tariffs of Liander for a connection up to 3x25A and gas up to 4,000 m³,
 * all including VAT.
 */
export const COSTS_2027: Omit<Market, 'spotPower' | 'spotFeedIn' | 'spotGas'> = {
    powerTax: 0.1065,
    gasTax: 0.7457,
    taxCredit: 628.69,
    gridPower: 582.45,
    gridGas: 296.35
};

/**
 * Power follows the forecast in Coolblue's own offer. Gas is Coolblue's one year rate less a common markup of 8 cents:
 * what the market expects now, where the average of 2026 was lower.
 */
export const DEFAULT_PRICES = {
    spotPower: COOLBLUE_MARKET.spotPower,
    spotFeedIn: COOLBLUE_MARKET.spotFeedIn,
    spotGas: 0.93
};

/** A rate checked before this day says little about an offer today. */
const FRESH_SINCE = '2026-10-01';

export const isStale = (contract: Contract): boolean => contract.source.checkedAt < FRESH_SINCE;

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
            power: { kind: 'fixed', normal: normal - COSTS_2027.powerTax, low: low - COSTS_2027.powerTax },
            gas: { kind: 'fixed', rate: gas - COSTS_2027.gasTax },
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

export const CONTRACTS: readonly Contract[] = [...COOLBLUE_CONTRACTS, ...COMPARED.flatMap(comparedContracts), ...DYNAMIC.map(dynamicContract)];
