import { useState, useMemo } from "react";
import { getCCTSCompliance, getPlantCCTSBasis } from "../lib/calculations";
import { getHeadline } from "../lib/settings";
import InfoTip from "./InfoTip";
import { GLOSSARY } from "../lib/glossary";

const fmt = (n) => new Intl.NumberFormat("en-IN").format(n);
const PRICE_PRESETS = [500, 830, 1500];

let keySeq = 0;
const newKey = () => `row-${++keySeq}`;

function toDraft(settings) {
  const rows = settings.complianceYears.map((cy) => ({
    _key: newKey(),
    year: cy.year,
    reductionPct: String(cy.reductionPct),
    notified: cy.notified ?? "",
    source: cy.source ?? "",
  }));
  const headline = rows.find((r) => r.year === settings.headlineYear) ?? rows[rows.length - 1];
  return {
    baselineYear: settings.baselineYear,
    rows,
    headlineKey: headline?._key ?? null,
    price: String(settings.estimatedCCCPriceINR),
    inrPerUSD: String(settings.inrPerUSD),
    penalty: String(settings.penaltyMultiplier),
    sectorMin: String(settings.sectorIntensityRange.min),
    sectorMax: String(settings.sectorIntensityRange.max),
    plantBaselines: Object.fromEntries(getPlantCCTSBasis().map((p) => [p.id, settings.plantBaselines?.[p.id] ? String(settings.plantBaselines[p.id]) : ""])),
  };
}

function nextFY(label) {
  const m = /FY\s*(\d{4})-(\d{2})/.exec(label ?? "");
  if (!m) return "";
  const y = Number(m[1]) + 1;
  return `FY ${y}-${String((y + 1) % 100).padStart(2, "0")}`;
}

const num = (s) => (String(s).trim() === "" ? NaN : Number(s));

function validate(draft) {
  const errors = {};
  if (draft.rows.length === 0) errors.rows = "Add at least one compliance year.";
  const seen = new Set();
  draft.rows.forEach((r) => {
    const year = r.year.trim();
    const pct = num(r.reductionPct);
    if (!year) errors[`${r._key}.year`] = "Required";
    else if (seen.has(year)) errors[`${r._key}.year`] = "Duplicate year";
    seen.add(year);
    if (!(pct >= 0 && pct < 100)) errors[`${r._key}.pct`] = "Enter 0 to 99.9";
  });
  if (!(num(draft.price) > 0)) errors.price = "Must be greater than 0";
  if (!(num(draft.inrPerUSD) > 0)) errors.inrPerUSD = "Must be greater than 0";
  if (!(num(draft.penalty) >= 1)) errors.penalty = "Must be at least 1×";
  const min = num(draft.sectorMin), max = num(draft.sectorMax);
  if (!(min > 0)) errors.sectorMin = "Must be greater than 0";
  if (!(max > min)) errors.sectorMax = "Must exceed minimum";
  if (!draft.baselineYear.trim()) errors.baselineYear = "Required";
  Object.entries(draft.plantBaselines).forEach(([id, v]) => {
    if (String(v).trim() === "") return;
    const n = num(v);
    if (!(n > 0 && n < 3)) errors[`baseline.${id}`] = "Enter 0.001 to 2.999";
  });
  return errors;
}

function toSettings(draft) {
  const complianceYears = draft.rows.map((r) => ({
    year: r.year.trim(),
    reductionPct: num(r.reductionPct),
    notified: r.notified.trim(),
    source: r.source.trim(),
  }));
  const headlineRow = draft.rows.find((r) => r._key === draft.headlineKey) ?? draft.rows[draft.rows.length - 1];
  return {
    baselineYear: draft.baselineYear.trim(),
    complianceYears,
    headlineYear: headlineRow.year.trim(),
    estimatedCCCPriceINR: num(draft.price),
    inrPerUSD: num(draft.inrPerUSD),
    penaltyMultiplier: num(draft.penalty),
    sectorIntensityRange: { min: num(draft.sectorMin), max: num(draft.sectorMax) },
    plantBaselines: Object.fromEntries(
      Object.entries(draft.plantBaselines).filter(([, v]) => String(v).trim() !== "").map(([id, v]) => [id, num(v)])
    ),
  };
}

