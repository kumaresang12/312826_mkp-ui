// Self-contained React port of Catalog_Page_With_Tenants_Enabled.html.
// Mock data inline; replace CARDS / nav trees with API data when ready.
import { useState } from 'react';

const CSS = `
.cat *{box-sizing:border-box;margin:0;padding:0;}
.cat{--fill-accent:#0d9488;--text-accent:#0d9488;--text-primary:#1a2b2b;--text-secondary:#5a6a6a;--text-muted:#93a1a1;
--surface-1:#f7f9f9;--surface-2:#fff;--surface-0:#f4f6f6;--border:rgba(20,40,40,.1);--border-strong:rgba(20,40,40,.2);
--border-accent:rgba(13,148,136,.4);--text-success:#0d9488;--text-warning:#c77d0a;
--bg-accent:rgba(13,148,136,.1);--bg-success:rgba(13,148,136,.1);
font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:var(--text-primary);
display:grid;grid-template-columns:230px 1fr;min-height:100vh;background:var(--surface-2);border:0.5px solid var(--border);max-width:1280px;margin:0 auto;}
@media(prefers-color-scheme:dark){.cat{--text-primary:#e8e8e8;--text-secondary:#9aa;--text-muted:#667;
--surface-1:#161616;--surface-2:#1e1e1e;--surface-0:#0d0d0d;--border:rgba(255,255,255,.1);--border-strong:rgba(255,255,255,.2);
--border-accent:rgba(45,212,191,.4);--text-accent:#2dd4bf;--text-success:#2dd4bf;--text-warning:#f6ad55;
--bg-accent:rgba(45,212,191,.12);--bg-success:rgba(45,212,191,.12);}}
.cat .side{border-right:0.5px solid var(--border);background:var(--surface-2);overflow-y:auto;max-height:100vh;}
.cat .nav-top{padding:12px 10px;border-bottom:0.5px solid var(--border);}
.cat .nav-link{display:flex;align-items:center;gap:10px;padding:8px 11px;font-size:13px;color:var(--text-secondary);border-radius:7px;cursor:pointer;}
.cat .nav-link.active{background:var(--bg-accent);color:var(--text-accent);}.cat .nav-link i{font-size:16px;}
.cat .cat-heading{display:flex;align-items:center;justify-content:space-between;font-size:9px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted);padding:12px 12px 5px;}
.cat .section{padding:2px 10px 8px;}
.cat .th{border-radius:7px;padding:7px 9px;display:flex;align-items:center;gap:8px;margin-bottom:3px;}
.cat .th .dot{width:9px;height:9px;border-radius:2px;flex-shrink:0;}
.cat .th .nm{font-size:10px;font-weight:500;letter-spacing:.05em;text-transform:uppercase;flex:1;}
.cat .th .cnt{font-size:9px;padding:1px 6px;border-radius:8px;font-weight:500;}
.cat .new{font-size:8px;padding:1px 5px;border-radius:6px;background:var(--bg-success);color:var(--text-success);font-weight:500;}
.cat .ti-item{display:flex;align-items:center;gap:8px;padding:6px 9px;font-size:12px;color:var(--text-secondary);cursor:pointer;border-radius:7px;}
.cat .ti-item:hover{background:var(--surface-1);color:var(--text-primary);}.cat .ti-item.sel{background:var(--bg-accent);color:var(--text-accent);}
.cat .ti-item i{font-size:14px;}.cat .ti-item .lvl{margin-left:auto;font-size:8px;padding:1px 5px;border-radius:6px;background:var(--surface-1);color:var(--text-muted);}
.cat .ti-item.sel .lvl{background:var(--bg-accent);color:var(--text-accent);}
.cat .main{background:var(--surface-1);overflow-y:auto;max-height:100vh;}
.cat .hero{text-align:center;padding:30px 24px 22px;}
.cat .eyebrow{font-size:10px;font-weight:500;letter-spacing:.1em;text-transform:uppercase;color:var(--text-accent);margin-bottom:10px;}
.cat .hero h1{font-size:26px;font-weight:500;line-height:1.3;}.cat .hero .g{color:var(--text-accent);}
.cat .hsearch{display:flex;align-items:center;gap:10px;background:var(--surface-2);border:0.5px solid var(--border-accent);border-radius:10px;padding:11px 16px;max-width:560px;margin:18px auto 0;font-size:13px;color:var(--text-muted);}.cat .hsearch i{font-size:16px;}
.cat .fed{display:flex;align-items:center;gap:11px;margin:0 24px 18px;padding:11px 16px;background:var(--bg-accent);border:0.5px solid var(--border-accent);border-radius:10px;}
.cat .fed i{font-size:17px;color:var(--text-accent);}.cat .fed .tx{font-size:12px;color:var(--text-secondary);flex:1;line-height:1.5;}.cat .fed b{color:var(--text-primary);}
.cat .manage{font-size:11px;padding:5px 12px;border:0.5px solid var(--border-accent);border-radius:8px;color:var(--text-accent);cursor:pointer;white-space:nowrap;}
.cat .sec-head{padding:0 24px;margin-bottom:12px;font-size:16px;font-weight:500;}
.cat .src{display:flex;gap:7px;padding:0 24px 16px;flex-wrap:wrap;align-items:center;}
.cat .src .lbl{font-size:11px;color:var(--text-muted);}
.cat .chip{display:flex;align-items:center;gap:6px;font-size:12px;padding:5px 13px;border:0.5px solid var(--border);border-radius:16px;color:var(--text-secondary);cursor:pointer;background:var(--surface-2);}
.cat .chip.on{background:var(--bg-accent);border-color:var(--border-accent);color:var(--text-accent);}.cat .chip .d{width:8px;height:8px;border-radius:2px;}
.cat .types{display:flex;gap:2px;padding:0 24px 16px;}
.cat .tt{font-size:13px;padding:6px 13px;color:var(--text-secondary);cursor:pointer;border-radius:7px;}.cat .tt.active{color:var(--text-accent);font-weight:500;background:var(--bg-accent);}
.cat .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;padding:0 24px 28px;}
.cat .card{background:var(--surface-2);border:0.5px solid var(--border);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:9px;}
.cat .card-top{display:flex;align-items:center;justify-content:space-between;}
.cat .dom{font-size:9px;padding:2px 8px;border-radius:6px;background:var(--surface-1);color:var(--text-secondary);font-weight:500;}
.cat .flag{font-size:9px;display:flex;align-items:center;gap:3px;}.cat .flag.warn{color:var(--text-warning);}.cat .flag.acc{color:var(--text-accent);}
.cat .card-name{font-size:15px;font-weight:500;}.cat .card-desc{font-size:12px;color:var(--text-secondary);line-height:1.5;flex:1;}
.cat .meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
.cat .tbadge{display:flex;align-items:center;gap:3px;font-size:10px;padding:2px 8px;border-radius:6px;background:var(--surface-1);color:var(--text-secondary);}.cat .tbadge i{font-size:11px;}
.cat .sbadge{display:flex;align-items:center;gap:4px;font-size:9px;padding:2px 8px;border-radius:6px;font-weight:500;}.cat .sbadge .d{width:7px;height:7px;border-radius:2px;}
.cat .mp{display:flex;align-items:center;gap:3px;font-size:10px;color:var(--text-secondary);}.cat .mp i{font-size:12px;}
.cat .trust{display:flex;gap:12px;}.cat .trust .t{font-size:10px;color:var(--text-success);display:flex;align-items:center;gap:3px;}.cat .trust i{font-size:12px;}
.cat .acts{display:flex;gap:8px;margin-top:2px;}
.cat .run{flex:1;display:flex;align-items:center;justify-content:center;gap:4px;font-size:12px;padding:7px;background:var(--fill-accent);color:#fff;border-radius:8px;cursor:pointer;border:none;}
.cat .det{font-size:12px;padding:7px 14px;border:0.5px solid var(--border-strong);border-radius:8px;color:var(--text-secondary);cursor:pointer;background:var(--surface-2);}
`;

