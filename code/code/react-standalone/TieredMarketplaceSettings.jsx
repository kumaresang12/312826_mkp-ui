// Self-contained React port of Tiered_Marketplace_Settings.html (V2).
// Master-detail + L1–L5 category tree + onboarding wizard (Review-first &
// On-request defaults) + inline Manage assets drill-in. Mock data inline.
import { useMemo, useState } from 'react';
import ManageAssets from './ManageAssets';

const CSS = `
.tms *{box-sizing:border-box;margin:0;padding:0;}
.tms{--fill-accent:#0d9488;--text-accent:#0d9488;--text-primary:#1a2b2b;--text-secondary:#5a6a6a;--text-muted:#93a1a1;
--surface-0:#f4f6f6;--surface-1:#f7f9f9;--surface-2:#fff;--border:rgba(20,40,40,.1);--border-strong:rgba(20,40,40,.2);
--border-accent:rgba(13,148,136,.4);--border-success:rgba(13,148,136,.35);--border-warning:rgba(199,125,10,.35);
--text-success:#0d9488;--text-warning:#c77d0a;--text-danger:#c0392b;--font-mono:'SF Mono',monospace;
--bg-accent:rgba(13,148,136,.1);--bg-success:rgba(13,148,136,.1);--bg-warning:rgba(199,125,10,.1);
font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:var(--text-primary);
max-width:1120px;margin:0 auto;border:0.5px solid var(--border);background:var(--surface-2);min-height:100vh;}
@media(prefers-color-scheme:dark){.tms{--text-primary:#e8e8e8;--text-secondary:#9aa;--text-muted:#667;
--surface-0:#0d0d0d;--surface-1:#161616;--surface-2:#1e1e1e;--border:rgba(255,255,255,.1);--border-strong:rgba(255,255,255,.2);
--border-accent:rgba(45,212,191,.4);--text-accent:#2dd4bf;--text-success:#2dd4bf;--text-warning:#f6ad55;
--bg-accent:rgba(45,212,191,.12);--bg-success:rgba(45,212,191,.12);--bg-warning:rgba(246,173,85,.12);}}
.tms .tabnav{display:flex;gap:2px;padding:0 20px;border-bottom:0.5px solid var(--border);overflow-x:auto;}
.tms .nav-item{display:flex;align-items:center;gap:8px;padding:14px 16px;font-size:13px;color:var(--text-secondary);cursor:pointer;border-bottom:2px solid transparent;white-space:nowrap;}
.tms .nav-item.active{color:var(--text-accent);border-bottom-color:var(--fill-accent);}.tms .nav-item i{font-size:16px;}
.tms .top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:18px 24px 0;}
.tms .title{font-size:19px;font-weight:500;}.tms .sub{font-size:12px;color:var(--text-secondary);margin-top:3px;max-width:560px;line-height:1.6;}
.tms .add{display:flex;align-items:center;gap:6px;font-size:12px;padding:8px 14px;background:var(--fill-accent);color:#fff;border:none;border-radius:8px;cursor:pointer;}
.tms .tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:16px 24px;}
.tms .tile{background:var(--surface-1);border-radius:9px;padding:11px 14px;}
.tms .tile .l{font-size:10px;color:var(--text-muted);margin-bottom:4px;display:flex;align-items:center;gap:5px;}.tms .tile .l i{font-size:13px;}
.tms .tile .n{font-size:20px;font-weight:500;}.tms .tile .n small{font-size:11px;color:var(--text-secondary);font-weight:400;}
.tms .body{display:grid;grid-template-columns:300px 1fr;height:460px;border-top:0.5px solid var(--border);position:relative;}
.tms .list{border-right:0.5px solid var(--border);display:flex;flex-direction:column;overflow:hidden;}
.tms .tools{padding:12px 14px;border-bottom:0.5px solid var(--border);display:flex;flex-direction:column;gap:9px;}
.tms .search{display:flex;align-items:center;gap:8px;background:var(--surface-1);border:0.5px solid var(--border);border-radius:7px;padding:7px 11px;}
.tms .search i{font-size:14px;color:var(--text-muted);}.tms .search input{border:none;background:transparent;outline:none;font-size:12px;color:var(--text-primary);width:100%;font-family:inherit;}
.tms .filters{display:flex;gap:5px;flex-wrap:wrap;}
.tms .fchip{font-size:10px;padding:3px 9px;border:0.5px solid var(--border);border-radius:10px;color:var(--text-secondary);cursor:pointer;}
.tms .fchip.on{background:var(--bg-accent);border-color:var(--border-accent);color:var(--text-accent);}
.tms .rows{flex:1;overflow-y:auto;}
.tms .trow{display:flex;align-items:center;gap:11px;padding:10px 14px;cursor:pointer;border-left:2px solid transparent;border-bottom:0.5px solid var(--border);}
.tms .trow:hover{background:var(--surface-1);}.tms .trow.sel{background:var(--bg-accent);border-left-color:var(--fill-accent);}
.tms .tlogo{width:30px;height:30px;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:600;flex-shrink:0;}
.tms .tinfo{flex:1;min-width:0;}.tms .tname{font-size:12px;font-weight:500;}
.tms .tsub{font-size:10px;color:var(--text-secondary);display:flex;align-items:center;gap:5px;margin-top:2px;}
.tms .sdot{width:6px;height:6px;border-radius:50%;}.tms .sdot.ok{background:var(--text-success);}.tms .sdot.warn{background:var(--text-warning);}.tms .sdot.err{background:var(--text-danger);}.tms .sdot.off{background:var(--text-muted);}
.tms .detail{overflow-y:auto;padding:18px 22px;}
.tms .dh{display:flex;align-items:center;gap:12px;margin-bottom:16px;}
.tms .dlogo{width:42px;height:42px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:600;}
.tms .dname{font-size:16px;font-weight:500;}.tms .dmeta{font-size:11px;color:var(--text-secondary);display:flex;align-items:center;gap:6px;margin-top:2px;}
.tms .dacts{margin-left:auto;display:flex;gap:7px;}
.tms .dbtn{font-size:11px;padding:6px 12px;border:0.5px solid var(--border);border-radius:7px;color:var(--text-secondary);cursor:pointer;background:var(--surface-2);display:flex;align-items:center;gap:4px;}
.tms .dbtn.danger{color:var(--text-danger);border-color:var(--border-warning);}
.tms .dtiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:18px;}
.tms .dtile{background:var(--surface-1);border-radius:8px;padding:11px 13px;}.tms .dtile .l{font-size:10px;color:var(--text-muted);margin-bottom:3px;}.tms .dtile .n{font-size:18px;font-weight:500;}
.tms .sec{font-size:11px;font-weight:500;color:var(--text-secondary);margin-bottom:9px;display:flex;align-items:center;justify-content:space-between;}
.tms .sec a{font-size:10px;color:var(--text-accent);cursor:pointer;}.tms .sec .hint{font-weight:400;color:var(--text-muted);font-size:10px;}
.tms .tbar{display:flex;align-items:center;gap:11px;margin-bottom:9px;}
.tms .tbar .ic{width:26px;height:26px;border-radius:6px;background:var(--bg-accent);display:flex;align-items:center;justify-content:center;}.tms .tbar .ic i{font-size:13px;color:var(--text-accent);}
.tms .tbar .info{flex:1;}.tms .tbar .row{display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;}.tms .tbar .row .n{color:var(--text-secondary);}
.tms .track{height:5px;background:var(--surface-1);border-radius:3px;overflow:hidden;}.tms .fill{height:100%;background:var(--fill-accent);border-radius:3px;}
.tms .cat-tree{border:0.5px solid var(--border);border-radius:9px;padding:6px 0;margin-bottom:4px;}
.tms .cnode{display:flex;align-items:center;gap:7px;padding:5px 12px;font-size:11px;color:var(--text-primary);cursor:pointer;}
.tms .cnode i{font-size:12px;color:var(--text-muted);}.tms .cnode .nm{flex:1;}
.tms .cnode .lvl{font-size:9px;padding:1px 6px;border-radius:8px;background:var(--surface-1);color:var(--text-muted);}
.tms .cnode .cc{font-size:10px;color:var(--text-secondary);min-width:34px;text-align:right;}
.tms .conn{background:var(--surface-1);border-radius:9px;padding:12px 14px;}
.tms .crow{display:flex;justify-content:space-between;padding:6px 0;font-size:11px;border-bottom:0.5px solid var(--border);}.tms .crow:last-child{border-bottom:none;}
.tms .crow .k{color:var(--text-secondary);display:flex;align-items:center;gap:6px;}.tms .crow .k i{font-size:12px;color:var(--text-muted);}.tms .crow .v{color:var(--text-primary);font-family:var(--font-mono);font-size:10px;}
.tms .badge-ok{font-size:9px;padding:1px 7px;border-radius:6px;background:var(--bg-success);color:var(--text-success);}
.tms .empty{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;color:var(--text-muted);gap:8px;text-align:center;font-size:12px;}.tms .empty i{font-size:32px;}
.tms .tog{position:relative;width:32px;height:18px;cursor:pointer;display:inline-block;flex-shrink:0;}
.tms .tog input{opacity:0;position:absolute;inset:0;margin:0;cursor:pointer;}
.tms .tk{position:absolute;inset:0;border-radius:18px;background:var(--border-strong);transition:.15s;}.tms .tk.on{background:var(--fill-accent);}
.tms .th{position:absolute;width:12px;height:12px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.15s;}.tms .th.on{transform:translateX(14px);}
/* wizard */
.ov{position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:flex-start;justify-content:center;padding:40px 20px;z-index:50;overflow-y:auto;}
.wz{width:100%;max-width:600px;background:var(--surface-2);border:0.5px solid var(--border);border-radius:14px;overflow:hidden;color:var(--text-primary);}
.wz .h{padding:16px 20px;border-bottom:0.5px solid var(--border);display:flex;align-items:center;gap:10px;}
.wz .hi{width:32px;height:32px;border-radius:8px;background:var(--bg-accent);display:flex;align-items:center;justify-content:center;}.wz .hi i{font-size:17px;color:var(--text-accent);}
.wz .ht{font-size:14px;font-weight:500;}.wz .hs{font-size:11px;color:var(--text-secondary);margin-top:1px;}.wz .x{margin-left:auto;color:var(--text-muted);cursor:pointer;font-size:18px;}
.wz .steps{display:flex;padding:14px 20px;border-bottom:0.5px solid var(--border);background:var(--surface-1);}
.wz .st{display:flex;align-items:center;flex:1;}
.wz .sd{width:22px;height:22px;border-radius:50%;font-size:10px;font-weight:500;display:flex;align-items:center;justify-content:center;border:0.5px solid var(--border-strong);color:var(--text-muted);background:var(--surface-2);}
.wz .st.done .sd{background:var(--fill-accent);color:#fff;border-color:var(--fill-accent);}.wz .st.active .sd{background:var(--bg-accent);color:var(--text-accent);border-color:var(--border-accent);}
.wz .sl{font-size:10px;color:var(--text-muted);margin-left:7px;white-space:nowrap;}.wz .st.active .sl,.wz .st.done .sl{color:var(--text-primary);}
.wz .sc{flex:1;height:0.5px;background:var(--border);margin:0 6px;min-width:8px;}.wz .st.done .sc{background:var(--fill-accent);}
.wz .bd{padding:20px;min-height:250px;}
.wz .fl{margin-bottom:14px;}.wz .fll{font-size:11px;font-weight:500;margin-bottom:5px;display:block;}.wz .flh{font-size:10px;color:var(--text-muted);margin-top:4px;line-height:1.5;}
.wz input.inp{width:100%;font-size:12px;padding:9px 12px;border:0.5px solid var(--border-strong);border-radius:8px;background:var(--surface-1);color:var(--text-primary);font-family:var(--font-mono);outline:none;}
.wz .pick{display:grid;gap:8px;}
.wz .po{border:0.5px solid var(--border);border-radius:9px;padding:11px 12px;cursor:pointer;display:flex;align-items:center;gap:9px;}
.wz .po.on{border-color:var(--border-accent);background:var(--bg-accent);}
.wz .pic{width:26px;height:26px;border-radius:6px;background:var(--surface-1);display:flex;align-items:center;justify-content:center;}.wz .pic i{font-size:14px;color:var(--text-secondary);}.wz .po.on .pic i{color:var(--text-accent);}
.wz .pt{font-size:12px;font-weight:500;}.wz .ps{font-size:10px;color:var(--text-secondary);margin-top:1px;}
.wz .foot{padding:14px 20px;border-top:0.5px solid var(--border);display:flex;justify-content:space-between;background:var(--surface-1);}
.wz .fb{font-size:12px;padding:8px 18px;border-radius:8px;cursor:pointer;border:0.5px solid var(--border);color:var(--text-secondary);background:var(--surface-2);}
.wz .fb.primary{background:var(--fill-accent);color:#fff;border-color:var(--fill-accent);}.wz .fb.ghost{border:none;background:transparent;}
.wz .authcard{background:var(--surface-1);border:0.5px solid var(--border);border-radius:9px;padding:16px;text-align:center;}
.wz .authcard i.big{font-size:30px;color:var(--text-accent);}.wz .at{font-size:12px;font-weight:500;margin:8px 0 3px;}.wz .as{font-size:11px;color:var(--text-secondary);line-height:1.6;margin-bottom:12px;}
.wz .authbtn{display:inline-flex;align-items:center;gap:7px;font-size:12px;padding:8px 18px;background:var(--fill-accent);color:#fff;border-radius:8px;cursor:pointer;border:none;}
.wz .discg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;}
.wz .dt{background:var(--surface-1);border-radius:8px;padding:11px 13px;}.wz .dt .l{font-size:10px;color:var(--text-muted);margin-bottom:3px;}.wz .dt .n{font-size:18px;font-weight:500;}
.wz .otree{border:0.5px solid var(--border);border-radius:8px;max-height:180px;overflow-y:auto;padding:5px 0;}
.wz .onode{display:flex;align-items:center;gap:7px;}
.wz .chk{width:15px;height:15px;border-radius:4px;background:var(--fill-accent);border:0.5px solid var(--fill-accent);display:flex;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer;}
.wz .chk.off{background:transparent;border-color:var(--border-strong);}.wz .chk i{font-size:10px;color:#fff;}
.wz .done{text-align:center;padding:10px;}.wz .done i.big{font-size:38px;color:var(--text-success);}
`;

