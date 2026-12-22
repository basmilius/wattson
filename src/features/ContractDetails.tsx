import { Button, Card, Icon, IconButton, Select, Table, type SelectGroup } from '@adecore/ui';
import { formatDayWithYear } from '@adecore/ui/format';
import { ExternalLink, Scale, X } from 'lucide-react';
import { feedInRates, feedInYield, gasPrice, powerPrice, yearlyCost, type CostBreakdown } from '../calc/cost';
import type { Ranked } from '../calc/ranking';
import type { BonusBasis, Contract, Market, SourceKind, Usage } from '../calc/types';
import { euros, PERIOD_LABELS, perPeriod, rate, type Period } from '../format';
import { SupplierLogo } from './SupplierLogo';

const LINES: readonly { id: keyof CostBreakdown; label: string }[] = [
    { id: 'power', label: 'Stroom' },
    { id: 'gas', label: 'Gas' },
    { id: 'compensation', label: 'Terugleververgoeding' },
    { id: 'feedInCost', label: 'Terugleverkosten' },
    { id: 'standing', label: 'Vaste leveringskosten' },
    { id: 'tax', label: 'Energiebelasting na korting' },
    { id: 'grid', label: 'Netbeheer' }
];

const SOURCE_LABELS: Record<SourceKind, string> = {
    personal: 'Persoonlijk aanbod',
    supplier: 'Tarief van de aanbieder',
    comparison: 'Tarief via een vergelijker'
};

const PRICE_SWING = 0.25;

/** The picked contract and the ones next to it. */
export const MAX_COLUMNS = 4;

const signed = (value: number): string => (Math.round(value) > 0 ? `+${euros(value)}` : euros(value));

function withPrices(market: Market, factor: number): Market {
    return { ...market, spotPower: market.spotPower * factor, spotFeedIn: market.spotFeedIn * factor, spotGas: market.spotGas * factor };
}

function termOf(months: number | null): string {
    return months === null ? 'Doorlopend' : `${months / 12} jaar`;
}

/** One group per supplier, so a long list stays searchable by name. */
function groupsOf(choices: readonly Ranked[]): SelectGroup<string>[] {
    const suppliers = [...new Set(choices.map((entry) => entry.contract.supplier))].toSorted((a, b) => a.localeCompare(b, 'nl'));

    return suppliers.map((supplier) => ({
        label: supplier,
        items: choices
            .filter((entry) => entry.contract.supplier === supplier)
            .map(({ contract }) => ({ value: contract.id, label: `${supplier}, ${contract.name}`, icon: <SupplierLogo supplier={supplier} size="sm" /> }))
    }));
}

interface ContractDetailsProps {
    /** The picked contract first; every difference is measured against it. */
    readonly columns: readonly Ranked[];
    readonly choices: readonly Ranked[];
    readonly usage: Usage;
    readonly market: Market;
    readonly bonusBasis: BonusBasis;
    readonly period: Period;
    onAdd(id: string): void;
    onRemove(id: string): void;
}

