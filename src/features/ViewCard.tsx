import { Field, Segmented } from '@adecore/ui';
import { SlidersHorizontal } from 'lucide-react';
import type { BonusBasis } from '../calc/types';
import type { Period } from '../format';
import { useScenario } from '../state/scenario';
import { SettingsCard } from './SettingsCard';

const NET_METERING: readonly { id: 'without' | 'with'; label: string }[] = [
    { id: 'without', label: 'Zonder' },
    { id: 'with', label: 'Met salderen' }
];

const FEED_IN: readonly { id: 'expected' | 'cautious'; label: string }[] = [
    { id: 'expected', label: 'Verwacht' },
    { id: 'cautious', label: 'Voorzichtig' }
];

const PERIODS: readonly { id: Period; label: string }[] = [
    { id: 'year', label: 'Per jaar' },
    { id: 'month', label: 'Per maand' }
];

const BONUSES: readonly { id: BonusBasis; label: string }[] = [
    { id: 'term', label: 'Verdeeld' },
    { id: 'first', label: 'Eerste jaar' },
    { id: 'none', label: 'Zonder' }
];

export function ViewCard() {
    const { netMetering, cautious, period, bonusBasis, change } = useScenario();

    return (
        <SettingsCard id="view" title="Vergelijken" icon={SlidersHorizontal}>
            <Field group label="Salderen" hint="Vanaf 1 januari 2027 kan salderen niet meer. Met salderen reken je met de regels van 2026.">
                <Segmented
                    label="Salderen"
                    size="sm"
                    options={NET_METERING}
                    value={netMetering ? 'with' : 'without'}
                    onValueChange={(value) => change({ netMetering: value === 'with' })}
                />
            </Field>
            <Field group label="Teruglevering" hint="Voorzichtig neemt de slechtste lezing waar bronnen elkaar tegenspreken of een voorwaarde open is.">
                <Segmented
                    label="Teruglevering"
                    size="sm"
                    options={FEED_IN}
                    value={cautious ? 'cautious' : 'expected'}
                    onValueChange={(value) => change({ cautious: value === 'cautious' })}
                />
            </Field>
            <Field group label="Bedragen">
                <Segmented label="Bedragen" size="sm" options={PERIODS} value={period} onValueChange={(value) => change({ period: value })} />
            </Field>
            <Field group label="Welkomstbonus" hint="Verdeeld over de looptijd, helemaal in het eerste jaar, of niet meegeteld.">
                <Segmented label="Welkomstbonus" size="sm" options={BONUSES} value={bonusBasis} onValueChange={(value) => change({ bonusBasis: value })} />
            </Field>
        </SettingsCard>
    );
}