const STEPS = ['Connect', 'Authenticate', 'Discover', 'Configure', 'Sync'];
const TYPE_ICON = { agent: 'ti-robot', mcp: 'ti-plug', skill: 'ti-wand', workflow: 'ti-git-branch' };

const CATTREE = [
  { n: 'Finance & Risk', c: 412, ch: [
    { n: 'Billing', c: 180, ch: [
      { n: 'Invoicing', c: 96, ch: [
        { n: 'AP automation', c: 60, ch: [{ n: 'Duplicate detection', c: 34, ch: [] }, { n: 'Approval routing', c: 26, ch: [] }] },
        { n: 'E-invoicing', c: 36, ch: [] }] },
      { n: 'Collections', c: 84, ch: [{ n: 'Dunning', c: 40, ch: [] }] }] },
    { n: 'Treasury', c: 120, ch: [{ n: 'Cash management', c: 70, ch: [{ n: 'Liquidity', c: 40, ch: [] }] }, { n: 'FX', c: 50, ch: [] }] },
    { n: 'Tax', c: 112, ch: [] }] },
  { n: 'Supply chain', c: 210, ch: [
    { n: 'Procurement', c: 120, ch: [{ n: 'Sourcing', c: 60, ch: [{ n: 'Supplier onboarding', c: 30, ch: [] }] }, { n: 'PO management', c: 60, ch: [] }] },
    { n: 'Logistics', c: 90, ch: [] }] },
  { n: 'IT', c: 220, ch: [{ n: 'Integration', c: 120, ch: [{ n: 'API gateway', c: 60, ch: [] }] }, { n: 'Security', c: 100, ch: [] }] },
];
const ONBOARD_CATS = [
  { n: 'Finance & Risk', c: 142, ch: [
    { n: 'Billing', c: 60, ch: [{ n: 'Invoicing', c: 38, ch: [{ n: 'AP automation', c: 24, ch: [{ n: 'Duplicate detection', c: 14, ch: [] }] }] }, { n: 'Collections', c: 22, ch: [] }] },
    { n: 'Treasury', c: 28, ch: [{ n: 'Cash management', c: 18, ch: [] }] }, { n: 'Tax', c: 22, ch: [] }] },
  { n: 'Supply chain', c: 74, ch: [{ n: 'Procurement', c: 40, ch: [{ n: 'Sourcing', c: 22, ch: [{ n: 'Supplier onboarding', c: 10, ch: [] }] }] }, { n: 'Logistics', c: 34, ch: [] }] },
  { n: 'IT', c: 48, ch: [{ n: 'Integration', c: 48, ch: [{ n: 'API gateway', c: 20, ch: [] }] }] },
];

