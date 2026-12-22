import { formatNumber } from '@adecore/ui/format';
import type { MonthUsage } from '../data/household';
import { euros } from '../format';

export interface TooltipRow {
    readonly label: string;
    readonly value: string;

    /** Draws the line or bar the row belongs to. */
    readonly color?: string;
}

interface TooltipRowsProps {
    readonly title: string;
    readonly rows: readonly TooltipRow[];

    /** Set apart under the rows, for what is not a value of the chart itself. */
    readonly details?: readonly TooltipRow[];
    readonly note?: string;
}

/** What one amount a year is, both ways. */
export const bothPeriods = (yearly: number): string => `${euros(yearly)} p/j, ${euros(yearly / 12)} p/m`;

export const extraOver = (value: number, lowest: number): string => (Math.round(value - lowest) === 0 ? 'Goedkoopste' : `+${euros(value - lowest)}`);

export function usageRows(month: MonthUsage): readonly TooltipRow[] {
    const amount = (value: number, unit: string): string => `${formatNumber(Math.round(value))} ${unit}`;

    return [
        { label: 'Van het net', value: amount(month.normal + month.low, 'kWh') },
        { label: 'Teruggeleverd', value: amount(month.feedIn, 'kWh') },
        { label: 'Gas', value: amount(month.gas, 'm³') }
    ];
}

function Row({ label, value, color }: TooltipRow) {
    return (
        <p className="flex items-center gap-2 text-text-muted">
            {color !== undefined && <span className="size-2 shrink-0 rounded-full" style={{ background: color }} />}
            <span className="min-w-0 truncate">{label}</span>
            <span className="ml-auto whitespace-nowrap pl-3 text-text tabular-nums">{value}</span>
        </p>
    );
}

export function TooltipRows({ title, rows, details = [], note }: TooltipRowsProps) {
    return (
        <>
            <p className="font-medium text-text">{title}</p>
            {rows.map((row) => (
                <Row key={row.label} {...row} />
            ))}
            {details.length > 0 && (
                <div className="flex flex-col gap-1 border-t border-border-soft pt-1">
                    {details.map((row) => (
                        <Row key={row.label} {...row} />
                    ))}
                </div>
            )}
            {note !== undefined && <p className="text-text-muted">{note}</p>}
        </>
    );
}
