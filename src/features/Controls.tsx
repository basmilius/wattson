import { Button, Icon, Slider } from '@adecore/ui';
import { BatteryCharging, House, Plug, RotateCcw, TrendingUp } from 'lucide-react';
import { useScenario } from '../state/scenario';
import { SettingsCard } from './SettingsCard';
import { ViewCard } from './ViewCard';

const CENTS = 100;

const BATTERY_HINT = 'Aan telt de batterij mee in alle contractbedragen, zonder de aanschaf. De andere batterij gaat dan uit.';

export function Controls() {
    const scenario = useScenario();
    const { household, usage } = scenario;

    return (
        <div className="flex flex-col gap-4">
            <ViewCard />

            <SettingsCard id="usage" title="Verbruik per jaar" icon={House}>
                <p className="text-xs text-text-muted">
                    {household.months === null
                        ? 'Je vindt deze totalen op je jaarnota. Per maand invullen kan bij Jouw gegevens.'
                        : 'Komt uit je maandcijfers. Schuif om te zien wat meer of minder verbruik doet.'}
                </p>
                <Slider
                    label="Stroom van het net"
                    unit=" kWh"
                    min={0}
                    max={12000}
                    step={50}
                    value={usage.bought}
                    onValueChange={(bought) => scenario.changeUsage({ bought })}
                />
                <Slider
                    label="Daarvan in de daluren"
                    unit="%"
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(usage.lowShare * 100)}
                    onValueChange={(share) => scenario.changeUsage({ lowShare: share / 100 })}
                />
                <Slider
                    label="Teruglevering"
                    unit=" kWh"
                    min={0}
                    max={12000}
                    step={50}
                    value={usage.feedIn}
                    onValueChange={(feedIn) => scenario.changeUsage({ feedIn })}
                />
                {household.hasGas && (
                    <Slider label="Gas" unit=" m³" min={0} max={4000} step={10} value={usage.gas} onValueChange={(gas) => scenario.changeUsage({ gas })} />
                )}
            </SettingsCard>

            <SettingsCard id="prices" title="Beursprijzen" icon={TrendingUp}>
                <p className="text-xs text-text-muted">Alleen van invloed op dynamische contracten. In centen, zonder energiebelasting.</p>
                <Slider
                    label="Stroom die je koopt"
                    unit=" ct"
                    min={0}
                    max={50}
                    step={0.5}
                    value={scenario.prices.spotPower * CENTS}
                    onValueChange={(value) => scenario.changePrices({ spotPower: value / CENTS })}
                />
                <Slider
                    label="Stroom die je teruglevert"
                    unit=" ct"
                    min={-5}
                    max={20}
                    step={0.5}
                    value={scenario.prices.spotFeedIn * CENTS}
                    onValueChange={(value) => scenario.changePrices({ spotFeedIn: value / CENTS })}
                />
                <Slider
                    label="Gas"
                    unit=" ct"
                    min={10}
                    max={150}
                    step={1}
                    value={scenario.prices.spotGas * CENTS}
                    onValueChange={(value) => scenario.changePrices({ spotGas: value / CENTS })}
                />
            </SettingsCard>

            <SettingsCard
                id="battery"
                title="Thuisbatterij"
                icon={BatteryCharging}
                on={scenario.batteryKind === 'home'}
                onOnChange={(on) => scenario.change({ batteryKind: on ? 'home' : 'none' })}
            >
                <p className="text-xs text-text-muted">{BATTERY_HINT}</p>
                <Slider
                    label="Capaciteit"
                    unit=" kWh"
                    min={1}
                    max={20}
                    step={1}
                    value={scenario.battery}
                    onValueChange={(battery) => scenario.change({ battery })}
                />
                <Slider
                    label="Aanschafprijs"
                    unit=" euro"
                    min={500}
                    max={12000}
                    step={250}
                    value={scenario.batteryPrice}
                    onValueChange={(batteryPrice) => scenario.change({ batteryPrice })}
                />
                <Slider
                    label="Stijging energieprijs"
                    unit="% per jaar"
                    min={-5}
                    max={10}
                    step={1}
                    value={scenario.priceGrowth}
                    onValueChange={(priceGrowth) => scenario.change({ priceGrowth })}
                />
                <Slider
                    label="Winst per goedkoop geladen kWh"
                    unit=" ct"
                    min={0}
                    max={20}
                    step={1}
                    value={scenario.shiftGain}
                    onValueChange={(shiftGain) => scenario.change({ shiftGain })}
                />
                <p className="text-xs text-text-muted">
                    Met een dynamisch contract laadt de batterij in goedkope uren voor eigen gebruik. Op 0 telt dat niet mee. De laatste twee gelden ook voor de
                    stekkerbatterij.
                </p>
            </SettingsCard>

            <SettingsCard
                id="plug"
                title="Stekkerbatterij"
                icon={Plug}
                on={scenario.batteryKind === 'plug'}
                onOnChange={(on) => scenario.change({ batteryKind: on ? 'plug' : 'none' })}
            >
                <p className="text-xs text-text-muted">{BATTERY_HINT}</p>
                <Slider
                    label="Capaciteit"
                    unit=" kWh"
                    min={1}
                    max={10}
                    step={1}
                    value={scenario.plugBattery}
                    onValueChange={(plugBattery) => scenario.change({ plugBattery })}
                />
                <Slider
                    label="Aanschafprijs"
                    unit=" euro"
                    min={300}
                    max={4000}
                    step={50}
                    value={scenario.plugPrice}
                    onValueChange={(plugPrice) => scenario.change({ plugPrice })}
                />
                <p className="text-xs text-text-muted">
                    Rond 5 kWh kost er een € 919 tot € 2.190, de middelste € 1.397 (december 2026). Rekent met 800 watt, het maximum op een gewone groep.
                </p>
            </SettingsCard>

            <Button variant="secondary" onClick={scenario.reset}>
                <Icon icon={RotateCcw} size={14} />
                Instellingen terugzetten
            </Button>
        </div>
    );
}