const TENANTS = [
  { id: 'sap', name: 'SAP', abbr: 'SA', color: '#1672be', bg: 'rgba(22,114,190,.15)', on: true, sync: 'ok', status: 'Live · synced 2 min ago', assets: 842, cats: 14, types: { agent: 410, mcp: 180, skill: 212, workflow: 40 }, ep: 'mcp.sap.rai.io/catalog', auth: 'OIDC · Keycloak' },
  { id: 'oracle', name: 'Oracle', abbr: 'OR', color: '#c74523', bg: 'rgba(199,69,35,.15)', on: true, sync: 'ok', status: 'Live · synced 5 min ago', assets: 613, cats: 11, types: { agent: 300, mcp: 120, skill: 150, workflow: 43 }, ep: 'mcp.oracle.rai.io/catalog', auth: 'OAuth2 client-cred' },
  { id: 'pega', name: 'Pega', abbr: 'PE', color: '#0077a3', bg: 'rgba(0,119,163,.15)', on: true, sync: 'warn', status: 'Sync lag · 2 h ago', assets: 274, cats: 7, types: { agent: 160, mcp: 60, skill: 54, workflow: 0 }, ep: 'mcp.pega.rai.io/catalog', auth: 'OIDC · Keycloak' },
  { id: 'sfdc', name: 'Salesforce', abbr: 'SF', color: '#0a4caa', bg: 'rgba(10,76,170,.15)', on: false, sync: 'off', status: 'Disabled', assets: 0, cats: 0, types: { agent: 0, mcp: 0, skill: 0, workflow: 0 }, ep: 'mcp.sfdc.rai.io/catalog', auth: 'OAuth2 client-cred' },
  { id: 'acc', name: 'Accenture', abbr: 'AC', color: '#a100ff', bg: 'rgba(161,0,255,.15)', on: true, sync: 'ok', status: 'Live · synced 1 min ago', assets: 531, cats: 12, types: { agent: 250, mcp: 110, skill: 141, workflow: 30 }, ep: 'mcp.acc.rai.io/catalog', auth: 'OIDC · Keycloak' },
  { id: 'ibm', name: 'IBM', abbr: 'IB', color: '#1f70c1', bg: 'rgba(31,112,193,.15)', on: true, sync: 'err', status: 'Auth expired · reconnect', assets: 0, cats: 0, types: { agent: 0, mcp: 0, skill: 0, workflow: 0 }, ep: 'mcp.ibm.rai.io/catalog', auth: 'OIDC · Keycloak' },
];

