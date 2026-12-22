import { gasPrice } from './cost';
import type { Ranked } from './ranking';
import type { Contract, Market } from './types';

export type Energy = 'both' | 'power' | 'gas';

/** Everything on the bill that belongs to gas: delivery, tax, standing charge and grid. */
export function gasPart(contract: Contract, gas: number, market: Market): number {
    return gas * gasPrice(contract, market) + contract.standing.gas * 12 + market.gridGas;
}

/**
 * A year of one kind of energy. The tax credit belongs to power, as on the bill. The bonus only counts for both
 * together, since suppliers offer it for power and gas at once.
 */
export function partCost({ contract, cost }: Ranked, energy: Energy, gas: number, market: Market): number {
    if (energy === 'both') {
        return cost.average;
    }

    const part = gasPart(contract, gas, market);

    return energy === 'gas' ? part : cost.total - part;
}

export function rankByPart(ranked: readonly Ranked[], energy: Energy, gas: number, market: Market): readonly Ranked[] {
    return ranked.toSorted((a, b) => partCost(a, energy, gas, market) - partCost(b, energy, gas, market));
}
