export interface ComparedSupplier {
    readonly supplier: string;
    readonly slug: string;
    readonly url: string;

    /** Lowest and highest standing charge per month over all contracts, from Selectra; the middle is what counts. */
    readonly standingPower: readonly [number, number];
    readonly standingGas: readonly [number, number];

    /**
     * What a delivered kWh pays per number of months, then what is left of it after the feed-in cost. From the 2027
     * table of Energievergelijk, December 21st, 2026. A term that is missing there falls back to the one year contract.
     */
    readonly feedIn: Readonly<Partial<Record<number | 'variable', readonly [compensation: number, net: number]>>>;

    /** The lowest net yield another source names, when the sources disagree. */
    readonly lowestNet?: number;

    /** The cashback Keuze.nl names per number of months. */
    readonly bonus?: Readonly<Record<number, number>>;

    readonly note?: string;

    /**
     * Months (null for variable), then the prices including the energy tax of 2027. The low rate is left out when it
     * equals the normal one.
     */
    readonly offers: readonly (readonly [months: number | null, normal: number, gas: number, low?: number])[];
}

export const COMPARED_CHECKED_AT = '2026-12-22';

const keuze = (slug: string): string => `https://www.keuze.nl/energie/energieleveranciers/${slug}`;

const ENERGIEVERGELIJK = 'https://www.energievergelijk.nl/energieprijzen';

/** Essent and Energiedirect on their own page, as quoted by Salderingswijzer in September. */
const LOWEST_NET_ESSENT = 0.0025;
const NOTE_ESSENT = 'Volgens Salderingswijzer houd je maar 0,25 cent per teruggeleverde kWh over.';

/** Other tables put Innova and its sister Gewoon Energie well below what Energievergelijk prints. */
const LOWEST_NET_INNOVA = 0.0027;

