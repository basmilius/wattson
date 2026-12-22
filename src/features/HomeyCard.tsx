import { Button, Card, FormError, Icon, Spinner } from '@adecore/ui';
import { formatNumber } from '@adecore/ui/format';
import { Download, HousePlug } from 'lucide-react';
import { isWhole } from '../calc/homey';
import { totalUsage } from '../calc/usage';
import type { MonthUsage } from '../calc/types';
import { useHomey } from '../state/homey';

function Found({ months }: { readonly months: readonly MonthUsage[] }) {
    const { accept, dismiss } = useHomey();
    const { normal, low, feedIn, gas } = totalUsage(months);
    const partial = months.filter((month) => !isWhole(month)).map((month) => month.month);

    return (
        <>
            <p className="text-sm">
                {`${months.length} maanden gevonden: ${formatNumber(normal + low)} kWh van het net, ${formatNumber(feedIn)} kWh teruggeleverd en ${formatNumber(gas)} m³ gas.`}
                {partial.length > 0 && ` Van ${partial.join(', ')} ontbreken dagen, die schat Wattson.`}
            </p>
            <p className="text-sm text-text-muted">Overnemen vervangt wat er nu per maand is ingevuld.</p>
            <div className="flex gap-2">
                <Button variant="primary" onClick={accept}>
                    Overnemen
                </Button>
                <Button variant="ghost" onClick={dismiss}>
                    Annuleren
                </Button>
            </div>
        </>
    );
}

export function HomeyCard() {
    const { step, login, pick } = useHomey();

    return (
        <Card.Root>
            <Card.Header title="Ophalen uit Homey" icon={HousePlug} />
            <Card.Body className="flex flex-col gap-3">
                {step.name === 'busy' && (
                    <p className="flex items-center gap-2 text-sm" role="status">
                        <Spinner />
                        {step.message}
                    </p>
                )}
                {step.name === 'pick' && (
                    <div className="flex flex-wrap gap-2">
                        {step.homeys.map((homey) => (
                            <Button key={homey._id} variant="secondary" onClick={() => void pick(homey)}>
                                {homey.name}
                            </Button>
                        ))}
                    </div>
                )}
                {step.name === 'found' && <Found months={step.months} />}
                {(step.name === 'idle' || step.name === 'failed') && (
                    <>
                        <p className="text-sm text-text-muted">
                            Hangt je slimme meter aan Homey? Dan vult Wattson je maanden in. De verdeling over normaal en dal komt van de schuif bij Verbruik
                            per jaar, want die geeft Homey niet.
                        </p>
                        {step.name === 'failed' && <FormError>{step.message}</FormError>}
                        <Button variant="secondary" className="self-start" onClick={login}>
                            <Icon icon={Download} size={14} />
                            Inloggen bij Homey
                        </Button>
                    </>
                )}
            </Card.Body>
        </Card.Root>
    );
}
