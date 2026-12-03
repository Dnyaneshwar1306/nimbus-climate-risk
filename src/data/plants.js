/**
 * Nimbus Cement Ltd plant master data
 * Source: nimbus_cement_plants.xlsx (fictional, provided for assessment)
 * FY 2025-26 (April to March)
 */

export const plants = [
  {
    id: "P01", name: "Nimbus Chittorgarh Works", town: "Chittorgarh", state: "Rajasthan",
    lat: 24.8887, lon: 74.6269, type: "Integrated", coastal: false,
    capacity: 4.0, output: 3.3, clinkerProduced: 3.43, clinkerShipped: 1.12,
    scope1CO2: 3125, waterSource: "Groundwater", assetValue: 3200, revenue: 1749, employees: 820,
    notes: "Captive limestone mine; 40 MW captive coal power plant (emissions in scope1); ships clinker to P07 by rail",
    clinkerRecipients: ["P07"],
  },
  {
    id: "P02", name: "Nimbus Satna Works", town: "Satna", state: "Madhya Pradesh",
    lat: 24.6005, lon: 80.8322, type: "Integrated", coastal: false,
    capacity: 3.5, output: 2.85, clinkerProduced: 2.05, clinkerShipped: 0,
    scope1CO2: 1720, waterSource: "Reservoir", assetValue: 2700, revenue: 1511, employees: 760,
    notes: "Captive limestone mine",
    clinkerRecipients: [],
  },
  {
    id: "P03", name: "Nimbus Chandrapur Works", town: "Chandrapur", state: "Maharashtra",
    lat: 19.9615, lon: 79.2961, type: "Integrated", coastal: false,
    capacity: 3.0, output: 2.4, clinkerProduced: 1.78, clinkerShipped: 0,
    scope1CO2: 1510, waterSource: "River (Wardha)", assetValue: 2300, revenue: 1248, employees: 690,
    notes: "30 MW waste-heat recovery system",
    clinkerRecipients: [],
  },
  {
    id: "P04", name: "Nimbus Nalgonda Works", town: "Nalgonda", state: "Telangana",
    lat: 17.0575, lon: 79.2671, type: "Integrated", coastal: false,
    capacity: 2.5, output: 1.85, clinkerProduced: 1.22, clinkerShipped: 0,
    scope1CO2: 1025, waterSource: "Groundwater", assetValue: 1800, revenue: 999, employees: 540,
    notes: "",
    clinkerRecipients: [],
  },
  {
    id: "P05", name: "Nimbus Ariyalur Works", town: "Ariyalur", state: "Tamil Nadu",
    lat: 11.1401, lon: 79.0786, type: "Integrated", coastal: false,
    capacity: 2.0, output: 1.55, clinkerProduced: 1.12, clinkerShipped: 0,
    scope1CO2: 1005, waterSource: "Groundwater", assetValue: 1500, revenue: 868, employees: 480,
    notes: "Oldest kiln (1998)",
    clinkerRecipients: [],
  },
  {
    id: "P06", name: "Nimbus Baloda Bazar Works", town: "Baloda Bazar", state: "Chhattisgarh",
    lat: 21.6566, lon: 82.1606, type: "Integrated", coastal: false,
    capacity: 3.0, output: 2.55, clinkerProduced: 3.01, clinkerShipped: 1.28,
    scope1CO2: 2470, waterSource: "Canal (Mahanadi system)", assetValue: 2350, revenue: 1275, employees: 700,
    notes: "Newest kiln (2022); ships clinker to P08 (0.68 Mt) and P09 (0.60 Mt)",
    clinkerRecipients: ["P08", "P09"],
  },
  {
    id: "P07", name: "Nimbus Mundra Grinding Unit", town: "Mundra", state: "Gujarat",
    lat: 22.839, lon: 69.7219, type: "Grinding unit", coastal: true,
    capacity: 2.0, output: 1.6, clinkerProduced: 0, clinkerShipped: 0,
    scope1CO2: 32, waterSource: "Desalinated seawater", assetValue: 650, revenue: 848, employees: 210,
    notes: "Gets 1.12 Mt clinker a year from P01 by rail",
    clinkerSupplier: { plant: "P01", volume: 1.12 },
  },
  {
    id: "P08", name: "Nimbus Paradip Grinding Unit", town: "Paradip", state: "Odisha",
    lat: 20.3165, lon: 86.6114, type: "Grinding unit", coastal: true,
    capacity: 1.5, output: 1.05, clinkerProduced: 0, clinkerShipped: 0,
    scope1CO2: 21, waterSource: "Municipal supply", assetValue: 480, revenue: 536, employees: 180,
    notes: "Gets 0.68 Mt clinker a year from P06; blends fly ash from nearby power plants",
    clinkerSupplier: { plant: "P06", volume: 0.68 },
  },
  {
    id: "P09", name: "Nimbus Durgapur Grinding Unit", town: "Durgapur", state: "West Bengal",
    lat: 23.5204, lon: 87.3119, type: "Grinding unit", coastal: false,
    capacity: 1.5, output: 1.2, clinkerProduced: 0, clinkerShipped: 0,
    scope1CO2: 24, waterSource: "River (Damodar)", assetValue: 470, revenue: 624, employees: 170,
    notes: "Gets 0.60 Mt clinker a year from P06; makes slag cement with steel slag",
    clinkerSupplier: { plant: "P06", volume: 0.60 },
  },
];

