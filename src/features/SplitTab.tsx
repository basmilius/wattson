import { createChart } from '@adecore/charts';
import { Card, CardGrid, StatStrip } from '@adecore/ui';
import { Flame, Layers, Zap, type LucideIcon } from 'lucide-react';
import { firstPerSupplier } from '../calc/monthly';
import type { Ranked } from '../calc/ranking';
import { partCost, rankByPart, type Energy } from '../calc/split';
import type { Contract, Market } from '../calc/types';
import { brandOf } from '../data/suppliers';
import { euros, PERIOD_LABELS, perPeriod, type Period } from '../format';
import { bothPeriods, extraOver, TooltipRows } from './TooltipRows';

const MAX_ROWS = 10;

interface PartRow {
    readonly id: string;
    readonly name: string;
    readonly color: string;
    readonly power: number;
    readonly gas: number;
}

const PartBars = createChart<PartRow>();

const nameOf = ({ supplier, name }: Contract): string => `${supplier}, ${name}`;

interface SplitTabProps {
    /** The cheapest first. */
    readonly ranked: readonly Ranked[];
    readonly gas: number;
    readonly market: Market;
    readonly period: Period;
}

export function SplitTab({ ranked, gas, market, period }: SplitTabProps) {
    const amount = (value: number): string => euros(perPeriod(value, period));
    const yearly = (value: number): number => (period === 'month' ? value * 12 : value);
    const partOf = (entry: Ranked, energy: Energy): number => partCost(entry, energy, gas, market);
    const rowOf = (entry: Ranked): PartRow => ({
        id: entry.contract.id,
        name: nameOf(entry.contract),
        color: brandOf(entry.contract.supplier).color,
        power: perPeriod(partOf(entry, 'power'), period),
        gas: perPeriod(partOf(entry, 'gas'), period)
    });

    const byPower = rankByPart(ranked, 'power', gas, market);
    const byGas = rankByPart(ranked, 'gas', gas, market);
    const plain = ranked.toSorted((a, b) => a.cost.total - b.cost.total);

    const together = ranked[0]!;
    const withoutBonus = plain[0]!;
    const apart = partOf(byPower[0]!, 'power') + partOf(byGas[0]!, 'gas');
    const difference = apart - together.cost.average;

    const partCard = (title: string, icon: LucideIcon, energy: 'power' | 'gas', order: readonly Ranked[]) => {
        const rows = firstPerSupplier(order).slice(0, MAX_ROWS).map(rowOf);

        return (
            <Card.Root>
                <Card.Header title={title} icon={icon}>
                    {PERIOD_LABELS[period]}
                </Card.Header>
                <Card.Body>
                    <PartBars.Root data={rows} x="id" orientation="horizontal" label={title} format={euros} rowLabel={(row) => row.name}>
                        <PartBars.Grid />
                        <PartBars.YAxis ticks={3} />
                        <PartBars.XAxis format={(id) => rows.find((row) => row.id === id)?.name ?? ''} />
                        <PartBars.Bar value={energy} label={PERIOD_LABELS[period]} tone={(row) => ({ color: row.color })} valueLabels />
                        <PartBars.Tooltip>
                            {({ row }) => (
                                <TooltipRows
                                    title={row.name}
                                    rows={[
                                        { label: 'Per jaar', value: euros(yearly(row[energy])) },
                                        { label: 'Per maand', value: euros(yearly(row[energy]) / 12) },
                                        { label: 'Verschil per jaar', value: extraOver(yearly(row[energy]), yearly(rows[0]![energy])) }
                                    ]}
                                />
                            )}
                        </PartBars.Tooltip>
                    </PartBars.Root>
                </Card.Body>
            </Card.Root>
        );
    };

    const totals = plain.slice(0, MAX_ROWS).map(rowOf);

    return (
        <CardGrid columns={1}>
            <StatStrip.Root>
                <StatStrip.Item label="Samen, met bonus" value={amount(together.cost.average)} note={nameOf(together.contract)} />
                <StatStrip.Item label="Samen, zonder bonus" value={amount(withoutBonus.cost.total)} note={nameOf(withoutBonus.contract)} />
                <StatStrip.Item
                    label="Apart, zonder bonus"
                    value={amount(apart)}
                    note={`Stroom ${byPower[0]!.contract.supplier}, gas ${byGas[0]!.contract.supplier}`}
                />
                <StatStrip.Item
                    label="Apart in plaats van samen"
                    value={amount(Math.abs(difference))}
                    note={difference > 0 ? 'Duurder dan samen met bonus' : 'Goedkoper dan samen met bonus'}
                />
            </StatStrip.Root>

            <CardGrid columns={2}>
                {partCard('Goedkoopste stroom', Zap, 'power', byPower)}
                {partCard('Goedkoopste gas', Flame, 'gas', byGas)}
            </CardGrid>

            <Card.Root>
                <Card.Header title="Waar gaat je geld heen?" icon={Layers}>
                    {`${PERIOD_LABELS[period]}, zonder bonus`}
                </Card.Header>
                <Card.Body>
                    <PartBars.Root data={totals} x="id" orientation="horizontal" label="Stroom en gas per contract" format={euros} rowLabel={(row) => row.name}>
                        <PartBars.Grid />
                        <PartBars.YAxis ticks={4} />
                        <PartBars.XAxis format={(id) => totals.find((row) => row.id === id)?.name ?? ''} />
                        <PartBars.Bars stack>
                            <PartBars.Bar value="power" label="Stroom" tone="accent" />
                            <PartBars.Bar value="gas" label="Gas" tone="needsYou" />
                        </PartBars.Bars>
                        <PartBars.Tooltip>
                            {({ row, values }) => {
                                const total = yearly(row.power + row.gas);

                                return (
                                    <TooltipRows
                                        title={row.name}
                                        rows={values.map(({ label, color, value }) => ({
                                            label: `${label}, ${Math.round((yearly(value) / total) * 100)}%`,
                                            color,
                                            value: bothPeriods(yearly(value))
                                        }))}
                                        details={[
                                            { label: 'Totaal', value: bothPeriods(total) },
                                            { label: 'Verschil per jaar', value: extraOver(total, withoutBonus.cost.total) }
                                        ]}
                                    />
                                );
                            }}
                        </PartBars.Tooltip>
                        <PartBars.Legend />
                    </PartBars.Root>
                </Card.Body>
                <Card.Footer>
                    Met vaste kosten, netbeheer en belasting. Stroom is na teruglevering en de belastingkorting. Of een leverancier stroom of gas ook los
                    levert, is niet nagegaan.
                </Card.Footer>
            </Card.Root>
        </CardGrid>
    );
}