function Field({ label, error, hint, info, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}{info && <InfoTip text={info} />}</span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export default function SetupTab({ settings, isCustomised, onSave, onReset }) {
  const [draft, setDraft] = useState(() => toDraft(settings));
  const [savedSnapshot, setSavedSnapshot] = useState(() => snapshot(toDraft(settings)));
  const basis = useMemo(() => getPlantCCTSBasis(), []);

  const errors = validate(draft);
  const isValid = Object.keys(errors).length === 0;
  const isDirty = snapshot(draft) !== savedSnapshot;

  const currentHeadline = getHeadline(getCCTSCompliance(settings), settings);
  const draftSettings = isValid ? toSettings(draft) : null;
  const draftCompliance = draftSettings ? getCCTSCompliance(draftSettings) : null;
  const draftHeadline = draftCompliance ? getHeadline(draftCompliance, draftSettings) : null;
  const headlineRow = draft.rows.find((r) => r._key === draft.headlineKey);
  const headlinePct = num(headlineRow?.reductionPct);
  const setBaseline = (id, value) => setDraft((d) => ({ ...d, plantBaselines: { ...d.plantBaselines, [id]: value } }));
  const enteredCount = Object.values(draft.plantBaselines).filter((v) => String(v).trim() !== "").length;

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const setRow = (key, patch) =>
    setDraft((d) => ({ ...d, rows: d.rows.map((r) => (r._key === key ? { ...r, ...patch } : r)) }));
  const addRow = () =>
    setDraft((d) => {
      const last = d.rows[d.rows.length - 1];
      const row = { _key: newKey(), year: nextFY(last?.year), reductionPct: "", notified: "", source: "" };
      return { ...d, rows: [...d.rows, row] };
    });
  const removeRow = (key) =>
    setDraft((d) => {
      const rows = d.rows.filter((r) => r._key !== key);
      const headlineKey = d.headlineKey === key ? rows[rows.length - 1]?._key ?? null : d.headlineKey;
      return { ...d, rows, headlineKey };
    });

  const handleSave = () => {
    if (!isValid) return;
    onSave(toSettings(draft));
    setSavedSnapshot(snapshot(draft));
  };
  const handleDiscard = () => {
    const fresh = toDraft(settings);
    setDraft(fresh);
    setSavedSnapshot(snapshot(fresh));
  };
  const handleReset = () => {
    if (!window.confirm("Reset all values to the BEE-notified defaults? Your saved changes will be lost.")) return;
    const defaults = onReset();
    const fresh = toDraft(defaults);
    setDraft(fresh);
    setSavedSnapshot(snapshot(fresh));
  };

  return (
    <>

      <div className="card" style={{ marginBottom: 12 }}>
        <div className="card-header">
          <div>
            <span className="card-title">CCTS reduction targets<InfoTip text={GLOSSARY.setupTargets} /></span>
            <div className="card-desc">
              Update these when BEE notifies new or revised Greenhouse Gas Emission Intensity targets for the cement sector.
              Reductions are relative to the baseline year intensity.
            </div>
          </div>
          <Field label="Baseline year" info={GLOSSARY.baselineYear} error={errors.baselineYear}>
            <input className="input" style={{ width: 120 }} value={draft.baselineYear}
              onChange={(e) => set({ baselineYear: e.target.value })} />
          </Field>
        </div>
        <div className="card-body">
          <table className="data-table setup-table">
            <thead>
              <tr>
                <th style={{ width: 84 }}>Default<InfoTip text={GLOSSARY.defaultYear} /></th>
                <th>Compliance year</th>
                <th>Reduction (%)<InfoTip text={GLOSSARY.reduction} /></th>
                <th className="right">Avg target (tCO2e/t)<InfoTip text={GLOSSARY.avgTarget} /></th>
                <th>Notified<InfoTip text={GLOSSARY.notified} /></th>
                <th>Source / notification</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {draft.rows.map((r) => {
                const match = draftCompliance?.find((c) => c.year === r.year.trim());
                const target = match ? match.target.toFixed(3) : "-";
                return (
                  <tr key={r._key}>
                    <td>
                      <input type="radio" name="headline" checked={draft.headlineKey === r._key}
                        onChange={() => set({ headlineKey: r._key })}
                        aria-label={`Use ${r.year || "this year"} as default target year`} />
                    </td>
                    <td>
                      <input className={`input ${errors[`${r._key}.year`] ? "invalid" : ""}`} value={r.year}
                        placeholder="FY 2027-28" onChange={(e) => setRow(r._key, { year: e.target.value })} />
                      {errors[`${r._key}.year`] && <div className="field-error">{errors[`${r._key}.year`]}</div>}
                    </td>
                    <td>
                      <input className={`input ${errors[`${r._key}.pct`] ? "invalid" : ""}`} style={{ width: 90 }}
                        type="number" step="0.1" min="0" max="99.9" value={r.reductionPct} placeholder="e.g. 4.5"
                        onChange={(e) => setRow(r._key, { reductionPct: e.target.value })} />
                      {errors[`${r._key}.pct`] && <div className="field-error">{errors[`${r._key}.pct`]}</div>}
                    </td>
                    <td className="right" style={{ color: "var(--text-secondary)" }}>{target}</td>
                    <td>
                      <input className="input" style={{ width: 110 }} value={r.notified} placeholder="Mon YYYY"
                        onChange={(e) => setRow(r._key, { notified: e.target.value })} />
                    </td>
                    <td>
                      <input className="input" value={r.source} placeholder="Gazette / BEE notification"
                        onChange={(e) => setRow(r._key, { source: e.target.value })} />
                    </td>
                    <td className="right">
                      <button className="btn btn-ghost btn-sm" onClick={() => removeRow(r._key)}
                        disabled={draft.rows.length === 1} title="Remove year">Remove</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {errors.rows && <div className="field-error">{errors.rows}</div>}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
            <button className="btn btn-secondary" onClick={addRow}>+ Add compliance year</button>
            <span className="field-hint">
              Each plant&apos;s own target is its baseline less this cut. The default year opens selected in the Target year filter.
            </span>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 12 }}>
        <div className="card-header">
          <div>
            <span className="card-title">Plant baselines, {draft.baselineYear || "baseline year"}<InfoTip text={GLOSSARY.plantBaselines} /></span>
            <div className="card-desc">
              Enter each plant&apos;s notified baseline from the BEE gazette. Blank plants assume their FY 2025-26 intensity.
            </div>
          </div>
          <span className={enteredCount === basis.length ? "tag-notified" : "tag-assumed"}>{enteredCount} of {basis.length} entered</span>
        </div>
        <div className="card-body">
          <table className="data-table setup-table">
            <thead>
              <tr>
                <th>Plant</th>
                <th className="right">FY 2025-26 intensity<InfoTip text={GLOSSARY.product} /></th>
                <th>Notified baseline (tCO2e/t)</th>
                <th className="right">Target{headlineRow?.year ? `, ${headlineRow.year}` : ""}</th>
                <th className="right">Position</th>
              </tr>
            </thead>
            <tbody>
              {basis.map((p) => {
                const row = draftHeadline?.plants.find((x) => x.id === p.id);
                const err = errors[`baseline.${p.id}`];
                return (
                  <tr key={p.id}>
                    <td><strong>{p.id}</strong> {p.town}</td>
                    <td className="right">{p.actual.toFixed(3)}</td>
                    <td>
                      <input className={`input ${err ? "invalid" : ""}`} style={{ width: 120 }} type="number" step="0.001" min="0"
                        value={draft.plantBaselines[p.id]} placeholder={p.actual.toFixed(3)}
                        aria-label={`Notified baseline for ${p.id}`}
                        onChange={(e) => setBaseline(p.id, e.target.value)} />
                      {err && <div className="field-error">{err}</div>}
                    </td>
                    <td className="right">{row && headlinePct >= 0 ? row.target.toFixed(3) : "-"}</td>
                    <td className="right">
                      {row ? (row.status === "short"
                        ? <span className="compliance-gap deficit">{fmt(Math.round(row.shortKt * 10) / 10)} kt to buy</span>
                        : <span className="compliance-gap surplus">{fmt(Math.round(row.surplusKt * 10) / 10)} kt earned</span>) : "-"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 12 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <span className="card-title">Carbon credit pricing</span>
              <div className="card-desc">No CCC trading has occurred yet, so the price is a labelled assumption.</div>
            </div>
            <span className="assumption-tag">&#9888; assumption</span>
          </div>
          <div className="card-body setup-fields">
            <Field label="CCC price (₹ / tCO2e)" info={GLOSSARY.cccPrice} error={errors.price}
              hint={num(draft.price) > 0 && num(draft.inrPerUSD) > 0 ? `≈ $${(num(draft.price) / num(draft.inrPerUSD)).toFixed(1)} / tCO2e` : null}>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <input className={`input ${errors.price ? "invalid" : ""}`} style={{ width: 110 }} type="number" min="1"
                  value={draft.price} onChange={(e) => set({ price: e.target.value })} />
                {PRICE_PRESETS.map((p) => (
                  <button key={p} className={`btn btn-sm ${num(draft.price) === p ? "btn-chip-active" : "btn-chip"}`}
                    onClick={() => set({ price: String(p) })}>₹{p}</button>
                ))}
              </div>
            </Field>
            <Field label="Exchange rate (₹ per $)" info={GLOSSARY.exchangeRate} error={errors.inrPerUSD}>
              <input className={`input ${errors.inrPerUSD ? "invalid" : ""}`} style={{ width: 110 }} type="number" min="1"
                value={draft.inrPerUSD} onChange={(e) => set({ inrPerUSD: e.target.value })} />
            </Field>
            <Field label="Penalty multiplier (× avg CCC price)" info={GLOSSARY.penaltyMultiplier} error={errors.penalty} hint="CCTS rules: 2× average CCC price">
              <input className={`input ${errors.penalty ? "invalid" : ""}`} style={{ width: 110 }} type="number" step="0.5" min="1"
                value={draft.penalty} onChange={(e) => set({ penalty: e.target.value })} />
            </Field>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <span className="card-title">Sector benchmark<InfoTip text={GLOSSARY.sectorBenchmark} /></span>
              <div className="card-desc">Intensity range across notified cement entities, shown on the CCTS tab.</div>
            </div>
          </div>
          <div className="card-body setup-fields">
            <div style={{ display: "flex", gap: 16 }}>
              <Field label="Minimum (tCO2e/t)" error={errors.sectorMin}>
                <input className={`input ${errors.sectorMin ? "invalid" : ""}`} style={{ width: 110 }} type="number" step="0.01"
                  value={draft.sectorMin} onChange={(e) => set({ sectorMin: e.target.value })} />
              </Field>
              <Field label="Maximum (tCO2e/t)" error={errors.sectorMax}>
                <input className={`input ${errors.sectorMax ? "invalid" : ""}`} style={{ width: 110 }} type="number" step="0.01"
                  value={draft.sectorMax} onChange={(e) => set({ sectorMax: e.target.value })} />
              </Field>
            </div>

            <div className="impact-preview">
              <div className="field-label" style={{ marginBottom: 6 }}>Impact preview &middot; default year<InfoTip text={GLOSSARY.impactPreview} /></div>
              {draftHeadline ? (
                <table className="impact-table">
                  <tbody>
                    <tr><td /><td>Saved</td><td>With changes</td></tr>
                    <tr>
                      <td>Year</td><td>{currentHeadline?.year}</td>
                      <td><strong>{draftHeadline.year}</strong></td>
                    </tr>
                    <tr>
                      <td>Credits to buy</td><td>{fmt(currentHeadline?.totalDeficitKt ?? 0)} kt</td>
                      <td><strong>{fmt(draftHeadline.totalDeficitKt)} kt</strong></td>
                    </tr>
                    <tr>
                      <td>Credits earned</td><td>{fmt(currentHeadline?.surplusKt ?? 0)} kt</td>
                      <td><strong>{fmt(draftHeadline.surplusKt)} kt</strong></td>
                    </tr>
                    <tr>
                      <td>Credit cost</td><td>₹{fmt(currentHeadline?.creditCostCr ?? 0)} Cr</td>
                      <td><strong>₹{fmt(draftHeadline.creditCostCr)} Cr</strong></td>
                    </tr>
                    <tr>
                      <td>Penalty risk</td><td>₹{fmt(currentHeadline?.penaltyCostCr ?? 0)} Cr</td>
                      <td><strong>₹{fmt(draftHeadline.penaltyCostCr)} Cr</strong></td>
                    </tr>
                  </tbody>
                </table>
              ) : (
                <div className="field-hint">Fix the highlighted fields to see the impact.</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="setup-actions">
        <span className="field-hint">
          {isDirty ? (isValid ? "You have unsaved changes." : "Fix the highlighted fields before saving.") : settings.updatedAt
            ? `All changes saved · last saved ${new Date(settings.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`
            : "Using BEE-notified defaults."}
        </span>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-ghost" onClick={handleReset} disabled={!isCustomised && !isDirty}>Reset to defaults</button>
          <button className="btn btn-secondary" onClick={handleDiscard} disabled={!isDirty}>Discard</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={!isDirty || !isValid}>Save changes</button>
        </div>
      </div>
    </>
  );
}

function snapshot(draft) {
  const { rows, headlineKey, ...rest } = draft;
  return JSON.stringify({
    ...rest,
    rows: rows.map(({ _key, ...r }) => r),
    headlineIndex: rows.findIndex((r) => r._key === headlineKey),
  });
}
