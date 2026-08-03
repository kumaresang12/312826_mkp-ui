// Self-contained React port of Manage_Assets.html — mock data inline, no backend.
// Swap the ASSETS/FEED arrays + handlers for your API when ready.
import { useState } from 'react';

const CSS = `
.mgr *{box-sizing:border-box;margin:0;padding:0;}
.mgr{--fill-accent:#0d9488;--text-accent:#0d9488;--text-primary:#1a2b2b;--text-secondary:#5a6a6a;--text-muted:#93a1a1;
--surface-1:#f7f9f9;--surface-2:#fff;--border:rgba(20,40,40,.1);--border-strong:rgba(20,40,40,.2);
--border-accent:rgba(13,148,136,.4);--border-success:rgba(13,148,136,.35);--border-warning:rgba(199,125,10,.35);
--text-success:#0d9488;--text-warning:#c77d0a;--text-danger:#c0392b;--font-mono:'SF Mono',monospace;
--bg-accent:rgba(13,148,136,.1);--bg-success:rgba(13,148,136,.1);--bg-warning:rgba(199,125,10,.1);--bg-danger:rgba(192,57,43,.1);
font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:var(--text-primary);
width:100%;min-height:calc(100vh - 54px);background:var(--surface-2);}
[data-ppl-theme="light"] .mgr{--fill-accent:#0d9488;--text-accent:#0d9488;--text-primary:#1a2b2b;--text-secondary:#5a6a6a;--text-muted:#93a1a1;
--surface-1:hsl(200,23%,96%);--surface-2:#ffffff;--border:rgba(20,40,40,.1);--border-strong:rgba(20,40,40,.2);
--border-accent:rgba(13,148,136,.4);--border-success:rgba(13,148,136,.35);--border-warning:rgba(199,125,10,.35);
--text-success:#0d9488;--text-warning:#c77d0a;--text-danger:#c0392b;
--bg-accent:rgba(13,148,136,.1);--bg-success:rgba(13,148,136,.1);--bg-warning:rgba(199,125,10,.1);--bg-danger:rgba(192,57,43,.1);
background:var(--surface-2);color:var(--text-primary);}
@media(prefers-color-scheme:dark){.mgr{--text-primary:#e8f1f1;--text-secondary:#9ab4b4;--text-muted:#667;
--surface-1:#0d1e20;--surface-2:#101e20;--border:rgba(255,255,255,.08);--border-strong:rgba(255,255,255,.15);
--border-accent:rgba(45,212,191,.4);--text-accent:#2dd4bf;--text-success:#2dd4bf;--text-warning:#f6ad55;--text-danger:#fc8181;
--bg-accent:rgba(45,212,191,.12);--bg-success:rgba(45,212,191,.12);--bg-warning:rgba(246,173,85,.12);--bg-danger:rgba(252,129,129,.12);}}
[data-ppl-theme="dark"] .mgr{--text-primary:#e8f1f1;--text-secondary:#9ab4b4;--text-muted:#667;
--surface-1:#0d1e20;--surface-2:#101e20;--border:rgba(255,255,255,.08);--border-strong:rgba(255,255,255,.15);
--border-accent:rgba(45,212,191,.4);--text-accent:#2dd4bf;--text-success:#2dd4bf;--text-warning:#f6ad55;--text-danger:#fc8181;
--bg-accent:rgba(45,212,191,.12);--bg-success:rgba(45,212,191,.12);--bg-warning:rgba(246,173,85,.12);--bg-danger:rgba(252,129,129,.12);}
.mgr .bc{padding:12px 20px;border-bottom:0.5px solid var(--border);font-size:11px;color:var(--text-secondary);display:flex;align-items:center;gap:6px;}
.mgr .bc a{color:var(--text-accent);cursor:pointer;display:flex;align-items:center;gap:4px;}.mgr .bc .cur{color:var(--text-primary);}
.mgr .head{padding:14px 20px;border-bottom:0.5px solid var(--border);display:flex;align-items:center;gap:12px;}
.mgr .hlogo{width:34px;height:34px;border-radius:8px;background:rgba(22,114,190,.15);color:#1672be;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;}
.mgr .hname{font-size:14px;font-weight:500;}.mgr .hsub{font-size:11px;color:var(--text-secondary);margin-top:1px;}
.mgr .live{margin-left:auto;display:flex;align-items:center;gap:6px;font-size:10px;color:var(--text-success);border:0.5px solid var(--border-success);border-radius:14px;padding:4px 10px;}
.mgr .live .dot{width:6px;height:6px;border-radius:50%;background:var(--text-success);}
.mgr .pend{margin:14px 20px 0;padding:10px 14px;background:var(--bg-warning);border:0.5px solid var(--border-warning);border-radius:9px;display:flex;align-items:center;gap:10px;font-size:11px;color:var(--text-secondary);}
.mgr .pend i{font-size:16px;color:var(--text-warning);}.mgr .pend b{color:var(--text-primary);}
.mgr .pbtn{font-size:10px;padding:5px 11px;border:0.5px solid var(--border-warning);border-radius:7px;color:var(--text-warning);cursor:pointer;background:var(--surface-2);margin-left:auto;}.mgr .pbtn:hover{background:var(--bg-warning);}
.mgr .tb{padding:14px 20px 10px;display:flex;gap:10px;}
.mgr .search{flex:1;display:flex;align-items:center;gap:8px;background:var(--surface-1);border:0.5px solid var(--border);border-radius:8px;padding:8px 12px;}
.mgr .search i{font-size:14px;color:var(--text-muted);}.mgr .search input{border:none;background:transparent;outline:none;font-size:12px;color:var(--text-primary);width:100%;font-family:inherit;}
.mgr select{font-size:11px;padding:7px 11px;border:0.5px solid var(--border);border-radius:8px;color:var(--text-secondary);background:var(--surface-2);font-family:inherit;}
.mgr .stabs{display:flex;gap:2px;padding:0 20px;border-bottom:0.5px solid var(--border);flex-wrap:wrap;}
.mgr .stab{font-size:11px;padding:8px 13px;cursor:pointer;color:var(--text-secondary);border-bottom:2px solid transparent;display:flex;align-items:center;gap:6px;}
.mgr .stab.active{color:var(--text-accent);border-bottom-color:var(--fill-accent);}
.mgr .stab .cnt{font-size:9px;padding:1px 6px;border-radius:8px;background:var(--surface-1);color:var(--text-muted);}
.mgr .stab.active .cnt{background:var(--bg-accent);color:var(--text-accent);}
.mgr .bulk{display:flex;align-items:center;gap:10px;padding:9px 20px;background:var(--bg-accent);border-bottom:0.5px solid var(--border-accent);font-size:11px;color:var(--text-accent);font-weight:500;}
.mgr .bulk .acts{display:flex;gap:6px;margin-left:auto;}
.mgr .ba{font-size:10px;padding:5px 11px;border-radius:7px;cursor:pointer;border:0.5px solid var(--border-accent);background:var(--surface-2);color:var(--text-accent);}
.mgr .ba.primary{background:var(--fill-accent);color:#fff;border-color:var(--fill-accent);}
.mgr .split{display:grid;grid-template-columns:1fr 240px;}
.mgr .left{border-right:0.5px solid var(--border);}
.mgr .thead{display:grid;grid-template-columns:30px 1fr 82px 92px 108px 64px;gap:9px;padding:8px 20px;font-size:9px;font-weight:500;letter-spacing:.05em;text-transform:uppercase;color:var(--text-muted);border-bottom:0.5px solid var(--border);background:var(--surface-1);}
.mgr .row{display:grid;grid-template-columns:30px 1fr 82px 92px 108px 64px;gap:9px;padding:10px 20px;align-items:center;border-bottom:0.5px solid var(--border);font-size:11px;transition:background .5s;}
.mgr .row.flash{background:var(--bg-accent);}.mgr .row.removed{opacity:.55;}
.mgr .cbx{width:15px;height:15px;border-radius:4px;border:0.5px solid var(--border-strong);cursor:pointer;display:flex;align-items:center;justify-content:center;background:var(--surface-2);}
.mgr .cbx.on{background:var(--fill-accent);border-color:var(--fill-accent);}.mgr .cbx.on i{font-size:10px;color:#fff;}
.mgr .a-name{font-weight:500;color:var(--text-primary);}.mgr .a-name .strike{text-decoration:line-through;}
.mgr .a-cat{font-size:9px;color:var(--text-muted);margin-top:2px;display:flex;align-items:center;gap:3px;}.mgr .a-cat i{font-size:10px;}
.mgr .tp{display:flex;align-items:center;gap:4px;font-size:10px;color:var(--text-secondary);}.mgr .tp i{font-size:12px;}
.mgr .ver{font-family:var(--font-mono);font-size:10px;color:var(--text-secondary);display:flex;align-items:center;gap:3px;}
.mgr .ver .old{text-decoration:line-through;color:var(--text-muted);}.mgr .ver .bump{color:var(--text-accent);font-weight:500;}.mgr .ver i{font-size:9px;}
.mgr .stat{font-size:9px;padding:2px 8px;border-radius:8px;font-weight:500;display:inline-flex;align-items:center;gap:4px;}
.mgr .stat.active{background:var(--bg-success);color:var(--text-success);}.mgr .stat.updated{background:var(--bg-accent);color:var(--text-accent);}
.mgr .stat.pending{background:var(--bg-warning);color:var(--text-warning);}.mgr .stat.deprecated{background:var(--surface-1);color:var(--text-muted);border:0.5px solid var(--border);}
.mgr .stat.removed{background:var(--bg-danger);color:var(--text-danger);}
.mgr .act{display:flex;justify-content:flex-end;}
.mgr .iconbtn{width:26px;height:26px;border-radius:6px;border:0.5px solid var(--border-success);background:var(--surface-2);cursor:pointer;display:flex;align-items:center;justify-content:center;color:var(--text-success);}.mgr .iconbtn i{font-size:13px;}
.mgr .tog{position:relative;width:30px;height:17px;cursor:pointer;display:inline-block;}
.mgr .tog input{opacity:0;position:absolute;inset:0;margin:0;cursor:pointer;}
.mgr .tk{position:absolute;inset:0;border-radius:17px;background:var(--border-strong);transition:.15s;}.mgr .tk.on{background:var(--fill-accent);}
.mgr .th{position:absolute;width:11px;height:11px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.15s;}.mgr .th.on{transform:translateX(13px);}
.mgr .feed-h{padding:11px 14px;font-size:11px;font-weight:500;border-bottom:0.5px solid var(--border);display:flex;align-items:center;gap:6px;}.mgr .feed-h i{font-size:14px;color:var(--text-muted);}
.mgr .fitem{padding:9px 14px;border-bottom:0.5px solid var(--border);}
.mgr .fitem .fa{font-size:10px;font-weight:500;text-transform:capitalize;}
.mgr .fitem .fn{font-size:10px;color:var(--text-secondary);margin-top:2px;line-height:1.4;}
.mgr .fitem .ft{font-size:9px;color:var(--text-muted);margin-top:2px;}
`;

