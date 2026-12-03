/**
 * CCTS compliance and physical risk calculations
 */
import { plants, cctsConfig, physicalRiskData } from "../data/plants";
import heatData from "../data/heatProjections.json";

export const HEAT_META = heatData.meta;

/** Hazard inputs per plant, with heat from the Open-Meteo fetch (scripts/fetch-heat.mjs). */
function riskInputs(id) {
  const raw = physicalRiskData[id];
  const h = heatData.plants[id];
  if (!h) return raw;
  const rise = h.futureDaysAbove42 - h.currentDaysAbove42;
  return {
    ...raw,
    heatStress: {
      currentDaysAbove42: h.currentDaysAbove42,
      futureDaysAbove42: h.futureDaysAbove42,
      modelRange: h.modelRange,
      warmingC: h.warmingC,
      change: `+${rise.toFixed(1)} days`,
      source: "Heat: Open-Meteo, ERA5 2005-24 and CMIP6 HighResMIP 2031-50",
    },
  };
}

/* CCTS / Transition Risk */

/** Company-wide totals */
export function getPortfolioTotals() {
  const totalOutput = plants.reduce((s, p) => s + p.output, 0);
  const totalScope1 = plants.reduce((s, p) => s + p.scope1CO2, 0);
  const totalAssetValue = plants.reduce((s, p) => s + p.assetValue, 0);
  const totalRevenue = plants.reduce((s, p) => s + p.revenue, 0);
  const totalEmployees = plants.reduce((s, p) => s + p.employees, 0);
  const companyIntensity = totalScope1 / (totalOutput * 1000); // kt / Mt → t/t
  return { totalOutput, totalScope1, totalAssetValue, totalRevenue, totalEmployees, companyIntensity };
}

/**
 * Per-plant emission intensity, with clinker-adjusted view.
 * "Naive" = plant's own scope1 / plant's own cement output.
 * "Adjusted" = allocates shipped-clinker emissions to the receiving grinding unit.
 */
export function getPlantIntensities() {
  // Build a map of emissions per Mt clinker for integrated plants that ship
  const emissionsPerMtClinker = {};
  plants.forEach((p) => {
    if (p.clinkerProduced > 0) {
      emissionsPerMtClinker[p.id] = p.scope1CO2 / p.clinkerProduced; // kt CO2 per Mt clinker
    }
  });

  return plants.map((p) => {
    const naiveIntensity = p.scope1CO2 / (p.output * 1000); // t CO2 per t cement

    let adjustedScope1 = p.scope1CO2;
    // If this plant ships clinker, subtract those emissions
    if (p.clinkerShipped > 0 && p.clinkerProduced > 0) {
      const shippedEmissions = (p.clinkerShipped / p.clinkerProduced) * p.scope1CO2;
      adjustedScope1 = p.scope1CO2 - shippedEmissions;
    }
    // If this plant receives clinker, add supplier's attributable emissions
    if (p.clinkerSupplier) {
      const supplier = plants.find((sp) => sp.id === p.clinkerSupplier.plant);
      if (supplier && supplier.clinkerProduced > 0) {
        const supplierEmPerMt = supplier.scope1CO2 / supplier.clinkerProduced;
        adjustedScope1 += p.clinkerSupplier.volume * supplierEmPerMt;
      }
    }
    const adjustedIntensity = adjustedScope1 / (p.output * 1000);

    return {
      ...p,
      naiveIntensity: Math.round(naiveIntensity * 1000) / 1000,
      adjustedIntensity: Math.round(adjustedIntensity * 1000) / 1000,
      adjustedScope1: Math.round(adjustedScope1),
    };
  });
}

/**
 * CCTS intensity of one plant, as BEE measures an obligated entity:
 * its own reported Scope 1 over its own product. Clinker shipped out counts as
 * product at the plant that made it (assumption: 1 t clinker = 1 t equivalent
 * product; BEE applies a conversion factor that is not public for Nimbus).
 */