export default function TieredMarketplaceSettings() {
  const [tenants, setTenants] = useState(TENANTS);
  const [sel, setSel] = useState('sap');
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [managing, setManaging] = useState(null);
  const [wizardOpen, setWizardOpen] = useState(false);

  const selected = tenants.find((t) => t.id === sel) ?? tenants[0];
  const visible = tenants.filter((t) => {
    if (q && !t.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (filter === 'live') return t.on && t.sync === 'ok';
    if (filter === 'attention') return t.on && (t.sync === 'warn' || t.sync === 'err');
    if (filter === 'off') return !t.on;
    return true;
  });
  const summary = useMemo(() => ({
    connected: tenants.filter((t) => t.on).length, total: tenants.length,
    assets: tenants.filter((t) => t.on).reduce((s, t) => s + t.assets, 0),
    live: tenants.filter((t) => t.on && t.sync === 'ok').length,
    enabled: tenants.filter((t) => t.on).length,
    attention: tenants.filter((t) => t.on && (t.sync === 'warn' || t.sync === 'err')).length,
  }), [tenants]);
  const toggle = (id, on) => setTenants((xs) => xs.map((t) => t.id === id ? { ...t, on, sync: on ? t.sync : 'off', assets: on ? t.assets : 0 } : t));

  if (managing) return <ManageAssets tenantName={managing.name} onBack={() => setManaging(null)} />;

  return (
    <div className="tms">
      <style>{CSS}</style>
      <nav className="tabnav">
        <div className="nav-item"><i className="ti ti-hierarchy" />Process hierarchy</div>
        <div className="nav-item"><i className="ti ti-shield" />IAM &amp; RBAC</div>
        <div className="nav-item"><i className="ti ti-player-play" />Runtime</div>
        <div className="nav-item"><i className="ti ti-circle-check" />Validation</div>
        <div className="nav-item active"><i className="ti ti-building-community" />Tiered marketplace</div>
        <div className="nav-item"><i className="ti ti-bell" />Notifications</div>
      </nav>
      <div className="top">
        <div><div className="title">Tiered marketplace</div><div className="sub">Connect tenant Catalog MCPs. Select a tenant to configure it, or add a new one.</div></div>
        <button className="add" onClick={() => setWizardOpen(true)}><i className="ti ti-plus" />Add tenant</button>
      </div>
      <div className="tiles">
        <Tile l="Tenants" i="ti-building-community" n={`${summary.connected}`} s={`/ ${summary.total} connected`} />
        <Tile l="Total assets" i="ti-package" n={summary.assets.toLocaleString()} />
        <Tile l="Live MCP sessions" i="ti-plug-connected" n={`${summary.live}`} s={`/ ${summary.enabled}`} />
        <Tile l="Needs attention" i="ti-alert-triangle" n={`${summary.attention}`} warn />
      </div>
      <div className="body">
        <div className="list">
          <div className="tools">
            <div className="search"><i className="ti ti-search" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${tenants.length} tenants…`} /></div>
            <div className="filters">
              {['all', 'live', 'attention', 'off'].map((f) => (
                <span key={f} className={`fchip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>
                  {f === 'all' ? 'All' : f === 'live' ? 'Live' : f === 'attention' ? 'Needs attention' : 'Off'}
                </span>
              ))}
            </div>
          </div>
          <div className="rows">
            {visible.map((t) => (
              <div key={t.id} className={`trow ${selected.id === t.id ? 'sel' : ''}`} onClick={() => setSel(t.id)}>
                <div className="tlogo" style={{ background: t.bg, color: t.color }}>{t.abbr}</div>
                <div className="tinfo"><div className="tname">{t.name}</div><div className="tsub"><span className={`sdot ${t.sync}`} />{t.on ? (t.assets ? `${t.assets} assets` : t.status) : 'Disabled'}</div></div>
                <Toggle on={t.on} onChange={(v) => toggle(t.id, v)} />
              </div>
            ))}
          </div>
        </div>
        <div className="detail">
          {selected.on
            ? <Detail t={selected} onManage={() => setManaging(selected)} onSync={() => {}} onDisconnect={() => toggle(selected.id, false)} />
            : <div className="empty"><i className="ti ti-plug-off" /><b>{selected.name}</b> is disabled<span>Enable it to connect its Catalog MCP.</span></div>}
        </div>
      </div>
      {wizardOpen && <Wizard onClose={() => setWizardOpen(false)} />}
    </div>
  );
}

