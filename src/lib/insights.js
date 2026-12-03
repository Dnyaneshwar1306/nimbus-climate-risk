const fmt = (n) => new Intl.NumberFormat("en-IN").format(Math.round(n));
const pct = (x) => `${Math.round(x * 100)}%`;
const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
const listNames = (items) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const word = (n) => WORDS[n] ?? String(n);

const SEVERITY_ORDER = { High: 0, Medium: 1, Watch: 2, Opportunity: 3 };
const HIGH_WATER = ["High", "Very High", "Extremely High"];

function liabilityCr(deficitKt, priceINR) {
  return (deficitKt * 1000 * priceINR) / 1e7;
}

export function buildInsights({ totals, intensities, compliance, headline, riskSummary }) {
  const insights = [];
  const plants = headline.plants;

  // Where the credits to buy sit (CCTS judges each plant on its own)
  const short = plants.filter((p) => p.status === "short").sort((a, b) => b.shortKt - a.shortKt);
  if (short.length > 0) {
    const top = short.slice(0, Math.min(2, short.length));
    const share = sum(top, (p) => p.shortKt) / headline.totalDeficitKt;
    const lead = intensities.find((p) => p.id === top[0].id);
    const beat = plants.filter((p) => p.status === "beat");
    insights.push({
      id: "shortfall",
      category: "Transition",
      severity: "High",
      title: `${listNames(top.map((p) => p.town))} carr${top.length === 1 ? "ies" : "y"} ${pct(share)} of the credits to buy in ${headline.year}`,
      detail: `${word(short.length)} of ${word(plants.length).toLowerCase()} plants miss their own target. ${listNames(top.map((p) => `${p.id} ${p.town} needs about ${fmt(p.shortKt)} kt`))}, out of ${fmt(headline.totalDeficitKt)} kt in all.${beat.length > 0 ? ` ${listNames(beat.map((p) => p.town))} beat${beat.length === 1 ? "s" : ""} target and earn${beat.length === 1 ? "s" : ""} ${fmt(headline.surplusKt)} kt of credits, which do not reduce the others' shortfall unless transferred.` : ""}${headline.baselinesNotified === 0 ? " No notified baselines are entered yet, so every plant misses by exactly the cut." : ""}`,
      action: `Start the abatement plan at ${lead.id} ${lead.town}${lead.notes?.includes("Oldest") ? ", which also has the oldest kiln" : ""}.`,
    });
  }

  // Shipped clinker stays with the kiln for CCTS
  const shippers = intensities.filter((p) => p.clinkerShipped > 0);
  if (shippers.length > 0) {
    const movedKt = sum(shippers, (p) => p.scope1CO2 - p.adjustedScope1);
    const biggest = [...shippers].sort((a, b) => (b.scope1CO2 - b.adjustedScope1) - (a.scope1CO2 - a.adjustedScope1))[0];
    const receivers = intensities.filter((p) => (biggest.clinkerRecipients ?? []).includes(p.id));
    insights.push({
      id: "clinker",
      category: "Transition",
      severity: "Medium",
      title: `${listNames(shippers.map((p) => p.town))} carry ${fmt(movedKt)} kt CO2e for clinker ground elsewhere`,
      detail: `Under CCTS the plant that fires the kiln owns the emissions, so ${biggest.id} ${biggest.town} carries the clinker it ships to ${listNames(receivers.map((r) => r.town))}. That clinker counts as its product, but BEE converts it with a factor not yet confirmed for Nimbus, and the dashboard assumes 1 to 1.`,
      action: "Confirm the clinker conversion factor in the notified targets for the kiln plants.",
    });
  }

  // How the liability moves with target year and carbon price
  const first = compliance[0];
  const last = compliance[compliance.length - 1];
  const low = liabilityCr(headline.totalDeficitKt, 500);
  const high = liabilityCr(headline.totalDeficitKt, 1500);
  insights.push({
    id: "liability",
    category: "Transition",
    severity: "Watch",
    title: compliance.length > 1
      ? `Liability ${last.creditCostCr >= first.creditCostCr ? "grows" : "falls"} from ₹${fmt(first.creditCostCr)} Cr in ${first.year} to ₹${fmt(last.creditCostCr)} Cr in ${last.year}`
      : `Liability of ₹${fmt(headline.creditCostCr)} Cr in ${headline.year}`,
    detail: `With no CCC trading yet, the price is the biggest unknown. For ${headline.year}, the same ${fmt(headline.totalDeficitKt)} kt deficit costs ₹${fmt(low)} Cr at ₹500/tCO2e and ₹${fmt(high)} Cr at ₹1,500/tCO2e. Missing the target costs ₹${fmt(headline.penaltyCostCr)} Cr in penalties at today's assumption.`,
    action: "Compare the cost of buying credits with the cost of abatement at the plants short of target.",
  });

  // Which plants move into the high-risk band
  const atRisk = riskSummary.plants.filter((p) => p.atRisk).sort((x, y) => y.assetValue - x.assetValue);
  if (atRisk.length > 0) {
    const newly = atRisk.filter((p) => !p.atRiskNow);
    insights.push({
      id: "exposure",
      category: "Physical",
      severity: "High",
      title: `₹${fmt(riskSummary.assetsAtRiskCr)} Cr of assets, ${pct(riskSummary.assetShare)} of gross block, sit at high-risk plants by 2040`,
      detail: `${listNames(atRisk.map((p) => `${p.id} ${p.town} (₹${fmt(p.assetValue)} Cr, ${p.riskScore}/5)`))} score 3 or more out of 5.${newly.length > 0 ? ` ${listNames(newly.map((p) => p.town))} move${newly.length === 1 ? "s" : ""} into this band between today and 2040.` : ""} Today the figure is ₹${fmt(riskSummary.assetsAtRiskNowCr)} Cr.`,
      action: `Commission site-level hazard studies for ${listNames(atRisk.slice(0, 2).map((p) => p.id))} before the next capex cycle.`,
    });
  }

  // Water stress and production at risk
  const dry = riskSummary.plants.filter((p) => HIGH_WATER.includes(p.details.waterStress.future2040));
  if (dry.length > 0) {
    const outputShare = sum(dry, (p) => p.output) / totals.totalOutput;
    const groundwater = dry.filter((p) => p.waterSource === "Groundwater");
    const desal = riskSummary.plants.find((p) => p.waterSource.startsWith("Desalinated"));
    insights.push({
      id: "water",
      category: "Physical",
      severity: "Medium",
      title: `${word(dry.length)} of ${word(riskSummary.plants.length).toLowerCase()} plants, ${pct(outputShare)} of output, face high water stress by 2040`,
      detail: `${groundwater.length > 0 ? `${listNames(groundwater.map((p) => p.town))} rely on groundwater. ` : ""}${desal ? `${desal.town} shows the alternative: desalinated supply keeps it at low stress.` : ""}`,
      action: "Add water availability to the risk register for the groundwater-fed plants.",
    });
  }

  // Heat stress trend (Open-Meteo: ERA5 today, CMIP6 2031-2050)
  const heat = riskSummary.plants.map((p) => ({ p, cur: p.details.heatStress.currentDaysAbove42, fut: p.details.heatStress.futureDaysAbove42 }));
  const hottest = [...heat].sort((a, b) => b.fut - a.fut)[0];
  const hot = heat.filter((h) => h.fut >= 15);
  const avgWarming = sum(riskSummary.plants, (p) => p.details.heatStress.warmingC ?? 0) / riskSummary.plants.length;
  insights.push({
    id: "heat",
    category: "Physical",
    severity: hot.length > 0 ? "Watch" : "Opportunity",
    title: `${hot.length > 0 ? `${listNames(hot.map((h) => h.p.town))} face${hot.length === 1 ? "s" : ""} 15 or more days above 42°C a year by 2040` : "No plant reaches 15 days above 42°C by 2040"}`,
    detail: `Daytime highs rise about ${avgWarming.toFixed(1)}°C across the sites by 2031-2050. ${hottest.p.town} goes from ${hottest.cur} to ${hottest.fut} such days a year, the most of any plant; the coastal grinding units stay below one. Kiln and grinding staff face longer heat seasons.`,
    action: `Review shift patterns and cooling at ${hottest.p.id} ${hottest.p.town}.`,
  });

  // What already works: the most efficient plant on a comparable basis
  const avg = sum(intensities, (p) => p.adjustedIntensity * p.output) / sum(intensities, (p) => p.output);
  const best = [...intensities].sort((a, b) => a.adjustedIntensity - b.adjustedIntensity)[0];
  if (best.adjustedIntensity < avg) {
    const peers = intensities.filter((p) => p.type === best.type && p.id !== best.id);
    insights.push({
      id: "opportunity",
      category: "Transition",
      severity: "Opportunity",
      title: `${best.town} runs ${pct(1 - best.adjustedIntensity / avg)} below the portfolio average intensity`,
      detail: `${best.id} reaches ${best.adjustedIntensity.toFixed(3)} tCO2e/t on a clinker-adjusted basis against an average of ${avg.toFixed(3)}${best.notes ? `, and ${best.notes.split("; ").pop().replace(/^./, (c) => c.toLowerCase())}` : ""}. Blending is the cheapest lever in the portfolio.`,
      action: peers.length > 0
        ? `Test whether the same blend ratios can be used at ${listNames(peers.map((p) => p.town))}.`
        : "Extend the same blending approach across the portfolio.",
    });
  }

  return insights.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
}

