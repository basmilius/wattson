import { Input } from '@adecore/ui';

interface NumberInputProps {
    readonly label: string;

    /** The text as typed, so a half-typed number stays in place. */
    readonly value: string;

    readonly invalid?: boolean;
    readonly placeholder?: string;
    onValueChange(value: string): void;
}

/** A native number field, because it reads a comma or a point by the settings of the browser. */
export function NumberInput({ label, value, invalid, placeholder, onValueChange }: NumberInputProps) {
    return (
        <Input
            type="number"
            step="any"
            size="sm"
            aria-label={label}
            aria-invalid={invalid}
            placeholder={placeholder}
            value={value}
            onChange={(event) => onValueChange(event.target.value)}
        />
    );
}

/** Null for an empty field or a text that is no number. */
export function numberOf(text: string): number | null {
    const value = Number(text);

    return text.trim() === '' || !Number.isFinite(value) ? null : value;
}