function Tile({ l, i, n, s, warn }) {
  return <div className="tile"><div className="l"><i className={`ti ${i}`} style={warn ? { color: 'var(--text-warning)' } : undefined} />{l}</div><div className="n">{n} {s && <small>{s}</small>}</div></div>;
}
function Toggle({ on, onChange }) {
  return <label className="tog" onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} /><span className={`tk ${on ? 'on' : ''}`} /><span className={`th ${on ? 'on' : ''}`} /></label>;
}

function Detail({ t, onManage, onSync, onDisconnect }) {
  const total = t.assets || 1;
  const types = Object.entries(t.types).filter(([, v]) => v > 0);
  return (
    <>
      <div className="dh">
        <div className="dlogo" style={{ background: t.bg, color: t.color }}>{t.abbr}</div>
        <div><div className="dname">{t.name}</div><div className="dmeta"><span className={`sdot ${t.sync}`} />{t.status}</div></div>
        <div className="dacts"><span className="dbtn" onClick={onSync}><i className="ti ti-refresh" />Re-sync</span><span className="dbtn danger" onClick={onDisconnect}><i className="ti ti-plug-off" />Disconnect</span></div>
      </div>
      <div className="dtiles">
        <div className="dtile"><div className="l">Total assets</div><div className="n">{t.assets.toLocaleString()}</div></div>
        <div className="dtile"><div className="l">Categories</div><div className="n">{t.cats}</div></div>
        <div className="dtile"><div className="l">Asset types</div><div className="n">{types.length}</div></div>
        <div className="dtile"><div className="l">MCP session</div><div className="n" style={{ fontSize: 12, paddingTop: 5, color: t.sync === 'ok' ? 'var(--text-success)' : 'var(--text-warning)' }}>{t.sync === 'ok' ? 'Live' : 'Degraded'}</div></div>
      </div>
      <div className="sec">Included by asset type <a onClick={onManage}>Manage assets →</a></div>
      {types.map(([k, v]) => (
        <div className="tbar" key={k}>
          <div className="ic"><i className={`ti ${TYPE_ICON[k]}`} /></div>
          <div className="info"><div className="row"><span>{k}</span><span className="n">{v.toLocaleString()}</span></div><div className="track"><div className="fill" style={{ width: `${Math.round((v / total) * 100)}%` }} /></div></div>
          <Toggle on onChange={() => {}} />
        </div>
      ))}
      <div className="sec" style={{ marginTop: 16 }}>Categories · L1–Ln <span className="hint">click to expand</span></div>
      <div className="cat-tree">{CATTREE.map((n) => <CatNodeRow key={n.n} node={n} depth={0} />)}</div>
      <div className="sec" style={{ marginTop: 16 }}>Connection</div>
      <div className="conn">
        <div className="crow"><span className="k"><i className="ti ti-link" />Catalog MCP endpoint</span><span className="v">{t.ep}</span></div>
        <div className="crow"><span className="k"><i className="ti ti-key" />Auth</span><span className="v">{t.auth}</span></div>
        <div className="crow"><span className="k"><i className="ti ti-plug-connected" />Session</span><span className="badge-ok">{t.sync === 'ok' ? 'Connected' : 'Reconnecting'}</span></div>
      </div>
    </>
  );
}

