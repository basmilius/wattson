import { Button, Card, FormError, Table } from '@adecore/ui';
import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import type { MonthUsage } from '../calc/types';
import { MONTH_SHARES } from '../data/profile';
import { NumberInput, numberOf } from './NumberInput';

type Column = 'normal' | 'low' | 'feedIn' | 'gas' | 'days';
type Row = Readonly<Record<Column, string>>;

const COLUMNS: readonly { id: Column; label: string }[] = [
    { id: 'normal', label: 'Normaal' },
    { id: 'low', label: 'Dal' },
    { id: 'feedIn', label: 'Terug' },
    { id: 'gas', label: 'Gas' },
    { id: 'days', label: 'Dagen' }
];

const AMOUNTS = ['normal', 'low', 'feedIn', 'gas'] as const;
const EMPTY: Row = { normal: '', low: '', feedIn: '', gas: '', days: '' };

function rowsOf(months: readonly MonthUsage[] | null): readonly Row[] {
    return MONTH_SHARES.map(({ month, days }) => {
        const known = months?.find((entry) => entry.month === month);

        if (known === undefined) {
            return EMPTY;
        }

        return {
            normal: String(known.normal),
            low: String(known.low),
            feedIn: String(known.feedIn),
            gas: String(known.gas),
            days: known.days === days ? '' : String(known.days)
        };
    });
}

const isEmpty = (row: Row): boolean => AMOUNTS.every((column) => row[column] === '');

/** An empty amount in a filled row counts as zero, such as gas in a home without it. Null when the row is wrong. */
function monthOf(row: Row, index: number): MonthUsage | null {
    const share = MONTH_SHARES[index]!;
    const [normal, low, feedIn, gas] = AMOUNTS.map((column) => numberOf(row[column]) ?? 0) as [number, number, number, number];
    const days = row.days === '' ? share.days : numberOf(row.days);

    if (days === null || days < 1 || days > share.days || Math.min(normal, low, feedIn, gas) < 0) {
        return null;
    }

    return { month: share.month, days, normal, low, feedIn, gas };
}

interface MonthsCardProps {
    readonly months: readonly MonthUsage[] | null;
    onSave(months: readonly MonthUsage[] | null): void;
}

export function MonthsCard({ months, onSave }: MonthsCardProps) {
    const [rows, setRows] = useState(() => rowsOf(months));
    const [error, setError] = useState<string | null>(null);

    const changeRow = (index: number, column: Column, value: string): void => {
        setRows(rows.map((row, position) => (position === index ? { ...row, [column]: value } : row)));
    };

    const save = (): void => {
        const filled = rows.flatMap((row, index) => (isEmpty(row) ? [] : [{ name: MONTH_SHARES[index]!.month, month: monthOf(row, index) }]));
        const wrong = filled.filter((entry) => entry.month === null).map((entry) => entry.name);

        if (wrong.length > 0) {
            setError(`Controleer ${wrong.join(', ')}. Een bedrag kan niet onder nul en een maand heeft niet meer dagen dan op de kalender.`);

            return;
        }

        setError(null);
        onSave(filled.length === 0 ? null : filled.flatMap((entry) => entry.month ?? []));
    };

    return (
        <Card.Root>
            <Card.Header title="Verbruik per maand" icon={CalendarDays} />
            <Card.Body>
                <p className="text-sm text-text-muted">
                    Niet verplicht. Stroom in kWh, gas in m³. Laat een maand leeg als je hem niet weet, dan schat Wattson hem. Vul dagen alleen in als je een
                    deel van de maand hebt gemeten.
                </p>
            </Card.Body>
            <Card.Body flush>
                <Table.Root label="Verbruik per maand" density="compact" columns={[{ width: 'auto' }, ...COLUMNS.map(() => ({ width: 'minmax(0,1fr)' }))]}>
                    <Table.Head>
                        <Table.Column>Maand</Table.Column>
                        {COLUMNS.map((column) => (
                            <Table.Column key={column.id}>{column.label}</Table.Column>
                        ))}
                    </Table.Head>
                    {MONTH_SHARES.map(({ month, days }, index) => (
                        <Table.Row key={month}>
                            <Table.Cell>{month}</Table.Cell>
                            {COLUMNS.map((column) => (
                                <Table.Cell key={column.id}>
                                    <NumberInput
                                        label={`${column.label} in ${month}`}
                                        placeholder={column.id === 'days' ? String(days) : undefined}
                                        value={rows[index]![column.id]}
                                        onValueChange={(value) => changeRow(index, column.id, value)}
                                    />
                                </Table.Cell>
                            ))}
                        </Table.Row>
                    ))}
                </Table.Root>
            </Card.Body>
            <Card.Body>
                {error !== null && <FormError>{error}</FormError>}
                <div className="flex gap-2">
                    <Button variant="primary" onClick={save}>
                        Maanden bewaren
                    </Button>
                    <Button variant="ghost" onClick={() => setRows(MONTH_SHARES.map(() => EMPTY))}>
                        Leegmaken
                    </Button>
                </div>
            </Card.Body>
        </Card.Root>
    );
}
