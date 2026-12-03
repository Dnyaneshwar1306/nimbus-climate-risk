import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from "recharts";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { plants } from "./data/plants";
import SetupTab from "./components/SetupTab";
import InsightsTab from "./components/InsightsTab";
import Sparkle from "./components/Sparkle";
import InfoTip from "./components/InfoTip";
import AskOren from "./components/AskOren";
import Sidebar from "./components/Sidebar";
import { GLOSSARY } from "./lib/glossary";
import { loadSettings, saveSettings, clearSettings, defaultSettings, getHeadline } from "./lib/settings";
import {
  getPortfolioTotals, getPlantIntensities, getCCTSCompliance,
  getPhysicalRiskSummary,
} from "./lib/calculations";

const fmt = (n) => new Intl.NumberFormat("en-IN").format(n);
const fmtCr = (n) => `₹${fmt(n)} Cr`;
const riskColor = (level) => {
  const map = { Critical: "#df3434", High: "#c2410c", Medium: "#a16207", Low: "#047857", None: "#94a3b8" };
  return map[level] || "#94a3b8";
};
const meterColor = (score) => {
  if (score >= 4) return "#df3434";
  if (score >= 3) return "#c2410c";
  if (score >= 2) return "#a16207";
  return "#047857";
};

// Leaflet caches its size; redraw tiles when the drawer changes the map's width.
function MapResizer() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