function CatNodeRow({ node, depth }) {
  const [open, setOpen] = useState(depth === 0 && node.n === 'Finance & Risk');
  const has = node.ch.length > 0;
  return (
    <>
      <div className="cnode" style={{ paddingLeft: 12 + depth * 18 }} onClick={() => has && setOpen(!open)}>
        <i className={`ti ${has ? (open ? 'ti-chevron-down' : 'ti-chevron-right') : 'ti-point'}`} style={{ width: 12 }} />
        <i className="ti ti-folder" style={{ color: depth === 0 ? 'var(--text-accent)' : 'var(--text-secondary)' }} />
        <span className="nm">{node.n}</span><span className="lvl">L{depth + 1}</span><span className="cc">{node.c}</span>
      </div>
      {has && open && node.ch.map((c) => <CatNodeRow key={c.n} node={c} depth={depth + 1} />)}
    </>
  );
}

function Wizard({ onClose }) {
  const [step, setStep] = useState(0);
  const [authed, setAuthed] = useState(false);
  const [trust, setTrust] = useState('review');
  const [schedule, setSchedule] = useState('ondemand');
  const [taxonomy, setTaxonomy] = useState('root');
  const [secs, setSecs] = useState(new Set(ONBOARD_CATS.map((c) => c.n)));

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length));
  const back = () => (step === 0 || step === STEPS.length ? onClose() : setStep((s) => s - 1));
  const nextDisabled = step === 1 && !authed;

  return (
    <div className="ov" onClick={onClose}>
      <div className="wz" onClick={(e) => e.stopPropagation()}>
        <div className="h"><div className="hi"><i className="ti ti-building-plus" /></div><div><div className="ht">Onboard a new tenant</div><div className="hs">{['Point at the Catalog MCP', 'Authenticate', 'Preview what it exposes', 'Map taxonomy & governance', 'Importing', 'Done'][step]}</div></div><i className="ti ti-x x" onClick={onClose} /></div>
        <div className="steps">{STEPS.map((s, i) => (
          <div key={s} className={`st ${i < step ? 'done' : ''} ${i === step ? 'active' : ''}`}>
            <div className="sd">{i < step ? <i className="ti ti-check" /> : i + 1}</div><div className="sl">{s}</div>{i < STEPS.length - 1 && <div className="sc" />}
          </div>))}
        </div>
        <div className="bd">
          {step === 0 && <>
            <div className="fl"><label className="fll">Tenant name</label><input className="inp" style={{ fontFamily: 'inherit' }} placeholder="e.g. ServiceNow" /></div>
            <div className="fl"><label className="fll">Catalog MCP endpoint</label><input className="inp" defaultValue="https://mcp.servicenow.rai.io/catalog" /><div className="flh">Streamable-HTTP MCP URL. Protocol + capabilities negotiated on connect.</div></div>
          </>}
          {step === 1 && <>
            <div className="fl"><label className="fll">Auth (auto-detected)</label><div className="flh">OAuth 2.1 server discovered. We register a client scoped to <b>catalog:read</b> + <b>asset:invoke</b>.</div></div>
            <div className="authcard">{authed
              ? <div style={{ color: 'var(--text-success)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: 10, fontSize: 12 }}><i className="ti ti-circle-check" style={{ fontSize: 18 }} />Authenticated · token acquired</div>
              : <><i className="ti ti-lock-check big" /><div className="at">Authorize access</div><div className="as">Opens the tenant's Keycloak login. The hub only gets a scoped, short-lived token.</div><button className="authbtn" onClick={() => setAuthed(true)}><i className="ti ti-external-link" />Authenticate with Keycloak</button></>}
            </div>
          </>}
          {step === 2 && <>
            <div className="discg">
              <div className="dt"><div className="l">Assets found</div><div className="n">356</div></div>
              <div className="dt"><div className="l">Categories</div><div className="n">9</div></div>
              <div className="dt"><div className="l">MCP version</div><div className="n" style={{ fontSize: 13, paddingTop: 4 }}>2025-06-18</div></div>
              <div className="dt"><div className="l">Capabilities</div><div className="n" style={{ fontSize: 12, paddingTop: 5 }}>resources · tools · subscribe</div></div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '4px 0 6px' }}>
              <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-secondary)' }}>Choose sections to onboard · L1–L5</span>
              <span style={{ fontSize: 10, color: 'var(--text-accent)', cursor: 'pointer' }} onClick={() => setSecs(new Set(ONBOARD_CATS.map((c) => c.n)))}>Select all</span>
            </div>
            <div className="otree">{ONBOARD_CATS.map((n) => <OnboardNode key={n.n} node={n} depth={0} secs={secs} setSecs={setSecs} />)}</div>
            <div className="flh" style={{ marginTop: 6 }}>Tick an L1 section to onboard its full sub-tree (L1–L5). Unticked sections are skipped.</div>
          </>}
          {step === 3 && <>
            <div className="fl"><label className="fll">Taxonomy mapping</label>
              <div className="pick" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div className={`po ${taxonomy === 'root' ? 'on' : ''}`} onClick={() => setTaxonomy('root')}><div className="pic"><i className="ti ti-folder" /></div><div><div className="pt">Under tenant-root</div><div className="ps">Keep the tenant's own structure</div></div></div>
                <div className={`po ${taxonomy === 'suggest' ? 'on' : ''}`} onClick={() => setTaxonomy('suggest')}><div className="pic"><i className="ti ti-wand" /></div><div><div className="pt">Suggest mapping</div><div className="ps">Preview AI map to your L1–Ln</div></div></div>
              </div>
              <div className="flh">Default preserves provenance. "Suggest mapping" proposes matches to review per-category — nothing auto-filed.</div>
            </div>
            <div className="fl"><label className="fll">Trust tier</label>
              <div className="pick" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div className={`po ${trust === 'review' ? 'on' : ''}`} onClick={() => setTrust('review')}><div className="pic"><i className="ti ti-eye-check" /></div><div><div className="pt">Review first</div><div className="ps">Pending approval (default)</div></div></div>
                <div className={`po ${trust === 'trusted' ? 'on' : ''}`} onClick={() => setTrust('trusted')}><div className="pic"><i className="ti ti-shield-check" /></div><div><div className="pt">Trusted</div><div className="ps">Auto-publish as synced</div></div></div>
              </div>
            </div>
            <div className="fl"><label className="fll">Sync schedule</label>
              <div className="pick" style={{ gridTemplateColumns: '1fr 1fr' }}>
                {[['ondemand', 'On request', 'ti-hand-click', 'Sync only when triggered (default)'], ['live', 'Live + reconcile', 'ti-bolt', 'Notifications + 15-min diff'], ['scheduled', 'Scheduled', 'ti-clock', 'Poll every 15 min'], ['stream', 'Event stream', 'ti-topology-ring', "Consume tenant's Kafka topic"]].map(([k, t, ic, s]) => (
                  <div key={k} className={`po ${schedule === k ? 'on' : ''}`} onClick={() => setSchedule(k)}><div className="pic"><i className={`ti ${ic}`} /></div><div><div className="pt">{t}</div><div className="ps">{s}</div></div></div>
                ))}
              </div>
            </div>
          </>}
          {step === 4 && <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 11 }}>
              {['Established MCP session · 356 resources', 'Assigned URN identities', 'Re-embedding into canonical vector space', 'Applying taxonomy mapping', 'Dedup / variant grouping'].map((s, i) => (
                <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ width: 24, height: 24, borderRadius: 6, background: i < 2 ? 'var(--bg-success)' : 'var(--surface-1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><i className={`ti ${i < 2 ? 'ti-check' : i === 2 ? 'ti-loader-2' : 'ti-point'}`} style={{ fontSize: 13, color: i < 2 ? 'var(--text-success)' : i === 2 ? 'var(--text-accent)' : 'var(--text-muted)' }} /></span>
                  <span style={{ color: 'var(--text-primary)' }}>{s}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 10, padding: '9px 11px', background: 'var(--surface-1)', borderRadius: 7, display: 'flex', gap: 7, fontSize: 10, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              <i className="ti ti-shield-lock" style={{ fontSize: 13, color: 'var(--text-accent)' }} /><span>We store only metadata + a re-generated embedding. Asset code, secrets, and runtime data stay at the tenant.</span>
            </div>
          </>}
          {step === 5 && <div className="done"><i className="ti ti-circle-check big" /><div className="at" style={{ fontSize: 14, marginTop: 10 }}>Tenant onboarded</div><div className="as">356 assets indexed. Trust tier: Review first · Sync: On request.</div></div>}
        </div>
        <div className="foot">
          <span className="fb ghost" onClick={back}>{step === 0 ? 'Cancel' : step === STEPS.length ? 'Close' : 'Back'}</span>
          {step < STEPS.length && <span className="fb primary" style={nextDisabled ? { opacity: .4, pointerEvents: 'none' } : undefined} onClick={next}>{step === 3 ? 'Start sync' : step === 4 ? 'Finish' : 'Continue'}</span>}
        </div>
      </div>
    </div>
  );
}

