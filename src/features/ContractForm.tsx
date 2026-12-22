import { Button, Field, FormError, Input, Segmented } from '@adecore/ui';
import { useId, useState } from 'react';
import type { Contract, ContractKind } from '../calc/types';
import { SUPPLIERS } from '../data/suppliers';
import { NumberInput, numberOf } from './NumberInput';

const KINDS: readonly { id: ContractKind; label: string }[] = [
    { id: 'fixed', label: 'Vast' },
    { id: 'variable', label: 'Variabel' },
    { id: 'dynamic', label: 'Dynamisch' }
];

const GAS_KINDS: readonly { id: 'fixed' | 'dynamic'; label: string }[] = [
    { id: 'fixed', label: 'Vast tarief' },
    { id: 'dynamic', label: 'Beursprijs' }
];

type NumberKey = 'normal' | 'low' | 'markup' | 'gas' | 'compensation' | 'feedInCost' | 'deduction' | 'standingPower' | 'standingGas' | 'bonus' | 'months';

interface Draft extends Readonly<Record<NumberKey, string>> {
    readonly supplier: string;
    readonly name: string;
    readonly kind: ContractKind;
    readonly gasKind: 'fixed' | 'dynamic';
    readonly endsOn: string;
}

const textOf = (value: number | null | undefined): string => (value === null || value === undefined ? '' : String(value));

function draftOf(contract: Contract | undefined, endsOn: string | null): Draft {
    const power = contract?.power;
    const gas = contract?.gas;
    const feedIn = contract?.feedIn;

    return {
        supplier: contract?.supplier ?? '',
        name: contract?.name ?? '',
        kind: contract?.kind ?? 'fixed',
        gasKind: gas?.kind ?? 'fixed',
        endsOn: endsOn ?? '',
        normal: textOf(power?.kind === 'fixed' ? power.normal : null),
        low: textOf(power?.kind === 'fixed' ? power.low : null),
        markup: textOf(power?.kind === 'dynamic' ? power.markup : null),
        gas: textOf(gas?.kind === 'dynamic' ? gas.markup : gas?.rate),
        compensation: textOf(feedIn?.kind === 'fixed' ? feedIn.compensation : null),
        feedInCost: textOf(feedIn?.kind === 'fixed' ? feedIn.cost : null),
        deduction: textOf(feedIn?.kind === 'dynamic' ? feedIn.deduction : null),
        standingPower: textOf(contract?.standing.power),
        standingGas: textOf(contract?.standing.gas),
        bonus: textOf(contract?.bonus),
        months: textOf(contract?.months)
    };
}

/** The fields that have to hold a number. The others count as zero, or as the normal rate for the low one. */
function requiredKeys({ kind }: Draft, hasGas: boolean): readonly NumberKey[] {
    const power: readonly NumberKey[] = kind === 'dynamic' ? ['markup'] : ['normal'];

    return [...power, 'standingPower', ...(hasGas ? (['gas', 'standingGas'] as const) : [])];
}

function contractOf(draft: Draft, id: string): Contract {
    const amount = (key: NumberKey): number => numberOf(draft[key]) ?? 0;
    const dynamic = draft.kind === 'dynamic';

    return {
        id,
        supplier: draft.supplier.trim(),
        name: draft.name.trim() || 'Eigen contract',
        kind: draft.kind,
        months: numberOf(draft.months),
        power: dynamic
            ? { kind: 'dynamic', markup: amount('markup') }
            : { kind: 'fixed', normal: amount('normal'), low: numberOf(draft.low) ?? amount('normal') },
        gas: draft.gasKind === 'dynamic' ? { kind: 'dynamic', markup: amount('gas') } : { kind: 'fixed', rate: amount('gas') },
        feedIn: dynamic
            ? { kind: 'dynamic', deduction: amount('deduction') }
            : { kind: 'fixed', compensation: amount('compensation'), cost: amount('feedInCost') },
        standing: { power: amount('standingPower'), gas: amount('standingGas') },
        bonus: amount('bonus'),
        source: { kind: 'personal', label: 'Zelf ingevuld', checkedAt: new Date().toISOString().slice(0, 10) }
    };
}

interface ContractFormProps {
    /** Starts with a string of its own, so it never meets the id of a listed contract. */
    readonly id: `own-${string}`;

