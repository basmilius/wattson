import { Heatmap } from '@adecore/charts';
import { Card, Segmented } from '@adecore/ui';
import { Grid3x3 } from 'lucide-react';
import { useState } from 'react';
import { firstPerSupplier, monthlyCost } from '../calc/monthly';
import type { Ranked } from '../calc/ranking';
import type { Energy } from '../calc/split';
import type { Market } from '../calc/types';
import type { MonthUsage } from '../data/household';
import { euros } from '../format';

type Reading = 'amount' | 'extra';

const READINGS: readonly { id: Reading; label: string }[] = [
    { id: 'amount', label: 'Bedrag' },
    { id: 'extra', label: 'Duurder dan de goedkoopste' }
];

interface MonthHeatmapProps {
    /** The cheapest first. */
    readonly ranked: readonly Ranked[];
    readonly months: readonly MonthUsage[];
    readonly market: Market;
    readonly energy: Energy;
}

export function MonthHeatmap({ ranked, months, market, energy }: MonthHeatmapProps) {
    const [reading, setReading] = useState<Reading>('extra');
    const entries = firstPerSupplier(ranked);
    const amounts = entries.map((entry) => monthlyCost(entry, months, market, energy));
    const cheapest = months.map((_, index) => Math.min(...amounts.map((row) => row[index]!)));
    const values = reading === 'amount' ? amounts : amounts.map((row) => row.map((value, index) => value - cheapest[index]!));

    return (
        <Card.Root>
            <Card.Header title="Verschil per maand" icon={Grid3x3}>
                <Segmented label="Weergave" size="sm" options={READINGS} value={reading} onValueChange={setReading} />
            </Card.Header>
            <Card.Body>
                <Heatmap
                    rows={entries.map(({ contract }) => ({ key: contract.id, label: `${contract.supplier}, ${contract.name}` }))}
                    columns={months.map(({ month }) => ({ key: month, label: month }))}
                    values={values}
                    label="Kosten per maand per leverancier"
                    valueLabel={reading === 'amount' ? 'Kosten' : 'Extra kosten'}
                    format={euros}
                    cellHeight={22}
                    legend
                />
            </Card.Body>
            <Card.Footer>Van elke leverancier het goedkoopste contract, met het goedkoopste jaar bovenaan.</Card.Footer>
        </Card.Root>
    );
}