function OnboardNode({ node, depth, secs, setSecs }) {
  const isL1 = depth === 0;
  const on = secs.has(node.n);
  const toggle = () => { const n = new Set(secs); on ? n.delete(node.n) : n.add(node.n); setSecs(n); };
  return (
    <>
      <div className="onode" style={{ padding: `${isL1 ? 5 : 3}px 12px ${isL1 ? 5 : 3}px ${12 + depth * 16}px`, fontSize: isL1 ? 11 : 10, color: isL1 ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
        {isL1
          ? <><span className={`chk ${on ? '' : 'off'}`} onClick={toggle}>{on && <i className="ti ti-check" />}</span><i className="ti ti-folder" style={{ fontSize: 12, color: 'var(--text-accent)' }} /></>
          : <i className="ti ti-corner-down-right" style={{ fontSize: 11, color: 'var(--text-muted)' }} />}
        <span style={{ flex: 1 }}>{node.n}</span>
        <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 6, background: 'var(--surface-1)', color: 'var(--text-muted)' }}>L{depth + 1}</span>
        <span style={{ fontSize: 9, color: 'var(--text-muted)', minWidth: 26, textAlign: 'right' }}>{node.c}</span>
      </div>
      {node.ch.map((c) => <OnboardNode key={c.n} node={c} depth={depth + 1} secs={secs} setSecs={setSecs} />)}
    </>
  );
}
