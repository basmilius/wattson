import { Button, Field, Icon, Segmented, Slider } from '@adecore/ui';
import { BatteryCharging, House, Plug, RotateCcw, TrendingUp } from 'lucide-react';
import { useScenario, type Profile } from '../state/scenario';
import { SettingsCard } from './SettingsCard';
import { ViewCard } from './ViewCard';

const PROFILES: readonly { id: Profile; label: string }[] = [
    { id: 'measured', label: 'Jouw meting' },
    { id: 'coolblue', label: 'Schatting Coolblue' }
];

const CENTS = 100;

const BATTERY_HINT = 'Aan telt de batterij mee in alle contractbedragen, zonder de aanschaf. De andere batterij gaat dan uit.';

export function Controls() {
    const scenario = useScenario();

    return (
        <div className="flex flex-col gap-4">
            <ViewCard />

            <SettingsCard id="usage" title="Verbruik per jaar" icon={House}>
                <Field group label="Uitgangspunt" hint="Jouw meting loopt van 18 februari tot en met 20 december. De ontbrekende winterweken zijn geschat.">
                    <Segmented label="Uitgangspunt" size="sm" options={PROFILES} value={scenario.profile} onValueChange={scenario.pickProfile} />
                </Field>
                <Slider
                    label="Stroom van het net"
                    unit=" kWh"
                    min={0}
                    max={8000}
                    step={50}
                    value={scenario.bought}
                    onValueChange={(bought) => scenario.change({ bought })}
                />
                <Slider
                    label="Teruglevering"
                    unit=" kWh"
                    min={0}
                    max={6000}
                    step={50}
                    value={scenario.feedIn}
                    onValueChange={(feedIn) => scenario.change({ feedIn })}
                />
                <Slider label="Gas" unit=" m³" min={0} max={2000} step={10} value={scenario.gas} onValueChange={(gas) => scenario.change({ gas })} />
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
                Alles terugzetten
            </Button>
        </div>
    );
}
