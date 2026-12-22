import type { MonthUsage } from '../calc/types';
import { createChart } from '@adecore/charts';
import { Card, Segmented } from '@adecore/ui';
import { formatNumber } from '@adecore/ui/format';
import { ChartColumn } from 'lucide-react';
import { useState } from 'react';

type Metric = 'power' | 'gas';

const METRICS: readonly { id: Metric; label: string }[] = [
    { id: 'power', label: 'Stroom' },
    { id: 'gas', label: 'Gas' }
];

const MonthChart = createChart<MonthUsage>();

interface UsageChartProps {
    readonly year: readonly MonthUsage[];

    /** Whether some of the months were measured, so only the rest is estimated. */
    readonly measured: boolean;
}

export function UsageChart({ year, measured }: UsageChartProps) {
    const [metric, setMetric] = useState<Metric>('power');
    const unit = metric === 'power' ? 'kWh' : 'm³';

    return (
        <Card.Root>
            <Card.Header title="Jouw jaar" icon={ChartColumn}>
                <Segmented label="Energiesoort" size="sm" options={METRICS} value={metric} onValueChange={setMetric} />
            </Card.Header>
            <Card.Body>
                <MonthChart.Root key={metric} data={year} x="month" label="Gebruik per maand" height={220} format={(value) => `${formatNumber(value)} ${unit}`}>
                    <MonthChart.Grid />
                    <MonthChart.YAxis ticks={4} />
                    <MonthChart.XAxis />
                    {metric === 'power' ? (
                        <MonthChart.Bars>
                            <MonthChart.Bar value={(month) => month.normal + month.low} label="Van het net" />
                            <MonthChart.Bar value="feedIn" label="Teruggeleverd" />
                        </MonthChart.Bars>
                    ) : (
                        <MonthChart.Bar value="gas" label="Gas" />
                    )}
                    <MonthChart.Tooltip />
                    <MonthChart.Legend />
                </MonthChart.Root>
            </Card.Body>
            <Card.Footer>
                {measured
                    ? 'Maanden die je niet of niet helemaal hebt ingevuld, zijn aangevuld met een schatting.'
                    : 'Je jaarverbruik, verdeeld over de maanden zoals bij een gemiddeld huishouden.'}
            </Card.Footer>
        </Card.Root>
    );
}
