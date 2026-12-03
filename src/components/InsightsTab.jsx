import { useMemo, useState } from "react";
import { buildInsights, buildNarrative } from "../lib/insights";
import Sparkle from "./Sparkle";
import InfoTip from "./InfoTip";
import { GLOSSARY } from "../lib/glossary";

const fmt = (n) => new Intl.NumberFormat("en-IN").format(n);
const SEVERITY_CLASS = { High: "critical", Medium: "medium", Watch: "none", Opportunity: "low" };

export default function InsightsTab({ totals, intensities, compliance, headline, riskSummary, settings }) {
  const [filter, setFilter] = useState("All");
  const [copied, setCopied] = useState(false);

  const insights = useMemo(
    () => buildInsights({ totals, intensities, compliance, headline, riskSummary }),
    [totals, intensities, compliance, headline, riskSummary],
  );
  const narrative = useMemo(
    () => buildNarrative({ totals, headline, riskSummary, insights, settings }),
    [totals, headline, riskSummary, insights, settings],
  );
  const shown = filter === "All" ? insights : insights.filter((i) => i.category === filter);
  const actNow = insights.filter((i) => i.severity === "High" || i.severity === "Medium");
  const later = insights.filter((i) => i.severity === "Watch" || i.severity === "Opportunity");

  const copyNarrative = async () => {
    await navigator.clipboard.writeText(narrative.join("\n\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      <div className="page-bar">
        <span className="ai-chip"><Sparkle size={12} /> Auto-generated</span><InfoTip text={GLOSSARY.aiGenerated} />
        <span className="page-bar-text">What the portfolio data says for {headline.year}, from FY 2025-26 operating data and hazard projections to 2040</span>
      </div>

      <div className="findings insights-headline">
        <div className="finding-block transition">
          <h3>Transition risk: CCTS compliance<InfoTip text={GLOSSARY.liability} /></h3>
          <div className="metric">₹{fmt(headline.creditCostCr)} Cr<small> estimated liability in {headline.year}</small></div>
          <p>{fmt(headline.totalDeficitKt)} kt CO2e of credits to buy: {headline.plantsShort} of {headline.plants.length} plants miss their own {headline.reductionPct}% cut. Penalty if not covered: ₹{fmt(headline.penaltyCostCr)} Cr.</p>
        </div>
        <div className="finding-block physical">
          <h3>Physical risk: assets at high-risk plants by 2040<InfoTip text={GLOSSARY.exposure} /></h3>
          <div className="metric">₹{fmt(riskSummary.assetsAtRiskCr)} Cr<small> of ₹{fmt(totals.totalAssetValue)} Cr gross block</small></div>
          <p>{riskSummary.plantsAtRisk} of {riskSummary.plants.length} plants rated high or critical by 2040, up from {riskSummary.plantsAtRiskNow} today. Heat, water, flood and cyclone combined.</p>
        </div>
      </div>

      <div className="insights-layout">
        <div className="card card-ai">
          <div className="card-header">
            <div>
              <span className="card-title ai-card-title"><Sparkle size={15} /> Key insights<InfoTip text={GLOSSARY.keyInsights} /></span>
              <div className="card-desc">Ranked by severity. Each one names the plants and figures behind it.</div>
            </div>
            <div className="segmented" role="tablist" aria-label="Filter insights">
              {["All", "Transition", "Physical"].map((f) => (
                <button key={f} role="tab" aria-selected={filter === f}
                  className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>{f}</button>
              ))}
            </div>
          </div>
          <div className="card-body">
            <ol className="insight-list" key={`${headline.year}-${filter}`}>
              {shown.map((i, idx) => (
                <li key={i.id} className="insight-item" style={{ "--i": idx }}>
                  <div className="insight-meta">
                    <span className={`risk-badge ${SEVERITY_CLASS[i.severity]}`}>{i.severity}</span>
                    <span className="insight-category">{i.category}</span>
                  </div>
                  <h4 className="insight-title">{i.title}</h4>
                  <p className="insight-detail">{i.detail}</p>
                  <p className="insight-action"><strong>Next step:</strong> {i.action}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="insights-side">
          <div className="card card-ai">
            <div className="card-header">
              <div>
                <span className="card-title ai-card-title"><Sparkle size={15} /> Board narrative<InfoTip text={GLOSSARY.narrative} /></span>
                <div className="card-desc">Draft summary for the board pack. Updates with the target year and Setup.</div>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={copyNarrative}>{copied ? "Copied" : "Copy"}</button>
            </div>
            <div className="card-body narrative" key={headline.year}>
              {narrative.map((para, idx) => <p key={idx} style={{ "--i": idx }}>{para}</p>)}
              <div className="ai-footnote"><Sparkle size={12} /> Auto-generated draft. Review before sharing.</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><span className="card-title">Recommended next steps<InfoTip text={GLOSSARY.nextSteps} /></span></div>
            <div className="card-body next-steps">
              <strong>Act this year ({headline.year})</strong>
              <ul>{actNow.map((i) => <li key={i.id}>{i.action}</li>)}</ul>
              <strong>Monitor and scale</strong>
              <ul>{later.map((i) => <li key={i.id}>{i.action}</li>)}</ul>
            </div>
          </div>
        </div>
      </div>

      <div className="source-label">
        Generated from Nimbus Cement Ltd portfolio data. Every figure traces back to the plant, CCTS and hazard data on the other tabs.
        &middot; <strong>Carbon price:</strong> ₹{fmt(settings.estimatedCCCPriceINR)}/tCO2e <span className="assumption-tag">&#9888; estimate</span>
      </div>
    </>
  );
}
