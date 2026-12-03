// Left navigation rail. Collapsed it shows icons only, with the label as a
// tooltip; expanded it shows labels. The main pages sit at the top and
// configuration sits at the bottom, as in the Oren platform.

const ICONS = {
  overview: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
  ccts: <><path d="M12 3v18M5 7h14" /><path d="M5 7l-3 6a3 3 0 0 0 6 0L5 7zM19 7l-3 6a3 3 0 0 0 6 0l-3-6z" /><path d="M8 21h8" /></>,
  physical: <><path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z" /><path d="M12 9v7" /></>,
  insights: <><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" /></>,
  setup: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
};

function Icon({ name }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>
  );
}

export default function Sidebar({ items, footerItems, active, onSelect, expanded, onToggle }) {
  const renderItem = (t) => (
    <li key={t.id}>
      <button type="button" className={`side-item ${active === t.id ? "active" : ""}`} onClick={() => onSelect(t.id)}
        aria-current={active === t.id ? "page" : undefined} aria-label={expanded ? undefined : t.label}>
        <Icon name={t.id} />
        <span className="side-label">{t.label}</span>
        {!expanded && <span className="side-tip" role="tooltip">{t.label}</span>}
      </button>
    </li>
  );

  return (
    <nav className={`sidebar ${expanded ? "expanded" : ""}`} aria-label="Climate Risk">
      <button type="button" className="side-toggle" onClick={onToggle}
        aria-label={expanded ? "Collapse navigation" : "Expand navigation"} aria-expanded={expanded}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
          {expanded ? <path d="M15 6l-6 6 6 6M20 4v16" /> : <path d="M4 6h16M4 12h10M4 18h16" />}
        </svg>
      </button>
      <ul className="side-group">{items.map(renderItem)}</ul>
      <ul className="side-group side-bottom">{footerItems.map(renderItem)}</ul>
    </nav>
  );
}
