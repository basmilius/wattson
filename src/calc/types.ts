/** Rates are euros including VAT and without energy tax, unless a field says otherwise. */
export type PowerRate = { readonly kind: 'fixed'; readonly normal: number; readonly low: number } | { readonly kind: 'dynamic'; readonly markup: number };

export type GasRate = { readonly kind: 'fixed'; readonly rate: number } | { readonly kind: 'dynamic'; readonly markup: number };

/**
 * For `dynamic`, `deduction` comes off the exchange price and `bonusShare` is what the supplier adds to it, as a part of
 * the price. Compensation carries no VAT.
 */
export type FeedIn =
    | { readonly kind: 'fixed'; readonly compensation: number; readonly cost: number }
    | { readonly kind: 'dynamic'; readonly deduction: number; readonly bonusShare?: number };

export type ContractKind = 'fixed' | 'variable' | 'dynamic';

/**
 * `personal` is an offer made for this household; `supplier` a public rate; `comparison` came from a third party.
 */
export type SourceKind = 'personal' | 'supplier' | 'comparison';

export interface Source {
    readonly kind: SourceKind;
    readonly label: string;
    readonly checkedAt: string;
    readonly url?: string;
}

export interface Contract {
    readonly id: string;
    readonly supplier: string;
    readonly name: string;
    readonly kind: ContractKind;

    /** Null for a contract without an end date. */
    readonly months: number | null;

    readonly power: PowerRate;
    readonly gas: GasRate;
    readonly feedIn: FeedIn;

    /** The worst reading of the feed-in terms, for a contract whose sources disagree or leave them open. */
    readonly cautiousFeedIn?: FeedIn;

    /** Euros per month. */
    readonly standing: { readonly power: number; readonly gas: number };

    /** Paid once, in euros. */
    readonly bonus: number;

    readonly source: Source;
    readonly note?: string;
}

export interface Usage {
    /** Bought from the grid in the normal and the low hours, in kWh a year. */
    readonly normal: number;
    readonly low: number;

    /** Delivered back to the grid, in kWh a year. */
    readonly feedIn: number;

    /** In m³ a year. */
    readonly gas: number;

    /** What a battery can move from an expensive to a cheap hour, in kWh a year. */
    readonly shifted?: number;
}

export interface MonthUsage {
    readonly month: string;

    /** How many days the amounts cover. */
    readonly days: number;

    readonly normal: number;
    readonly low: number;
    readonly feedIn: number;
    readonly gas: number;
}

/** `term` spreads the bonus over the contract, `first` counts all of it in the first year. */
export type BonusBasis = 'term' | 'first' | 'none';

export interface Market {
    /** Crosses delivered power off against bought power, as until January 1st, 2027. */
    readonly netMetering?: boolean;

    /** What a shifted kWh saves under a dynamic contract, after the losses of the battery. */
    readonly shiftGain?: number;

    readonly powerTax: number;
    readonly gasTax: number;

    /** Euros a year, as positive numbers. */
    readonly taxCredit: number;
    readonly gridPower: number;
    readonly gridGas: number;

    /** Average exchange price of what the household buys, including VAT. */
    readonly spotPower: number;

    /** Average exchange price at the moments the panels deliver, without VAT. */
    readonly spotFeedIn: number;

    /** Average exchange price of gas, including VAT. */
    readonly spotGas: number;
}
