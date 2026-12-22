import { CardGrid } from '@adecore/ui';
import { useState } from 'react';
import type { Ranked } from '../calc/ranking';
import { rankByPart, type Energy } from '../calc/split';
import type { Market } from '../calc/types';
import type { MonthUsage } from '../data/household';
import { EnergyPicker } from './EnergyPicker';
import { MonthCostChart } from './MonthCostChart';
import { MonthHeatmap } from './MonthHeatmap';
import { SupplierMonthChart } from './SupplierMonthChart';

interface MonthsTabProps {
    readonly ranked: readonly Ranked[];
    readonly columns: readonly Ranked[];
    readonly months: readonly MonthUsage[];
    readonly gas: number;
    readonly market: Market;
}

export function MonthsTab({ ranked, columns, months, gas, market }: MonthsTabProps) {
    const [energy, setEnergy] = useState<Energy>('both');
    const ordered = rankByPart(ranked, energy, gas, market);

    return (
        <CardGrid columns={1}>
            <div className="flex flex-wrap items-center gap-3">
                <EnergyPicker value={energy} onValueChange={setEnergy} />
                {energy !== 'both' && <p className="text-xs text-text-muted">Zonder welkomstbonus, met de eigen vaste kosten en het netbeheer.</p>}
            </div>
            <SupplierMonthChart ranked={ordered} months={months} market={market} energy={energy} />
            <MonthHeatmap ranked={ordered} months={months} market={market} energy={energy} />
            <MonthCostChart entries={columns} months={months} market={market} energy={energy} />
        </CardGrid>
    );
}
