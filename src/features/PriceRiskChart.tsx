import { createChart } from '@adecore/charts';
import { Card } from '@adecore/ui';
import { formatDecimal } from '@adecore/ui/format';
import { TrendingUp } from 'lucide-react';
import { costAtPrice } from '../calc/monthly';
import type { Ranked } from '../calc/ranking';
import type { Market, Usage } from '../calc/types';
import { euros, PERIOD_LABELS, perPeriod, type Period } from '../format';
import { linesOf } from './lines';
import { bothPeriods, TooltipRows } from './TooltipRows';

interface PriceRow {
    readonly cents: number;
    readonly amounts: readonly number[];
}

/** In cents per kWh. */
const PRICES = Array.from({ length: 15 }, (_, index) => 5 + index * 2.5);
const CENTS = 100;

const PriceLines = createChart<PriceRow>();

interface PriceRiskChartProps {
    readonly entries: readonly Ranked[];
    readonly usage: Usage;
    readonly market: Market;
    readonly period: Period;
}

export function PriceRiskChart({ entries, usage, market, period }: PriceRiskChartProps) {
    const rows = PRICES.map((cents): PriceRow => ({
        cents,
        amounts: entries.map((entry) => perPeriod(costAtPrice(entry, cents / CENTS, usage, market), period))
    }));

    return (
        <Card.Root>
            <Card.Header title="Als de stroomprijs verandert" icon={TrendingUp}>
                {PERIOD_LABELS[period]}
            </Card.Header>
            <Card.Body>
                <PriceLines.Root data={rows} x="cents" xScale="linear" label="Kosten bij een andere beursprijs" height={260} format={euros}>
                    <PriceLines.Grid />
                    <PriceLines.YAxis ticks={4} />
                    <PriceLines.XAxis format={(cents) => `${cents} ct`} />
                    {linesOf(entries).map((line, index) => (
                        <PriceLines.Line key={line.id} value={(row) => row.amounts[index]} label={line.label} tone={line.tone} dashed={line.dashed} />
                    ))}
                    <PriceLines.Marker at={market.spotPower * CENTS} label="Nu verwacht" tone="muted" />
                    <PriceLines.Tooltip>
                        {({ row, values }) => (
                            <TooltipRows
                                title={`Beursprijs ${formatDecimal(row.cents)} ct per kWh`}
                                rows={values.map(({ label, color, value }) => ({
                                    label,
                                    color,
                                    value: bothPeriods(period === 'month' ? value * 12 : value)
                                }))}
                            />
                        )}
                    </PriceLines.Tooltip>
                    <PriceLines.Legend />
                </PriceLines.Root>
            </Card.Body>
            <Card.Footer>Gemiddelde beursprijs per kWh die je koopt. Gas en teruglevering blijven gelijk. Een vlakke lijn is een vast tarief.</Card.Footer>
        </Card.Root>
    );
}
