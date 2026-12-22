import { Card, Checkbox, Pill, Segmented, Switch, Table, type TableSort } from '@adecore/ui';
import { ListOrdered } from 'lucide-react';
import { useState } from 'react';
import { feedInRates, feedInYield, gasPrice, powerPrice } from '../calc/cost';
import type { Ranked } from '../calc/ranking';
import type { ContractKind, Market, Usage } from '../calc/types';
import { isStale } from '../data/market';
import { euros, PERIOD_LABELS, perPeriod, rate, type Period } from '../format';
import type { Filters, KindFilter, TermFilter } from '../state/scenario';
import { SupplierLogo } from './SupplierLogo';

const KINDS: readonly { id: KindFilter; label: string }[] = [
    { id: 'all', label: 'Alle' },
    { id: 'fixed', label: 'Vast' },
    { id: 'dynamic', label: 'Dynamisch' },
    { id: 'variable', label: 'Variabel' }
];

const TERMS: readonly { id: TermFilter; label: string }[] = [
    { id: 'all', label: 'Elke looptijd' },
    { id: 'open', label: 'Doorlopend' },
    { id: '12', label: '1 jaar' },
    { id: '24', label: '2 jaar' },
    { id: '36', label: '3 jaar' }
];

const KIND_LABELS: Record<ContractKind, string> = { fixed: 'Vast', dynamic: 'Dynamisch', variable: 'Variabel' };

type SortKey = 'power' | 'gas' | 'feedIn' | 'bonus' | 'cost';

interface Sorting {
    readonly key: SortKey;
    readonly direction: 'asc' | 'desc';
}

interface RowProps {
    readonly entry: Ranked;
    readonly usage: Usage;
    readonly market: Market;
    readonly period: Period;
    readonly selected: boolean;
    readonly compared: boolean;
    readonly full: boolean;
    onSelect(id: string): void;
    onCompare(id: string, compared: boolean): void;
}

function ContractRow({ entry: { contract, cost }, usage, market, period, selected, compared, full, onSelect, onCompare }: RowProps) {
    const { compensation, cost: feedInCost } = feedInRates(contract, market);

    return (
        <Table.Row selected={selected} onClick={() => onSelect(contract.id)}>
            <Table.Cell onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
                <Checkbox
                    label={`${contract.supplier}, ${contract.name} naast de rest zetten`}
                    checked={selected || compared}
                    disabled={selected || (full && !compared)}
                    onCheckedChange={(checked) => onCompare(contract.id, checked)}
                />
            </Table.Cell>
            <Table.Cell>
                <span className="flex min-w-0 items-center gap-2.5">
                    <SupplierLogo supplier={contract.supplier} />
                    <span className="min-w-0">
                        <span className="block truncate font-medium">{contract.supplier}</span>
                        <span className="block truncate text-xs text-text-muted">{contract.name}</span>
                    </span>
                </span>
            </Table.Cell>
            <Table.Cell>
                <Pill tone="muted">{KIND_LABELS[contract.kind]}</Pill>
            </Table.Cell>
            <Table.Cell>{rate(powerPrice(contract, usage, market))}</Table.Cell>
            <Table.Cell>{rate(gasPrice(contract, market))}</Table.Cell>
            <Table.Cell>
                <span className="block">
                    {contract.cautiousFeedIn !== undefined && <span className="text-text-muted">onzeker </span>}
                    {rate(compensation - feedInCost)}
                </span>
                <span className="block text-xs text-text-muted">{`${rate(compensation)} min ${rate(feedInCost)}`}</span>
            </Table.Cell>
            <Table.Cell>{contract.bonus === 0 ? 'Geen' : euros(contract.bonus)}</Table.Cell>
            <Table.Cell className="font-medium">{euros(perPeriod(cost.average, period))}</Table.Cell>
        </Table.Row>
    );
}

interface ContractTableProps {
    readonly ranked: readonly Ranked[];
    readonly usage: Usage;
    readonly market: Market;
    readonly period: Period;
    readonly filters: Filters;
    readonly selected: string;
    readonly compared: readonly string[];

    /** No room for another contract next to the picked one. */
    readonly full: boolean;

    onFilterChange(filters: Partial<Filters>): void;
    onSelect(id: string): void;
    onCompare(id: string, compared: boolean): void;
}