export function getPlantCCTSBasis() {
  return plants.map((p) => {
    const productMt = p.output + (p.clinkerShipped || 0);
    return {
      id: p.id, town: p.town, type: p.type,
      productMt,
      emissionsKt: p.scope1CO2,
      actual: p.scope1CO2 / (productMt * 1000), // tCO2e per t product
    };
  });
}

const round3 = (n) => Math.round(n * 1000) / 1000;

/**
 * CCTS compliance for each compliance year, plant by plant.
 *
 * BEE judges every obligated plant against its own target, set as a % cut from
 * that plant's own FY 2023-24 baseline. A plant that misses must surrender
 * credits for its shortfall; a plant that beats its target is issued credits.
 * The two are reported separately and never netted.
 *
 * Baseline: the notified value from Setup when entered, otherwise the plant's
 * FY 2025-26 intensity (assumption: no change since FY 2023-24).
 * Actual: FY 2025-26 intensity, held flat for later years (assumption).
 */
export function getCCTSCompliance(config = cctsConfig) {
  const basis = getPlantCCTSBasis();
  const overrides = config.plantBaselines ?? {};
  const totalProduct = basis.reduce((s, p) => s + p.productMt, 0);

  // Chronological order, whatever order the years were entered in Setup
  const years = [...config.complianceYears].sort((x, y) => x.year.localeCompare(y.year));

  return years.map((cy) => {
    const cut = cy.reductionPct / 100;
    const rows = basis.map((p) => {
      const notified = Number(overrides[p.id]) > 0;
      const baseline = notified ? Number(overrides[p.id]) : p.actual;
      const target = baseline * (1 - cut);
      const gapT = (p.actual - target) * p.productMt * 1e6; // t CO2e; + short, - surplus
      const shortT = Math.max(0, gapT);
      const surplusT = Math.max(0, -gapT);
      const costCr = (shortT * config.estimatedCCCPriceINR) / 1e7;
      return {
        ...p,
        baseline: round3(baseline),
        baselineNotified: notified,
        target: round3(target),
        actual: round3(p.actual),
        status: gapT > 0.5 ? "short" : "beat",
        shortKt: shortT / 1000,
        surplusKt: surplusT / 1000,
        costCr,
        penaltyCr: costCr * config.penaltyMultiplier,
      };
    });

    const shortKt = rows.reduce((s, r) => s + r.shortKt, 0);
    const surplusKt = rows.reduce((s, r) => s + r.surplusKt, 0);
    const costCr = (shortKt * 1000 * config.estimatedCCCPriceINR) / 1e7;
    const weighted = (key) => rows.reduce((s, r) => s + r[key] * r.productMt, 0) / totalProduct;

    return {
      year: cy.year,
      reductionPct: cy.reductionPct,
      notified: cy.notified,
      source: cy.source,
      plants: rows,
      plantsShort: rows.filter((r) => r.status === "short").length,
      plantsBeat: rows.filter((r) => r.status === "beat").length,
      baselinesNotified: rows.filter((r) => r.baselineNotified).length,
      // Portfolio figures for context only; compliance is per plant
      baseline: round3(weighted("baseline")),
      target: round3(weighted("target")),
      actual: round3(weighted("actual")),
      totalDeficitKt: Math.round(shortKt),
      surplusKt: Math.round(surplusKt),
      surplusValueCr: Math.round((surplusKt * 1000 * config.estimatedCCCPriceINR) / 1e7),
      creditCostCr: Math.round(costCr),
      penaltyCostCr: Math.round(costCr * config.penaltyMultiplier),
    };
  });
}

/* Physical Risk */

// WRI-style water stress rating to a 1-5 score
const WATER_SCORE = { "Low": 1, "Low (Mitigated)": 1, "Medium": 2, "High": 3, "Very High": 4, "Extremely High": 5 };
const WEIGHTS = { heat: 0.3, water: 0.3, flood: 0.2, cyclone: 0.2 };
const round1 = (n) => Math.round(n * 10) / 10;

