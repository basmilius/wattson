import { create } from 'zustand';
import { fullestMonths, isWhole, monthOfReport, type MonthReport } from '../calc/homey';
import type { MonthUsage } from '../calc/types';
import { useScenario } from './scenario';

const CLIENT_ID = '6b2a75492cb209bfa3a5b7ad';
const CLOUD = 'https://api.athom.com';
const CALLBACK = '/homey/callback';
const STATE_KEY = 'homey-login';

interface Homey {
    readonly _id: string;
    readonly name: string;

    /** Null when the Homey can not be reached from outside its own network. */
    readonly remoteUrl: string | null;
}

type Step =
    | { readonly name: 'idle' }
    | { readonly name: 'busy'; readonly message: string }
    | { readonly name: 'pick'; readonly homeys: readonly Homey[] }
    | { readonly name: 'found'; readonly months: readonly MonthUsage[] }
    | { readonly name: 'failed'; readonly message: string };

interface HomeyState {
    readonly step: Step;
    login(): void;
    pick(homey: Homey): Promise<void>;
    accept(): void;
    dismiss(): void;
}

/** A failure the visitor can do something about; its message is shown as it is. */
class ImportError extends Error {}

async function request<T>(url: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(60_000) });

    if (!response.ok) {
        throw new Error(`${new URL(url, location.origin).pathname} answered ${response.status}.`);
    }

    return (await response.json()) as T;
}

const bearer = (token: string): RequestInit => ({ headers: { Authorization: `Bearer ${token}` } });

/** Only in memory, so the access to a Homey is gone after a reload. */
let accessToken = '';

async function readMonths(homey: Homey): Promise<readonly MonthUsage[]> {
    if (homey.remoteUrl === null) {
        throw new ImportError(`${homey.name} is van buitenaf niet bereikbaar.`);
    }

    const delegation = await request<string>(`${CLOUD}/delegation/token?audience=homey`, { ...bearer(accessToken), method: 'POST' });

    const session = await request<string>(`${homey.remoteUrl}/api/manager/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: delegation })
    });

    const read = <T>(path: string): Promise<T> => request<T>(`${homey.remoteUrl}/api/manager/energy${path}`, bearer(session));
    const { availableMonths } = await read<{ readonly availableMonths: readonly string[] }>('/reports/available');
    const { lowShare } = useScenario.getState().usage;
    const today = new Date().toLocaleDateString('sv-SE');

    const monthsOf = async (names: readonly string[]): Promise<readonly MonthUsage[]> => {
        const reports = await Promise.all(names.map((name) => read<MonthReport>(`/report/month?yearMonth=${name}`)));

        return reports.flatMap((report) => monthOfReport(report, lowShare, today) ?? []);
    };

    const newest = availableMonths.toSorted().toReversed();
    const recent = await monthsOf(newest.slice(0, 12));
    const older = recent.filter(isWhole).length === 12 ? [] : await monthsOf(newest.slice(12, 24));

    return fullestMonths([...recent, ...older]);
}

export const useHomey = create<HomeyState>()((set) => ({
    step: { name: 'idle' },
    login: () => {
        const state = crypto.randomUUID();
        const query = new URLSearchParams({ response_type: 'code', client_id: CLIENT_ID, redirect_uri: `${location.origin}${CALLBACK}`, state });

        sessionStorage.setItem(STATE_KEY, state);
        location.assign(`${CLOUD}/oauth2/authorise?${query}`);
    },
    pick: async (homey) => {
        set({ step: { name: 'busy', message: `Maandcijfers ophalen van ${homey.name}` } });

        try {
            const months = await readMonths(homey);

            if (months.length === 0) {
                throw new ImportError(`${homey.name} heeft geen cijfers van een slimme meter.`);
            }

            set({ step: { name: 'found', months } });
        } catch (error) {
            set({ step: failed(error) });
        }
    },
    accept: () =>
        set(({ step }) => {
            if (step.name === 'found') {
                useScenario.getState().changeHousehold({ months: step.months });
            }

            return { step: { name: 'idle' } };
        }),
    dismiss: () => set({ step: { name: 'idle' } })
}));

function failed(error: unknown): Step {
    console.error(error);

    return { name: 'failed', message: error instanceof ImportError ? error.message : 'De import uit Homey is mislukt. Probeer het opnieuw.' };
}

/** Picks up where the login page of Homey sends the visitor back to. Does nothing on any other address. */
export async function resumeLogin(): Promise<void> {
    if (location.pathname !== CALLBACK) {
        return;
    }

    const query = new URLSearchParams(location.search);
    const code = query.get('code');
    const expected = sessionStorage.getItem(STATE_KEY);

    sessionStorage.removeItem(STATE_KEY);
    history.replaceState(null, '', '/');
    useScenario.getState().change({ tab: 'household' });

    if (code === null || expected === null || query.get('state') !== expected) {
        useHomey.setState({ step: { name: 'failed', message: 'Het inloggen bij Homey is niet afgerond.' } });

        return;
    }

    useHomey.setState({ step: { name: 'busy', message: 'Inloggen bij Homey' } });

    try {
        const token = await request<{ readonly accessToken: string }>('/api/homey/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code })
        });

        accessToken = token.accessToken;

        const { homeys } = await request<{ readonly homeys: readonly Homey[] }>(`${CLOUD}/user/me`, bearer(accessToken));

        if (homeys.length === 0) {
            throw new ImportError('Er staat geen Homey op dit account.');
        }

        if (homeys.length === 1) {
            await useHomey.getState().pick(homeys[0]!);
        } else {
            useHomey.setState({ step: { name: 'pick', homeys } });
        }
    } catch (error) {
        useHomey.setState({ step: failed(error) });
    }
}
