interface Brand {
    /** Null for a supplier the visitor typed in. */
    readonly logo: string | null;

    /** Close to the brand color, but light or dark enough to read as a bar in both themes. */
    readonly color: string;
}

const LOGOS = import.meta.glob<string>('../assets/logos/*', { eager: true, query: '?url', import: 'default' });

function logoOf(file: string): string {
    const url = LOGOS[`../assets/logos/${file}`];

    if (url === undefined) {
        throw new Error(`No logo named ${file}.`);
    }

    return url;
}

const BRANDS: Readonly<Record<string, Brand>> = {
    'ANWB Energie': { logo: logoOf('anwb.png'), color: '#e0a800' },
    'Budget Energie': { logo: logoOf('budget-energie.svg'), color: '#3aaa35' },
    'Coolblue Energie': { logo: logoOf('coolblue.svg'), color: '#0090e3' },
    'DELTA Energie': { logo: logoOf('delta.ico'), color: '#1c86c8' },
    easyEnergy: { logo: logoOf('easyenergy.ico'), color: '#ff6a00' },
    Eneco: { logo: logoOf('eneco.png'), color: '#d8143f' },
    'Energie VanOns': { logo: logoOf('energie-vanons.png'), color: '#08b850' },
    Energiedirect: { logo: logoOf('energiedirect.png'), color: '#7d3cb5' },
    Energiek: { logo: logoOf('energiek.svg'), color: '#c47ae4' },
    ENGIE: { logo: logoOf('engie.png'), color: '#4fb8e8' },
    Essent: { logo: logoOf('essent.png'), color: '#e60167' },
    'Frank Energie': { logo: logoOf('frank.png'), color: '#2fb3cf' },
    'Gewoon Energie': { logo: logoOf('gewoon-energie.png'), color: '#4a5cf0' },
    Greenchoice: { logo: logoOf('greenchoice.svg'), color: '#7fb52e' },
    'Innova Energie': { logo: logoOf('innova.jpeg'), color: '#00b8ee' },
    Mega: { logo: logoOf('mega.png'), color: '#f28c1e' },
    NextEnergy: { logo: logoOf('nextenergy.png'), color: '#6a35c9' },
    'Noord Energie': { logo: logoOf('noord-energie.svg'), color: '#5b7fb0' },
    'OM Nieuwe Energie': { logo: logoOf('om-nieuwe-energie.jpg'), color: '#8a8580' },
    Oxxio: { logo: logoOf('oxxio.png'), color: '#5257a8' },
    Powerpeers: { logo: logoOf('powerpeers.png'), color: '#f08a24' },
    'Pure Energie': { logo: logoOf('pure-energie.png'), color: '#00a9df' },
    Tibber: { logo: logoOf('tibber.png'), color: '#17bfcd' },
    UnitedConsumers: { logo: logoOf('unitedconsumers.png'), color: '#f47b20' },
    Vandebron: { logo: logoOf('vandebron.png'), color: '#64788a' },
    Vattenfall: { logo: logoOf('vattenfall.svg'), color: '#e3bd00' },
    Zonneplan: { logo: logoOf('zonneplan.svg'), color: '#22b95c' }
};

const UNKNOWN: Brand = { logo: null, color: '#7a8594' };

export const SUPPLIERS: readonly string[] = Object.keys(BRANDS);

export const brandOf = (supplier: string): Brand => (Object.hasOwn(BRANDS, supplier) ? BRANDS[supplier]! : UNKNOWN);
