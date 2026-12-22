import { createChart, SeriesLegend } from '@adecore/charts';
import { Button, Card } from '@adecore/ui';
import { ChartSpline } from 'lucide-react';
import { useState } from 'react';
import { firstPerSupplier, monthlyCost } from '../calc/monthly';
import type { Ranked } from '../calc/ranking';
import type { Energy } from '../calc/split';
import type { Market } from '../calc/types';
import type { MonthUsage } from '../data/household';
import { brandOf } from '../data/suppliers';
import { euros } from '../format';
import { TooltipRows, usageRows } from './TooltipRows';

interface MonthRow {
    readonly month: string;
    readonly amounts: Readonly<Record<string, number>>;
}

const TOOLTIP_ROWS = 8;
const SupplierLines = createChart<MonthRow>();

interface SupplierMonthChartProps {
    /** The cheapest first. */
    readonly ranked: readonly Ranked[];
    readonly months: readonly MonthUsage[];
    readonly market: Market;
    readonly energy: Energy;
}

export function SupplierMonthChart({ ranked, months, market, energy }: SupplierMonthChartProps) {
    const [hidden, setHidden] = useState<readonly string[]>([]);
    const [highlighted, setHighlighted] = useState<string | null>(null);

    const suppliers = firstPerSupplier(ranked).map((entry) => {
        const { supplier, name } = entry.contract;

        return {
            key: supplier,
            label: supplier,
            name: `${supplier}, ${name}`,
            color: brandOf(supplier).color,
            costs: monthlyCost(entry, months, market, energy)
        };
    });

    const shown = suppliers.filter((supplier) => !hidden.includes(supplier.key));
    const rows = months.map(({ month }, index): MonthRow => ({ month, amounts: Object.fromEntries(suppliers.map(({ key, costs }) => [key, costs[index]!])) }));

    return (
        <Card.Root>
            <Card.Header title="Alle leveranciers per maand" icon={ChartSpline}>
                <Button size="sm" variant="ghost" onClick={() => setHidden(hidden.length === 0 ? suppliers.map(({ key }) => key) : [])}>
                    {hidden.length === 0 ? 'Alles verbergen' : 'Alles tonen'}
                </Button>
            </Card.Header>
            <Card.Body className="grid gap-4 md:grid-cols-[minmax(0,1fr)_200px]">
                <SupplierLines.Root data={rows} x="month" label="Kosten per maand van elke leverancier" height={420} format={euros}>
                    <SupplierLines.Grid />
                    <SupplierLines.YAxis ticks={6} />
                    <SupplierLines.XAxis />
                    {shown.map(({ key, name, color }) => (
                        <SupplierLines.Line
                            key={key}
                            value={(row) => row.amounts[key]}
                            label={name}
                            tone={{ color }}
                            width={highlighted === key ? 2 : 1}
                            className={highlighted === null || highlighted === key ? undefined : 'opacity-15'}
                        />
                    ))}
                    <SupplierLines.Tooltip>
                        {({ x, index, values }) => {
                            const sorted = values.toSorted((a, b) => a.value - b.value);
                            const more = sorted.length - TOOLTIP_ROWS;

                            return (
                                <TooltipRows
                                    title={`${x}, goedkoopste eerst`}
                                    rows={sorted.slice(0, TOOLTIP_ROWS).map(({ label, color, value }, place) => ({
                                        label,
                                        color,
                                        value: place === 0 ? euros(value) : `${euros(value)} (+${euros(value - sorted[0]!.value)})`
                                    }))}
                                    details={usageRows(months[index]!)}
                                    note={more > 0 ? `En nog ${more} duurdere, tot ${euros(sorted.at(-1)!.value)}` : undefined}
                                />
                            );
                        }}
                    </SupplierLines.Tooltip>
                </SupplierLines.Root>
                <SeriesLegend
                    className="max-h-[420px] overflow-y-auto"
                    items={suppliers}
                    label="Leveranciers"
                    hidden={hidden}
                    onHiddenChange={setHidden}
                    highlighted={highlighted}
                    onHighlightedChange={setHighlighted}
                    search={false}
                    size="sm"
                />
            </Card.Body>
            <Card.Footer>Van elke leverancier het goedkoopste contract. Wijs een naam aan om die lijn te volgen, klik om hem te verbergen.</Card.Footer>
        </Card.Root>
    );
}
