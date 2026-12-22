import { Card, KeyValueList } from '@adecore/ui';
import { formatNumber } from '@adecore/ui/format';
import { Unplug } from 'lucide-react';
import { feedInYield, netMeteringLoss, powerPrice, yearlyCost } from '../calc/cost';
import type { BonusBasis, Contract, Market, Usage } from '../calc/types';
import { euros, PERIOD_LABELS, perPeriod, rate, type Period } from '../format';

interface NetMeteringCardProps {
    readonly contract: Contract;
    readonly usage: Usage;
    readonly market: Market;
    readonly bonusBasis: BonusBasis;
    readonly period: Period;
}

export function NetMeteringCard({ contract, usage, market, bonusBasis, period }: NetMeteringCardProps) {
    const { netted, extra } = netMeteringLoss(contract, usage, market);
    const without = yearlyCost(contract, usage, { ...market, netMetering: false }, bonusBasis).average;
    const amount = (value: number): string => `${euros(perPeriod(value, period))} ${PERIOD_LABELS[period].toLowerCase()}`;

    return (
        <Card.Root>
            <Card.Header title="Salderen stopt op 1 januari 2027" icon={Unplug} />
            <Card.Body>
                <KeyValueList.Root divided>
                    <KeyValueList.Item>
                        <KeyValueList.Name>Met salderen</KeyValueList.Name>
                        <KeyValueList.Value>{amount(without - extra)}</KeyValueList.Value>
                    </KeyValueList.Item>
                    <KeyValueList.Item>
                        <KeyValueList.Name>Zonder salderen</KeyValueList.Name>
                        <KeyValueList.Value>{`${amount(without)}, ${euros(perPeriod(extra, period))} meer`}</KeyValueList.Value>
                    </KeyValueList.Item>
                    <KeyValueList.Item>
                        <KeyValueList.Name>Valt weg</KeyValueList.Name>
                        <KeyValueList.Value>{`${formatNumber(netted)} kWh per jaar die je nu nog wegstreept`}</KeyValueList.Value>
                    </KeyValueList.Item>
                    <KeyValueList.Item>
                        <KeyValueList.Name>Zelf gebruiken levert op</KeyValueList.Name>
                        <KeyValueList.Value>
                            {`${rate(powerPrice(contract, usage, market) - feedInYield(contract, market))} per kWh meer dan terugleveren`}
                        </KeyValueList.Value>
                    </KeyValueList.Item>
                </KeyValueList.Root>
            </Card.Body>
            <Card.Footer>{`${contract.supplier}, ${contract.name}. Onder Vergelijken zet je de hele pagina om naar salderen.`}</Card.Footer>
        </Card.Root>
    );
}
