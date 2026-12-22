import { Banner } from '@adecore/ui';
import { formatDayWithYear, formatMoney } from '@adecore/ui/format';
import { CalendarClock } from 'lucide-react';
import { useState } from 'react';
import { extraPerWinterDay } from '../calc/ranking';
import type { Contract, Market, MonthUsage } from '../calc/types';

interface SwitchBannerProps {
    readonly current: Contract;

    /** A day as `YYYY-MM-DD`. */
    readonly endsOn: string;

    readonly next: Contract;
    readonly january: MonthUsage;
    readonly market: Market;
}

/** Says when to switch, until the current contract has ended. */
export function SwitchBanner({ current, endsOn, next, january, market }: SwitchBannerProps) {
    const [now] = useState(() => Date.now());
    const end = Date.parse(endsOn);

    if (end < now) {
        return null;
    }

    const extra = extraPerWinterDay(current, next, january, market);
    const day = formatDayWithYear(end);
    const perDay = formatMoney(Math.abs(extra), 'EUR');

    const message =
        extra > 0
            ? `Laat een nieuw contract pas ingaan na ${day}. Je huidige tarief is lager: elke winterdag eerder kost bij ${next.supplier} ongeveer ${perDay}.`
            : `Je contract loopt tot en met ${day}. Bij ${next.supplier} ben je op een winterdag ongeveer ${perDay} goedkoper uit. Vergelijk dat met de opzegvergoeding als je eerder weg wilt.`;

    return <Banner placement="inline" icon={CalendarClock} tone="attention" message={message} />;
}
