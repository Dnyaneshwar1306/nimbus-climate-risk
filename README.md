# Climate Risk for Nimbus Cement

A v1 climate-risk product for Meera Iyer, Head of Sustainability at Nimbus Cement Ltd, built for the Oren PM assessment. It answers one question for her board, auditor and investors: what is our business exposure to climate events today and by 2040?

- **Transition risk:** what India's Carbon Credit Trading Scheme (CCTS) will cost in each compliance year, plant by plant.
- **Physical risk:** heat, water, flood and cyclone hazards at each plant, today and in 2040, and the gross block at the riskiest plants.

Nimbus Cement Ltd and its plant data are fictional, as provided in the brief. Estimates are labelled in the product.

**Live:** [nimbus-climate-risk-plum.vercel.app](https://nimbus-climate-risk-plum.vercel.app) · **Ticket:** [DEVELOPER-TICKET.md](DEVELOPER-TICKET.md) · **Process note:** [PROCESS-NOTE.md](PROCESS-NOTE.md) · **Engineering guide:** [ENGINEERING-GUIDE.md](ENGINEERING-GUIDE.md) · **Roadmap:** [ROADMAP.md](ROADMAP.md)

## Run it
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
npm run lint
```
No API keys, no backend and no login. Setup changes are kept in the browser (localStorage).

## Refresh the heat data
```bash
node scripts/fetch-heat.mjs
```
This calls the free Open-Meteo APIs for each plant and rewrites `src/data/heatProjections.json`.
- **Today:** days above 42°C in ERA5 observations, 2005 to 2024.
- **2040:** the same observed days, shifted by the warming that seven CMIP6 HighResMIP models project for 2031 to 2050. These models follow a high-emissions pathway.

The free tier is rate limited, so a full run takes several minutes.

## Where things are
| Path | What it holds |
|---|---|
| `src/data/plants.js` | Plant file, CCTS defaults, water, flood and cyclone ratings with sources |
| `src/data/heatProjections.json` | Heat figures from the script above |
| `src/lib/calculations.js` | Every CCTS and physical-risk formula |
| `src/lib/insights.js`, `src/lib/askOren.js` | Rule-based insights and answers (no language model) |
| `src/components/` | Setup, Insights, Ask Oren drawer, navigation |

## Sources
- BEE GEI Target Rules 2025.
- ICAP's CCTS summary.
- S&P Global, for carbon price estimates.
- Open-Meteo Historical Weather and Climate APIs.
- WRI Aqueduct 4.0.
- IMD cyclone records.
