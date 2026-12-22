import { createChart } from '@adecore/charts';
import { Banner, Card, CardGrid, Segmented, StatStrip, Table } from '@adecore/ui';
import { formatDecimal, formatNumber } from '@adecore/ui/format';
import { BatteryCharging, ChartColumn, PiggyBank, Scale, Table2 } from 'lucide-react';
import { useState } from 'react';
import { HOME_BATTERY, PLUG_BATTERY, type BatteryType } from '../calc/battery';
import { monthlyUsage } from '../calc/monthly';
import { batteryBalance, batterySaving, HORIZON, paybackYears, type BatteryCase } from '../calc/payback';
import { rankContracts, type Ranked } from '../calc/ranking';
import type { BonusBasis, Contract, Market, Usage } from '../calc/types';
import type { MonthUsage } from '../data/household';
import { euros } from '../format';
import type { BatteryKind } from '../state/scenario';
import { linesOf } from './lines';
import { bothPeriods, TooltipRows } from './TooltipRows';

interface Model {
    readonly id: BatteryKind;
    readonly label: string;
    readonly type: BatteryType;
    readonly tone: 'accent' | 'needsYou';

    /** What the chart and the table of sizes and prices run through. */
    readonly sizes: readonly number[];
    readonly tableSizes: readonly number[];
    readonly tablePrices: readonly number[];
}

const MODELS: readonly Model[] = [
    {
        id: 'home',
        label: 'Vaste batterij',
        type: HOME_BATTERY,
        tone: 'accent',
        sizes: Array.from({ length: 11 }, (_, index) => index * 2),
        tableSizes: [2, 5, 10, 15, 20],
        tablePrices: [2000, 4000, 6000, 8000, 10000]
    },
    {
        id: 'plug',
        label: 'Stekkerbatterij',
        type: PLUG_BATTERY,
        tone: 'needsYou',
        sizes: Array.from({ length: 11 }, (_, index) => index),
        tableSizes: [2, 3, 5, 8, 10],
        tablePrices: [800, 1000, 1400, 1800, 2200]
    }
];

type Flow = 'bought' | 'feedIn';

const FLOWS: readonly { id: Flow; label: string }[] = [
    { id: 'bought', label: 'Van het net' },
    { id: 'feedIn', label: 'Teruggeleverd' }
];

interface LineRow {
    readonly x: number;
    readonly amounts: readonly number[];
}

interface FlowRow {
    readonly month: string;
    readonly without: number;
    readonly with: number;
}

const BatteryLines = createChart<LineRow>();
const FlowBars = createChart<FlowRow>();

const yearsLabel = (years: number | null): string => (years === null ? `Niet binnen ${HORIZON} jaar` : `${formatDecimal(years)} jaar`);

const kwh = (value: number): string => `${formatNumber(Math.round(value))} kWh`;

const balanceLabel = (value: number): string => (value < 0 ? `nog ${euros(-value)} te gaan` : `${euros(value)} winst`);

const flowOf = (month: MonthUsage, flow: Flow): number => (flow === 'bought' ? month.normal + month.low : month.feedIn);

interface Purchase {
    readonly capacity: number;
    readonly price: number;
}

interface BatteryTabProps {
    /** The picked contract first. */
    readonly entries: readonly Ranked[];
    readonly contracts: readonly Contract[];

    /** Without a battery. */
    readonly usage: Usage;
    readonly measured: readonly MonthUsage[];
    readonly market: Market;
    readonly bonusBasis: BonusBasis;

    /** The battery that is on. Without one there is only the comparison of both. */
    readonly kind: BatteryKind | 'none';

    readonly home: Purchase;
    readonly plug: Purchase;
    readonly growth: number;
}

export function BatteryTab({ kind, ...props }: BatteryTabProps) {
    return (
        <CardGrid columns={1}>
            {kind === 'none' ? (
                <Banner
                    placement="inline"
                    icon={BatteryCharging}
                    tone="neutral"
                    message="Beide batterijen staan uit. Zet er links een aan om te zien wat die per maand en per contract doet."
                />
            ) : (
                <BatteryDetails kind={kind} {...props} />
            )}
            <BatteryComparison {...props} />
        </CardGrid>
    );
}