const TABS = [
  { k: 'all', l: 'All' }, { k: 'active', l: 'Active' }, { k: 'pending', l: 'Pending review' },
  { k: 'deprecated', l: 'Deprecated' }, { k: 'removed', l: 'Removed' },
];

const SEED = [
  { id: 1, name: 'Invoice Fraud Detector', desc: 'Flags anomalous invoice patterns', type: 'Agent', icon: 'ti-robot', cat: 'Finance & Risk › Billing › Invoicing › AP automation › Duplicate detection', ver: '2.3', status: 'active', on: true, prev: null },
  { id: 2, name: 'PO Matching Agent', desc: 'Matches POs to invoices', type: 'Agent', icon: 'ti-robot', cat: 'Finance & Risk › Billing › Invoicing › AP automation', ver: '1.9', status: 'active', on: true, prev: null },
  { id: 3, name: 'ERP Connector', desc: 'MCP server for S/4HANA', type: 'MCP', icon: 'ti-plug', cat: 'IT › Integration › API gateway', ver: '3.1', status: 'active', on: true, prev: null },
  { id: 4, name: 'GL Reconciliation Skill', desc: 'Reconciles ledger entries', type: 'Skill', icon: 'ti-wand', cat: 'Finance & Risk › Accounting › General ledger', ver: '1.4', status: 'active', on: true, prev: null },
  { id: 5, name: 'Vendor Risk Scorer', desc: 'Scores supplier risk', type: 'Agent', icon: 'ti-robot', cat: 'Supply chain › Procurement › Sourcing › Supplier onboarding', ver: '1.0', status: 'pending', on: false, prev: null },
  { id: 6, name: 'Cash Flow Forecaster', desc: 'Projects cash position', type: 'Agent', icon: 'ti-robot', cat: 'Finance & Risk › Treasury › Cash management › Liquidity', ver: '1.0', status: 'pending', on: false, prev: null },
  { id: 7, name: 'Legacy Expense Auditor', desc: 'Superseded by v2', type: 'Agent', icon: 'ti-robot', cat: 'Finance & Risk › Expenses › Reimbursements', ver: '1.0', status: 'deprecated', on: true, prev: null },
];

