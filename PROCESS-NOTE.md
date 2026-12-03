# Process note: Climate Risk v1 for Nimbus Cement
**Live:** [nimbus-climate-risk-plum.vercel.app](https://nimbus-climate-risk-plum.vercel.app) · **Code:** [github.com/Dnyaneshwar1306/nimbus-climate-risk](https://github.com/Dnyaneshwar1306/nimbus-climate-risk)

## The problem I chose
Meera has to give one answer to three audiences, so v1 puts both halves of climate risk in rupees on one page: what CCTS will cost in each compliance year, and how much of the gross block sits at plants facing high physical hazards by 2040. Everything else in the product exists to explain or adjust those two numbers.

## What I researched
- **CCTS:** the ICAP summary and BEE's GEI Target Rules 2025 (0.8% cut in FY 2025-26, 2.9% in FY 2026-27, from a FY 2023-24 baseline). The key finding: each plant is judged against its own target, so one plant's surplus does not cover another's shortfall. Carbon price estimates came from S&P Global and ICAP; no credit has traded yet.
- **Heat:** the Open-Meteo Historical (ERA5) and Climate (CMIP6 HighResMIP) APIs, fetched for each plant's coordinates by a script in the repo.
- **Water, flood, cyclone:** WRI Aqueduct 4.0 ratings, and IMD cyclone records (Odisha: 20 cyclones, 2006 to 2020).
- **Existing products and disclosures:** XDI and Jupiter's public pages, for how asset risk is shown, and Oren's site, for its CCTS content and platform design.

## Assumptions (all labelled in the product)
| Assumption | Why |
|---|---|
| Credit price ₹830/tCO2e (about $10) | Industry estimates; editable in Setup |
| Plant baseline = FY 2025-26 intensity until the notified value is entered | Plant file has one year; this is the cautious case (every plant misses by exactly the cut) |
| Shipped clinker counts 1:1 as product | BEE's conversion factor is not public for Nimbus |
| FY 2025-26 operations held flat for later years | No production plan was given |
| 2040 heat follows a high-emissions pathway | The Open-Meteo models run close to RCP8.5 |
| Flood and cyclone scores unchanged to 2040 | No plant-level projections are freely available |
| Hazard weights 30/30/20/20 | Judgement, not calibrated to loss data |

## What I cut and why
- **Expected-loss modelling:** damage curves for Indian cement plants are not public. A precise-looking loss figure would not survive an auditor, so v1 shows assets at risk instead.
- **Scenario switching:** one pathway, stated plainly, is easier for a board than three; it comes once Meera trusts the base.
- **Adaptation and net-zero planning:** these answer "what do we do?", a later question than "how exposed are we?".
- **Scope 2 and 3:** CCTS covers Scope 1.
- **Clinker supply disruption:** real but second-order for this board question.
- **An AI chat on an LLM:** Ask Oren answers from rules over the dashboard's own data. I kept it to test the idea with Meera, and left it out of the developer's v1.

## How I used AI
**Tools:** Claude Code (Claude Opus) for research synthesis, the React code, the heat-fetch script, browser tests with Puppeteer, and first drafts of these documents. The Open-Meteo APIs for the heat data itself.

**Where the AI was wrong, and how I caught it:**
1. **Company-level CCTS.** The AI set targets and credits for Nimbus as a whole. From building CCTS before, I knew BEE sets a target per plant and surpluses cannot cover other plants, so I rebuilt it plant by plant.
2. **Off-brand design.** The AI used generic components; I studied Oren's site and had it match Oren's layout and type.
3. **No setup screen.** The AI hard-coded baselines, reduction % and credit price. Client calls taught me these change and belong to the client, so I added a Setup page.
4. **Made-up heat data.** The AI typed plausible heat days labelled "Open-Meteo, SSP2-4.5" that I could not trace. A script now pulls the real data: 0 to 24 days a year today, not 15 to 45.
5. **An invented risk formula.** Exposure = asset value × score ÷ 5 had no source; v1 shows assets at high-risk plants.

**What I took from it:** the AI builds fast, but domain rules, client context and evidence for each number came from me.