export function ContractDetails({ columns, choices, usage, market, bonusBasis, period, onAdd, onRemove }: ContractDetailsProps) {
    const first = columns[0]!;
    const amount = (value: number): string => euros(perPeriod(value, period));

    /** Two contracts of one supplier are told apart by their own name. */
    const headingOf = (contract: Contract): string => {
        return columns.filter((entry) => entry.contract.supplier === contract.supplier).length > 1 ? contract.name : contract.supplier;
    };

    const swing = (entry: Ranked, factor: number): string => {
        return amount(yearlyCost(entry.contract, usage, withPrices(market, factor), bonusBasis).average);
    };

    const setback = ({ contract }: Ranked): string => {
        if (contract.cautiousFeedIn === undefined) {
            return 'Gelijk';
        }

        return amount(yearlyCost({ ...contract, feedIn: contract.cautiousFeedIn }, usage, market, bonusBasis).average);
    };

    const row = (label: string, valueOf: (entry: Ranked) => string) => (
        <Table.Row key={label}>
            <Table.Cell>{label}</Table.Cell>
            {columns.map((entry) => (
                <Table.Cell key={entry.contract.id}>{valueOf(entry)}</Table.Cell>
            ))}
        </Table.Row>
    );

    return (
        <Card.Root>
            <Card.Header title="Naast elkaar" icon={Scale}>
                <Select
                    label="Contract toevoegen"
                    placeholder="Contract toevoegen"
                    size="sm"
                    align="end"
                    searchable
                    searchPlaceholder="Zoek een leverancier"
                    value={null}
                    disabled={columns.length >= MAX_COLUMNS}
                    items={groupsOf(choices.filter((entry) => !columns.includes(entry)))}
                    onValueChange={onAdd}
                />
            </Card.Header>
            <Card.Body className="grid gap-2 sm:grid-cols-2">
                {columns.map(({ contract }, index) => (
                    <div key={contract.id} className="flex min-w-0 items-center gap-2 rounded-lg border border-border p-2">
                        <SupplierLogo supplier={contract.supplier} />
                        <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{contract.supplier}</p>
                            <p className="truncate text-xs text-text-muted">{index === 0 ? `${contract.name}, gekozen` : contract.name}</p>
                        </div>
                        {contract.source.url !== undefined && (
                            <Button size="sm" variant="ghost" href={contract.source.url}>
                                <Icon icon={ExternalLink} size={12} />
                                Bron
                            </Button>
                        )}
                        {index > 0 && <IconButton size="sm" label={`${contract.supplier} weghalen`} icon={X} onClick={() => onRemove(contract.id)} />}
                    </div>
                ))}
            </Card.Body>
            <Card.Body flush>
                <Table.Root
                    label="Contracten naast elkaar"
                    density="compact"
                    columns={[
                        { width: 'minmax(0,1.4fr)' },
                        ...columns.map((_, index) => ({ width: 'minmax(0,1fr)', align: 'end' as const, ...(index > 1 && { hideBelow: 'sm' as const }) }))
                    ]}
                >
                    <Table.Head>
                        <Table.Column>{PERIOD_LABELS[period]}</Table.Column>
                        {columns.map(({ contract }) => (
                            <Table.Column key={contract.id}>{headingOf(contract)}</Table.Column>
                        ))}
                    </Table.Head>
                    {LINES.map((line) => row(line.label, (entry) => amount(entry.cost[line.id])))}
                    {row('Bonus', (entry) => amount(entry.cost.average - entry.cost.total))}
                    <Table.Row className="font-medium">
                        <Table.Cell>Totaal</Table.Cell>
                        {columns.map((entry) => (
                            <Table.Cell key={entry.contract.id}>{amount(entry.cost.average)}</Table.Cell>
                        ))}
                    </Table.Row>
                    {columns.length > 1 &&
                        row(`Verschil met ${headingOf(first.contract)}`, (entry) =>
                            entry === first ? '' : signed(perPeriod(entry.cost.average - first.cost.average, period))
                        )}
                    <Table.Group label="Totaal als het anders loopt">
                        {row('Beursprijzen 25% lager', (entry) => swing(entry, 1 - PRICE_SWING))}
                        {row('Beursprijzen 25% hoger', (entry) => swing(entry, 1 + PRICE_SWING))}
                        {row('Teruglevering valt tegen', setback)}
                    </Table.Group>
                    <Table.Group label="Tarieven en voorwaarden">
                        {row('Stroom per kWh', (entry) => rate(powerPrice(entry.contract, usage, market)))}
                        {row('Gas per m³', (entry) => rate(gasPrice(entry.contract, market)))}
                        {row('Vergoeding per teruggeleverde kWh', (entry) => rate(feedInRates(entry.contract, market).compensation))}
                        {row('Kosten per teruggeleverde kWh', (entry) => rate(feedInRates(entry.contract, market).cost))}
                        {row('Netto per teruggeleverde kWh', (entry) => rate(feedInYield(entry.contract, market)))}
                        {row('Looptijd', (entry) => termOf(entry.contract.months))}
                        {row('Welkomstbonus, eenmalig', (entry) => (entry.contract.bonus === 0 ? 'Geen' : euros(entry.contract.bonus)))}
                    </Table.Group>
                </Table.Root>
            </Card.Body>
            <Card.Footer>
                <ul className="flex flex-col gap-1 px-2 py-1.5">
                    {columns.map(({ contract }) => (
                        <li key={contract.id}>
                            {`${contract.supplier}: ${SOURCE_LABELS[contract.source.kind].toLowerCase()}, ${contract.source.label}, ${formatDayWithYear(Date.parse(contract.source.checkedAt))}.`}
                            {contract.note !== undefined && ` ${contract.note}`}
                        </li>
                    ))}
                </ul>
            </Card.Footer>
        </Card.Root>
    );
}
