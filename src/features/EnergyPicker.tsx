import { Segmented } from '@adecore/ui';
import type { Energy } from '../calc/split';

const ENERGIES: readonly { id: Energy; label: string }[] = [
    { id: 'both', label: 'Samen' },
    { id: 'power', label: 'Stroom' },
    { id: 'gas', label: 'Gas' }
];

interface EnergyPickerProps {
    readonly value: Energy;
    onValueChange(value: Energy): void;
}

export function EnergyPicker({ value, onValueChange }: EnergyPickerProps) {
    return <Segmented label="Stroom of gas" size="sm" options={ENERGIES} value={value} onValueChange={onValueChange} />;
}
