import { Banner, Button, CardGrid, IconButton, StatStrip, Tabs } from '@adecore/ui';
import { formatMoney, formatNumber } from '@adecore/ui/format';
import { History, House, Moon, Sun } from 'lucide-react';
import { HOME_BATTERY, PLUG_BATTERY, withBattery } from './calc/battery';
import { monthlyUsage } from './calc/monthly';
import { breakEvenPrice, rankContracts, type Ranked } from './calc/ranking';
import type { Contract, Market } from './calc/types';
import { CONTRACTS, isStale, marketOf } from './data/market';
import { BatteryTab } from './features/BatteryTab';
import { ContractDetails, MAX_COLUMNS } from './features/ContractDetails';
import { ContractTable } from './features/ContractTable';
import { Controls } from './features/Controls';
import { CostChart } from './features/CostChart';
import { HouseholdTab } from './features/HouseholdTab';
import { MonthsTab } from './features/MonthsTab';
import { NetMeteringCard } from './features/NetMeteringCard';
import { PriceRiskChart } from './features/PriceRiskChart';
import { SplitTab } from './features/SplitTab';
import { SwitchBanner } from './features/SwitchBanner';
import { UsageChart } from './features/UsageChart';
import { euros, perPeriod } from './format';
import { usageOf, useScenario, yearOf, type Filters, type Tab } from './state/scenario';
import { useTheme } from './state/theme';

/** Expects the cheapest first, so the first of each supplier is its best offer. */
function applyFilters(ranked: readonly Ranked[], filters: Filters): readonly Ranked[] {
    const matches = ranked.filter(({ contract }) => {
        const term = contract.months === null ? 'open' : String(contract.months);

        return (
            (filters.kind === 'all' || contract.kind === filters.kind) &&
            (filters.term === 'all' || term === filters.term) &&
            (!filters.onlyFresh || !isStale(contract))
        );
    });

    if (!filters.onePerSupplier) {
        return matches;
    }

    const byAge = [...matches.filter((entry) => !isStale(entry.contract)), ...matches.filter((entry) => isStale(entry.contract))];
    const best = new Set(new Map(byAge.toReversed().map((entry) => [entry.contract.supplier, entry])).values());

    return matches.filter((entry) => best.has(entry));
}

/** Without a gas connection there is no standing charge for gas either. */
const withoutGas = (contract: Contract): Contract => ({ ...contract, standing: { ...contract.standing, gas: 0 } });

