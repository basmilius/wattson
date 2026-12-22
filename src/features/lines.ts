import type { Ranked } from '../calc/ranking';
import { brandOf } from '../data/suppliers';

export interface ContractLine {
    readonly id: string;
    readonly label: string;
    readonly tone: { readonly color: string };

    /** Tells a second contract of the same supplier apart, which has the same color. */
    readonly dashed: boolean;
}

export function linesOf(entries: readonly Ranked[]): readonly ContractLine[] {
    return entries.map(({ contract }, index) => ({
        id: contract.id,
        label: `${contract.supplier}, ${contract.name}`,
        tone: { color: brandOf(contract.supplier).color },
        dashed: entries.slice(0, index).some((entry) => entry.contract.supplier === contract.supplier)
    }));
}
