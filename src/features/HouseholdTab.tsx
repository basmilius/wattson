import { Button, Card, CardGrid, Field, FormError, Icon, IconButton, Select, Switch } from '@adecore/ui';
import { Download, FileText, House, Pencil, Plus, Save, Tag, Trash2, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import type { Contract } from '../calc/types';
import { GRID_COSTS, type Operator } from '../data/grid';
import { readProfile, writeProfile } from '../state/household';
import { useScenario } from '../state/scenario';
import { ContractForm } from './ContractForm';
import { HomeyCard } from './HomeyCard';
import { MonthsCard } from './MonthsCard';
import { SupplierLogo } from './SupplierLogo';

const OPERATORS = (Object.keys(GRID_COSTS) as Operator[]).map((operator) => ({ value: operator, label: GRID_COSTS[operator].label }));

interface ContractRowProps {
    readonly contract: Contract;
    onEdit(): void;
    onRemove(): void;
}

function ContractRow({ contract, onEdit, onRemove }: ContractRowProps) {
    return (
        <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border p-2">
            <SupplierLogo supplier={contract.supplier} />
            <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{contract.supplier}</p>
                <p className="truncate text-xs text-text-muted">{contract.name}</p>
            </div>
            <IconButton size="sm" label={`${contract.name} aanpassen`} icon={Pencil} onClick={onEdit} />
            <IconButton size="sm" label={`${contract.name} weghalen`} icon={Trash2} onClick={onRemove} />
        </div>
    );
}

function ConnectionCard() {
    const { household, changeHousehold } = useScenario();

    return (
        <Card.Root>
            <Card.Header title="Aansluiting" icon={House} />
            <Card.Body className="flex flex-col gap-4">
                <Field group label="Netbeheerder" hint="Bepaalt je netbeheerkosten. Welke je hebt hangt af van je adres en staat op je energienota.">
                    <Select label="Netbeheerder" items={OPERATORS} value={household.operator} onValueChange={(operator) => changeHousehold({ operator })} />
                </Field>
                <span className="flex items-center gap-2 text-sm">
                    <Switch label="Gasaansluiting" checked={household.hasGas} onCheckedChange={(hasGas) => changeHousehold({ hasGas })} />
                    Ik heb een gasaansluiting
                </span>
            </Card.Body>
        </Card.Root>
    );
}

function CurrentCard() {
    const { household, changeHousehold } = useScenario();
    const { current, hasGas } = household;
    const [editing, setEditing] = useState(false);

    return (
        <Card.Root>
            <Card.Header title="Je huidige contract" icon={FileText} />
            <Card.Body>
                {editing ? (
                    <ContractForm
                        id="own-current"
                        contract={current?.contract}
                        endsOn={current?.endsOn ?? null}
                        hasGas={hasGas}
                        onSave={(contract, endsOn) => {
                            changeHousehold({ current: { contract, endsOn } });
                            setEditing(false);
                        }}
                        onCancel={() => setEditing(false)}
                    />
                ) : current === null ? (
                    <div className="flex flex-col items-start gap-3">
                        <p className="text-sm text-text-muted">Niet verplicht. Je ziet dan wat overstappen scheelt en wanneer het kan.</p>
                        <Button variant="secondary" onClick={() => setEditing(true)}>
                            <Icon icon={Plus} size={14} />
                            Contract invullen
                        </Button>
                    </div>
                ) : (
                    <ContractRow contract={current.contract} onEdit={() => setEditing(true)} onRemove={() => changeHousehold({ current: null })} />
                )}
            </Card.Body>
        </Card.Root>
    );
}

function OffersCard() {
    const { household, changeHousehold } = useScenario();
    const { hasGas, offers } = household;
    const [editing, setEditing] = useState<`own-${string}` | null>(null);

    const save = (contract: Contract): void => {
        const known = offers.some((offer) => offer.id === contract.id);

        changeHousehold({ offers: known ? offers.map((offer) => (offer.id === contract.id ? contract : offer)) : [...offers, contract] });
        setEditing(null);
    };

    return (
        <Card.Root>
            <Card.Header title="Aanbiedingen aan jou" icon={Tag} />
            <Card.Body className="flex flex-col gap-3">
                {editing === null ? (
                    <>
                        {offers.length === 0 && (
                            <p className="text-sm text-text-muted">
                                Heb je een verlengaanbod of een persoonlijke korting? Vul het in, dan telt het mee in de vergelijking.
                            </p>
                        )}
                        {offers.map((offer) => (
                            <ContractRow
                                key={offer.id}
                                contract={offer}
                                onEdit={() => setEditing(offer.id as `own-${string}`)}
                                onRemove={() => changeHousehold({ offers: offers.filter((entry) => entry !== offer) })}
                            />
                        ))}
                        <Button variant="secondary" className="self-start" onClick={() => setEditing(`own-${crypto.randomUUID()}`)}>
                            <Icon icon={Plus} size={14} />
                            Aanbod toevoegen
                        </Button>
                    </>
                ) : (
                    <ContractForm
                        key={editing}
                        id={editing}
                        contract={offers.find((offer) => offer.id === editing)}
                        hasGas={hasGas}
                        onSave={save}
                        onCancel={() => setEditing(null)}
                    />
                )}
            </Card.Body>
        </Card.Root>
    );
}

function ProfileCard() {
    const { usage, household, loadProfile, clear } = useScenario();
    const [error, setError] = useState<string | null>(null);
    const file = useRef<HTMLInputElement>(null);

    const download = (): void => {
        const url = URL.createObjectURL(new Blob([writeProfile({ usage, household })], { type: 'application/json' }));
        const link = document.createElement('a');

        link.href = url;
        link.download = 'huishouden.wattson.json';
        link.click();
        URL.revokeObjectURL(url);
    };

    const load = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
        const input = event.target;
        const picked = input.files?.[0];

        if (picked === undefined) {
            return;
        }

        const profile = readProfile(await picked.text());

        // Without this, picking the same file again fires no change event.
        input.value = '';

        if (profile === null) {
            setError('Dit bestand is geen profiel van Wattson.');

            return;
        }

        setError(null);
        loadProfile(profile);
    };

    const forget = (): void => {
        if (window.confirm('Al je ingevulde gegevens en instellingen in deze browser wissen?')) {
            clear();
        }
    };

    return (
        <Card.Root>
            <Card.Header title="Bewaren" icon={Save} />
            <Card.Body className="flex flex-col gap-3">
                <p className="text-sm text-text-muted">
                    Wattson bewaart je gegevens alleen in deze browser. Met een bestand neem je je gegevens mee naar een ander apparaat.
                </p>
                <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={download}>
                        <Icon icon={Download} size={14} />
                        Opslaan als bestand
                    </Button>
                    <Button variant="secondary" onClick={() => file.current?.click()}>
                        <Icon icon={Upload} size={14} />
                        Bestand laden
                    </Button>
                    <Button variant="danger-outline" onClick={forget}>
                        <Icon icon={Trash2} size={14} />
                        Alles wissen
                    </Button>
                </div>
                <input ref={file} type="file" accept=".json,application/json" hidden onChange={(event) => void load(event)} />
                {error !== null && <FormError>{error}</FormError>}
            </Card.Body>
        </Card.Root>
    );
}

export function HouseholdTab() {
    const { household, changeHousehold } = useScenario();

    // A loaded profile replaces what these cards hold, so a form that is still open has to close.
    return (
        <CardGrid columns={1}>
            <ConnectionCard />
            <HomeyCard />
            <MonthsCard key={`months-${JSON.stringify(household.months)}`} months={household.months} onSave={(months) => changeHousehold({ months })} />
            <CurrentCard key={`current-${JSON.stringify(household.current)}`} />
            <OffersCard key={`offers-${JSON.stringify(household.offers)}`} />
            <ProfileCard />
        </CardGrid>
    );
}
