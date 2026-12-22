import { Card, IconButton, Switch } from '@adecore/ui';
import { ChevronDown, ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useScenario, type Settings } from '../state/scenario';

interface SettingsCardProps {
    readonly id: Settings;
    readonly title: string;
    readonly icon: LucideIcon;

    /** Whether what the card sets counts in the amounts, for a card that can be switched off. */
    readonly on?: boolean;
    readonly onOnChange?: (on: boolean) => void;

    readonly children: ReactNode;
}

/**
 * Folds on its own and stays that way after a reload. A collapsible `Card` hides what stands in its header while folded,
 * so this one folds itself to keep the switch in reach.
 */
export function SettingsCard({ id, title, icon, on, onOnChange, children }: SettingsCardProps) {
    const { folded, change } = useScenario();
    const open = !folded.includes(id);
    const others = folded.filter((entry) => entry !== id);

    return (
        <Card.Root>
            <Card.Header title={title} icon={icon}>
                {on !== undefined && onOnChange && <Switch label={`${title} meerekenen`} checked={on} onCheckedChange={onOnChange} />}
                <IconButton
                    icon={open ? ChevronDown : ChevronRight}
                    label={open ? 'Inklappen' : 'Uitklappen'}
                    aria-label={`${title} ${open ? 'inklappen' : 'uitklappen'}`}
                    aria-expanded={open}
                    size="sm"
                    onClick={() => change({ folded: open ? [...others, id] : others })}
                />
            </Card.Header>
            {open && <Card.Body className="flex flex-col gap-4">{children}</Card.Body>}
        </Card.Root>
    );
}
