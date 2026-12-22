# Wattson

Compares Dutch energy contracts for one household with solar panels, without net metering (it ends on January 1st, 2027). A switch shows the same year under the old rules. A static page without a backend, built on `@adecore/ui` and `@adecore/charts` and served from Cloudflare Workers at [wattson.bmnw.nl](https://wattson.bmnw.nl). The page is public, and so is every number in `src/data`.

```sh
bun install
bun run dev      # http://localhost:4320
bun run check    # types, lint, format and tests
bun run deploy   # check, build and publish
```

## Updating the numbers

| File | Holds |
| --- | --- |
| `src/data/household.ts` | Measured usage per month, and the estimate Coolblue works with |
| `src/data/coolblue.ts` | The personal renewal offer and the current contract |
| `src/data/compared.ts` | Fixed and variable contracts of other suppliers |
| `src/data/dynamic.ts` | Dynamic contracts of other suppliers |
| `src/data/market.ts` | Taxes, grid costs, default exchange prices and the full contract list |
| `src/data/suppliers.ts` | Logo and color per supplier; a new supplier needs both |

Rates are euros including VAT and without energy tax. The suppliers in `compared.ts` are listed with the energy tax of 2027, the way Keuze.nl prints them; `market.ts` takes it off. A rate checked before `FRESH_SINCE` is listed apart and never counts as the cheapest.

Feed-in is listed per term as the compensation and what is left after the feed-in cost. Where sources disagree, `lowestNet` or `cautious` holds the worst reading.
`src/calc/cost.test.ts` holds the calculation to the yearly amounts of Coolblue's own offer.
