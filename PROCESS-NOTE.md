# Process note: Climate Risk v1 for Nimbus Cement
**Live:** [nimbus-climate-risk-plum.vercel.app](https://nimbus-climate-risk-plum.vercel.app) · **Code:** [github.com/Dnyaneshwar1306/nimbus-climate-risk](https://github.com/Dnyaneshwar1306/nimbus-climate-risk)

## The problem I chose
Meera has to give one answer to three audiences, so v1 puts both halves of climate risk in rupees on one page: what CCTS will cost in each compliance year, and how much of the gross block sits at plants facing high physical hazards by 2040. Everything else in the product exists to explain or adjust those two numbers.

## What I researched
- **CCTS:** the ICAP summary and BEE's GEI Target Rules 2025 (0.8% cut in FY 2025-26, 2.9% in FY 2026-27, from a FY 2023-24 baseline). The key finding: each plant is judged against its own target, so one plant's surplus does not cover another's shortfall. Carbon price estimates came from S&P Global and ICAP; no credit has traded yet.
- **Heat:** the Open-Meteo Historical (ERA5) and Climate (CMIP6 HighResMIP) APIs, fetched for each plant's coordinates by a script in the repo.
- **Water, flood, cyclone:** WRI Aqueduct 4.0 ratings, and IMD cyclone records (Odisha had 20 cyclones from 2006 to 2020).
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
- **Scenario switching:** one pathway, stated plainly, is easier for a board than three. It comes once Meera trusts the base view.
- **Adaptation and net-zero planning:** these answer "what do we do?", a later question than "how exposed are we?".
- **Scope 2 and 3:** CCTS covers Scope 1.
- **Clinker supply disruption:** real but second-order for this board question.
- **An AI chat on an LLM:** Ask Oren answers from rules over the dashboard's own data. I kept it to test the idea with Meera, and left it out of the developer's v1.

## How I used AI
**Tools:** Claude Code (Claude Opus) for research synthesis, the React code, the heat-fetch script, browser tests with Puppeteer, and first drafts of these documents. The Open-Meteo APIs for the heat data itself.

**Where the AI was wrong:** the first build showed heat-stress days per plant, today and in 2040, labelled "Open-Meteo, SSP2-4.5". When I reviewed the build against the brief's evidence bar, I tried to trace each figure back to its source. The heat numbers could not be reproduced: the AI had typed plausible values and attached a real source to them. The scenario label was also wrong, because Open-Meteo's climate models run a high-emissions experiment, not SSP2-4.5. I had the AI write a script that calls the APIs for each plant, counts days above 42°C in ERA5 for 2005 to 2024, and shifts them by the seven models' projected warming for 2031 to 2050. The script now produces the figures, so anyone can rerun it, and the product shows the model range. The made-up figures said 15 to 45 days a year today; the real ones are 0 to 24, so the first build overstated heat risk at every plant. The lesson I kept: an AI-supplied number is not evidence until it can be traced to its source.

**The same review caught two more:** company-level CCTS netting, which the rules do not allow, and an invented physical "exposure" formula (asset value × score / 5), replaced by assets at high-risk plants.