    readonly contract?: Contract;
    readonly hasGas: boolean;

    /** The end date of a contract that runs now. Left out for an offer, which has none yet. */
    readonly endsOn?: string | null;

    onSave(contract: Contract, endsOn: string | null): void;
    onCancel(): void;
}

export function ContractForm({ id, contract, hasGas, endsOn, onSave, onCancel }: ContractFormProps) {
    const [draft, setDraft] = useState(() => draftOf(contract, endsOn ?? null));
    const [checked, setChecked] = useState(false);
    const suppliers = useId();

    const required = requiredKeys(draft, hasGas);
    const isWrong = (key: NumberKey): boolean => {
        const value = numberOf(draft[key]);

        return (
            (value === null && required.includes(key)) || (key === 'months' && value !== null && value < 1) || (key === 'bonus' && value !== null && value < 0)
        );
    };

    const valid = draft.supplier.trim() !== '' && ![...required, 'months' as const, 'bonus' as const].some(isWrong);

    const change = (values: Partial<Draft>): void => setDraft({ ...draft, ...values });

    const save = (): void => {
        setChecked(true);

        if (valid) {
            onSave(contractOf(draft, id), draft.endsOn === '' ? null : draft.endsOn);
        }
    };

    const numberField = (key: NumberKey, label: string) => (
        <Field label={label}>
            <NumberInput label={label} value={draft[key]} invalid={checked && isWrong(key)} onValueChange={(value) => change({ [key]: value })} />
        </Field>
    );

    const dynamic = draft.kind === 'dynamic';

    return (
        <div className="flex flex-col gap-4">
            <p className="text-xs text-text-muted">
                Tarieven in euro, met btw en zonder energiebelasting. Ze staan in je contract of aanbod als leveringstarief.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Leverancier">
                    <Input
                        size="sm"
                        list={suppliers}
                        aria-invalid={checked && draft.supplier.trim() === ''}
                        value={draft.supplier}
                        onChange={(event) => change({ supplier: event.target.value })}
                    />
                </Field>
                <Field label="Naam">
                    <Input size="sm" placeholder="1 jaar vast" value={draft.name} onChange={(event) => change({ name: event.target.value })} />
                </Field>
            </div>
            <datalist id={suppliers}>
                {SUPPLIERS.map((supplier) => (
                    <option key={supplier} value={supplier} />
                ))}
            </datalist>
            <Field group label="Soort">
                <Segmented label="Soort contract" size="sm" options={KINDS} value={draft.kind} onValueChange={(kind) => change({ kind })} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
                {dynamic ? (
                    <>
                        {numberField('markup', 'Opslag op stroom per kWh')}
                        {numberField('deduction', 'Inhouding op teruglevering per kWh')}
                    </>
                ) : (
                    <>
                        {numberField('normal', 'Stroom normaal per kWh')}
                        {numberField('low', 'Stroom dal per kWh')}
                        {numberField('compensation', 'Terugleververgoeding per kWh')}
                        {numberField('feedInCost', 'Terugleverkosten per kWh')}
                    </>
                )}
                {numberField('standingPower', 'Vaste kosten stroom per maand')}
                {numberField('bonus', 'Welkomstbonus')}
                {numberField('months', 'Looptijd in maanden, leeg als doorlopend')}
                {endsOn !== undefined && (
                    <Field label="Loopt tot en met">
                        <Input size="sm" type="date" value={draft.endsOn} onChange={(event) => change({ endsOn: event.target.value })} />
                    </Field>
                )}
            </div>
            {hasGas && (
                <>
                    <Field group label="Gas">
                        <Segmented label="Gasprijs" size="sm" options={GAS_KINDS} value={draft.gasKind} onValueChange={(gasKind) => change({ gasKind })} />
                    </Field>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {numberField('gas', draft.gasKind === 'dynamic' ? 'Opslag op gas per m³' : 'Gas per m³')}
                        {numberField('standingGas', 'Vaste kosten gas per maand')}
                    </div>
                </>
            )}
            {checked && !valid && <FormError>Vul de leverancier en de gemarkeerde tarieven in.</FormError>}
            <div className="flex gap-2">
                <Button variant="primary" onClick={save}>
                    Bewaren
                </Button>
                <Button variant="ghost" onClick={onCancel}>
                    Annuleren
                </Button>
            </div>
        </div>
    );
}