function PlantMap({ scored }) {
  return (
    <div className="map-container">
      <MapContainer center={[21.5, 79.5]} zoom={5} style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={false} zoomControl={true}>
        <MapResizer />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {scored.map((p) => (
          <CircleMarker key={p.id} center={[p.lat, p.lon]}
            radius={Math.max(8, p.assetValue / 300)}
            pathOptions={{ color: riskColor(p.riskLevel), fillColor: riskColor(p.riskLevel), fillOpacity: 0.7, weight: 2 }}>
            <Popup>
              <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12 }}>
                <strong>{p.id}: {p.town}</strong><br />
                {p.type} &middot; {p.state}<br />
                2040 risk: <strong style={{ color: riskColor(p.riskLevel) }}>{p.riskLevel}</strong> ({p.riskScore}/5)<br />
                Today: {p.riskLevelNow} ({p.riskScoreNow}/5)<br />
                Gross block: {fmtCr(p.assetValue)}
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}

function KPI({ label, value, unit, sub, active, info }) {
  return (
    <div className={`kpi-card ${active ? "active" : ""}`}>
      <div className="kpi-label">{label}{info && <InfoTip text={info} />}</div>
      <div className="kpi-value">{value}<small>{unit}</small></div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}

function RiskMeter({ label, score, max = 5 }) {
  const pct = (score / max) * 100;
  return (
    <div className="risk-meter">
      <span className="risk-meter-label">{label}</span>
      <div className="risk-meter-bar">
        <div className="risk-meter-fill" style={{ width: `${pct}%`, background: meterColor(score) }} />
      </div>
      <span className="risk-meter-score" style={{ color: meterColor(score) }}>{score}</span>
    </div>
  );
}

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "ccts", label: "CCTS Compliance" },
  { id: "physical", label: "Physical Risk" },
  { id: "insights", label: "Insights" },
];
const FOOTER_TABS = [{ id: "setup", label: "Setup" }];
const PAGE_TITLES = { overview: "Overview", ccts: "CCTS Compliance", physical: "Physical Risk", insights: "Insights", setup: "Setup" };
const NAV_KEY = "nimbus.nav.expanded";

export default function App() {
  const [activeTab, setActiveTab] = useState("overview");
  const [settings, setSettings] = useState(loadSettings);
  const [selectedYear, setSelectedYear] = useState(null);
  const [askOpen, setAskOpen] = useState(false);
  const [navExpanded, setNavExpanded] = useState(() => localStorage.getItem(NAV_KEY) === "1");
  const toggleNav = () => setNavExpanded((v) => { localStorage.setItem(NAV_KEY, v ? "0" : "1"); return !v; });
  const askTriggerRef = useRef(null);
  const closeAsk = useCallback(() => {
    setAskOpen(false);
    // Return focus to the header button once it is back on screen.
    requestAnimationFrame(() => askTriggerRef.current?.focus({ preventScroll: true }));
  }, []);
  const totals = useMemo(() => getPortfolioTotals(), []);
  const intensities = useMemo(() => getPlantIntensities(), []);
  const compliance = useMemo(() => getCCTSCompliance(settings), [settings]);
  const activeYear = compliance.some((c) => c.year === selectedYear) ? selectedYear : settings.headlineYear;
  const headline = getHeadline(compliance, { headlineYear: activeYear });
  const showYearFilter = ["overview", "ccts", "insights"].includes(activeTab);
  const riskSummary = useMemo(() => getPhysicalRiskSummary(), []);
  const isCustomised = settings.updatedAt !== null;

  const handleSave = (next) => {
    const saved = { ...next, updatedAt: new Date().toISOString() };
    saveSettings(saved);
    setSettings(saved);
    setSelectedYear(null);
  };
  const handleReset = () => {
    clearSettings();
    setSettings(defaultSettings);
    setSelectedYear(null);
    return defaultSettings;
  };

  return (
    <div className={`app ${askOpen ? "drawer-open" : ""} ${navExpanded ? "nav-expanded" : ""}`}>
      <div className="app-main">
      <header className="header">
        <div className="header-brand">
          <span className="client-logo" aria-hidden="true">NC</span>
          <span className="client-name">Nimbus Cement Ltd</span>
          <span className="header-divider" />
          <span className="module-name">Climate Risk</span>
          <span className="crumb-sep" aria-hidden="true">/</span>
          <h1 className="page-title">{PAGE_TITLES[activeTab]}</h1>
          {isCustomised && <span className="badge badge-accent" title="Targets or pricing changed in Setup">Custom targets</span>}
        </div>
        <div className="header-meta">
          {showYearFilter && (
            <label className="year-filter">
              <span className="year-filter-label">Target year<InfoTip text={GLOSSARY.targetYear} /></span>
              <select value={headline?.year ?? ""} onChange={(e) => setSelectedYear(e.target.value)}>
                {compliance.map((c) => (
                  <option key={c.year} value={c.year}>{c.year} ({c.reductionPct}% cut)</option>
                ))}
              </select>
            </label>
          )}
          {!askOpen && (
            <button type="button" ref={askTriggerRef} className="ask-trigger" onClick={() => setAskOpen(true)}
              aria-expanded={false} aria-controls="ask-oren-drawer" aria-label="Ask Oren">
              <Sparkle size={13} white />
              <span className="ask-label">Ask Oren</span>
            </button>
          )}
          <div className="user-chip" title="Meera Iyer, Head of Sustainability">
            <span className="user-avatar">MI</span>
            <span className="user-text"><strong>Meera Iyer</strong><span>Head of Sustainability</span></span>
          </div>
        </div>
      </header>

      <div className="app-body">
        <Sidebar items={TABS} footerItems={FOOTER_TABS} active={activeTab} onSelect={setActiveTab}
          expanded={navExpanded} onToggle={toggleNav} />
        <div className="app-content">
          <main className="content">
            {activeTab === "overview" && <OverviewTab totals={totals} riskSummary={riskSummary} headline={headline} compliance={compliance} settings={settings} onOpen={setActiveTab} onSelectYear={setSelectedYear} />}
            {activeTab === "ccts" && <CCTSTab intensities={intensities} compliance={compliance} headline={headline} settings={settings} onOpenSetup={() => setActiveTab("setup")} />}
            {activeTab === "physical" && <PhysicalTab riskSummary={riskSummary} />}
            {activeTab === "insights" && <InsightsTab totals={totals} intensities={intensities} compliance={compliance} headline={headline} riskSummary={riskSummary} settings={settings} />}
            {activeTab === "setup" && <SetupTab settings={settings} isCustomised={isCustomised} onSave={handleSave} onReset={handleReset} />}
          </main>
          <footer className="app-footer">
            Operating data FY 2025-26 &middot; Hazards to 2040 on a high-emissions pathway<InfoTip text={GLOSSARY.scenario} /> &middot;
            Sources: Open-Meteo (ERA5, CMIP6 HighResMIP), WRI Aqueduct 4.0, IMD, BEE GEI Target Rules, ICAP &middot;
            Values marked <span style={{ color: "var(--warning)" }}>&#9888;</span> are estimates
          </footer>
        </div>
      </div>
      </div>

      <AskOren open={askOpen} onClose={closeAsk}
        ctx={{ totals, intensities, compliance, headline, riskSummary, settings }} />
    </div>
  );
}

/* Tab 1: Portfolio Overview */
/* Small trend line. Takes any number of points; the active one is marked and
   labelled, and each point can be clicked. Dots are HTML so they stay round
   while the line stretches to the card width. */
function Trend({ points, activeIndex, onSelect, tone }) {
  const max = Math.max(...points.map((p) => p.value), 1);
  const n = points.length;
  const x = (i) => (n === 1 ? 50 : 4 + (i / (n - 1)) * 92);
  const y = (v) => 90 - (v / max) * 56;
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ");
  const area = `${x(0)},100 ${line} ${x(n - 1)},100`;
  const active = points[activeIndex];
  return (
    <div className={`trend-chart ${tone}`}>
      <div className="trend-plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {n > 1 && <polygon points={area} className="trend-area" />}
          {n > 1 && <polyline points={line} className="trend-line" vectorEffect="non-scaling-stroke" />}
        </svg>
        {points.map((p, i) => (
          <button type="button" key={p.label} className={`trend-dot ${i === activeIndex ? "active" : ""}`}
            style={{ left: `${x(i)}%`, top: `${y(p.value)}%` }} onClick={onSelect ? () => onSelect(i) : undefined}
            disabled={!onSelect} title={`${p.label}: ${p.display}`} aria-label={`${p.label}: ${p.display}`} />
        ))}
        {active && (
          <span className="trend-tag" style={{ left: `${Math.min(80, Math.max(20, x(activeIndex)))}%`, top: `${y(active.value)}%` }}>{active.display}</span>
        )}
      </div>
      <div className="trend-axis">
        <span>{points[0].label}</span>
        {n > 1 && <span>{points[n - 1].label}</span>}
      </div>
    </div>
  );
}

function OverviewTab({ totals, riskSummary, headline, compliance, settings, onOpen, onSelectYear }) {
  const perPointCr = Math.round((totals.totalScope1 * 1000 * 0.01 * settings.estimatedCCCPriceINR) / 1e7);
  const pctOf = (x) => `${Math.round(x * 100)}%`;
  const short = (y) => y.replace(/^FY\s*/, "FY ");
  const cctsById = Object.fromEntries(headline.plants.map((p) => [p.id, p]));
  const rows = [...riskSummary.plants].sort((a, b) => b.riskScore - a.riskScore);
  const costPoints = compliance.map((c) => ({ label: short(c.year), value: c.creditCostCr, display: `₹${fmt(c.creditCostCr)} Cr` }));
  const activeYearIndex = Math.max(0, compliance.findIndex((c) => c.year === headline.year));
  const physPoints = [
    { label: "Today", value: riskSummary.assetsAtRiskNowCr, display: `₹${fmt(riskSummary.assetsAtRiskNowCr)} Cr` },
    { label: "2040", value: riskSummary.assetsAtRiskCr, display: `₹${fmt(riskSummary.assetsAtRiskCr)} Cr` },
  ];

  return (
    <>
      <div className="ov-risk-grid">
        <section className="risk-card transition">
          <header className="risk-card-head">
            <span className="risk-chip">Transition risk</span>
            <span className="risk-card-sub">CCTS carbon credits<InfoTip text={GLOSSARY.liability} /></span>
            <button type="button" className="link-btn" onClick={() => onOpen("ccts")}>Details &#8594;</button>
          </header>
          <div className="risk-card-body">
            <div className="risk-main">
              <div className="risk-figure">₹{fmt(headline.creditCostCr)} Cr<span className="risk-caption">credit cost, {headline.year}</span></div>
              <ul className="risk-facts">
                <li><strong>{fmt(headline.totalDeficitKt)} kt</strong> CO2e to buy, {headline.plantsShort} of {headline.plants.length} plants short</li>
                <li><strong>₹{fmt(headline.penaltyCostCr)} Cr</strong> penalty if not covered</li>
                <li>Each further 1% cut adds <strong>₹{fmt(perPointCr)} Cr</strong> a year</li>
              </ul>
            </div>
            <Trend tone="transition" points={costPoints} activeIndex={activeYearIndex}
              onSelect={(i) => onSelectYear(compliance[i].year)} />
          </div>
        </section>

        <section className="risk-card physical">
          <header className="risk-card-head">
            <span className="risk-chip">Physical risk</span>
            <span className="risk-card-sub">Assets at high-risk plants<InfoTip text={GLOSSARY.exposure} /></span>
            <button type="button" className="link-btn" onClick={() => onOpen("physical")}>Details &#8594;</button>
          </header>
          <div className="risk-card-body">
            <div className="risk-main">
              <div className="risk-figure">₹{fmt(riskSummary.assetsAtRiskCr)} Cr<span className="risk-caption">by 2040, {pctOf(riskSummary.assetShare)} of gross block</span></div>
              <ul className="risk-facts">
                <li><strong>{riskSummary.plantsAtRisk} of {riskSummary.plants.length}</strong> plants high or critical (today {riskSummary.plantsAtRiskNow})</li>
                <li><strong>{pctOf(riskSummary.outputShare)}</strong> of output at those plants</li>
                <li>Average score <strong>{riskSummary.avgScoreNow.toFixed(1)} &#8594; {riskSummary.avgScore.toFixed(1)}</strong> out of 5</li>
              </ul>
            </div>
            <Trend tone="physical" points={physPoints} activeIndex={1} />
          </div>
        </section>
      </div>
      <p className="ov-note">
        <span className="assumption-tag">&#9888; est.</span>
        Credit price ₹{fmt(settings.estimatedCCCPriceINR)}/tCO2e is an assumption; no CCC has traded yet. Physical figures are the gross block of plants scoring 3 or more out of 5, not an expected loss. 2040 heat follows a high-emissions pathway.
      </p>

      <div className="stat-strip">
        <div className="stat"><span className="stat-label">Cement output<InfoTip text={GLOSSARY.output} /></span><span className="stat-value">{totals.totalOutput.toFixed(1)}<small> Mt/yr</small></span></div>
        <div className="stat"><span className="stat-label">Scope 1 emissions<InfoTip text={GLOSSARY.scope1} /></span><span className="stat-value">{fmt(totals.totalScope1)}<small> ktCO2e</small></span></div>
        <div className="stat"><span className="stat-label">Emission intensity<InfoTip text={GLOSSARY.intensity} /></span><span className="stat-value">{totals.companyIntensity.toFixed(3)}<small> tCO2e/t</small></span></div>
        <div className="stat"><span className="stat-label">Gross block<InfoTip text={GLOSSARY.assetValue} /></span><span className="stat-value">₹{fmt(totals.totalAssetValue)}<small> Cr</small></span></div>
      </div>

      <div className="ov-plants">
        <div className="card ov-map-card">
          <div className="card-header"><span className="card-title">Plant locations<InfoTip text={GLOSSARY.map} /></span><span className="card-meta">Colour: 2040 risk &middot; size: gross block</span></div>
          <PlantMap scored={riskSummary.plants} />
        </div>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Plants<InfoTip text={GLOSSARY.plantSummary} /></span>
            <span className="card-meta">Highest 2040 risk first</span>
          </div>
          <div className="card-body">
            <table className="data-table compact">
              <thead>
                <tr>
                  <th>Plant</th>
                  <th>Type<InfoTip text={GLOSSARY.plantType} /></th>
                  <th className="right">CCTS, {headline.year}<InfoTip text={GLOSSARY.perPlant} /></th>
                  <th>Risk today &#8594; 2040<InfoTip text={GLOSSARY.riskLevel} /></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const c = cctsById[p.id];
                  return (
                    <tr key={p.id}>
                      <td><strong>{p.id}</strong> {p.town}<div className="cell-sub">{p.state} &middot; ₹{fmt(p.assetValue)} Cr</div></td>
                      <td><span className={`type-badge ${p.type === "Integrated" ? "integrated" : "grinding"}`}>{p.type === "Integrated" ? "Integrated" : "Grinding"}</span></td>
                      <td className="right">
                        {c.status === "short"
                          ? <span className="compliance-gap deficit">{c.shortKt < 10 ? c.shortKt.toFixed(1) : fmt(Math.round(c.shortKt))} kt to buy</span>
                          : <span className="compliance-gap surplus">{c.surplusKt < 10 ? c.surplusKt.toFixed(1) : fmt(Math.round(c.surplusKt))} kt earned</span>}
                      </td>
                      <td className="nowrap">
                        <span className={`risk-badge ${p.riskLevelNow.toLowerCase()}`}>{p.riskScoreNow.toFixed(1)}</span>
                        <span className="risk-arrow">&#8594;</span>
                        <span className={`risk-badge ${p.riskLevel.toLowerCase()}`}>{p.riskLevel} {p.riskScore.toFixed(1)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

/* Tab 2: CCTS Compliance */
const fmtKt = (n) => (n > 0 && n < 10 ? n.toFixed(1) : fmt(Math.round(n)));

function CCTSTab({ intensities, compliance, headline, settings, onOpenSetup }) {
  const rows = [...headline.plants].sort((a, b) => b.shortKt - a.shortKt || b.surplusKt - a.surplusKt);
  const chartData = headline.plants.map((p) => ({ name: p.id, town: p.town, actual: p.actual, target: p.target, status: p.status }));
  const notifiedDates = [...new Set(compliance.map((c) => c.notified).filter(Boolean))];
  const assumed = headline.plants.length - headline.baselinesNotified;

  return (
    <>

      {assumed > 0 && (
        <div className="notice">
          <span className="assumption-tag">&#9888; Assumption</span>
          <span>
            {assumed === headline.plants.length
              ? `No plant has a notified ${settings.baselineYear} baseline entered yet, so each one assumes its FY 2025-26 intensity and misses by exactly the ${headline.reductionPct}% cut.`
              : `${assumed} of ${headline.plants.length} plants have no notified ${settings.baselineYear} baseline yet, so ${assumed === 1 ? "it assumes its" : "they assume their"} FY 2025-26 intensity and miss${assumed === 1 ? "es" : ""} by exactly the ${headline.reductionPct}% cut.`} This is the cautious case.
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenSetup}>Enter baselines</button>
        </div>
      )}

      <div className="kpi-row">
        <KPI label="Credits to Buy" info={GLOSSARY.deficit} value={fmt(headline.totalDeficitKt)} unit=" ktCO2e"
          sub={`${headline.plantsShort} of ${headline.plants.length} plants short in ${headline.year}`} active />
        <KPI label="Cost of Credits" info={GLOSSARY.creditCost} value={fmt(headline.creditCostCr)} unit=" Cr"
          sub={<><span className="assumption-tag">&#9888; est.</span> <span className="nowrap">at ₹{fmt(settings.estimatedCCCPriceINR)}/tCO2e</span></>} />
        <KPI label="Credits Earned" info={GLOSSARY.surplus} value={fmt(headline.surplusKt)} unit=" ktCO2e"
          sub={headline.plantsBeat > 0 ? `${headline.plantsBeat} plant${headline.plantsBeat > 1 ? "s" : ""} beat target · worth about ₹${fmt(headline.surplusValueCr)} Cr` : "No plant beats its target"} />
        <KPI label="Penalty if Not Covered" info={GLOSSARY.penalty} value={fmt(headline.penaltyCostCr)} unit=" Cr"
          sub={`${settings.penaltyMultiplier}x the credit price`} />
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Plant Intensity vs Own Target<InfoTip text={GLOSSARY.intensityChart} /></span>
            <span className="chart-legend"><i className="lg-target" />Target <i className="lg-short" />Short <i className="lg-beat" />Beat</span>
          </div>
          <div className="card-body">
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 8, left: 0, bottom: 5 }} barGap={2}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7eff0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} label={{ value: "tCO2e/t product", angle: -90, position: "insideLeft", style: { fontSize: 10, fill: "#94a3b8" } }} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }}
                    labelFormatter={(id) => `${id} ${chartData.find((d) => d.name === id)?.town ?? ""}`}
                    formatter={(v, name) => [v.toFixed(3) + " tCO2e/t", name]} />
                  <Bar dataKey="target" name={`${headline.year} target`} fill="#c8e1e3" radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="actual" name="FY 2025-26 actual" radius={[4, 4, 0, 0]} maxBarSize={22}>
                    {chartData.map((d) => <Cell key={d.name} fill={d.status === "short" ? "#df3434" : "#0f766e"} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="source-label">
              Own Scope 1 over own product. Clinker shipped out counts as product at the plant that made it.
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><span className="card-title">Compliance by Year<InfoTip text={GLOSSARY.gapTable} /></span></div>
          <div className="card-body">
            <table className="data-table">
              <thead>
                <tr><th>Year</th><th className="right">Cut<InfoTip text={GLOSSARY.reduction} /></th><th className="right">To buy (kt)<InfoTip text={GLOSSARY.deficit} /></th><th className="right">Earned (kt)<InfoTip text={GLOSSARY.surplus} /></th><th className="right">Credit cost<InfoTip text={GLOSSARY.creditCost} /></th><th className="right">Penalty<InfoTip text={GLOSSARY.penalty} /></th></tr>
              </thead>
              <tbody>
                {compliance.map((c) => (
                  <tr key={c.year} className={c.year === headline.year ? "row-active" : ""}>
                    <td><strong>{c.year}</strong></td>
                    <td className="right">{c.reductionPct}%</td>
                    <td className="right"><span className="compliance-gap deficit">{fmt(c.totalDeficitKt)}</span></td>
                    <td className="right"><span className={`compliance-gap ${c.surplusKt > 0 ? "surplus" : ""}`}>{fmt(c.surplusKt)}</span></td>
                    <td className="right nowrap">{fmtCr(c.creditCostCr)}</td>
                    <td className="right nowrap">{fmtCr(c.penaltyCostCr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="explainer">
              <strong>How to read this:</strong> Every obligated plant must cut its own intensity by the notified % from its own {settings.baselineYear} baseline. A plant that misses buys credits for its shortfall. A plant that beats its target is issued credits it can sell or bank. The two are never netted: one plant&apos;s surplus does not reduce another&apos;s shortfall unless the credits are actually transferred.<br /><br />
              <strong>Assumptions:</strong> Credit price ~₹{fmt(settings.estimatedCCCPriceINR)}/tCO2e (~${(settings.estimatedCCCPriceINR / settings.inrPerUSD).toFixed(0)}) from industry estimates; no CCC has traded yet. FY 2025-26 operations are held flat for later years. Penalty is {settings.penaltyMultiplier}x the average credit price. All editable in Setup.
            </div>
            <div className="source-label">Sources: BEE GEI Target Rules 2025{notifiedDates.length > 0 && <>, notified {notifiedDates.join(", ")}</>} &middot; ICAP &middot; S&amp;P Global</div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <span className="card-title">Plant-by-Plant Position, {headline.year}<InfoTip text={GLOSSARY.perPlant} /></span>
          <span className="card-meta">Worst first</span>
        </div>
        <div className="card-body">
          <table className="data-table">
            <thead>
              <tr>
                <th>Plant</th><th>Type<InfoTip text={GLOSSARY.plantType} /></th>
                <th className="right">Product (Mt)<InfoTip text={GLOSSARY.product} /></th>
                <th className="right">Baseline<InfoTip text={GLOSSARY.baseline} /></th>
                <th className="right">Target<InfoTip text={GLOSSARY.target} /></th>
                <th className="right">Actual</th>
                <th className="right">Position (ktCO2e)</th>
                <th className="right">Credit cost</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.id}</strong> {p.town}</td>
                  <td><span className={`type-badge ${p.type === "Integrated" ? "integrated" : "grinding"}`}>{p.type === "Integrated" ? "Integrated" : "Grinding"}</span></td>
                  <td className="right">{p.productMt.toFixed(2)}</td>
                  <td className="right nowrap">{p.baseline.toFixed(3)} {p.baselineNotified ? <span className="tag-notified">notified</span> : <span className="tag-assumed">assumed</span>}</td>
                  <td className="right">{p.target.toFixed(3)}</td>
                  <td className="right" style={{ fontWeight: 700, color: p.status === "short" ? "#df3434" : "#047857" }}>{p.actual.toFixed(3)}</td>
                  <td className="right">
                    {p.status === "short"
                      ? <span className="compliance-gap deficit">{fmtKt(p.shortKt)} to buy</span>
                      : <span className="compliance-gap surplus">{fmtKt(p.surplusKt)} earned</span>}
                  </td>
                  <td className="right nowrap">{p.status === "short" ? fmtCr(Math.round(p.costCr * 10) / 10) : "-"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={6}><strong>Totals</strong> <span className="muted">(not netted)</span></td>
                <td className="right"><span className="compliance-gap deficit">{fmt(headline.totalDeficitKt)} to buy</span>{headline.surplusKt > 0 && <><br /><span className="compliance-gap surplus">{fmt(headline.surplusKt)} earned</span></>}</td>
                <td className="right nowrap"><strong>{fmtCr(headline.creditCostCr)}</strong></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Plant Efficiency, Clinker-Adjusted<InfoTip text={GLOSSARY.efficiencyView} /></span>
          <span className="card-meta">For comparing plants, not for compliance</span>
        </div>
        <div className="card-body">
          <table className="data-table">
            <thead>
              <tr><th>Plant</th><th>Type<InfoTip text={GLOSSARY.plantType} /></th><th className="right">Cement (Mt)</th><th className="right">Scope 1 (ktCO2e)<InfoTip text={GLOSSARY.scope1} /></th><th className="right">Direct<InfoTip text={GLOSSARY.directIntensity} /></th><th className="right">Adjusted<InfoTip text={GLOSSARY.adjustedIntensity} /></th><th>Notes</th></tr>
            </thead>
            <tbody>
              {intensities.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.id}</strong> {p.town}</td>
                  <td><span className={`type-badge ${p.type === "Integrated" ? "integrated" : "grinding"}`}>{p.type === "Integrated" ? "Integrated" : "Grinding"}</span></td>
                  <td className="right">{p.output.toFixed(2)}</td>
                  <td className="right">{fmt(p.scope1CO2)}</td>
                  <td className="right">{p.naiveIntensity.toFixed(3)}</td>
                  <td className="right" style={{ fontWeight: 700 }}>{p.adjustedIntensity.toFixed(3)}</td>
                  <td style={{ fontSize: 11, color: "var(--text-tertiary)", maxWidth: 220 }}>{p.notes || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/* Tab 3: Physical Risk */
function PhysicalTab({ riskSummary }) {
  const { plants: scored } = riskSummary;
  return (
    <>

      <div className="kpi-row">
        <KPI label="Assets at High-Risk Plants" info={GLOSSARY.exposure} value={fmt(riskSummary.assetsAtRiskCr)} unit=" Cr"
          sub={`2040 · ${Math.round(riskSummary.assetShare * 100)}% of gross block · today ₹${fmt(riskSummary.assetsAtRiskNowCr)} Cr`} />
        <KPI label="High or Critical Plants" info={GLOSSARY.criticalPlants} value={riskSummary.plantsAtRisk} unit={` of ${riskSummary.plants.length}`}
          sub={`2040 · today ${riskSummary.plantsAtRiskNow}`} />
        <KPI label="Average Risk Score" info={GLOSSARY.avgScore} value={riskSummary.avgScore.toFixed(1)} unit=" / 5" sub={`2040 · today ${riskSummary.avgScoreNow.toFixed(1)}`} />
        <KPI label="Coastal Plants" info={GLOSSARY.coastal} value={plants.filter(p => p.coastal).length} unit="" sub="Cyclone + storm surge" />
      </div>

      <p className="hazard-legend">
        <span>Hazard scores (0 to 5)<InfoTip text={GLOSSARY.hazards} /></span>
        <span>Heat days<InfoTip text={GLOSSARY.heatDays} /></span>
        <span>Water stress<InfoTip text={GLOSSARY.waterStress} /></span>
        <span>Risk today vs 2040<InfoTip text={GLOSSARY.plantExposure} /></span>
      </p>
      <div className="plant-cards">
        {[...scored].sort((a, b) => b.riskScore - a.riskScore).map((p) => (
          <div className="plant-card" key={p.id}>
            <div className="plant-card-header">
              <div>
                <div className="plant-card-name">{p.id}: {p.town}</div>
                <div className="plant-card-location" title={`${p.state} · ${p.type} · ${fmtCr(p.assetValue)}`}>{p.state} &middot; {p.type} &middot; {fmtCr(p.assetValue)}</div>
              </div>
              <span className={`risk-badge ${p.riskLevel.toLowerCase()}`}>{p.riskLevel} &middot; {p.riskScore}/5</span>
            </div>
            <RiskMeter label="Heat" score={p.heatScore} />
            <RiskMeter label="Water" score={p.waterScore} />
            <RiskMeter label="Flood" score={p.floodScore} />
            <RiskMeter label="Cyclone" score={p.cycloneScore} />
            <div style={{ marginTop: 12, padding: "10px 12px", background: "var(--surface-soft)", borderRadius: "var(--radius-sm)", fontSize: 11.5 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span className="detail-label">Heat days (&gt;42°C)</span>
                <span><strong>{p.details.heatStress.currentDaysAbove42}</strong> &#8594; <strong>{p.details.heatStress.futureDaysAbove42}</strong>/yr <span style={{ color: "#df3434", fontSize: 10.5 }}>({p.details.heatStress.change})</span></span>
              </div>
              {p.details.heatStress.modelRange && (
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span className="detail-label">2040 model range</span>
                  <span>{p.details.heatStress.modelRange[0]} to {p.details.heatStress.modelRange[1]} days</span>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span className="detail-label">Water stress (2040)</span>
                <span style={{ fontWeight: 600 }}>{p.details.waterStress.future2040}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="detail-label">Risk today &#8594; 2040</span>
                <span style={{ fontWeight: 600 }}>{p.riskLevelNow} {p.riskScoreNow} &#8594; <span style={{ color: riskColor(p.riskLevel) }}>{p.riskLevel} {p.riskScore}</span></span>
              </div>
            </div>
            <div className="source-label" style={{ fontSize: 10 }}>
              {p.details.heatStress.source} &middot; {p.details.waterStress.source}
              {p.details.cycloneRisk.score > 0 && ` · ${p.details.cycloneRisk.source}`}
            </div>
          </div>
        ))}
      </div>
      <div className="source-label" style={{ marginTop: 12 }}>Today vs 2040 &middot; Heat: Open-Meteo, ERA5 observed and CMIP6 HighResMIP models (high-emissions pathway) &middot; Water: WRI Aqueduct &middot; Flood and cyclone: IMD records and regional studies</div>
    </>
  );
}
