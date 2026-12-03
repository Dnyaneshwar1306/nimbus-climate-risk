import { buildInsights, buildNarrative } from "./insights";
import { GLOSSARY } from "./glossary";

const fmt = (n) => new Intl.NumberFormat("en-IN").format(Math.round(n));
const has = (q, ...words) => words.some((w) => q.includes(w));
const fmtKt = (n) => (n < 10 ? n.toFixed(1) : fmt(n));

export const STARTER_QUESTIONS = [
  "What is our CCTS liability?",
  "Which plants miss their target?",
  "Which plant has the highest physical risk?",
  "What if the carbon price is ₹1,500?",
  "Tell me about Paradip",
  "What should we do first?",
];

const TERMS = [
  { keys: ["ccts", "carbon credit trading"], text: GLOSSARY.ccts },
  { keys: ["ccc", "credit certificate", "carbon credit"], text: GLOSSARY.cccPrice },
  { keys: ["scope 1", "scope1"], text: GLOSSARY.scope1 },
  { keys: ["clinker"], text: GLOSSARY.clinker },
  { keys: ["intensity"], text: GLOSSARY.intensity },
  { keys: ["baseline"], text: GLOSSARY.baseline },
  { keys: ["ssp", "scenario"], text: GLOSSARY.scenario },
  { keys: ["exposure"], text: GLOSSARY.exposure },
  { keys: ["water stress"], text: GLOSSARY.waterStress },
  { keys: ["penalty"], text: GLOSSARY.penalty },
  { keys: ["deficit"], text: GLOSSARY.deficit },
  { keys: ["gross block", "asset value"], text: GLOSSARY.assetValue },
];

function findPlant(q, plants) {
  const id = q.match(/\bp\s?0?([1-9])\b/);
  if (id) return plants.find((p) => p.id === `P0${id[1]}`);
  return plants.find((p) => q.includes(p.town.toLowerCase()));
}

function findYear(q, compliance) {
  return compliance.find((c) => {
    const [, start, end] = c.year.match(/(\d{4})-(\d{2})/) ?? [];
    return q.includes(c.year.toLowerCase()) || q.includes(`${start}-${end}`) || q.includes(`fy${end}`) || q.includes(`fy ${end}`);
  });
}

function plantAnswer(p, r, c, year) {
  const highHazards = [
    ["heat", r.heatScore], ["water", r.waterScore], ["flood", r.floodScore], ["cyclone", r.cycloneScore],
  ].filter(([, s]) => s >= 4).map(([h]) => h);
  return {
    text: `${p.id} ${p.town} is ${p.type === "Integrated" ? "an integrated plant" : "a grinding unit"} in ${p.state}.`,
    bullets: [
      `Output ${p.output.toFixed(2)} Mt, Scope 1 emissions ${fmt(p.scope1CO2)} ktCO2e.`,
      `CCTS intensity ${c.actual.toFixed(3)} tCO2e/t against its own ${year} target of ${c.target.toFixed(3)} (baseline ${c.baseline.toFixed(3)}, ${c.baselineNotified ? "notified" : "assumed"}). ${c.status === "short" ? `It needs about ${fmtKt(c.shortKt)} kt of credits, ₹${c.costCr.toFixed(1)} Cr.` : `It earns about ${fmtKt(c.surplusKt)} kt of credits.`}`,
      `Physical risk ${r.riskLevelNow.toLowerCase()} today (${r.riskScoreNow}/5), ${r.riskLevel.toLowerCase()} by 2040 (${r.riskScore}/5). Gross block ₹${fmt(p.assetValue)} Cr.`,
      highHazards.length > 0 ? `Biggest hazards by 2040: ${highHazards.join(" and ")}.` : "No hazard scores 4 or above by 2040.",
      `Days above 42°C go from ${r.details.heatStress.currentDaysAbove42} to ${r.details.heatStress.futureDaysAbove42} a year. Water stress in 2040: ${r.details.waterStress.future2040.toLowerCase()}.`,
      ...(p.notes ? [`Note: ${p.notes}.`] : []),
    ],
    followUps: ["Which plants miss their target?", "Which plant has the highest physical risk?"],
  };
}