export function riskLevelFor(score) {
  if (score >= 4) return "Critical";
  if (score >= 3) return "High";
  if (score >= 2) return "Medium";
  return "Low";
}

/**
 * Hazard scores for one plant at one horizon ("now" or "2040").
 * Heat: days above 42°C, 40 days or more scores 5. ERA5 grid cells run cooler
 *       than weather stations, so the counts are on the low side.
 * Water: the WRI-style rating for that horizon.
 * Flood and cyclone: one score from IMD records and regional studies, held the
 * same at both horizons (assumption: no plant-level projection available).
 */
function hazardScores(risk, horizon) {
  const days = horizon === "now" ? risk.heatStress.currentDaysAbove42 : risk.heatStress.futureDaysAbove42;
  const rating = horizon === "now" ? risk.waterStress.current : risk.waterStress.future2040;
  const heat = Math.min(5, days / 8);
  const water = WATER_SCORE[rating] ?? 3;
  const flood = risk.floodRisk.score;
  const cyclone = risk.cycloneRisk.score;
  const score = round1(heat * WEIGHTS.heat + water * WEIGHTS.water + flood * WEIGHTS.flood + cyclone * WEIGHTS.cyclone);
  return { heat: round1(heat), water, flood, cyclone, score, level: riskLevelFor(score) };
}

/** Composite physical risk score per plant (0 to 5), today and in 2040. */
export function getPhysicalRiskScores() {
  return plants.map((p) => {
    const risk = riskInputs(p.id);
    const now = hazardScores(risk, "now");
    const future = hazardScores(risk, "2040");
    return {
      ...p,
      riskScore: future.score,
      riskLevel: future.level,
      riskScoreNow: now.score,
      riskLevelNow: now.level,
      atRisk: future.score >= 3,
      atRiskNow: now.score >= 3,
      heatScore: future.heat,
      waterScore: future.water,
      floodScore: future.flood,
      cycloneScore: future.cyclone,
      now,
      details: risk,
    };
  });
}

/**
 * Portfolio physical risk summary.
 * Headline metric: gross block at plants rated high or critical (score 3 or
 * more). It is the value of assets sitting at the riskiest sites, not an
 * expected loss: damage functions for Indian cement plants are not public.
 */
export function getPhysicalRiskSummary() {
  const scored = getPhysicalRiskScores();
  const totalAssets = scored.reduce((s, p) => s + p.assetValue, 0);
  const totalOutput = scored.reduce((s, p) => s + p.output, 0);
  const at = (key) => scored.filter((p) => p[key]);
  const atRisk = at("atRisk");
  const atRiskNow = at("atRiskNow");
  const sumBy = (arr, k) => arr.reduce((s, p) => s + p[k], 0);

  return {
    plants: scored,
    assetsAtRiskCr: sumBy(atRisk, "assetValue"),
    assetsAtRiskNowCr: sumBy(atRiskNow, "assetValue"),
    assetShare: sumBy(atRisk, "assetValue") / totalAssets,
    assetShareNow: sumBy(atRiskNow, "assetValue") / totalAssets,
    outputShare: sumBy(atRisk, "output") / totalOutput,
    outputShareNow: sumBy(atRiskNow, "output") / totalOutput,
    plantsAtRisk: atRisk.length,
    plantsAtRiskNow: atRiskNow.length,
    avgScore: round1(scored.reduce((s, p) => s + p.riskScore, 0) / scored.length),
    avgScoreNow: round1(scored.reduce((s, p) => s + p.riskScoreNow, 0) / scored.length),
    criticalPlants: scored.filter((p) => p.riskLevel === "Critical").length,
    highPlants: scored.filter((p) => p.riskLevel === "High").length,
  };
}