export function buildNarrative({ totals, headline, riskSummary, insights, settings }) {
  const byId = Object.fromEntries(insights.map((i) => [i.id, i]));
  const p1 = `Nimbus faces two kinds of climate risk. Under India's Carbon Credit Trading Scheme each plant must cut its own emission intensity by ${headline.reductionPct}% in ${headline.year}. ${word(headline.plantsShort)} of ${word(headline.plants.length).toLowerCase()} plants miss, leaving ${fmt(headline.totalDeficitKt)} kt CO2e of credits to buy. At ₹${fmt(settings.estimatedCCCPriceINR)} per credit that is about ₹${fmt(headline.creditCostCr)} Cr, or ₹${fmt(headline.penaltyCostCr)} Cr in penalties if the credits are not bought.`;
  const p2 = byId.shortfall
    ? `The shortfall is concentrated. ${byId.shortfall.title}, so a focused plan at a few sites closes most of it. ${byId.clinker ? "The kiln plants also carry the emissions of clinker ground elsewhere, and the conversion factor BEE uses for that clinker needs confirming." : ""}`
    : "Every plant meets its own target this year.";
  const p3 = `On physical risk, ₹${fmt(riskSummary.assetsAtRiskCr)} Cr of the ₹${fmt(totals.totalAssetValue)} Cr gross block sits at plants rated high or critical for heat, water, flood and cyclone hazards by 2040, against ₹${fmt(riskSummary.assetsAtRiskNowCr)} Cr today. This is the value of assets at the riskiest sites, not an expected loss. ${byId.water ? `${byId.water.title}.` : ""}`;
  return [p1, p2.trim(), p3.trim()];
}