/**
 * CCTS parameters for cement sector
 * Source: BEE / ICAP / CarbonNeeti. See process note for full citations
 */
export const cctsConfig = {
  baselineYear: "FY 2023-24",
  complianceYears: [
    { year: "FY 2025-26", reductionPct: 0.8, notified: "Oct 2025", source: "BEE GEI Target Rules 2025" },
    { year: "FY 2026-27", reductionPct: 2.9, notified: "Oct 2025", source: "BEE GEI Target Rules 2025" },
  ],
  // Target year selected by default in the dashboard filter
  headlineYear: "FY 2026-27",
  // Estimated CCC price. No trading has occurred yet; labelled assumption
  estimatedCCCPriceINR: 830,
  inrPerUSD: 83,
  penaltyMultiplier: 2, // 2× average CCC price
  sectorIntensityRange: { min: 0.44, max: 0.85 }, // tCO2e/t cement
  // Notified FY 2023-24 baseline per plant (tCO2e/t product), entered in Setup
  // from the BEE gazette. Empty means the FY 2025-26 intensity is used instead.
  plantBaselines: {},
};

/**
 * Physical risk reference data per plant
 * Sources: WRI Aqueduct 4.0, IMD cyclone records, regional studies.
 * Heat comes from src/data/heatProjections.json (Open-Meteo, scripts/fetch-heat.mjs).
 * Where exact per-location values were unavailable, state-level or regional
 * assessments are used and labelled [assumption].
 */
export const physicalRiskData = {
  P01: {
    waterStress: { current: "Extremely High", future2040: "Extremely High", source: "WRI Aqueduct: Rajasthan groundwater depletion" },
    floodRisk: { level: "Low", score: 1, source: "Inland, arid region" },
    cycloneRisk: { level: "None", score: 0, source: "Inland" },
  },
  P02: {
    waterStress: { current: "High", future2040: "High", source: "WRI Aqueduct: MP reservoir-dependent" },
    floodRisk: { level: "Medium", score: 3, source: "Monsoon flooding in Vindhyan plateau" },
    cycloneRisk: { level: "None", score: 0, source: "Inland" },
  },
  P03: {
    waterStress: { current: "High", future2040: "Very High", source: "WRI Aqueduct: Wardha river basin" },
    floodRisk: { level: "Medium", score: 3, source: "River Wardha flood plain" },
    cycloneRisk: { level: "None", score: 0, source: "Inland" },
  },
  P04: {
    waterStress: { current: "High", future2040: "Very High", source: "WRI Aqueduct: Telangana groundwater" },
    floodRisk: { level: "Low", score: 1, source: "Inland plateau" },
    cycloneRisk: { level: "None", score: 0, source: "Inland" },
  },
  P05: {
    waterStress: { current: "High", future2040: "Very High", source: "WRI Aqueduct: Tamil Nadu groundwater" },
    floodRisk: { level: "Medium", score: 3, source: "NE monsoon flooding" },
    cycloneRisk: { level: "Low", score: 1, source: "Inland but TN coast cyclone-prone" },
  },
  P06: {
    waterStress: { current: "Medium", future2040: "High", source: "WRI Aqueduct: Mahanadi canal system" },
    floodRisk: { level: "Medium", score: 3, source: "Mahanadi system monsoon floods" },
    cycloneRisk: { level: "None", score: 0, source: "Inland" },
  },
  P07: {
    waterStress: { current: "Low (Mitigated)", future2040: "Low (Mitigated)", source: "Desalinated seawater: climate-resilient supply" },
    floodRisk: { level: "Medium", score: 3, source: "Coastal storm surge" },
    cycloneRisk: { level: "High", score: 4, source: "IMD: Arabian Sea cyclone frequency +52%, Gujarat coast high hazard" },
  },
  P08: {
    waterStress: { current: "Medium", future2040: "Medium", source: "Municipal supply: Paradip port area" },
    floodRisk: { level: "High", score: 4, source: "Mahanadi delta flood plain + storm surge" },
    cycloneRisk: { level: "Very High", score: 5, source: "IMD: Odisha most cyclone-vulnerable state, 20 cyclones 2006-2020" },
  },
  P09: {
    waterStress: { current: "Medium", future2040: "High", source: "River Damodar: increasing variability" },
    floodRisk: { level: "High", score: 4, source: "Damodar river basin: history of severe flooding" },
    cycloneRisk: { level: "Medium", score: 3, source: "IMD: West Bengal cyclone vulnerable, inland but within impact zone" },
  },
};