type ComparisonProps = Pick<BatteryTabProps, 'entries' | 'usage' | 'measured' | 'market' | 'home' | 'plug' | 'growth'>;

function BatteryComparison({ entries, usage, measured, market, home, plug, growth }: ComparisonProps) {
    const purchases = { home, plug };
    const picked = entries[0]!.contract;

    const versus = MODELS.map((entry) => {
        const purchase = purchases[entry.id];
        const own: BatteryCase = { contract: picked, usage, months: measured, market, growth, type: entry.type };

        return { ...entry, ...purchase, saving: batterySaving(own, purchase.capacity), balance: batteryBalance(own, purchase.capacity, purchase.price) };
    });

    const versusRows = Array.from({ length: HORIZON + 1 }, (_, year): LineRow => ({ x: year, amounts: versus.map(({ balance }) => balance[year]!) }));

    const versusRow = (label: string, valueOf: (entry: (typeof versus)[number]) => string) => (
        <Table.Row key={label}>
            <Table.Cell>{label}</Table.Cell>
            {versus.map((entry) => (
                <Table.Cell key={entry.id}>{valueOf(entry)}</Table.Cell>
            ))}
        </Table.Row>
    );

    return (
        <Card.Root>
            <Card.Header title="Vast of stekker?" icon={Scale}>
                {`${picked.supplier}, ${picked.name}`}
            </Card.Header>
            <Card.Body>
                <BatteryLines.Root data={versusRows} x="x" xScale="linear" label="Saldo van beide batterijen per jaar" height={240} format={euros}>
                    <BatteryLines.Grid />
                    <BatteryLines.YAxis ticks={5} />
                    <BatteryLines.XAxis format={(year) => `${year} jaar`} />
                    {versus.map(({ id, label, tone }, index) => (
                        <BatteryLines.Line key={id} value={(row) => row.amounts[index]} label={label} tone={tone} />
                    ))}
                    <BatteryLines.Rule value={0} label="Terugverdiend" tone="muted" dashed />
                    <BatteryLines.Tooltip>
                        {({ row, values }) => (
                            <TooltipRows
                                title={row.x === 0 ? 'Bij aanschaf' : `Na ${row.x} jaar`}
                                rows={values.map(({ label, color, value }) => ({ label, color, value: balanceLabel(value) }))}
                            />
                        )}
                    </BatteryLines.Tooltip>
                    <BatteryLines.Legend />
                </BatteryLines.Root>
            </Card.Body>
            <Card.Body flush>
                <Table.Root
                    label="Vaste batterij en stekkerbatterij naast elkaar"
                    density="compact"
                    columns={[{ width: 'minmax(0,1.4fr)' }, ...versus.map(() => ({ width: 'minmax(0,1fr)', align: 'end' as const }))]}
                >
                    <Table.Head>
                        <Table.Column>Per batterij</Table.Column>
                        {versus.map(({ id, label }) => (
                            <Table.Column key={id}>{label}</Table.Column>
                        ))}
                    </Table.Head>
                    {versusRow('Grootte', (entry) => kwh(entry.capacity))}
                    {versusRow('Aanschaf', (entry) => euros(entry.price))}
                    {versusRow('Prijs per kWh opslag', (entry) => euros(entry.price / entry.capacity))}
                    {versusRow('Besparing in het eerste jaar', (entry) => euros(entry.saving))}
                    {versusRow('Terugverdiend na', (entry) => yearsLabel(paybackYears(entry.balance)))}
                    {versusRow('Saldo na 10 jaar', (entry) => euros(entry.balance[10]!))}
                    {versusRow('Saldo na 15 jaar', (entry) => euros(entry.balance[15]!))}
                </Table.Root>
            </Card.Body>
            <Card.Footer>De stekkerbatterij rekent met 85% rendement en 800 watt, de vaste met 90% en zonder grens aan het vermogen.</Card.Footer>
        </Card.Root>
    );
}

interface DetailsProps extends BatteryTabProps {
    readonly kind: BatteryKind;
}

