# Engineering guide: Climate Risk v1 for Nimbus Cement

This is the detailed companion to [DEVELOPER-TICKET.md](DEVELOPER-TICKET.md). The ticket says what to build and why. This guide gives the rules, data, numbers and checks needed to build it, by hand or with an AI coding assistant.

- **Working prototype:** [nimbus-climate-risk-plum.vercel.app](https://nimbus-climate-risk-plum.vercel.app). Treat it as the reference for behaviour and layout, not as production code.
- **Reference logic:** [`src/lib/calculations.js`](src/lib/calculations.js). Every formula below is implemented there.
- **Later phases:** [ROADMAP.md](ROADMAP.md). Do not build those in v1.

---

## 1. Using this guide with an AI coding assistant

Give the assistant this whole file plus the ticket, then work in the build order in section 9, one step per session. A starting prompt:

> You are building v1 of a climate-risk module for a cement company on our platform. Follow ENGINEERING-GUIDE.md exactly. Start with step 1 only: the calculation engine and its unit tests. Use the fixture in section 7 as the test cases. Do not invent formulas, weights, thresholds or data sources; if something is not specified, stop and ask. Do not net one plant's surplus against another's shortfall.

Rules for the assistant (and for reviewers checking its output):
1. **Never invent a number or a source.** Every figure on screen must come from the plant data, the Setup values, or a named dataset in section 3. If a value is missing, show "Not available", never a plausible guess.
2. **Never net CCTS across plants.** Shortfall and surplus are summed separately.
3. **Label every estimate** with an "est." tag and every hazard figure with its source.
4. **Keep the engine pure.** Calculations take data and settings in and return plain objects. No UI, storage or network code inside them.
5. **Tests before screens.** Step 1 is done only when the fixture in section 7 passes.

---

## 2. Glossary

| Term | Meaning |
|---|---|
| CCTS | India's Carbon Credit Trading Scheme. Cement plants are obligated entities. |
| BEE | Bureau of Energy Efficiency. Notifies each plant's baseline and targets. |
| GEI | Greenhouse gas emission intensity: tCO2e per tonne of product. |
| CCC | Carbon Credit Certificate. 1 CCC = 1 tCO2e. |
| Product | Cement made plus clinker shipped out to other plants. |
| Integrated plant | Makes clinker in a kiln and grinds cement. High Scope 1. |
| Grinding unit | Grinds clinker received from another plant. Near-zero Scope 1. |
| Gross block | Book value of a plant's fixed assets, in ₹ Cr. |
| Compliance year | A financial year (April to March) with a notified reduction %. |

---

## 3. Data

### 3.1 Plant master (one row per plant, refreshed each reporting year)

| Field | Unit | Example (P01) | Notes |
|---|---|---|---|
| `id` | text | P01 | Stable key |
| `name`, `town`, `state` | text | Nimbus Chittorgarh Works | |
| `lat`, `lon` | degrees | 24.8887, 74.6269 | Drives hazard lookups and the map |
| `type` | enum | Integrated | `Integrated` or `Grinding unit` |
| `output` | Mt cement | 3.30 | |
| `clinkerProduced` | Mt | 3.43 | 0 for grinding units |
| `clinkerShipped` | Mt | 1.12 | Clinker sent to other plants |
| `scope1CO2` | kt CO2e | 3125 | Plant's own reported Scope 1 |
| `assetValue` | ₹ Cr | 3200 | Gross block |
| `waterSource` | text | Groundwater | Shown on the plant card |

The prototype holds nine fictional plants in [`src/data/plants.js`](src/data/plants.js). In production this comes from the platform's existing facility and emissions data.

### 3.2 Settings (per company, editable in Setup)

| Setting | Default | Validation |
|---|---|---|
| Baseline year | FY 2023-24 | Required |
| Compliance years | FY 2025-26: 0.8%, FY 2026-27: 2.9% (BEE GEI Target Rules 2025) | At least one; year unique; reduction 0 to 99.9 |
| Notified baseline per plant | empty | Optional; if entered, 0.001 to 2.999 tCO2e/t |
| Credit price | ₹830 per tCO2e (est.) | Greater than 0 |
| ₹ per US$ | 83 | Greater than 0 |
| Penalty multiplier | 2× | At least 1 |
| Sector intensity range | 0.44 to 0.85 tCO2e/t | Min > 0, max > min |
| Headline year | FY 2026-27 | Must be one of the compliance years |

Settings are saved **per company on the server**, not per browser (the prototype uses localStorage only because it has no backend). Store who changed what and when, even though the audit view itself is a later phase.

### 3.3 Hazard data (per plant, refreshed yearly)

| Hazard | Source | Today | 2040 |
|---|---|---|---|
| Heat: days a year above 42°C | Open-Meteo Historical API (ERA5) | Mean of 2005 to 2024 | Same days shifted by each model's monthly warming for 2031 to 2050, counted again; show the median and the min-max model range |
| Water stress rating | WRI Aqueduct 4.0, looked up by lat/lon | Baseline rating | 2040 rating |
| Flood score 0 to 5 | Aqueduct flood layers, IMD and regional records | Reviewed by hand | Same as today (assumption) |
| Cyclone score 0 to 5 | IMD cyclone records | Reviewed by hand | Same as today (assumption) |

Heat is produced by [`scripts/fetch-heat.mjs`](scripts/fetch-heat.mjs) into `src/data/heatProjections.json`. Models: the seven CMIP6 HighResMIP models in the Open-Meteo Climate API (CMCC_CM2_VHR4, FGOALS_f3_H, HiRAM_SIT_HR, MRI_AGCM3_2_S, EC_Earth3P_HR, MPI_ESM1_2_XR, NICAM16_8S). Their pathway is close to RCP8.5; label it "high emissions", never "SSP2-4.5". In production run it as a yearly job and store the result with its fetch date.

---

## 4. CCTS calculation (per plant, per compliance year)

Run for every compliance year in Setup, sorted by year whatever order they were entered in.

```
productMt   = output + clinkerShipped                 // 1 t clinker = 1 t product (assumption)
actual      = scope1CO2 / (productMt × 1000)           // tCO2e per t product
baseline    = notifiedBaseline if entered, else actual // label "assumed" when not notified
target      = baseline × (1 − reductionPct / 100)
gapT        = (actual − target) × productMt × 1,000,000 // tCO2e; + means short
shortT      = max(0, gapT)
surplusT    = max(0, −gapT)
status      = "short" if gapT > 0.5 else "beat"
costCr      = shortT × creditPrice / 10,000,000
penaltyCr   = costCr × penaltyMultiplier
```

Year totals:
- `creditsToBuyKt = Σ shortT / 1000` across plants. **Surplus is never subtracted.**
- `surplusKt = Σ surplusT / 1000`, shown separately as credits that may be earned.
- `costCr = creditsToBuyKt × 1000 × creditPrice / 1e7`; `penaltyCr = costCr × multiplier`.
- Company baseline, target and actual are production-weighted averages, **for context only**. Compliance is never judged at company level.

Actual operations are FY 2025-26 held flat for later years (assumption, labelled).

### Clinker-adjusted efficiency (information only)
A second view moves the emissions of shipped clinker from the plant that made it to the grinding unit that received it, so plants can be compared on efficiency. It never feeds CCTS numbers. Formula in `getPlantIntensities()`.

---

## 5. Physical risk calculation (per plant, today and 2040)

```
heat    = min(5, daysAbove42 / 8)          // 40 days or more scores 5
water   = Low 1, Low (Mitigated) 1, Medium 2, High 3, Very High 4, Extremely High 5
score   = round1(0.3·heat + 0.3·water + 0.2·flood + 0.2·cyclone)
level   = Critical ≥ 4, High ≥ 3, Medium ≥ 2, else Low
atRisk  = score ≥ 3
```

Round the score to one decimal **before** applying thresholds (Chandrapur 2040 is exactly 3.0 and must be High).

Headline: **assets at risk** = Σ gross block of plants with `atRisk`, today and 2040. Also show its share of total gross block and of output. Never call it an expected loss.

---

## 6. Screens

Shell: left navigation rail (Overview, CCTS Compliance, Physical Risk, Insights; Setup at the bottom), page title and a **target-year filter** in the header. The selected year drives every page.

**Overview**
- KPI cards: credits to buy (kt), estimated cost (₹ Cr, est.), penalty if not bought, plants short, assets at risk today and 2040.
- A small trend of cost by compliance year; clicking a point selects that year.
- Map of plants: colour by 2040 risk level, size by gross block.
- Plant list: name, state, type, gross block, CCTS status, 2040 risk level. Clicking opens the plant's detail.

**CCTS Compliance**
- Chart: each plant's actual intensity against its own target for the selected year.
- Table by year: reduction %, credits to buy, surplus, cost, penalty, plants short.
- Plant-by-plant table for the selected year: product, baseline (notified or "assumed"), target, actual, short or surplus (kt), cost. Rows must sum to the KPI totals.
- Clinker-adjusted efficiency table, marked as information only.
- Banner when baselines are assumed, linking to Setup.

**Physical Risk**
- Summary: assets at risk today and 2040, plants High or Critical.
- One card per plant: score and level today and 2040, the four hazard scores, heat days with model range, water rating, and the source of each figure.

**Insights**
Rule-based findings from the same numbers (no language model in v1), sorted High, Medium, Watch, Opportunity:
- Plants carrying the largest share of credits to buy.
- Clinker shippers carrying emissions for cement ground elsewhere.
- Liability growth across compliance years.
- Assets at high-risk plants by 2040.
- Plants facing high water stress by 2040, with share of output.
- Plants reaching 15 or more days above 42°C by 2040.
- The most efficient plant against the portfolio average.

Plus a short board narrative built from the same values. See [`src/lib/insights.js`](src/lib/insights.js).

**Setup**
All settings in 3.2, inline validation, Save disabled while invalid, a Reset to defaults action. After save, every page recalculates.

Ask Oren (the chat drawer in the prototype) is **not** in v1.

---

## 7. Test fixture (plant file as shipped, no baselines entered, defaults)

Year totals:

| Year | Credits to buy | Cost | Penalty | Plants short |
|---|---|---|---|---|
| FY 2025-26 | 87 kt | ₹7 Cr | ₹15 Cr | 9 of 9 |
| FY 2026-27 | 317 kt | ₹26 Cr | ₹53 Cr | 9 of 9 |

FY 2026-27 per plant:

| Plant | Product Mt | Actual | Target | Short kt | Cost ₹ Cr |
|---|---|---|---|---|---|
| P01 Chittorgarh | 4.42 | 0.707 | 0.687 | 90.6 | 7.52 |
| P02 Satna | 2.85 | 0.604 | 0.586 | 49.9 | 4.14 |
| P03 Chandrapur | 2.40 | 0.629 | 0.611 | 43.8 | 3.63 |
| P04 Nalgonda | 1.85 | 0.554 | 0.538 | 29.7 | 2.47 |
| P05 Ariyalur | 1.55 | 0.648 | 0.630 | 29.1 | 2.42 |
| P06 Baloda Bazar | 3.83 | 0.645 | 0.626 | 71.6 | 5.95 |
| P07 Mundra | 1.60 | 0.020 | 0.019 | 0.9 | 0.08 |
| P08 Paradip | 1.05 | 0.020 | 0.019 | 0.6 | 0.05 |
| P09 Durgapur | 1.20 | 0.020 | 0.019 | 0.7 | 0.06 |

Physical risk scores (today → 2040): P01 2.1 → 2.4, P02 2.0 → 2.4, P03 2.4 → **3.0 High**, P04 1.2 → 1.8, P05 1.7 → 2.1, P06 1.8 → 2.4, P07 1.7 → 1.7, P08 2.4 → 2.4, P09 2.1 → 2.5. Assets at risk: **₹0 today, ₹2,300 Cr by 2040** (Chandrapur only).

Extra cases to test:
- Entering a notified baseline above a plant's actual turns it to "beat" and moves its gap into surplus.
- Compliance years entered out of order come back sorted.
- Credit price ₹1,500 gives FY 2026-27 cost ₹48 Cr (317 kt × 1,500 / 1e7, rounded).
- Removing every compliance year is blocked by validation.

---

## 8. Edge cases

| Case | Expected behaviour |
|---|---|
| Heat today is 0 days | Show days ("0 → 2.6 days"), never a % change |
| Plant with zero product | Exclude from CCTS, flag it, never divide by zero |
| Grinding units (0.02 t/t) | Tiny targets and gaps, still shown |
| A year added before BEE notifies it | Allowed; mark the reduction % as "not notified" |
| Water "Low (Mitigated)" for desalinated supply | Scores 1 |
| Unknown water rating | Score 3 and flag as missing data |
| Open-Meteo 429 rate limit | Wait 65 s and retry, up to 6 attempts |
| Paradip: cyclone 5 but score 2.4 | Shown as Medium in v1; severe-hazard flag is an open question |

---

## 9. Build order and definition of done

1. **Engine and data load.** Pure functions for sections 4 and 5, with unit tests for section 7 and 8. Done when every fixture number matches.
2. **Pages.** Overview, CCTS Compliance, Physical Risk, with the year filter. Done when plant rows sum to KPI totals for every year and every estimate is tagged.
3. **Setup.** Settings saved per company, validation as in 3.2, changes visible on every page after save.
4. **Insights.** Rules and narrative from section 6, from the same engine output.
5. **Hazard refresh job.** Yearly heat fetch with stored fetch date and model list.

Across all steps: no em dashes or vague labels in UI copy, numbers in Indian format (₹ Cr, lakh separators), layout that works from a 1280 px laptop down to a phone, and every tooltip naming its source.

---

## 10. Open questions (do not guess; ask the owner)

| Question | Owner |
|---|---|
| BEE's clinker-to-product conversion factor (1:1 assumed) | CCTS lead |
| Are grinding units obligated entities? | CCTS lead |
| Add a severe-hazard flag when one hazard scores 5? | Meera |
| Credit price to use until CCCs trade | Meera, quarterly |