export function App() {
    const scenario = useScenario();
    const { theme, toggle } = useTheme();
    const { bonusBasis, compared, filters, household, netMetering, period } = scenario;
    const { current, hasGas, offers, operator } = household;

    const market: Market = { ...marketOf(operator, hasGas, scenario.prices), netMetering, shiftGain: scenario.shiftGain / 100 };
    const plainUsage = usageOf(scenario);
    const year = yearOf(scenario);
    const { batteryKind } = scenario;
    const capacity = batteryKind === 'none' ? 0 : batteryKind === 'plug' ? scenario.plugBattery : scenario.battery;
    const batteryType = batteryKind === 'plug' ? PLUG_BATTERY : HOME_BATTERY;
    const batteryLabel = batteryKind === 'none' ? 'geen batterij' : `een ${batteryKind === 'plug' ? 'stekkerbatterij' : 'thuisbatterij'} van ${capacity} kWh`;
    const usage = withBattery(plainUsage, year, capacity, batteryType);
    const months = monthlyUsage(plainUsage, year, capacity, batteryType);

    const contracts = [...offers, ...CONTRACTS].map((contract): Contract => {
        const fitting = hasGas ? contract : withoutGas(contract);

        return scenario.cautious && fitting.cautiousFeedIn !== undefined ? { ...fitting, feedIn: fitting.cautiousFeedIn } : fitting;
    });

    const all = rankContracts(contracts, usage, market, bonusBasis);
    const fresh = all.filter((entry) => !isStale(entry.contract));
    const matches = applyFilters(all, filters);

    const cheapestFixed = fresh.find((entry) => entry.contract.kind === 'fixed')!;
    const cheapestDynamic = fresh.find((entry) => entry.contract.kind === 'dynamic')!;
    const offer = fresh.find((entry) => entry.contract.source.kind === 'personal');
    const own = rankContracts(current === null ? [] : [hasGas ? current.contract : withoutGas(current.contract)], usage, market, bonusBasis)[0];
    const highlights = [...new Set([cheapestDynamic, cheapestFixed, offer, own])].filter((entry) => entry !== undefined);

    const choices = own === undefined ? all : [own, ...all];
    const picked = all.find((entry) => entry.contract.id === scenario.selected) ?? fresh[0]!;
    const others = choices.filter((entry) => entry !== picked && compared.includes(entry.contract.id));
    const columns = [picked, ...others].slice(0, MAX_COLUMNS);

    const breakEven = breakEvenPrice(cheapestDynamic, cheapestFixed, usage, market);

    const amount = (value: number): string => euros(perPeriod(value, period));
    const differenceNote = ({ cost }: Ranked): string => {
        const difference = cost.average - cheapestFixed.cost.average;

        return `${amount(Math.abs(difference))} ${difference < 0 ? 'minder' : 'meer'} dan vast`;
    };

    const open = (id: string): void => scenario.change({ selected: id, tab: 'compare' });

    const compare = (id: string, add: boolean): void => {
        const rest = others.map((entry) => entry.contract.id).filter((entry) => entry !== id);

        scenario.change({ compared: add ? [...rest, id] : rest });
    };

    return (
        <div className="min-h-dvh bg-bg text-text">
            <header className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 pt-4">
                <img src="/icon.svg" alt="" className="size-10 shrink-0" />
                <div className="min-w-0 flex-1">
                    <h1 className="text-lg font-medium">Wattson</h1>
                    <p className="text-sm text-text-muted">
                        {`${formatNumber(Math.round(scenario.usage.bought))} kWh van het net, ${formatNumber(Math.round(scenario.usage.feedIn))} kWh teruggeleverd en ${batteryLabel}, tarieven en belastingen van 2027, ${netMetering ? 'met' : 'zonder'} salderen`}
                    </p>
                </div>
                <IconButton label={theme === 'dark' ? 'Licht thema' : 'Donker thema'} icon={theme === 'dark' ? Sun : Moon} onClick={toggle} />
            </header>

            <main className="mx-auto grid max-w-[1440px] gap-4 p-4 lg:grid-cols-[320px_minmax(0,1fr)]">
                <aside className="order-last lg:order-first">
                    <Controls />
                </aside>

                <CardGrid columns={1}>
                    {scenario.example && (
                        <Banner
                            placement="inline"
                            icon={House}
                            tone="neutral"
                            message="Je ziet een voorbeeldhuishouden. Vul je eigen verbruik in voor jouw bedragen."
                        >
                            <Button size="sm" variant="secondary" onClick={() => scenario.change({ tab: 'household' })}>
                                Gegevens invullen
                            </Button>
                        </Banner>
                    )}
                    {netMetering && (
                        <Banner
                            placement="inline"
                            icon={History}
                            tone="attention"
                            message="Je kijkt met salderen. Dat kan vanaf 1 januari 2027 niet meer, dus kies hier geen nieuw contract op."
                        />
                    )}
                    <StatStrip.Root>
                        <StatStrip.Item
                            label="Goedkoopste vast"
                            value={amount(cheapestFixed.cost.average)}
                            note={`${cheapestFixed.contract.supplier}, ${cheapestFixed.contract.name}`}
                        />
                        <StatStrip.Item label="Goedkoopste dynamisch" value={amount(cheapestDynamic.cost.average)} note={cheapestDynamic.contract.supplier} />
                        {own !== undefined && <StatStrip.Item label="Jouw contract" value={amount(own.cost.average)} note={differenceNote(own)} />}
                        {offer !== undefined && <StatStrip.Item label="Jouw beste aanbod" value={amount(offer.cost.average)} note={differenceNote(offer)} />}
                        {breakEven !== null && (
                            <StatStrip.Item label="Omslagpunt dynamisch" value={`${formatMoney(breakEven, 'EUR')} per kWh`} note="Daarboven wint vast" />
                        )}
                    </StatStrip.Root>
                    <Tabs.Root
                        value={!hasGas && scenario.tab === 'split' ? 'overview' : scenario.tab}
                        onValueChange={(tab) => scenario.change({ tab: tab as Tab })}
                        className="flex min-w-0 flex-col gap-4"
                    >
                        <Tabs.List aria-label="Onderdelen">
                            <Tabs.Tab value="overview">Overzicht</Tabs.Tab>
                            <Tabs.Tab value="contracts">Alle contracten</Tabs.Tab>
                            <Tabs.Tab value="compare">
                                Naast elkaar
                                <Tabs.Count value={columns.length} />
                            </Tabs.Tab>
                            <Tabs.Tab value="months">Per maand</Tabs.Tab>
                            {hasGas && <Tabs.Tab value="split">Stroom en gas</Tabs.Tab>}
                            <Tabs.Tab value="battery">Batterij</Tabs.Tab>
                            <Tabs.Tab value="solar">Zon en verbruik</Tabs.Tab>
                            <Tabs.Tab value="household">Jouw gegevens</Tabs.Tab>
                        </Tabs.List>
                        <Tabs.Panel value="overview">
                            <CardGrid columns={1}>
                                {own !== undefined && current?.endsOn != null && (
                                    <SwitchBanner
                                        current={own.contract}
                                        endsOn={current.endsOn}
                                        next={cheapestFixed.contract}
                                        january={monthlyUsage(plainUsage, year, 0)[0]!}
                                        market={{ ...market, netMetering: false, shiftGain: 0 }}
                                    />
                                )}
                                <CostChart ranked={fresh} usage={usage} market={market} period={period} selected={picked.contract.id} onSelect={open} />
                                <PriceRiskChart entries={highlights} usage={usage} market={market} period={period} />
                            </CardGrid>
                        </Tabs.Panel>
                        <Tabs.Panel value="contracts">
                            <ContractTable
                                ranked={matches}
                                usage={usage}
                                market={market}
                                period={period}
                                filters={filters}
                                selected={picked.contract.id}
                                compared={compared}
                                full={columns.length >= MAX_COLUMNS}
                                onFilterChange={scenario.changeFilters}
                                onSelect={open}
                                onCompare={compare}
                            />
                        </Tabs.Panel>
                        <Tabs.Panel value="compare">
                            <ContractDetails
                                columns={columns}
                                choices={choices}
                                usage={usage}
                                market={market}
                                bonusBasis={bonusBasis}
                                period={period}
                                onAdd={(id) => compare(id, true)}
                                onRemove={(id) => compare(id, false)}
                            />
                        </Tabs.Panel>
                        <Tabs.Panel value="months">
                            <MonthsTab ranked={fresh} columns={columns} months={months} gas={usage.gas} market={market} />
                        </Tabs.Panel>
                        <Tabs.Panel value="split">
                            <SplitTab ranked={fresh} gas={usage.gas} market={market} period={period} />
                        </Tabs.Panel>
                        <Tabs.Panel value="battery">
                            <BatteryTab
                                entries={[...new Set([picked, ...highlights])]}
                                contracts={fresh.map((entry) => entry.contract)}
                                usage={plainUsage}
                                measured={year}
                                market={market}
                                bonusBasis={bonusBasis}
                                kind={batteryKind}
                                home={{ capacity: scenario.battery, price: scenario.batteryPrice }}
                                plug={{ capacity: scenario.plugBattery, price: scenario.plugPrice }}
                                growth={scenario.priceGrowth / 100}
                            />
                        </Tabs.Panel>
                        <Tabs.Panel value="solar">
                            <CardGrid columns={1}>
                                <NetMeteringCard contract={picked.contract} usage={usage} market={market} bonusBasis={bonusBasis} period={period} />
                                <UsageChart year={monthlyUsage(plainUsage, year, 0)} measured={household.months !== null} />
                            </CardGrid>
                        </Tabs.Panel>
                        <Tabs.Panel value="household">
                            <HouseholdTab />
                        </Tabs.Panel>
                    </Tabs.Root>
                </CardGrid>
            </main>
        </div>
    );
}