export default function ManageAssets({ tenantName = 'SAP', onBack } = {}) {
  const [assets, setAssets] = useState(SEED);
  const [feed, setFeed] = useState([
    { id: 1, act: 'Deprecated', name: 'Legacy Expense Auditor · by source', ic: 'dep', icon: 'ti-alert-triangle' },
  ]);
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [flash, setFlash] = useState(null);
  const [sel, setSel] = useState(new Set());

  const inTab = (a) => tab === 'all' ? true : tab === 'active' ? (a.status === 'active' || a.status === 'updated') : a.status === tab;
  const visible = assets.filter((a) => inTab(a) && (!q || a.name.toLowerCase().includes(q.toLowerCase())));
  const pending = assets.filter((a) => a.status === 'pending').length;

  const toggleSel = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const setOn = (id, on) => setAssets((xs) => xs.map((a) => a.id === id ? { ...a, on } : a));
  const approve = (id) => {
    setAssets((xs) => xs.map((a) => a.id === id ? { ...a, status: 'active', on: true } : a));
    const a = assets.find((x) => x.id === id);
    setFeed((f) => [{ id: Date.now(), act: 'Approved', name: `${a.name} · now live`, ic: 'new', icon: 'ti-check' }, ...f]);
  };
  const bulk = (action) => {
    setAssets((xs) => xs.map((a) => {
      if (!sel.has(a.id)) return a;
      if (action === 'approve') return { ...a, status: 'active', on: true };
      return { ...a, on: action === 'enable' };
    }));
    setSel(new Set());
  };
  const simUp = () => {
    const a = assets.find((x) => x.status === 'active'); if (!a) return;
    const nv = (parseFloat(a.ver) + 0.1).toFixed(1);
    setAssets((xs) => xs.map((x) => x.id === a.id ? { ...x, prev: x.ver, ver: nv, status: 'updated' } : x));
    setFeed((f) => [{ id: Date.now(), act: 'Version updated', name: `${a.name} · v${a.ver} → v${nv}`, ic: 'up', icon: 'ti-arrow-up-circle' }, ...f]);
    setFlash(a.id);
    setTimeout(() => setAssets((xs) => xs.map((x) => x.id === a.id ? { ...x, status: 'active', prev: null } : x)), 3500);
  };
  const simDel = () => {
    const a = assets.find((x) => x.status === 'active'); if (!a) return;
    setAssets((xs) => xs.map((x) => x.id === a.id ? { ...x, status: 'removed', on: false } : x));
    setFeed((f) => [{ id: Date.now(), act: 'Deleted at source', name: `${a.name} · tombstoned, hidden`, ic: 'del', icon: 'ti-trash' }, ...f]);
    setFlash(a.id);
  };

  return (
    <div className="mgr">
      <style>{CSS}</style>
      <div className="bc"><a onClick={onBack}><i className="ti ti-arrow-left" /> {onBack ? 'Back to tenant' : 'Tiered marketplace'}</a><i className="ti ti-chevron-right" /><span>{tenantName}</span><i className="ti ti-chevron-right" /><span className="cur">Manage assets</span></div>
      <div className="head">
        <div className="hlogo">SA</div>
        <div style={{ flex: 1 }}><div className="hname">{tenantName} · Manage assets</div><div className="hsub">Changes at the source propagate here automatically</div></div>
        <div className="live"><span className="dot" />Live · MCP connected</div>
      </div>
      {pending > 0 && (
        <div className="pend"><i className="ti ti-clock-hour-4" /><span><b>{pending}  new assets are pending review.</b>This tenant is set to "Review first" — assets stay hidden until approved.</span><span className="pbtn" onClick={() => setTab('pending')}>Review all</span></div>
      )}
      <div className="tb">
        <div className="search"><i className="ti ti-search" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search assets…" /></div>
        <select><option>All categories</option><option>Finance & Risk</option><option>Supply chain</option><option>IT</option></select>
      </div>
      <div className="stabs">
        {TABS.map((t) => {
          const n = assets.filter((a) => t.k === 'all' ? true : t.k === 'active' ? (a.status === 'active' || a.status === 'updated') : a.status === t.k).length;
          return <div key={t.k} className={`stab ${tab === t.k ? 'active' : ''}`} onClick={() => { setTab(t.k); setSel(new Set()); }}>{t.l}<span className="cnt">{n}</span></div>;
        })}
      </div>
      {sel.size > 0 && (
        <div className="bulk"><span>{sel.size} selected</span><div className="acts">
          <span className="ba primary" onClick={() => bulk('approve')}>Approve</span>
          <span className="ba" onClick={() => bulk('enable')}>Enable</span>
          <span className="ba" onClick={() => bulk('disable')}>Disable</span>
        </div></div>
      )}
      <div className="split">
        <div className="left">
          <div className="thead"><div /><div>Asset</div><div>Type</div><div>Version</div><div>Status</div><div style={{ textAlign: 'right' }}>Action</div></div>
          {visible.map((a) => {
            const pend = a.status === 'pending', rem = a.status === 'removed';
            return (
              <div key={a.id} className={`row ${flash === a.id ? 'flash' : ''} ${rem ? 'removed' : ''}`}>
                <div className={`cbx ${sel.has(a.id) ? 'on' : ''}`} onClick={() => toggleSel(a.id)}>{sel.has(a.id) && <i className="ti ti-check" />}</div>
                <div style={{ minWidth: 0 }}>
                  <div className="a-name"><span className={rem ? 'strike' : ''}>{a.name}</span></div>
                  <div className="a-cat"><i className="ti ti-folder" />{a.cat}</div>
                </div>
                <div className="tp"><i className={`ti ${a.icon}`} />{a.type}</div>
                <div className="ver">{a.prev ? <><span className="old">{a.prev}</span><i className="ti ti-arrow-right" /><span className="bump">{a.ver}</span></> : `v${a.ver}`}</div>
                <div><StatusPill status={a.status} /></div>
                <div className="act">
                  {pend ? <span className="iconbtn" onClick={() => approve(a.id)}><i className="ti ti-check" /></span>
                    : rem ? null
                    : <Toggle on={a.on} onChange={(v) => setOn(a.id, v)} />}
                </div>
              </div>
            );
          })}
        </div>
        <div>
          <div className="feed-h"><i className="ti ti-history" />Recent changes</div>
          {feed.map((f) => (
            <div key={f.id} className="fitem">
              <div className="fa">{f.act}</div><div className="fn">{f.name}</div><div className="ft">just now</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ padding: '10px 20px', borderTop: '0.5px solid var(--border)', background: 'var(--surface-1)', display: 'flex', gap: 8, justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', alignItems: 'center' }}>
        <span>Simulate a change at the tenant source:</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <span className="ba" onClick={simUp}><i className="ti ti-arrow-up-circle" /> Version update</span>
          <span className="ba" onClick={simDel}><i className="ti ti-trash" /> Delete at source</span>
        </div>
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  const m = { active: 'Active', updated: 'Updated', pending: 'Pending', deprecated: 'Deprecated', removed: 'Removed at source' };
  return <span className={`stat ${status}`}>{m[status]}</span>;
}
function Toggle({ on, onChange }) {
  return <label className="tog"><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} /><span className={`tk ${on ? 'on' : ''}`} /><span className={`th ${on ? 'on' : ''}`} /></label>;
}