export function answer(question, ctx) {
  const q = question.toLowerCase().replace(/[?.!]/g, " ").replace(/\s+/g, " ").trim();
  const { totals, intensities, compliance, headline, riskSummary, settings } = ctx;
  const insights = buildInsights(ctx);
  const byId = Object.fromEntries(insights.map((i) => [i.id, i]));
  const year = findYear(q, compliance) ?? headline;

  if (!q) return fallback();

  if (has(q, "hello", "hi ", "hey") && q.length < 12) {
    return { text: "Hi Meera. Ask me about CCTS compliance, physical risk, or any plant in the portfolio.", followUps: STARTER_QUESTIONS.slice(0, 3) };
  }

  const define = q.match(/^(?:what is|what's|what are|what does|define|explain|meaning of)\s+(?:an? |the )?(.+)$/);
  if (define) {
    const term = TERMS.find((t) => t.keys.some((k) => define[1].startsWith(k)));
    if (term) return { text: term.text, followUps: ["What is our CCTS liability?", "Which plants miss their target?"] };
  }

  const plant = findPlant(q, intensities);
  if (plant) {
    const risk = riskSummary.plants.find((r) => r.id === plant.id);
    return plantAnswer(plant, risk, year.plants.find((c) => c.id === plant.id), year.year);
  }

  const price = q.replace(/\d{4}-\d{2}/g, "").match(/(?:₹|rs\.?|inr)?\s?(\d{1,2},\d{3}|\d{3,5})\b/);
  if (price && has(q, "price", "credit", "ccc", "what if", "₹", "rs")) {
    const p = Number(price[1].replace(",", ""));
    const cost = (year.totalDeficitKt * 1000 * p) / 1e7;
    return {
      text: `At ₹${fmt(p)}/tCO2e, covering the ${year.year} deficit of ${fmt(year.totalDeficitKt)} ktCO2e would cost about ₹${fmt(cost)} Cr.`,
      bullets: [
        `That compares with ₹${fmt(year.creditCostCr)} Cr at the current assumption of ₹${fmt(settings.estimatedCCCPriceINR)}/tCO2e.`,
        `The penalty for missing the target would be about ₹${fmt(cost * settings.penaltyMultiplier)} Cr at that price.`,
      ],
      followUps: ["What should we do first?", "Which plants miss their target?"],
    };
  }

  if (has(q, "price") && has(q, "carbon", "credit", "ccc")) {
    return {
      text: `The dashboard assumes ₹${fmt(settings.estimatedCCCPriceINR)} per carbon credit (one tonne of CO2e), about $${(settings.estimatedCCCPriceINR / settings.inrPerUSD).toFixed(0)}. No CCCs have traded yet, so this is an estimate you can change in Setup.`,
      followUps: ["What if the carbon price is ₹1,500?", "What if the carbon price is ₹500?"],
    };
  }

  if (has(q, "liability", "cost", "pay", "penalt", "deficit", "gap", "compliance", "comply", "owe", "money")) {
    return {
      text: `For ${year.year}, CCTS asks each plant for a ${year.reductionPct}% cut from its own baseline. At current operations ${year.plantsShort} of ${year.plants.length} plants miss, so Nimbus needs ${fmt(year.totalDeficitKt)} ktCO2e of credits.`,
      bullets: [
        `Buying credits at ₹${fmt(settings.estimatedCCCPriceINR)}/tCO2e: about ₹${fmt(year.creditCostCr)} Cr.`,
        `Penalty if the credits are not bought: about ₹${fmt(year.penaltyCostCr)} Cr.`,
        ...(year.surplusKt > 0 ? [`Plants that beat target earn ${fmt(year.surplusKt)} kt of credits. These are not netted against the shortfall.`] : []),
        ...(compliance.length > 1 ? [`Across years: ${compliance.map((c) => `${c.year} ₹${fmt(c.creditCostCr)} Cr`).join(", ")}.`] : []),
      ],
      followUps: ["What if the carbon price is ₹1,500?", "Which plants miss their target?"],
    };
  }

  if (has(q, "above target", "miss", "short of", "worst", "highest emit", "biggest emit", "most emission", "abate", "reduce", "which plants", "over target", "emitter", "polluting")) {
    const above = year.plants.filter((p) => p.status === "short").sort((a, b) => b.shortKt - a.shortKt);
    if (above.length === 0) return { text: `Every plant meets its own ${year.year} target.` };
    return {
      text: `${above.length} of ${year.plants.length} plants miss their own ${year.year} target, worst first:`,
      bullets: above.map((p) => `${p.id} ${p.town}: ${p.actual.toFixed(3)} vs target ${p.target.toFixed(3)} tCO2e/t, ${fmtKt(p.shortKt)} kt to buy`),
      followUps: [`Tell me about ${above[0].town}`, "What is a baseline?"],
    };
  }

  if (has(q, "clinker")) return insightAnswer(byId.clinker, ["Which plants miss their target?"]);
  if (has(q, "water", "drought")) return insightAnswer(byId.water, ["Which plant has the highest physical risk?"]);
  if (has(q, "heat", "temperature", "hot")) return insightAnswer(byId.heat, ["Which plant has the highest physical risk?"]);

  if (has(q, "cyclone", "flood", "coast", "storm", "surge")) {
    const exposed = riskSummary.plants
      .filter((p) => p.cycloneScore >= 3 || p.floodScore >= 4)
      .sort((a, b) => b.cycloneScore + b.floodScore - (a.cycloneScore + a.floodScore));
    return {
      text: "Plants most exposed to cyclone or flood by 2040:",
      bullets: exposed.map((p) => `${p.id} ${p.town}: cyclone ${p.cycloneScore}/5, flood ${p.floodScore}/5. ${p.details.cycloneRisk.score >= 3 ? p.details.cycloneRisk.source : p.details.floodRisk.source}.`),
      followUps: exposed[0] ? [`Tell me about ${exposed[0].town}`] : [],
    };
  }

  if (has(q, "physical", "exposure", "risk", "vulnerable", "climate", "hazard", "danger")) {
    const top = [...riskSummary.plants].sort((a, b) => b.riskScore - a.riskScore).slice(0, 3);
    return {
      text: `By 2040, ${riskSummary.plantsAtRisk} plants holding ₹${fmt(riskSummary.assetsAtRiskCr)} Cr of the ₹${fmt(totals.totalAssetValue)} Cr gross block are rated high or critical, against ${riskSummary.plantsAtRiskNow} plants and ₹${fmt(riskSummary.assetsAtRiskNowCr)} Cr today. Highest 2040 scores:`,
      bullets: top.map((p) => `${p.id} ${p.town}: ${p.riskLevel.toLowerCase()} (${p.riskScore}/5, today ${p.riskScoreNow}), gross block ₹${fmt(p.assetValue)} Cr`),
      followUps: [`Tell me about ${top[0].town}`, "How bad is water stress?"],
    };
  }

  if (has(q, "target", "reduction", "bee", "notified")) {
    return {
      text: `Each plant must cut its intensity from its own ${settings.baselineYear} baseline by:`,
      bullets: [...compliance.map((c) => `${c.year}: ${c.reductionPct}% cut${c.notified ? `, notified ${c.notified}` : ""}`), `${headline.baselinesNotified} of ${headline.plants.length} plant baselines are entered from the BEE gazette; the rest assume FY 2025-26 intensity.`],
      followUps: ["What is our CCTS liability?"],
    };
  }

  if (has(q, "intensity", "emission", "carbon", "co2")) {
    return {
      text: `Nimbus emitted ${fmt(totals.totalScope1)} ktCO2e of Scope 1 emissions in FY 2025-26 on ${totals.totalOutput.toFixed(1)} Mt of cement, an intensity of ${totals.companyIntensity.toFixed(3)} tCO2e/t.`,
      followUps: ["Which plants miss their target?", "What is our CCTS liability?"],
    };
  }

  if (has(q, "should", "recommend", "next step", "action", "plan", "priorit", "first", "do ")) {
    const act = insights.filter((i) => i.severity === "High" || i.severity === "Medium");
    return {
      text: "Based on the current data, I'd start with:",
      bullets: act.map((i) => i.action),
      followUps: ["Give me a board summary"],
    };
  }

  if (has(q, "summary", "summarise", "summarize", "board", "brief", "overview", "overall")) {
    return { text: buildNarrative({ totals, headline: year, riskSummary, insights, settings }).join("\n\n"), followUps: ["What should we do first?"] };
  }

  return fallback();
}

function insightAnswer(i, followUps) {
  return { text: i.title + ".", bullets: [i.detail, `Next step: ${i.action}`], followUps };
}

function fallback() {
  return {
    text: "I can answer questions about CCTS liability and targets, plants above target, carbon price scenarios, physical risks like water, heat and cyclones, and any plant by name. Try one of these:",
    followUps: STARTER_QUESTIONS.slice(0, 4),
  };
}
