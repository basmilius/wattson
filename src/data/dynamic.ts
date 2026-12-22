export interface DynamicSupplier {
    readonly supplier: string;
    readonly slug: string;
    readonly markupPower: number;
    readonly markupGas: number;

    /** Power and gas together, per month. */
    readonly standing: number;

    readonly bonus: number;

    /** Left out when no source says it: the markup without VAT then counts, as at Coolblue. */
    readonly deduction?: number;

    readonly bonusShare?: number;

    /** What the feed-in falls back to when an uncertain term turns out badly. */
    readonly cautious?: { readonly deduction: number; readonly bonusShare?: number };

    readonly checkedAt?: string;

    /** Left out when the figures come from the overview of Energievergelijk. */
    readonly url?: string;

    readonly note?: string;
}

export const DYNAMIC: readonly DynamicSupplier[] = [
    { supplier: 'Vattenfall', slug: 'vattenfall', markupPower: 0.026, markupGas: 0.075, standing: 11.98, bonus: 200 },
    { supplier: 'Eneco', slug: 'eneco', markupPower: 0.023, markupGas: 0.105, standing: 14, bonus: 0 },
    { supplier: 'Essent', slug: 'essent', markupPower: 0.025, markupGas: 0.079, standing: 13.98, bonus: 75 },
    {
        supplier: 'Budget Energie',
        slug: 'budget-energie',
        markupPower: 0.0179,
        markupGas: 0.074,
        standing: 13.98,
        bonus: 330,
        deduction: 0,
        bonusShare: 0.3,
        cautious: { deduction: 0 },
        url: 'https://www.keuze.nl/energie/energieleveranciers/budget-energie',
        note: 'Budget geeft 30% bovenop de beursprijs tot 5.000 kWh per jaar, en mag dat met een maand aankondiging stoppen. De welkomstbonus is niet bij Budget bevestigd.'
    },
    { supplier: 'Energiedirect', slug: 'energiedirect', markupPower: 0.021, markupGas: 0.075, standing: 12.49, bonus: 75 },
    {
        supplier: 'Vandebron',
        slug: 'vandebron',
        markupPower: 0.015,
        markupGas: 0.09206,
        standing: 14,
        bonus: 260,
        deduction: 0.02133,
        cautious: { deduction: 0.17133 },
        url: 'https://www.keuze.nl/energie/energieleveranciers/vandebron',
        note: 'Keuze.nl noemt ook 15 cent terugleverkosten per kWh. Of dat voor dynamisch geldt is onbekend. Het telt alleen mee bij voorzichtig rekenen.'
    },
    { supplier: 'Pure Energie', slug: 'pure-energie', markupPower: 0.018, markupGas: 0.099, standing: 13.04, bonus: 90 },
    {
        supplier: 'Powerpeers',
        slug: 'powerpeers',
        markupPower: 0.01,
        markupGas: 0.0821,
        standing: 12.5,
        bonus: 200,
        deduction: 0.01,
        url: 'https://www.keuze.nl/energie/energieleveranciers/powerpeers',
        note: 'De bonus is maximaal € 200 en volgt na een jaar, bij eerder opzeggen naar rato.'
    },
    { supplier: 'ANWB Energie', slug: 'anwb', markupPower: 0.018, markupGas: 0.077, standing: 18.25, bonus: 0 },
    {
        supplier: 'Frank Energie',
        slug: 'frank',
        markupPower: 0.0182,
        markupGas: 0.0799,
        standing: 14.5,
        bonus: 0,
        checkedAt: '2026-11-09',
        url: 'https://duurzaamthuislab.nl/posts/frank-energie-review-ervaringen/'
    },
    {
        supplier: 'Tibber',
        slug: 'tibber',
        markupPower: 0.018,
        markupGas: 0.08835,
        standing: 12.98,
        bonus: 100,
        deduction: 0.018,
        url: 'https://tibber.com/nl/energiecontract'
    },
    {
        supplier: 'Zonneplan',
        slug: 'zonneplan',
        markupPower: 0.02,
        markupGas: 0.08,
        standing: 13.5,
        bonus: 0,
        // The 10% bonus also counts over the 2 cents that Zonneplan adds.
        deduction: -0.022,
        bonusShare: 0.1,
        url: 'https://www.zonneplan.nl/energie/dynamisch-energiecontract',
        note: 'Vaste kosten komen van Energievergelijk.'
    },
    {
        supplier: 'NextEnergy',
        slug: 'nextenergy',
        markupPower: 0.021,
        markupGas: 0.079,
        standing: 11.98,
        bonus: 0,
        deduction: 0,
        bonusShare: 0.5,
        checkedAt: '2026-12-03',
        url: 'https://thuisbatterijcheck.com/terugleverkosten/nextenergy/'
    },
    { supplier: 'easyEnergy', slug: 'easyenergy', markupPower: 0.02178, markupGas: 0.079, standing: 14, bonus: 0, deduction: 0 },
    { supplier: 'Energiek', slug: 'energiek', markupPower: 0.01803, markupGas: 0.06, standing: 11.98, bonus: 0, deduction: 0.01803 },
    { supplier: 'ENGIE', slug: 'engie', markupPower: 0.0157, markupGas: 0.05785, standing: 11.49, bonus: 0, deduction: 0.0157 },
    {
        supplier: 'Mega',
        slug: 'mega',
        markupPower: 0.01815,
        markupGas: 0.09445,
        standing: 12.1,
        bonus: 204,
        deduction: 0.03025,
        note: 'De bonus komt van Keuze.nl en is niet bij Mega bevestigd.'
    },
    {
        supplier: 'Noord Energie',
        slug: 'noord-energie',
        markupPower: 0.01936,
        markupGas: 0.06655,
        standing: 11.98,
        bonus: 0,
        deduction: 0.0194,
        cautious: { deduction: 0.1404 },
        note: 'Een andere bron noemt 12,1 cent extra terugleverkosten per kWh en € 10,88 vaste kosten per product. Alleen die terugleverkosten tellen mee bij voorzichtig rekenen.'
    }
];
