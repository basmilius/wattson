import { createChart } from '@adecore/charts';
import { Card } from '@adecore/ui';
import { ChartLine } from 'lucide-react';
import { monthlyCost } from '../calc/monthly';
import type { Ranked } from '../calc/ranking';
import type { Energy } from '../calc/split';
import type { Market } from '../calc/types';
import type { MonthUsage } from '../data/household';
import { euros } from '../format';
import { linesOf } from './lines';
import { TooltipRows, usageRows } from './TooltipRows';

interface MonthRow {
    readonly month: string;
    readonly amounts: readonly number[];
}

const MonthLines = createChart<MonthRow>();

interface MonthCostChartProps {
    readonly entries: readonly Ranked[];
    readonly months: readonly MonthUsage[];
    readonly market: Market;
    readonly energy: Energy;
}

export function MonthCostChart({ entries, months, market, energy }: MonthCostChartProps) {
    const costs = entries.map((entry) => monthlyCost(entry, months, market, energy));
    const rows = months.map(({ month }, index): MonthRow => ({ month, amounts: costs.map((cost) => cost[index]!) }));

    return (
        <Card.Root>
            <Card.Header title="Jouw keuze per maand" icon={ChartLine}>
                Naast elkaar
            </Card.Header>
            <Card.Body>
                <MonthLines.Root data={rows} x="month" label="Kosten per maand van de gekozen contracten" height={260} format={euros} y={{ include: [0] }}>
                    <MonthLines.Grid />
                    <MonthLines.YAxis ticks={4} />
                    <MonthLines.XAxis />
                    {linesOf(entries).map((line, index) => (
                        <MonthLines.Line key={line.id} value={(row) => row.amounts[index]} label={line.label} tone={line.tone} dashed={line.dashed} dots />
                    ))}
                    <MonthLines.Tooltip>
                        {({ x, index, values }) => (
                            <TooltipRows
                                title={String(x)}
                                rows={values.map(({ label, color, value }, line) => ({
                                    label,
                                    color,
                                    value: `${euros(value)}, ${euros(costs[line]!.reduce((sum, cost) => sum + cost, 0))} per jaar`
                                }))}
                                details={usageRows(months[index]!)}
                            />
                        )}
                    </MonthLines.Tooltip>
                    <MonthLines.Legend />
                </MonthLines.Root>
            </Card.Body>
            <Card.Footer>
                Wat je in die maand verbruikt, niet je termijnbedrag. Dynamisch rekent met de gemiddelde beursprijs van het jaar, dus in de winter kan het hoger
                uitvallen.
            </Card.Footer>
        </Card.Root>
    );
}
