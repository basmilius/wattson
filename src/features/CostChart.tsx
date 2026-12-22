import { createChart } from '@adecore/charts';
import { Card } from '@adecore/ui';
import { ChartBar } from 'lucide-react';
import { feedInYield, gasPrice, powerPrice } from '../calc/cost';
import type { Ranked } from '../calc/ranking';
import type { Market, Usage } from '../calc/types';
import { brandOf } from '../data/suppliers';
import { euros, PERIOD_LABELS, perPeriod, rate, type Period } from '../format';
import { extraOver, TooltipRows } from './TooltipRows';

interface CostRow {
    readonly id: string;
    readonly name: string;
    readonly color: string;
    readonly amount: number;
    readonly entry: Ranked;
}

const MAX_ROWS = 10;
const CostBars = createChart<CostRow>();

interface CostChartProps {
    /** The cheapest first. */
    readonly ranked: readonly Ranked[];
    readonly usage: Usage;
    readonly market: Market;
    readonly period: Period;
    readonly selected: string;
    onSelect(id: string): void;
}

export function CostChart({ ranked, usage, market, period, selected, onSelect }: CostChartProps) {
    const top = ranked.slice(0, MAX_ROWS);
    const own = ranked.filter((entry) => entry.contract.source.kind === 'personal' && !top.includes(entry)).slice(0, 3);

    const rows = [...top, ...own].map((entry): CostRow => {
        const { contract, cost } = entry;

        return {
            id: contract.id,
            entry,
            name: `${contract.supplier}, ${contract.name}`,
            color: brandOf(contract.supplier).color,
            amount: Math.round(perPeriod(cost.average, period))
        };
    });

    return (
        <Card.Root>
            <Card.Header title={own.length > 0 ? 'De tien goedkoopste en jouw aanbod' : 'De tien goedkoopste'} icon={ChartBar}>
                {PERIOD_LABELS[period]}
            </Card.Header>
            <Card.Body>
                {rows.length === 0 ? (
                    <p className="text-sm text-text-muted">Geen actuele contracten met deze filters.</p>
                ) : (
                    <CostBars.Root
                        data={rows}
                        x="id"
                        orientation="horizontal"
                        label="Goedkoopste contracten"
                        format={euros}
                        rowLabel={(row) => row.name}
                        selected={[selected]}
                        onActivate={(row) => onSelect(row.id)}
                    >
                        <CostBars.Grid />
                        <CostBars.YAxis ticks={3} />
                        <CostBars.XAxis format={(id) => rows.find((row) => row.id === id)?.name ?? ''} />
                        <CostBars.Bar value="amount" label={PERIOD_LABELS[period]} tone={(row) => ({ color: row.color })} dimOpacity={0.8} valueLabels />
                        <CostBars.Tooltip>
                            {({ row: { name, entry } }) => (
                                <TooltipRows
                                    title={name}
                                    rows={[
                                        { label: 'Per jaar', value: euros(entry.cost.average) },
                                        { label: 'Per maand', value: euros(entry.cost.average / 12) },
                                        { label: 'Verschil per jaar', value: extraOver(entry.cost.average, ranked[0]!.cost.average) },
                                        { label: 'Zonder bonus', value: euros(entry.cost.total) }
                                    ]}
                                    details={[
                                        { label: 'Stroom per kWh', value: rate(powerPrice(entry.contract, usage, market)) },
                                        { label: 'Gas per m³', value: rate(gasPrice(entry.contract, market)) },
                                        { label: 'Netto per teruggeleverde kWh', value: rate(feedInYield(entry.contract, market)) },
                                        { label: 'Welkomstbonus, eenmalig', value: euros(entry.contract.bonus) }
                                    ]}
                                />
                            )}
                        </CostBars.Tooltip>
                    </CostBars.Root>
                )}
            </Card.Body>
        </Card.Root>
    );
}
