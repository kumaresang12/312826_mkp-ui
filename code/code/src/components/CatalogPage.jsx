// ── Catalog page (end-user) with federated tenants enabled ──
// Binds to: CatalogApi.navTree(), CatalogApi.featured(source), AssetApi.search().
import { useState } from 'react';
import { CatalogApi, InvokeApi } from '../api';
import { useAsync } from '../hooks';
import './CatalogPage.css';

const TYPE_ICON = {
  agent: 'ti-robot', mcp: 'ti-plug', skill: 'ti-wand', workflow: 'ti-git-branch',
};

export function CatalogPage() {
  const [source, setSource] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const nav = useAsync(() => CatalogApi.navTree(), []);
  const cards = useAsync(() => CatalogApi.featured(source === 'all' ? undefined : source), [source]);

  const visible = (cards.data ?? []).filter(
    (c) => typeFilter === 'all' || c.type === typeFilter,
  );

  // Derive the source filter chips from nav sections (org + federated tenants).
  const sources = [{ key: 'all', label: 'All', color: 'var(--text-accent)' },
    ...(nav.data ?? []).map((s) => ({ key: s.label.toLowerCase(), label: s.label, color: 'var(--text-accent)' }))];

  return (
    <div className="rai cat-wrap">
      <aside className="cat-side">
        <div className="cat-nav-top">
          <div className="nav-link active"><i className="ti ti-layout-grid" /> Marketplace</div>
          <div className="nav-link"><i className="ti ti-robot" /> My Agents</div>
          <div className="nav-link"><i className="ti ti-shield-check" /> Register and Activate</div>
        </div>
        <div className="cat-heading">Browse by categories</div>
        {nav.loading && <div className="loading">Loading catalog…</div>}
        {nav.data?.map((section) => (
          <NavSection key={section.label} label={section.label} tree={section.tree} />
        ))}
      </aside>

      <main className="cat-main">
        <section className="cat-hero">
          <div className="eyebrow">AI Agent Marketplace</div>
          <h1>Discover enterprise-ready <span className="g">Agents</span>, Workflows and MCPs</h1>
          <div className="cat-search"><i className="ti ti-search" /><span>Search across all catalogs…</span></div>
        </section>

        {/* Source filter (org + federated tenants) */}
        <div className="cat-src">
          <span className="lbl">Source</span>
          {sources.map((s) => (
            <button key={s.key}
              className={`chip ${source === s.key ? 'on' : ''}`}
              onClick={() => setSource(s.key)}>
              {s.label}
            </button>
          ))}
        </div>

        {/* Type tabs */}
        <div className="cat-types">
          {['all', 'agent', 'mcp', 'skill', 'workflow'].map((t) => (
            <span key={t}
              className={`tt ${typeFilter === t ? 'active' : ''}`}
              onClick={() => setTypeFilter(t)}>
              {t === 'all' ? 'All' : t[0].toUpperCase() + t.slice(1)}
            </span>
          ))}
        </div>

        {cards.loading && <div className="loading">Loading assets…</div>}
        <div className="cat-grid">
          {visible.map((c) => <Card key={c.urn} card={c} />)}
        </div>
      </main>
    </div>
  );
}

function Card({ card }) {
  const run = () => InvokeApi.run(card.urn, {}).catch(console.error);
  return (
    <div className="card">
      <div className="card-top">
        <span className="dom-tag">{card.domain}</span>
        {card.flag === 'used' && <span className="flag warn"><i className="ti ti-star" /> Used in your team</span>}
        {card.flag === 'new' && <span className="flag acc"><i className="ti ti-sparkles" /> New via {card.sourceLabel}</span>}
      </div>
      <div className="card-name">{card.name}</div>
      <div className="card-desc">{card.description}</div>
      <div className="card-meta">
        <span className="type-badge"><i className={`ti ${TYPE_ICON[card.type]}`} /> {card.type}</span>
        <span className="src-badge" style={{ background: card.sourceColor + '22', color: card.sourceColor }}>
          <span className="sdot" style={{ background: card.sourceColor }} /> {card.sourceLabel}
        </span>
        <span className="meta">v{card.version}</span>
        {card.rating != null && <span className="meta"><i className="ti ti-star" style={{ color: '#E9A823' }} /> {card.rating}</span>}
      </div>
      <div className="card-actions">
        <button className="btn primary" onClick={run}>Run <i className="ti ti-chevron-right" /></button>
        <button className="btn">Details</button>
      </div>
    </div>
  );
}

function NavSection({ label, tree }) {
  return (
    <div className="cat-section">
      <div className="tenant-heading">{label}</div>
      {tree.map((n) => (
        <div key={n.name} className="tree-item"><i className="ti ti-folder" /> {n.name}</div>
      ))}
    </div>
  );
}
