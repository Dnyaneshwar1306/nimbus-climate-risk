# Ticket: Climate Risk v1 for Nimbus Cement
**Live:** [nimbus-climate-risk-plum.vercel.app](https://nimbus-climate-risk-plum.vercel.app) · **Code:** [github.com/Dnyaneshwar1306/nimbus-climate-risk](https://github.com/Dnyaneshwar1306/nimbus-climate-risk)

**User:** Meera Iyer, Head of Sustainability. **Job:** answer her board, auditor and investors: "What is our business exposure to climate events today and by 2040?" in rupees, plant by plant, with every estimate labelled. **Reference build:** `src/lib/calculations.js` holds every formula below.

## Build order
1. **Calculation engine and data load** (CCTS and physical risk below), with unit tests against the fixture in Acceptance.
2. **Pages:** Overview, CCTS Compliance, Physical Risk. Left navigation rail; target-year filter in the header.
3. **Setup:** compliance years, reduction %, plant baselines, credit price, penalty multiplier. Saved per company, not per browser.
4. **Insights:** rule-based findings and a board narrative built from the same numbers.

**Not in v1:** Ask Oren chat (prototype only, to test the idea with Meera), adaptation planning, scenario switching, Scope 2 and 3, expected-loss damage curves, clinker supply disruption, data collection. Later phases: [ROADMAP.md](ROADMAP.md).

## Inputs
| Data | Source | Refresh |
|---|---|---|
| Per plant: output, clinker made and shipped, Scope 1, gross block, lat/lon, type | Oren platform (prototype: plant file) | Each reporting year |
| Reduction % per compliance year, baseline year | BEE GEI Target Rules 2025 (0.8%, 2.9%), editable | On notification |
| Notified FY 2023-24 baseline per plant | BEE gazette, entered in Setup | Once |
| Days above 42°C today and 2040 | Open-Meteo: ERA5 2005-24; Climate API, 7 CMIP6 HighResMIP models, 2031-50 | Yearly job (`scripts/fetch-heat.mjs`) |
| Water stress today and 2040 | WRI Aqueduct 4.0, looked up by lat/lon | Yearly |
| Flood and cyclone score (0 to 5) | IMD records and Aqueduct flood layers | Yearly, reviewed by hand |

## Calculations
- **CCTS, per plant, never netted:** product = cement + clinker shipped (1:1). Intensity = Scope 1 / product. Baseline = notified value, else FY 2025-26 intensity (label "assumed"). Target = baseline × (1 - cut). Shortfall = (intensity - target) × product if positive, else surplus. Cost = shortfall × credit price (default ₹830/t, est.). Penalty = cost × 2.
- **Physical, per plant and horizon:** heat = min(5, days / 8); water Low 1, Medium 2, High 3, Very High 4, Extremely High 5. Score = 0.3 heat + 0.3 water + 0.2 flood + 0.2 cyclone. Critical ≥ 4, High ≥ 3, Medium ≥ 2.
- **Headline:** gross block at plants scoring 3 or more, today and 2040. Show it as assets at risk, never as an expected loss.

## Acceptance
- With the plant file and no baselines entered, FY 2026-27 shows 317 kt to buy, ₹26 Cr, ₹53 Cr penalty, 9 of 9 plants short; physical shows ₹2,300 Cr by 2040 (Chandrapur) and ₹0 today.
- Plant rows sum to the KPI totals; surplus is shown apart from shortfall.
- Any number of compliance years, sorted by year whatever order they were entered in. The filter and every page follow the selected year.
- A Setup change updates every page after save; invalid input is blocked inline (baseline must be 0.001 to 2.999).
- Every estimate carries an "est." tag; every hazard figure names its source.

## Edge cases
Today's heat is 0 days (show days, not % change). Plant with zero product (exclude, flag). Grinding units have near-zero Scope 1 (0.02 t/t), so targets are tiny but valid. A year added before BEE notifies it. Water rated "Low (Mitigated)" for desalinated supply scores 1. Open-Meteo rate limit (429): wait 65 s and retry.

## Open questions
| Question | Owner |
|---|---|
| BEE's clinker-to-product factor; 1:1 is assumed | Oren CCTS lead |
| Are grinding units obligated entities under CCTS? | Oren CCTS lead |
| A weighted score hides one severe hazard (Paradip: cyclone 5, score 2.4). Add a severe-hazard flag? | Meera |
| Credit price until CCCs trade | Meera, quarterly |