const SRC = {
  ppl: { label: 'PPL (org)', color: 'var(--text-accent)' }, sap: { label: 'SAP', color: '#1672be' },
  oracle: { label: 'Oracle', color: '#c74523' }, pega: { label: 'Pega', color: '#0077a3' },
};
const TYPE_ICON = { Agent: 'ti-robot', MCP: 'ti-plug', Skill: 'ti-wand', Workflow: 'ti-git-branch' };

// SAP catalog nav L1–L6
const SAP_TREE = [
  { name: 'Finance & Risk', level: 1 }, { name: 'Billing', level: 2 }, { name: 'Invoicing', level: 3 },
  { name: 'AP automation', level: 4 }, { name: 'Duplicate detection', level: 5, sel: true }, { name: 'Rules engine', level: 6 },
  { name: 'Supply Chain', level: 2 },
];
const CARDS = [
  { name: 'Talent Matcher', desc: 'Matches project requirements with internal talent', type: 'Agent', icon: 'ti-users', domain: 'HR', src: 'ppl', ver: '1.2', rating: '4.0', flag: null },
  { name: 'Delivery Tracker', desc: 'Monitors delivery progress and generates reports', type: 'Agent', icon: 'ti-truck', domain: 'Sales', src: 'ppl', ver: '1.2', rating: '4.0', flag: 'used' },
  { name: 'Invoice Fraud Detector', desc: 'Flags anomalous invoice patterns in real time', type: 'Agent', icon: 'ti-file-invoice', domain: 'Finance', src: 'sap', ver: '2.3', rating: '4.8', flag: 'new' },
  { name: 'PO Matching Agent', desc: 'Auto-matches purchase orders to invoices', type: 'Agent', icon: 'ti-arrows-exchange', domain: 'Supply chain', src: 'sap', ver: '1.9', rating: '4.6', flag: 'new' },
  { name: 'Tax Classifier', desc: 'Classifies transactions to tax codes', type: 'Skill', icon: 'ti-receipt', domain: 'Data', src: 'oracle', ver: '1.4', rating: '4.5', flag: 'new' },
  { name: 'Case Triage Assistant', desc: 'Routes and prioritises support cases', type: 'Agent', icon: 'ti-headset', domain: 'Customer service', src: 'pega', ver: '1.2', rating: '4.2', flag: 'new' },
];