export const COMPARED: readonly ComparedSupplier[] = [
    {
        supplier: 'Coolblue Energie',
        slug: 'coolblue',
        url: 'https://www.energievergelijk.nl/energieleveranciers/coolblue-energie',
        standingPower: [9.99, 10.99],
        standingGas: [8.49, 8.99],
        feedIn: { 12: [0.093, 0.005], 36: [0.078, 0.005] },
        note: 'Het stroomtarief is een gemiddelde van normaal en dal.',
        offers: [
            [12, 0.328, 1.734],
            [36, 0.292, 1.632]
        ]
    },
    {
        supplier: 'Vattenfall',
        slug: 'vattenfall',
        url: keuze('vattenfall'),
        standingPower: [5.99, 11.99],
        standingGas: [5.99, 8.99],
        feedIn: { 12: [0.08, 0.037], 36: [0.08, 0.00303], variable: [0.123, 0.0625] },
        bonus: { 12: 275, 24: 500, 36: 450 },
        offers: [
            [12, 0.30056, 1.65359],
            [24, 0.28931, 1.67101],
            [36, 0.29875, 1.65576],
            [null, 0.32404, 1.73248]
        ]
    },
    {
        supplier: 'Eneco',
        slug: 'eneco',
        url: keuze('eneco'),
        standingPower: [7, 10.99],
        standingGas: [7, 7.99],
        feedIn: { 12: [0.083, 0.03527], 36: [0.071, 0.02701] },
        bonus: { 12: 450, 36: 450 },
        offers: [
            [12, 0.30642, 1.67511, 0.30422],
            [36, 0.2779, 1.62486, 0.27558],
            [null, 0.34825, 1.79064, 0.34527]
        ]
    },
    {
        supplier: 'Essent',
        slug: 'essent',
        url: keuze('essent'),
        standingPower: [7.99, 11.98],
        standingGas: [6.49, 7.99],
        feedIn: { 12: [0.075, 0.0378], 36: [0.068, 0.02009], variable: [0.115, 0.0025] },
        lowestNet: LOWEST_NET_ESSENT,
        bonus: { 12: 340, 36: 300 },
        note: NOTE_ESSENT,
        offers: [
            [12, 0.2886, 1.71014, 0.28618],
            [36, 0.27022, 1.62467, 0.2678],
            [null, 0.38413, 1.87108, 0.3805]
        ]
    },
    {
        supplier: 'Energiedirect',
        slug: 'energiedirect',
        url: keuze('energiedirect'),
        standingPower: [6.99, 11.29],
        standingGas: [5.49, 7.49],
        feedIn: { 12: [0.081, 0.01], 24: [0.071, 0.01], 36: [0.066, 0.01], variable: [0.112, 0.0025] },
        lowestNet: LOWEST_NET_ESSENT,
        bonus: { 12: 350, 24: 300, 36: 300 },
        note: NOTE_ESSENT,
        offers: [
            [12, 0.30175, 1.73864, 0.29933],
            [24, 0.27762, 1.66682, 0.2752],
            [36, 0.26532, 1.60605, 0.2629],
            [null, 0.37748, 1.85268, 0.37385]
        ]
    },
    {
        supplier: 'ENGIE',
        slug: 'engie',
        url: keuze('engie'),
        standingPower: [6.95, 11.21],
        standingGas: [6.95, 10.97],
        feedIn: { 12: [0.168, 0.0094], 24: [0.153, 0.00627], 36: [0.131, 0.00629], variable: [0.198, 0.01852] },
        bonus: { 12: 250, 24: 300, 36: 500 },
        offers: [
            [12, 0.30255, 1.65094],
            [24, 0.28693, 1.65021],
            [36, 0.27478, 1.60896],
            [null, 0.30441, 1.74705]
        ]
    },
    {
        supplier: 'Pure Energie',
        slug: 'pure-energie',
        url: keuze('pure-energie'),
        standingPower: [6.05, 9.99],
        standingGas: [6.05, 9.99],
        feedIn: { 12: [0.125, 0.0025] },
        bonus: { 12: 120, 24: 330 },
        offers: [
            [12, 0.35641, 1.69555, 0.29647],
            [24, 0.33609, 1.69062, 0.2862],
            [null, 0.37593, 1.97515, 0.35625]
        ]
    },
    {
        supplier: 'OM Nieuwe Energie',
        slug: 'om-nieuwe-energie',
        url: ENERGIEVERGELIJK,
        standingPower: [8.57, 8.57],
        standingGas: [8.57, 8.57],
        feedIn: { 12: [0.104, 0.04156], 36: [0.084, 0.02994], variable: [0.076, 0.02247] },
        offers: [
            [12, 0.3144, 1.8487],
            [36, 0.2737, 1.6685],
            [null, 0.4123, 2.0745]
        ]
    },
    {
        supplier: 'Energie VanOns',
        slug: 'energie-vanons',
        url: ENERGIEVERGELIJK,
        standingPower: [8.33, 8.57],
        standingGas: [8.33, 8.57],
        feedIn: { 12: [0.086, 0.02352], 36: [0.069, 0.01544] },
        lowestNet: -0.0493,
        note: 'Een andere tabel, van november, laat je 4,9 cent per teruggeleverde kWh bijbetalen.',
        offers: [
            [12, 0.3147, 1.8489],
            [36, 0.2737, 1.6689]
        ]
    },
    {
        supplier: 'Energiek',
        slug: 'energiek',
        url: keuze('energiek'),
        standingPower: [5.99, 5.99],
        standingGas: [5.99, 5.99],
        feedIn: { 12: [0.1, 0.0395], 36: [0.08, 0.0195], variable: [0.11, 0.0495] },
        offers: [
            [12, 0.34243, 1.59272],
            [36, 0.28193, 1.56852],
            [null, 0.37268, 1.89522]
        ]
    },
    {
        supplier: 'Greenchoice',
        slug: 'greenchoice',
        url: keuze('greenchoice'),
        standingPower: [7.5, 10.3],
        standingGas: [7.5, 8.44],
        feedIn: { 12: [0.083, 0.015], 24: [0.074, 0.00251] },
        lowestNet: 0.0025,
        bonus: { 12: 350, 24: 300, 36: 200 },
        offers: [
            [12, 0.29931, 1.6926, 0.31141],
            [24, 0.26046, 1.60929, 0.27256],
            [36, 0.29768, 1.63051, 0.30978],
            [null, 0.38657, 1.90199, 0.39867]
        ]
    },
    {
        supplier: 'Budget Energie',
        slug: 'budget-energie',
        url: keuze('budget-energie'),
        standingPower: [5.99, 9.99],
        standingGas: [5.99, 8.99],
        feedIn: { 12: [0.088, 0.025], 24: [0.077, 0.025], 36: [0.066, 0.025], variable: [0.115, 0.02491] },
        bonus: { 12: 290, 24: 440, 36: 525 },
        note: 'Een ouder overzicht noemt voor de bonus € 495 bij 3 jaar.',
        offers: [
            [12, 0.32004, 1.66532],
            [24, 0.29403, 1.62902],
            [36, 0.26499, 1.55037],
            [null, 0.39781, 1.84682, 0.39556]
        ]
    },
    {
        supplier: 'Vandebron',
        slug: 'vandebron',
        url: keuze('vandebron'),
        standingPower: [7, 10.99],
        standingGas: [7, 9.5],
        feedIn: { 12: [0.072, 0.0025], 24: [0.069, 0.002], 36: [0.065, 0.0015], variable: [0.102, 0] },
        bonus: { 12: 240, 24: 400, 36: 480 },
        offers: [
            [12, 0.30967, 1.63648, 0.25322],
            [24, 0.29867, 1.60699, 0.24643],
            [36, 0.28866, 1.58534, 0.23973],
            [null, 0.38901, 1.84356, 0.31622]
        ]
    },
    {
        supplier: 'Oxxio',
        slug: 'oxxio',
        url: keuze('oxxio'),
        standingPower: [6.49, 8.49],
        standingGas: [6.49, 7.49],
        // From Salderingscalculator, December 16th, 2026: Energievergelijk has no figures of Oxxio for 2027.
        feedIn: { 12: [0.0601, 0.0215] },
        bonus: { 12: 305 },
        note: 'Oxxio bood in oktober geen vast contract van 1 jaar aan bij zonnepanelen. Vraag dat eerst na.',
        offers: [
            [12, 0.29351, 1.6393, 0.29004],
            [36, 0.266, 1.625]
        ]
    },
    {
        supplier: 'Powerpeers',
        slug: 'powerpeers',
        url: keuze('powerpeers'),
        standingPower: [6.25, 10],
        standingGas: [6.25, 8.99],
        feedIn: { 12: [0.099, 0.03377] },
        offers: [[12, 0.33819, 1.77858]]
    },
    {
        supplier: 'Innova Energie',
        slug: 'innova-energie',
        url: keuze('innova-energie'),
        standingPower: [7.97, 7.97],
        standingGas: [7.97, 7.97],
        feedIn: { 12: [0.0872, 0.01683], 24: [0.07555, 0.01682], 36: [0.06953, 0.01681] },
        lowestNet: LOWEST_NET_INNOVA,
        bonus: { 12: 105, 24: 170, 36: 335 },
        offers: [
            [12, 0.31749, 1.65061],
            [24, 0.28931, 1.5669],
            [36, 0.27475, 1.50772]
        ]
    },
    {
        supplier: 'Gewoon Energie',
        slug: 'gewoon-energie',
        url: ENERGIEVERGELIJK,
        standingPower: [7.97, 7.97],
        standingGas: [7.97, 7.97],
        feedIn: { 12: [0.0872, 0.01683], 24: [0.07555, 0.01682], 36: [0.06953, 0.01681] },
        lowestNet: LOWEST_NET_INNOVA,
        offers: [
            [12, 0.31749, 1.65061],
            [24, 0.28931, 1.5669],
            [36, 0.27475, 1.50772]
        ]
    },
    {
        supplier: 'DELTA Energie',
        slug: 'delta-energie',
        url: keuze('delta-energie'),
        standingPower: [7.99, 8.49],
        standingGas: [7.99, 8.49],
        feedIn: { 12: [0.079, 0.015], 36: [0.074, 0.01] },
        lowestNet: 0.0025,
        bonus: { 12: 350, 36: 300 },
        offers: [
            [12, 0.2981, 1.64825],
            [36, 0.28489, 1.60747]
        ]
    },
    {
        supplier: 'Mega',
        slug: 'mega',
        url: keuze('mega'),
        standingPower: [6.05, 13.61],
        standingGas: [6.05, 13.61],
        feedIn: { 12: [0.174, 0.02827], 24: [0.175, 0.01633], 36: [0.162, 0.00679], variable: [0.309, 0.07401] },
        lowestNet: -0.0021,
        bonus: { 12: 497, 24: 416, 36: 484 },
        offers: [
            [12, 0.32481, 1.74458, 0.29887],
            [24, 0.32545, 1.69765, 0.30156],
            [36, 0.30923, 1.6237, 0.28721],
            [null, 0.49224, 2.05781, 0.44844]
        ]
    },
    {
        supplier: 'UnitedConsumers',
        slug: 'unitedconsumers',
        url: keuze('unitedconsumers'),
        standingPower: [8.55, 8.6],
        standingGas: [8.55, 8.6],
        feedIn: { 12: [0.165, 0.015], 36: [0.132, 0.005] },
        lowestNet: 0.005,
        bonus: { 12: 465, 36: 600 },
        offers: [
            [12, 0.3184, 1.73036],
            [36, 0.27742, 1.65786]
        ]
    }
];
