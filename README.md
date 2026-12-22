# Wattson

Compares Dutch energy contracts for a household, with or without solar panels, a battery and gas, without net metering (it ends on January 1st, 2027). A switch shows the same year under the old rules. A static page built on `@adecore/ui` and `@adecore/charts` and served from Cloudflare Workers at [wattson.bmnw.nl](https://wattson.bmnw.nl). The page is public, and so is every number in `src/data`.

What a visitor fills in stays in their browser. They can save it to a `*.wattson.json` file and load it elsewhere; Git ignores those files.

```sh
bun install
bun run dev      # http://localhost:4320
bun run check    # types, lint, format and tests
bun run deploy   # check, build and publish
```

## Importing from Homey

The browser reads the monthly energy reports straight from the visitor's Homey. `worker/index.ts` only trades the login code for a token, because that takes the client secret. It keeps nothing.

The secret lives in Cloudflare (`bunx wrangler secret put HOMEY_CLIENT_SECRET`). The dev server sends `/api` to the live Worker.

## Updating the numbers

| File | Holds |
| --- | --- |
| `src/data/compared.ts` | Fixed and variable contracts of other suppliers |
| `src/data/dynamic.ts` | Dynamic contracts of other suppliers |
| `src/data/market.ts` | Taxes, default exchange prices and the full contract list |
| `src/data/grid.ts` | Grid costs per operator |
| `src/data/profile.ts` | How an average household spreads its year over the months |
| `src/data/suppliers.ts` | Logo and color per supplier; a new supplier needs both |

Rates are euros including VAT and without energy tax. The suppliers in `compared.ts` are listed with the energy tax of 2027, the way Keuze.nl prints them; `market.ts` takes it off. A rate checked before `FRESH_SINCE` is listed apart and never counts as the cheapest.

Feed-in is listed per term as the compensation and what is left after the feed-in cost. Where sources disagree, `lowestNet` or `cautious` holds the worst reading.
`src/calc/cost.test.ts` holds the calculation to the yearly amounts of a real offer, kept in `src/calc/coolblue.fixture.ts`.