export default function CatalogPage() {
  const [source, setSource] = useState('all');
  const [type, setType] = useState('all');
  const cards = CARDS.filter((c) => (source === 'all' || c.src === source) && (type === 'all' || c.type === type));

  return (
    <div className="cat">
      <style>{CSS}</style>
      <aside className="side">
        <div className="nav-top">
          <div className="nav-link active"><i className="ti ti-layout-grid" />Marketplace</div>
          <div className="nav-link"><i className="ti ti-robot" />My Agents</div>
          <div className="nav-link"><i className="ti ti-shield-check" />Register and Activate</div>
        </div>
        <div className="cat-heading">Browse by categories</div>
        <div className="section"><div className="th" style={{ background: 'var(--surface-1)' }}><span className="nm" style={{ color: 'var(--text-primary)' }}>PPL Functions</span><i className="ti ti-chevron-down" /></div>
          <div className="ti-item"><i className="ti ti-building-factory" />Engineering</div>
          <div className="ti-item"><i className="ti ti-coin" />Finance</div>
        </div>
        <div className="cat-heading" style={{ borderTop: '0.5px solid var(--border)', marginTop: 4 }}><span>Federated tenants</span><span className="new">3 connected</span></div>
        <div className="section">
          <div className="th" style={{ background: 'rgba(22,114,190,.08)' }}><span className="dot" style={{ background: '#1672be' }} /><span className="nm" style={{ color: '#1672be' }}>SAP Catalog</span><span className="new">new</span><span className="cnt" style={{ background: 'rgba(22,114,190,.14)', color: '#1672be' }}>148</span><i className="ti ti-chevron-down" /></div>
          {SAP_TREE.map((t, i) => (
            <div key={i} className={`ti-item ${t.sel ? 'sel' : ''}`} style={{ paddingLeft: 9 + (t.level - 1) * 15 }}>
              <i className={`ti ${t.level >= 5 ? 'ti-circle-dot' : 'ti-folder'}`} />{t.name}<span className="lvl">L{t.level}</span>
            </div>
          ))}
        </div>
        <div className="section"><div className="th" style={{ background: 'rgba(199,69,35,.08)' }}><span className="dot" style={{ background: '#c74523' }} /><span className="nm" style={{ color: '#c74523' }}>Oracle Catalog</span><span className="new">new</span><span className="cnt" style={{ background: 'rgba(199,69,35,.14)', color: '#c74523' }}>112</span><i className="ti ti-chevron-right" /></div></div>
        <div className="section"><div className="th" style={{ background: 'rgba(0,119,163,.08)' }}><span className="dot" style={{ background: '#0077a3' }} /><span className="nm" style={{ color: '#0077a3' }}>Pega Catalog</span><span className="new">new</span><span className="cnt" style={{ background: 'rgba(0,119,163,.14)', color: '#0077a3' }}>74</span><i className="ti ti-chevron-right" /></div></div>
      </aside>

      <main className="main">
        <div className="hero">
          <div className="eyebrow">AI Agent Marketplace</div>
          <h1>Discover enterprise-ready <span className="g">Agents</span>, Workflows and MCPs</h1>
          <div className="hsearch"><i className="ti ti-search" />Search across all catalogs…</div>
        </div>
        <div className="fed"><i className="ti ti-building-community" /><div className="tx"><b>Tiered marketplace is on.</b> 334 assets from 3 tenant catalogs were added automatically.</div><div className="manage">Manage tenants</div></div>
        <div className="sec-head">Featured AI Agents &amp; Tools</div>
        <div className="src">
          <span className="lbl">Source</span>
          <div className={`chip ${source === 'all' ? 'on' : ''}`} onClick={() => setSource('all')}><i className="ti ti-stack-2" style={{ fontSize: 11 }} />All</div>
          {Object.entries(SRC).map(([k, s]) => (
            <div key={k} className={`chip ${source === k ? 'on' : ''}`} onClick={() => setSource(k)}><span className="d" style={{ background: s.color }} />{s.label}</div>
          ))}
        </div>
        <div className="types">
          {['all', 'Agent', 'MCP', 'Skill', 'Workflow'].map((t) => (
            <span key={t} className={`tt ${type === t ? 'active' : ''}`} onClick={() => setType(t)}>{t === 'all' ? 'All' : t}</span>
          ))}
        </div>
        <div className="grid">
          {cards.map((c, i) => {
            const s = SRC[c.src];
            return (
              <div key={i} className="card">
                <div className="card-top"><span className="dom">{c.domain}</span>
                  {c.flag === 'used' && <span className="flag warn"><i className="ti ti-star" />Used in your team</span>}
                  {c.flag === 'new' && <span className="flag acc"><i className="ti ti-sparkles" />New via {s.label}</span>}
                </div>
                <div className="card-name">{c.name}</div>
                <div className="card-desc">{c.desc}</div>
                <div className="meta">
                  <span className="tbadge"><i className={`ti ${TYPE_ICON[c.type]}`} />{c.type}</span>
                  <span className="sbadge" style={{ background: 'color-mix(in srgb,' + s.color + ' 14%, transparent)', color: s.color }}><span className="d" style={{ background: s.color }} />{s.label}</span>
                  <span className="mp">v{c.ver}</span>
                  <span className="mp"><i className="ti ti-star" style={{ color: '#E9A823' }} />{c.rating}</span>
                </div>
                <div className="trust"><span className="t"><i className="ti ti-lock" />Secured</span><span className="t"><i className="ti ti-circle-check" />Verified</span></div>
                <div className="acts"><button className="run">Run Agent <i className="ti ti-chevron-right" /></button><button className="det">Details</button></div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
