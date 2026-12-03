# Beyond v1: what comes next

v1 answers one question for Meera: what is our business exposure to climate events, in rupees, today and by 2040? Everything below was left out on purpose. Each item answers the next question she would ask once she trusts the base view.

## 1. Carbon credits (CCTS)
- **Credit holdings register.** One record per certificate: quantity, how it was obtained (bought, earned, transferred in), the plant it is held for or a company pool, price paid and registry reference.
- **Credit status.** Usable, Expected (earned but not yet issued by BEE) or Surrendered. Only usable credits count against a shortfall.
- **Shortfall after credits held.** Credits to buy = shortfall, less the plant's own credits, less the company pool. v1 assumes every tonne of shortfall is bought.
- **Credit log per certificate.** Every addition, status change and document change is dated. A removed certificate stays traceable.
- **Evidence attached.** Registry statements, exchange trade notes and BEE letters sit on the certificate they support.
- **Earned-credit pipeline.** Plants that beat their target show the credits they will earn and their value, not counted until issued.
- **Live credit price.** An exchange price feed once credits trade, replacing the ₹830 estimate.

## 2. Audit trail and governance
- **Change history.** Who changed a baseline, reduction %, credit price or hazard score, when, and the old and new values.
- **Roles.** Plant teams enter data, sustainability approves it, the auditor reads.
- **Year lock.** A compliance year is frozen once submitted, so the numbers behind a filing cannot drift.
- **Emission factor versions.** Each factor has an effective date and an approval step. A draft is never used; a yearly grid factor applies only to its own year.
- **Calculation lineage.** Every emissions figure traces back to its activity data and factor, so an auditor can rebuild any number.
- **Compliance calendar.** BEE submission, verification and surrender deadlines, with reminders.

## 3. Data quality
- **Monthly data and completeness.** Months reported per plant out of 12; partial years are marked as estimates.
- **Needs attention list.** Missing inputs, plants with no notified target, incomplete months.
- **Full-year projection from partial data,** so the compliance cost is visible mid-year.
- **Emissions by source.** Coal, grid power, clinker process and so on, per plant and for the company.

## 4. AI agents (v1 uses rules, no language model)
- **Ask Oren on an LLM,** answering only from Nimbus's own figures and citing the number and source behind each answer.
- **Regulation watcher.** Reads new BEE gazette notifications and proposes target updates for a person to approve.
- **Data-gap chaser.** Follows up with plants about missing months or inputs.
- **Variance explainer.** "Why did Chandrapur's intensity rise?" broken down into fuel mix, clinker ratio and output.
- **Document reader.** Pre-fills credit records from uploaded trade notes and registry statements, with a person confirming each one.
- **Board narrative drafter.** Every figure in the draft links back to the dashboard.
- **What-if agent.** "Swap 10% of coal for biomass at Satna: what is the new shortfall and cost?"

## 5. Physical risk depth
- **Scenario switching.** SSP2-4.5 and SSP5-8.5; 2030, 2040 and 2050.
- **Expected loss.** Damage curves calibrated to plant downtime history, beyond assets at risk.
- **Flood and cyclone projections,** replacing v1's scores held flat to 2040.
- **Severe-hazard flag.** One extreme hazard shows even when the weighted score is moderate (the Paradip case).
- **Adaptation planning.** Measures, their cost, and risk reduced per rupee spent.
- **Supply chain exposure.** Limestone, coal and port disruption.

## 6. Reporting and scale
- **Exports.** Board pack PDF, auditor workbook, BRSR and ISSB/TCFD disclosure mapping.
- **Large portfolios.** Search, grouping and worst-first sorting for 50+ plants.
- **Scope 2 and 3,** beyond CCTS's Scope 1.