export function ContractTable({ ranked, usage, market, period, filters, selected, compared, full, onFilterChange, onSelect, onCompare }: ContractTableProps) {
    const [sorting, setSorting] = useState<Sorting>({ key: 'cost', direction: 'asc' });

    const values: Record<SortKey, (entry: Ranked) => number> = {
        power: (entry) => powerPrice(entry.contract, usage, market),
        gas: (entry) => gasPrice(entry.contract, market),
        feedIn: (entry) => feedInYield(entry.contract, market),
        bonus: (entry) => entry.contract.bonus,
        cost: (entry) => entry.cost.average
    };

    const valueOf = values[sorting.key];
    const sign = sorting.direction === 'asc' ? 1 : -1;
    const sorted = ranked.toSorted((a, b) => (valueOf(a) - valueOf(b)) * sign);
    const fresh = sorted.filter((entry) => !isStale(entry.contract));
    const stale = sorted.filter((entry) => isStale(entry.contract));

    const sortOf = (key: SortKey) => ({
        sort: (sorting.key === key ? sorting.direction : 'none') as TableSort,
        onSort: (direction: 'asc' | 'desc') => setSorting({ key, direction })
    });

    const rowOf = (entry: Ranked) => (
        <ContractRow
            key={entry.contract.id}
            entry={entry}
            usage={usage}
            market={market}
            period={period}
            selected={entry.contract.id === selected}
            compared={compared.includes(entry.contract.id)}
            full={full}
            onSelect={onSelect}
            onCompare={onCompare}
        />
    );

    return (
        <Card.Root>
            <Card.Header title="Contracten" icon={ListOrdered}>
                {`${ranked.length} gevonden`}
            </Card.Header>
            <Card.Body className="flex-row flex-wrap items-center gap-x-4 gap-y-3">
                <Segmented label="Soort contract" size="sm" options={KINDS} value={filters.kind} onValueChange={(kind) => onFilterChange({ kind })} />
                <Segmented label="Looptijd" size="sm" options={TERMS} value={filters.term} onValueChange={(term) => onFilterChange({ term })} />
                <span className="flex items-center gap-2 text-sm">
                    <Switch
                        label="Alleen de goedkoopste per leverancier"
                        checked={filters.onePerSupplier}
                        onCheckedChange={(onePerSupplier) => onFilterChange({ onePerSupplier })}
                    />
                    Goedkoopste per leverancier
                </span>
                <span className="flex items-center gap-2 text-sm">
                    <Switch label="Alleen actuele tarieven" checked={filters.onlyFresh} onCheckedChange={(onlyFresh) => onFilterChange({ onlyFresh })} />
                    Alleen actuele tarieven
                </span>
            </Card.Body>
            <Card.Body flush>
                <Table.Root
                    label="Contracten"
                    columns={[
                        { width: 'auto' },
                        { width: 'minmax(0,2fr)' },
                        { width: 'auto', hideBelow: 'md' },
                        { width: 'auto', align: 'end', hideBelow: 'lg' },
                        { width: 'auto', align: 'end', hideBelow: 'lg' },
                        { width: 'auto', align: 'end', hideBelow: 'lg' },
                        { width: 'auto', align: 'end', hideBelow: 'md' },
                        { width: 'auto', align: 'end' }
                    ]}
                >
                    <Table.Head>
                        <Table.Column>
                            <span className="sr-only">Vergelijken</span>
                        </Table.Column>
                        <Table.Column>Contract</Table.Column>
                        <Table.Column>Soort</Table.Column>
                        <Table.Column {...sortOf('power')}>Stroom per kWh</Table.Column>
                        <Table.Column {...sortOf('gas')}>Gas per m³</Table.Column>
                        <Table.Column {...sortOf('feedIn')}>Teruglevering</Table.Column>
                        <Table.Column {...sortOf('bonus')}>Bonus</Table.Column>
                        <Table.Column {...sortOf('cost')}>{PERIOD_LABELS[period]}</Table.Column>
                    </Table.Head>
                    {fresh.map(rowOf)}
                    {stale.length > 0 && <Table.Group label="Tarief van voor oktober, tel niet op deze prijs">{stale.map(rowOf)}</Table.Group>}
                    {ranked.length === 0 && <Table.Empty>Geen contracten met deze filters.</Table.Empty>}
                </Table.Root>
            </Card.Body>
            <Card.Footer>Klik op een contract om het te kiezen. Vink er tot drie aan om ze ernaast te zetten.</Card.Footer>
        </Card.Root>
    );
}