function BatteryDetails({ entries, contracts, usage, measured, market, bonusBasis, kind, home, plug, growth }: DetailsProps) {
    const [flow, setFlow] = useState<Flow>('bought');

    const purchases = { home, plug };
    const model = MODELS.find((entry) => entry.id === kind)!;
    const { capacity: size, price } = purchases[kind];
    const picked = entries[0]!.contract;
    const lines = linesOf(entries);
    const caseOf = (contract: Contract): BatteryCase => ({ contract, usage, months: measured, market, growth, type: model.type });

    const plain = monthlyUsage(usage, measured, 0);
    const stored = monthlyUsage(usage, measured, size, model.type);
    const flows = plain.map((month, index): FlowRow => ({ month: month.month, without: flowOf(month, flow), with: flowOf(stored[index]!, flow) }));
    const lessBought = plain.reduce((sum, month, index) => sum + flowOf(month, 'bought') - flowOf(stored[index]!, 'bought'), 0);

    const balances = entries.map(({ contract }) => batteryBalance(caseOf(contract), size, price));
    const balanceRows = Array.from({ length: HORIZON + 1 }, (_, year): LineRow => ({ x: year, amounts: balances.map((balance) => balance[year]!) }));
    const savingRows = model.sizes.map((x): LineRow => ({ x, amounts: entries.map(({ contract }) => batterySaving(caseOf(contract), x)) }));

    const best = rankContracts(contracts, usage, market, bonusBasis)
        .map((entry) => ({ ...entry, average: entry.cost.average - batterySaving(caseOf(entry.contract), size) }))
        .toSorted((a, b) => a.average - b.average)[0]!;

    return (
        <CardGrid columns={1}>
            <StatStrip.Root>
                <StatStrip.Item label="Terugverdiend na" value={yearsLabel(paybackYears(balances[0]!))} note={`${picked.supplier}, ${picked.name}`} />
                <StatStrip.Item label="Besparing" value={`${euros(batterySaving(caseOf(picked), size))} per jaar`} note="In het eerste jaar" />
                <StatStrip.Item label="Minder van het net" value={`${formatNumber(Math.round(lessBought))} kWh`} note="Per jaar" />
                <StatStrip.Item
                    label="Goedkoopst met batterij"
                    value={`${euros(best.average)} per jaar`}
                    note={`${best.contract.supplier}, ${best.contract.name}, zonder aanschaf`}
                />
            </StatStrip.Root>

            <Card.Root>
                <Card.Header title="Wanneer heb je hem terugverdiend?" icon={PiggyBank}>
                    {`${model.label}, ${size} kWh voor ${euros(price)}`}
                </Card.Header>
                <Card.Body>
                    <BatteryLines.Root data={balanceRows} x="x" xScale="linear" label="Saldo van de batterij per jaar" height={280} format={euros}>
                        <BatteryLines.Grid />
                        <BatteryLines.YAxis ticks={5} />
                        <BatteryLines.XAxis format={(year) => `${year} jaar`} />
                        {lines.map((line, index) => (
                            <BatteryLines.Line key={line.id} value={(row) => row.amounts[index]} label={line.label} tone={line.tone} dashed={line.dashed} />
                        ))}
                        <BatteryLines.Rule value={0} label="Terugverdiend" tone="muted" dashed />
                        <BatteryLines.Tooltip>
                            {({ row, values }) => (
                                <TooltipRows
                                    title={row.x === 0 ? 'Bij aanschaf' : `Na ${row.x} jaar`}
                                    rows={values.map(({ label, color, value }) => ({
                                        label,
                                        color,
                                        value: balanceLabel(value)
                                    }))}
                                    details={lines.map((line, index) => ({ label: line.label, value: yearsLabel(paybackYears(balances[index]!)) }))}
                                    note="Onder de streep de terugverdientijd"
                                />
                            )}
                        </BatteryLines.Tooltip>
                        <BatteryLines.Legend />
                    </BatteryLines.Root>
                </Card.Body>
                <Card.Footer>Boven nul verdien je eraan. De batterij verliest 2% per jaar, dat is een aanname.</Card.Footer>
            </Card.Root>

            <CardGrid columns={2}>
                <Card.Root>
                    <Card.Header title="Besparing per grootte" icon={BatteryCharging}>
                        Per jaar
                    </Card.Header>
                    <Card.Body>
                        <BatteryLines.Root data={savingRows} x="x" xScale="linear" label="Besparing per capaciteit" height={240} format={euros}>
                            <BatteryLines.Grid />
                            <BatteryLines.YAxis ticks={4} />
                            <BatteryLines.XAxis format={(kwh) => `${kwh} kWh`} ticks={5} />
                            {lines.map((line, index) => (
                                <BatteryLines.Line key={line.id} value={(row) => row.amounts[index]} label={line.label} tone={line.tone} dashed={line.dashed} />
                            ))}
                            <BatteryLines.Tooltip>
                                {({ row, values }) => (
                                    <TooltipRows
                                        title={`Batterij van ${row.x} kWh`}
                                        rows={values.map(({ label, color, value }) => ({ label, color, value: bothPeriods(value) }))}
                                    />
                                )}
                            </BatteryLines.Tooltip>
                            <BatteryLines.Legend />
                        </BatteryLines.Root>
                    </Card.Body>
                    <Card.Footer>Vlakt de lijn af, dan voegt een grotere batterij weinig toe.</Card.Footer>
                </Card.Root>

                <Card.Root>
                    <Card.Header title="Jouw jaar met batterij" icon={ChartColumn}>
                        <Segmented label="Stroom" size="sm" options={FLOWS} value={flow} onValueChange={setFlow} />
                    </Card.Header>
                    <Card.Body>
                        <FlowBars.Root data={flows} x="month" label="Stroom per maand" height={240} format={kwh}>
                            <FlowBars.Grid />
                            <FlowBars.YAxis ticks={4} />
                            <FlowBars.XAxis />
                            <FlowBars.Bars>
                                <FlowBars.Bar value="without" label="Zonder batterij" tone="muted" />
                                <FlowBars.Bar value="with" label="Met batterij" tone="accent" />
                            </FlowBars.Bars>
                            <FlowBars.Tooltip>
                                {({ row, values }) => (
                                    <TooltipRows
                                        title={row.month}
                                        rows={values.map(({ label, color, value }) => ({ label, color, value: kwh(value) }))}
                                        details={[{ label: 'Minder door de batterij', value: kwh(row.without - row.with) }]}
                                    />
                                )}
                            </FlowBars.Tooltip>
                            <FlowBars.Legend />
                        </FlowBars.Root>
                    </Card.Body>
                    <Card.Footer>{`Met ${size} kWh en ${Math.round(model.type.efficiency * 100)}% rendement.`}</Card.Footer>
                </Card.Root>
            </CardGrid>

            <Card.Root>
                <Card.Header title="Terugverdientijd per grootte en prijs" icon={Table2}>
                    {`${picked.supplier}, ${picked.name}`}
                </Card.Header>
                <Card.Body flush>
                    <Table.Root
                        label="Terugverdientijd per grootte en prijs"
                        density="compact"
                        columns={[{ width: 'minmax(0,1fr)' }, ...model.tablePrices.map(() => ({ width: 'minmax(0,1fr)', align: 'end' as const }))]}
                    >
                        <Table.Head>
                            <Table.Column>Grootte</Table.Column>
                            {model.tablePrices.map((amount) => (
                                <Table.Column key={amount}>{euros(amount)}</Table.Column>
                            ))}
                        </Table.Head>
                        {model.tableSizes.map((kwh) => (
                            <Table.Row key={kwh}>
                                <Table.Cell>{`${kwh} kWh`}</Table.Cell>
                                {model.tablePrices.map((amount) => {
                                    const years = paybackYears(batteryBalance(caseOf(picked), kwh, amount));

                                    return <Table.Cell key={amount}>{years === null ? `> ${HORIZON} jaar` : yearsLabel(years)}</Table.Cell>;
                                })}
                            </Table.Row>
                        ))}
                    </Table.Root>
                </Card.Body>
                <Card.Footer>Kies onder Alle contracten een ander contract om deze tabel daarvoor te zien.</Card.Footer>
            </Card.Root>
        </CardGrid>
    );
}
