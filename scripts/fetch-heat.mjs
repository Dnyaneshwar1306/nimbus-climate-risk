/**
 * Fetches heat-stress figures for every plant from Open-Meteo and writes
 * src/data/heatProjections.json. Run with: node scripts/fetch-heat.mjs
 *
 * Today: observed days a year above 42°C, ERA5 reanalysis, 2005-2024
 *        (Open-Meteo Historical Weather API).
 * 2040:  the same observed days shifted by the warming the climate models
 *        project for 2031-2050 against 2005-2024, month by month, then
 *        counted again ("delta method"). Shifting observations rather than
 *        counting model days avoids each model's own bias near the 42°C
 *        threshold.
 * Models: the seven CMIP6 HighResMIP models in the Open-Meteo Climate API.
 *        Their future runs are close to RCP8.5, a high-emissions pathway.
 *
 * No API key needed. Open-Meteo is free for non-commercial use.
 */
import { writeFile } from "node:fs/promises";
import { plants } from "../src/data/plants.js";

const THRESHOLD = 42;
const MODELS = ["CMCC_CM2_VHR4", "FGOALS_f3_H", "HiRAM_SIT_HR", "MRI_AGCM3_2_S", "EC_Earth3P_HR", "MPI_ESM1_2_XR", "NICAM16_8S"];
const BASE = [2005, 2024];
const FUTURE = [2031, 2050];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJSON(url) {
  // The free tier limits requests per minute, and a long multi-model request
  // counts as several. On 429, wait out the minute and try again.
  for (let attempt = 1; attempt <= 6; attempt++) {
    const res = await fetch(url);
    if (res.ok) return res.json();
    if (attempt === 6) throw new Error(`${res.status} ${await res.text()}`);
    await sleep(res.status === 429 ? 65000 : 3000 * attempt);
  }
}

const inYears = (date, [a, b]) => {
  const y = Number(date.slice(0, 4));
  return y >= a && y <= b;
};
const month = (date) => Number(date.slice(5, 7)) - 1;
const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const round1 = (n) => Math.round(n * 10) / 10;

/** Mean Tmax per calendar month for one series over a period. */
function monthlyMeans(times, values, period) {
  const buckets = Array.from({ length: 12 }, () => []);
  times.forEach((t, i) => {
    if (values[i] != null && inYears(t, period)) buckets[month(t)].push(values[i]);
  });
  return buckets.map((b) => (b.length ? mean(b) : 0));
}

/** Average days a year above the threshold, after adding a monthly shift. */
function daysAbove(times, values, shift = Array(12).fill(0)) {
  let count = 0;
  const years = new Set();
  times.forEach((t, i) => {
    if (values[i] == null) return;
    years.add(t.slice(0, 4));
    if (values[i] + shift[month(t)] > THRESHOLD) count++;
  });
  return count / years.size;
}

async function forPlant(p) {
  const obs = await getJSON(
    `https://archive-api.open-meteo.com/v1/archive?latitude=${p.lat}&longitude=${p.lon}` +
      `&start_date=${BASE[0]}-01-01&end_date=${BASE[1]}-12-31&daily=temperature_2m_max&timezone=Asia%2FKolkata`
  );
  const clim = await getJSON(
    `https://climate-api.open-meteo.com/v1/climate?latitude=${p.lat}&longitude=${p.lon}` +
      `&start_date=${BASE[0]}-01-01&end_date=${FUTURE[1]}-12-31&models=${MODELS.join(",")}&daily=temperature_2m_max`
  );

  const oTimes = obs.daily.time;
  const oVals = obs.daily.temperature_2m_max;
  const today = daysAbove(oTimes, oVals);

  // Monthly warming per model, then the ensemble mean
  const perModel = MODELS.map((m) => {
    const vals = clim.daily[`temperature_2m_max_${m}`];
    const base = monthlyMeans(clim.daily.time, vals, BASE);
    const fut = monthlyMeans(clim.daily.time, vals, FUTURE);
    const shift = fut.map((f, i) => f - base[i]);
    return { model: m, shift, days: daysAbove(oTimes, oVals, shift), warming: mean(shift) };
  });
  const ensembleShift = Array.from({ length: 12 }, (_, i) => mean(perModel.map((m) => m.shift[i])));
  const future = daysAbove(oTimes, oVals, ensembleShift);
  const range = perModel.map((m) => m.days);

  return {
    currentDaysAbove42: round1(today),
    futureDaysAbove42: round1(future),
    modelRange: [round1(Math.min(...range)), round1(Math.max(...range))],
    warmingC: round1(mean(ensembleShift)),
    hottestMonthMaxC: round1(Math.max(...monthlyMeans(oTimes, oVals, BASE))),
  };
}

const out = {
  meta: {
    fetched: new Date().toISOString().slice(0, 10),
    threshold: THRESHOLD,
    today: `ERA5 observed, ${BASE[0]}-${BASE[1]} average`,
    future: `${FUTURE[0]}-${FUTURE[1]} average, observed days shifted by modelled warming`,
    scenario: "CMIP6 HighResMIP, close to RCP8.5 (high emissions)",
    models: MODELS,
    sources: ["Open-Meteo Historical Weather API (ERA5)", "Open-Meteo Climate API (CMIP6 HighResMIP)"],
  },
  plants: {},
};

for (const p of plants) {
  process.stdout.write(`${p.id} ${p.town}... `);
  out.plants[p.id] = await forPlant(p);
  console.log(JSON.stringify(out.plants[p.id]));
  await sleep(15000);
}

await writeFile(new URL("../src/data/heatProjections.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
console.log("Wrote src/data/heatProjections.json");
