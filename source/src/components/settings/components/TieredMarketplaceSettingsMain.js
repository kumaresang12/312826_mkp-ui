// Self-contained React port of Tiered_Marketplace_Settings.html (V2).
// Master-detail + L1–L5 category tree + onboarding wizard (Review-first &
// On-request defaults) + inline Manage assets drill-in. Mock data inline.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useLazyQuery,useMutation } from "@apollo/client/react";
import {
  AlertTriangle, Bot, Building2, Check, CheckCircle2,
  ChevronDown, ChevronRight, Clock, CornerDownRight,
  ExternalLink, Eye, Folder, GitBranch, Key, Link, Lock,
  Loader2, MousePointerClick, Network, Package, PlugZap,
  Plus, RefreshCw, Search, ShieldCheck, Wand2, X, Zap,
} from 'lucide-react';
import ManageAssets from './ManageAssets';
import { VALIDATE_TENANT_DETAILS,FETCH_FEDERATED_TENANTS } from "../../../helpers/GraphQL/Queries";
import {ADD_TENANT} from "../../../helpers/GraphQL/Mutations";
import getToken from "../../../helpers/auth/tokenService";
const API_BASE = `${process.env.API_URL}`;
const POLL_INTERVAL_MS = 1500;
const POLL_TIMEOUT_MS = 60000;
const POPUP_CLOSED_GRACE_MS = 5000;

const CSS = `
.tms *{box-sizing:border-box;margin:0;padding:0;}
.tms{--fill-accent:#4ebdc7;--text-accent:#4ebdc7;--text-primary:hsl(var(--foreground));--text-secondary:hsl(var(--muted-foreground));--text-muted:hsl(var(--muted-foreground));
--surface-0:hsl(var(--background));--surface-1:hsl(var(--muted));--surface-2:hsl(var(--card));--border:hsl(216,12%,84%);--border-strong:hsl(216,12%,76%);
--border-accent:rgba(78,189,199,.4);--border-success:rgba(78,189,199,.35);--border-warning:rgba(199,125,10,.35);
--text-success:#4ebdc7;--text-warning:#c77d0a;--text-danger:hsl(var(--destructive));--font-mono:'SF Mono','Fira Code','Consolas',monospace;
--bg-accent:rgba(78,189,199,.1);--bg-success:rgba(78,189,199,.1);--bg-warning:rgba(199,125,10,.1);
font-family:'Inter',system-ui,-apple-system,sans-serif;color:var(--text-primary);
max-width:1120px;margin:0 auto;border:1px solid var(--border);border-radius:14px;background:hsl(var(--background));min-height:100vh;box-shadow:var(--shadow-md);}
.dark .tms{--border:hsl(183,30%,20%);--border-strong:hsl(183,30%,26%);--surface-1:hsl(183,25%,14%);--surface-2:hsl(183,30%,12%);--text-success:#4ebdc7;--text-warning:#f6ad55;
--bg-accent:rgba(78,189,199,.12);--bg-success:rgba(78,189,199,.12);--bg-warning:rgba(246,173,85,.12);}
.tms .top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:18px 24px 0;}
.tms .title{font-size:19px;font-weight:600;letter-spacing:-.3px;}.tms .sub{font-size:12px;color:var(--text-secondary);margin-top:4px;max-width:560px;line-height:1.6;}
.tms .add{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:500;padding:8px 16px;background:var(--fill-accent);color:#fff;border:none;border-radius:12px;cursor:pointer;transition:opacity .15s;}
.tms .add:hover{opacity:.85;}
.tms .tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:16px 24px;}
.tms .tile{background:var(--surface-1);border-radius:12px;padding:12px 16px;border:1px solid var(--border);}
.tms .tile .l{font-size:10px;color:var(--text-muted);margin-bottom:5px;display:flex;align-items:center;gap:5px;}
.tms .tile .n{font-size:20px;font-weight:600;}.tms .tile .n small{font-size:11px;color:var(--text-secondary);font-weight:400;}
.tms .body{display:grid;grid-template-columns:300px 1fr;height:460px;border-top:1px solid var(--border);position:relative;}
.tms .list{border-right:1px solid var(--border);display:flex;flex-direction:column;overflow:hidden;}
.tms .tools{padding:12px 14px;border-bottom:1px solid var(--border);display:flex;flex-direction:column;gap:9px;}
.tms .search{display:flex;align-items:center;gap:8px;background:var(--surface-1);border:1px solid var(--border);border-radius:8px;padding:7px 11px;}
.tms .search input{border:none;background:transparent;outline:none;font-size:12px;color:var(--text-primary);width:100%;font-family:inherit;}
.tms .filters{display:flex;gap:5px;flex-wrap:wrap;}
.tms .fchip{font-size:10px;padding:3px 10px;border:1px solid var(--border);border-radius:20px;color:var(--text-secondary);cursor:pointer;transition:all .15s;}
.tms .fchip.on{background:var(--bg-accent);border-color:var(--border-accent);color:var(--text-accent);}
.tms .rows{flex:1;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:var(--border) transparent;}
.tms .rows::-webkit-scrollbar{width:5px;}
.tms .rows::-webkit-scrollbar-track{background:transparent;}
.tms .rows::-webkit-scrollbar-thumb{background:var(--border);border-radius:4px;}
.tms .trow{display:flex;align-items:center;gap:11px;padding:10px 14px;cursor:pointer;margin:4px 8px;border-radius:8px;border:1px solid var(--border);background:var(--surface-2);transition:all .15s;}
.tms .trow:hover{background:var(--surface-1);border-color:var(--border-accent);}.tms .trow.sel{background:var(--bg-accent);border-color:var(--border-accent);border-left:2px solid var(--fill-accent);}
.tms .tlogo{width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:600;flex-shrink:0;}
.tms .tinfo{flex:1;min-width:0;}.tms .tname{font-size:12px;font-weight:500;}
.tms .tsub{font-size:10px;color:var(--text-secondary);display:flex;align-items:center;gap:5px;margin-top:2px;}
.tms .sdot{width:6px;height:6px;border-radius:50%;}.tms .sdot.ok{background:var(--text-success);}.tms .sdot.warn{background:var(--text-warning);}.tms .sdot.err{background:var(--text-danger);}.tms .sdot.off{background:var(--text-muted);}
.tms .detail{overflow-y:auto;padding:18px 22px;}
.tms .dh{display:flex;align-items:center;gap:12px;margin-bottom:16px;}
.tms .dlogo{width:42px;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:600;}
.tms .dname{font-size:16px;font-weight:600;}.tms .dmeta{font-size:11px;color:var(--text-secondary);display:flex;align-items:center;gap:6px;margin-top:2px;}
.tms .dacts{margin-left:auto;display:flex;gap:7px;}
.tms .dbtn{font-size:11px;padding:6px 12px;border:1px solid var(--border);border-radius:8px;color:var(--text-secondary);cursor:pointer;background:var(--surface-2);display:flex;align-items:center;gap:5px;transition:all .15s;}
.tms .dbtn:hover{background:var(--surface-1);}.tms .dbtn.danger{color:var(--text-danger);border-color:var(--border-warning);}
.tms .dtiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:18px;}
.tms .dtile{background:var(--surface-1);border-radius:8px;padding:11px 13px;border:1px solid var(--border);}.tms .dtile .l{font-size:10px;color:var(--text-muted);margin-bottom:3px;}.tms .dtile .n{font-size:18px;font-weight:600;}
.tms .sec{font-size:11px;font-weight:500;color:var(--text-secondary);margin-bottom:9px;display:flex;align-items:center;justify-content:space-between;}
.tms .sec a{font-size:10px;color:var(--text-accent);cursor:pointer;}.tms .sec .hint{font-weight:400;color:var(--text-muted);font-size:10px;}
.tms .tbar{display:flex;align-items:center;gap:11px;margin-bottom:9px;}
.tms .tbar .ic{width:26px;height:26px;border-radius:8px;background:var(--bg-accent);display:flex;align-items:center;justify-content:center;color:var(--text-accent);}
.tms .tbar .info{flex:1;}.tms .tbar .row{display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;}.tms .tbar .row .n{color:var(--text-secondary);}
.tms .track{height:5px;background:var(--surface-1);border-radius:4px;overflow:hidden;}.tms .fill{height:100%;background:var(--fill-accent);border-radius:4px;}
.tms .cat-tree{border:1px solid var(--border);border-radius:12px;padding:6px 0;margin-bottom:4px;}
.tms .cnode{display:flex;align-items:center;gap:7px;padding:5px 12px;font-size:11px;color:var(--text-primary);cursor:pointer;transition:background .1s;}
.tms .cnode:hover{background:var(--surface-1);}.tms .cnode .nm{flex:1;}
.tms .cnode .lvl{font-size:9px;padding:2px 7px;border-radius:10px;background:var(--surface-1);color:var(--text-muted);}
.tms .cnode .cc{font-size:10px;color:var(--text-secondary);min-width:34px;text-align:right;}
.tms .conn{background:var(--surface-1);border-radius:12px;padding:12px 14px;border:1px solid var(--border);}
.tms .crow{display:flex;justify-content:space-between;padding:6px 0;font-size:11px;border-bottom:1px solid var(--border);}.tms .crow:last-child{border-bottom:none;}
.tms .crow .k{color:var(--text-secondary);display:flex;align-items:center;gap:6px;}.tms .crow .v{color:var(--text-primary);font-family:var(--font-mono);font-size:10px;}
.tms .badge-ok{font-size:9px;padding:2px 8px;border-radius:8px;background:var(--bg-success);color:var(--text-success);border:1px solid var(--border-success);}
.tms .empty{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;color:var(--text-muted);gap:8px;text-align:center;font-size:12px;}
.tms .tog{position:relative;width:32px;height:18px;cursor:pointer;display:inline-block;flex-shrink:0;}
.tms .tog input{opacity:0;position:absolute;inset:0;margin:0;cursor:pointer;}
.tms .tk{position:absolute;inset:0;border-radius:18px;background:var(--border-strong);transition:.15s;}.tms .tk.on{background:var(--fill-accent);}
.tms .th{position:absolute;width:12px;height:12px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.15s;}.tms .th.on{transform:translateX(14px);}
/* wizard */
.ov{position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:flex-start;justify-content:center;padding:40px 20px;z-index:50;overflow-y:auto;}
.wz{width:100%;max-width:600px;background:var(--surface-2);border:1px solid var(--border);border-radius:16px;overflow:hidden;color:var(--text-primary);box-shadow:0 12px 40px hsl(227 47% 11%/.12);}
.wz .h{padding:16px 20px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px;}
.wz .hi{width:34px;height:34px;border-radius:8px;background:var(--bg-accent);display:flex;align-items:center;justify-content:center;color:var(--text-accent);}
.wz .ht{font-size:14px;font-weight:600;}.wz .hs{font-size:11px;color:var(--text-secondary);margin-top:1px;}
.wz .x{margin-left:auto;color:var(--text-muted);cursor:pointer;display:flex;align-items:center;padding:4px;border-radius:6px;transition:all .15s;}
.wz .x:hover{background:var(--surface-1);color:var(--text-primary);}
.wz .steps{display:flex;padding:14px 20px;border-bottom:1px solid var(--border);background:var(--surface-1);}
.wz .st{display:flex;align-items:center;flex:1;}
.wz .sd{width:22px;height:22px;border-radius:50%;font-size:10px;font-weight:500;display:flex;align-items:center;justify-content:center;border:1.5px solid var(--border-strong);color:var(--text-muted);background:var(--surface-2);}
.wz .st.done .sd{background:transparent;color:var(--fill-accent);border-color:var(--fill-accent);}.wz .st.active .sd{background:var(--bg-accent);color:var(--text-accent);border-color:var(--border-accent);}
.wz .sl{font-size:10px;color:var(--text-muted);margin-left:7px;white-space:nowrap;}.wz .st.active .sl,.wz .st.done .sl{color:var(--text-primary);}
.wz .sc{flex:1;height:1px;background:var(--border);margin:0 6px;min-width:8px;}.wz .st.done .sc{background:var(--fill-accent);}
.wz .bd{padding:20px;min-height:250px;}
.wz .fl{margin-bottom:14px;}.wz .fll{font-size:11px;font-weight:500;margin-bottom:5px;display:block;}.wz .flh{font-size:10px;color:var(--text-muted);margin-top:4px;line-height:1.5;}
.wz input.inp{width:100%;font-size:12px;padding:9px 12px;border:1px solid var(--border-strong);border-radius:8px;background:var(--surface-1);color:var(--text-primary);font-family:var(--font-mono);outline:none;transition:border-color .15s;}
.wz input.inp:focus{border-color:var(--border-accent);}
.wz .pick{display:grid;gap:8px;}
.wz .po{border:1px solid var(--border);border-radius:12px;padding:11px 12px;cursor:pointer;display:flex;align-items:center;gap:9px;transition:all .15s;}
.wz .po:hover{background:var(--surface-1);}.wz .po.on{border-color:var(--border-accent);background:var(--bg-accent);}
.wz .pic{width:26px;height:26px;border-radius:8px;background:var(--surface-1);display:flex;align-items:center;justify-content:center;color:var(--text-secondary);}
.wz .po.on .pic{color:var(--text-accent);background:var(--bg-accent);}
.wz .pt{font-size:12px;font-weight:500;}.wz .ps{font-size:10px;color:var(--text-secondary);margin-top:1px;}
.wz .foot{padding:14px 20px;border-top:1px solid var(--border);display:flex;justify-content:space-between;background:var(--surface-1);}
.wz .fb{font-size:12px;font-weight:500;padding:8px 18px;border-radius:8px;cursor:pointer;border:1px solid var(--border);color:var(--text-secondary);background:var(--surface-2);transition:all .15s;}
.wz .fb:hover{background:var(--surface-1);}.wz .fb.primary{background:var(--fill-accent);color:#fff;border-color:var(--fill-accent);}
.wz .fb.primary:hover{opacity:.85;}.wz .fb.ghost{border:none;background:transparent;}
.wz .authcard{background:var(--surface-1);border:1px solid var(--border);border-radius:12px;padding:20px;text-align:center;}
.wz .at{font-size:12px;font-weight:500;margin:8px 0 3px;}.wz .as{font-size:11px;color:var(--text-secondary);line-height:1.6;margin-bottom:12px;}
.wz .authbtn{display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:500;padding:8px 18px;background:var(--fill-accent);color:#fff;border-radius:8px;cursor:pointer;border:none;transition:opacity .15s;}
.wz .authbtn:hover{opacity:.85;}
.wz .discg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;}
.wz .dt{background:var(--surface-1);border-radius:8px;padding:11px 13px;border:1px solid var(--border);}.wz .dt .l{font-size:10px;color:var(--text-muted);margin-bottom:3px;}.wz .dt .n{font-size:18px;font-weight:600;}
.wz .otree{border:1px solid var(--border);border-radius:8px;max-height:180px;overflow-y:auto;padding:5px 0;}
.wz .onode{display:flex;align-items:center;gap:7px;}
.wz .chk{width:16px;height:16px;border-radius:4px;background:var(--fill-accent);border:1.5px solid var(--fill-accent);display:flex;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer;}
.wz .chk.off{background:transparent;border-color:var(--border-strong);}
.wz .done{text-align:center;padding:10px;}
.wz .authbtn:disabled{opacity:.6;cursor:not-allowed;}
@keyframes oauth-spin{to{transform:rotate(360deg);}}
.oauth-spinner{animation:oauth-spin 1s linear infinite;}
`;

const STEPS = ['Connect & Authenticate', 'Discover', 'Configure', 'Sync'];
const TYPE_ICON_MAP = { agent: Bot, mcp: PlugZap, skill: Wand2, workflow: GitBranch };
const SCHEDULE_OPTIONS = [
  { k: 'ondemand', t: 'On request', Ic: MousePointerClick, s: 'Sync only when triggered (default)' },
  { k: 'live', t: 'Live + reconcile', Ic: Zap, s: 'Notifications + 15-min diff' },
  { k: 'scheduled', t: 'Scheduled', Ic: Clock, s: 'Poll every 15 min' },
  { k: 'stream', t: 'Event stream', Ic: Network, s: "Consume tenant's Kafka topic" },
];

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

// const TENANTS = [
//   { id: 'sap', name: 'SAP', abbr: 'SA', color: '#1672be', bg: 'rgba(22,114,190,.15)', on: true, sync: 'ok', status: 'Live · synced 2 min ago', assets: 842, cats: 14, types: { agent: 410, mcp: 180, skill: 212, workflow: 40 }, ep: 'mcp.sap.rai.io/catalog', auth: 'OIDC · Keycloak' },
//   { id: 'oracle', name: 'Oracle', abbr: 'OR', color: '#c74523', bg: 'rgba(199,69,35,.15)', on: true, sync: 'ok', status: 'Live · synced 5 min ago', assets: 613, cats: 11, types: { agent: 300, mcp: 120, skill: 150, workflow: 43 }, ep: 'mcp.oracle.rai.io/catalog', auth: 'OAuth2 client-cred' },
//   { id: 'pega', name: 'Pega', abbr: 'PE', color: '#0077a3', bg: 'rgba(0,119,163,.15)', on: true, sync: 'warn', status: 'Sync lag · 2 h ago', assets: 274, cats: 7, types: { agent: 160, mcp: 60, skill: 54, workflow: 0 }, ep: 'mcp.pega.rai.io/catalog', auth: 'OIDC · Keycloak' },
//   { id: 'sfdc', name: 'Salesforce', abbr: 'SF', color: '#0a4caa', bg: 'rgba(10,76,170,.15)', on: false, sync: 'off', status: 'Disabled', assets: 0, cats: 0, types: { agent: 0, mcp: 0, skill: 0, workflow: 0 }, ep: 'mcp.sfdc.rai.io/catalog', auth: 'OAuth2 client-cred' },
//   { id: 'acc', name: 'Accenture', abbr: 'AC', color: '#a100ff', bg: 'rgba(161,0,255,.15)', on: true, sync: 'ok', status: 'Live · synced 1 min ago', assets: 531, cats: 12, types: { agent: 250, mcp: 110, skill: 141, workflow: 30 }, ep: 'mcp.acc.rai.io/catalog', auth: 'OIDC · Keycloak' },
//   { id: 'ibm', name: 'IBM', abbr: 'IB', color: '#1f70c1', bg: 'rgba(31,112,193,.15)', on: true, sync: 'err', status: 'Auth expired · reconnect', assets: 0, cats: 0, types: { agent: 0, mcp: 0, skill: 0, workflow: 0 }, ep: 'mcp.ibm.rai.io/catalog', auth: 'OIDC · Keycloak' },
// ];

export default function TieredMarketplaceSettingsMain() {

  const [sel, setSel] = useState(null);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [managing, setManaging] = useState(null);
  const [wizardOpen, setWizardOpen] = useState(false);  
  const userId = useSelector((state) => state.UserReducer?.enterpriseId ?? '');

  const [fetchTenantsQuery, { data: tenantResponse, loading: tenantLoading, error: tenantError, refetch: refetchTenants }] = useLazyQuery(FETCH_FEDERATED_TENANTS, {
  fetchPolicy: "network-only",
});

  useEffect(() => {
  fetchTenantsQuery();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);

  const tenants = useMemo(() => {
  const apiTenants =
    tenantResponse?.fetchFederatedTenants?.data ?? [];

  return apiTenants.map((tenant, index) => ({
    id: tenant.federatedTenantId,

    name: tenant.federatedTenantName,

    abbr: tenant.federatedTenantName
      .substring(0, 2)
      .toUpperCase(),

    color: [
      "#1672be",
      "#c74523",
      "#0077a3",
      "#0a4caa",
      "#a100ff",
      "#1f70c1",
    ][index % 6],

    bg: [
      "rgba(22,114,190,.15)",
      "rgba(199,69,35,.15)",
      "rgba(0,119,163,.15)",
      "rgba(10,76,170,.15)",
      "rgba(161,0,255,.15)",
      "rgba(31,112,193,.15)",
    ][index % 6],

    on: tenant.isActive,

    assets: tenant.assetCount,

    ep: tenant.mcpEndpoint,

    sync: tenant.isActive ? "ok" : "off",

    status: tenant.isActive ? `${tenant.assetCount} assets` : "Disabled",

    cats: 0,

    types: {
      agent: 0,
      mcp: 0,
      skill: 0,
      workflow: 0,
    },
  }));
}, [tenantResponse]);

  const selected = tenants.find((t) => t.id === sel) ?? tenants[0];
  const visible = tenants.filter((t) => {
    if (q && !t.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (filter === 'live') return t.on && t.sync === 'ok';
    if (filter === 'attention') return t.on && (t.sync === 'warn' || t.sync === 'err');
    if (filter === 'off') return !t.on;
    return true;
  });
  // const summary = useMemo(() => ({
  //   connected: tenants.filter((t) => t.on).length, total: tenants.length,
  //   assets: tenants.filter((t) => t.on).reduce((s, t) => s + t.assets, 0),
  //   live: tenants.filter((t) => t.on && t.sync === 'ok').length,
  //   enabled: tenants.filter((t) => t.on).length,
  //   attention: tenants.filter((t) => t.on && (t.sync === 'warn' || t.sync === 'err')).length,
  // }), [tenants]);

  const summary = useMemo(() => ({
  connected: tenants.filter(t => t.on).length,

  total: tenants.length,

  assets: tenants.reduce(
    (sum, t) => sum + (t.assets || 0),
    0
  ),

  live: 0,

  enabled: tenants.filter(t => t.on).length,

  attention: 0,
}), [tenants]);
  const toggle = (id, on) => setTenants((xs) => xs.map((t) => t.id === id ? { ...t, on, sync: on ? t.sync : 'off', assets: on ? t.assets : 0 } : t));

  useEffect(() => {
  if (!sel && tenants.length) {
    setSel(tenants[0].id);
  }
}, [tenants, sel]);

  //if (managing) return <ManageAssets tenantName={managing.name} onBack={() => setManaging(null)} />;

  return (
    <div className="tms">
      <style>{CSS}</style>
      {/* <nav className="tabnav">
        <div className="nav-item"><i className="ti ti-hierarchy" />Process hierarchy</div>
        <div className="nav-item"><i className="ti ti-shield" />IAM &amp; RBAC</div>
        <div className="nav-item"><i className="ti ti-player-play" />Runtime</div>
        <div className="nav-item"><i className="ti ti-circle-check" />Validation</div>
        <div className="nav-item active"><i className="ti ti-building-community" />Tiered marketplace</div>
        <div className="nav-item"><i className="ti ti-bell" />Notifications</div>
      </nav> */}
      <div className="top">
        <div><div className="title">Tiered marketplace</div><div className="sub">Connect tenant Catalog MCPs. Select a tenant to configure it, or add a new one.</div></div>
        <button className="add" onClick={() => setWizardOpen(true)}><Plus size={14} />Add tenant</button>
      </div>
      <div className="tiles">
        <Tile l="Tenants" Icon={Building2} n={`${summary.connected}`} s={`/ ${summary.total} connected`} />
        <Tile l="Total assets" Icon={Package} n={summary.assets.toLocaleString()} />
        <Tile l="Live MCP sessions" Icon={PlugZap} n="—" muted />
        <Tile l="Needs attention" Icon={AlertTriangle} n="—" muted />
      </div>
      {managing ? (
  <div
    style={{
      borderTop: "1px solid var(--border)",
      minHeight: "460px",
      overflow: "hidden",
    }}
  >
    <ManageAssets
      tenantName={managing.name}
      onBack={() => setManaging(null)}
    />
  </div>
) : (
  <div className="body">
    <div className="list">
      <div className="tools">
        <div className="search">
          <Search
            size={14}
            style={{
              color: "var(--text-muted)",
              flexShrink: 0,
            }}
          />

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search ${tenants.length} tenants…`}
          />
        </div>

        <div className="filters">
          {["all", "live", "attention", "off"].map((f) => (
            <span
              key={f}
              className={`fchip ${filter === f ? "on" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f === "all"
                ? "All"
                : f === "live"
                  ? "Live"
                  : f === "attention"
                    ? "Needs attention"
                    : "Off"}
            </span>
          ))}
        </div>
      </div>

      <div className="rows">
        {visible.map((t) => (
          <div
            key={t.id}
            className={`trow ${selected?.id === t.id ? "sel" : ""}`}
            onClick={() => setSel(t.id)}
          >
            <div
              className="tlogo"
              style={{
                background: t.bg,
                color: t.color,
              }}
            >
              {t.abbr}
            </div>

            <div className="tinfo">
              <div className="tname">{t.name}</div>

              <div className="tsub">
                <span className={`sdot ${t.sync}`} />

                {t.on
                    ? `${t.assets} assets`
                    : "Disabled"}
              </div>
            </div>

              <Toggle on={t.on}onChange={() => {}} /> </div>
        ))}
      </div>
    </div>
    

    <div className="detail">
      {!selected ? (
        <div className="empty">
          <Loader2 size={32} style={{ opacity: 0.4 }} />
          <span>{tenantLoading ? 'Loading tenants…' : 'No tenants configured.'}</span>
        </div>
      ) : selected.on ? (
        <Detail
          t={selected}
          onManage={() => setManaging(selected)}
          onSync={() => {}}
          onDisconnect={() => toggle(selected.id, false)}
        />
      ) : (
        <div className="empty">
          <PlugZap size={32} />

          <b>{selected.name}</b> is disabled

          <span>
            Enable it to connect its Catalog MCP.
          </span>
        </div>
      )}
    </div>
  </div>
)}
      {wizardOpen && <Wizard userId={userId} onClose={() => setWizardOpen(false)} onSuccess={() => refetchTenants ? refetchTenants() : fetchTenantsQuery()} />}
    </div>
  );
}



function Tile({ l, Icon, n, s, warn, muted }) {
  return <div className="tile"><div className="l"><Icon size={13} style={warn ? { color: 'var(--text-warning)' } : muted ? { color: 'var(--text-muted)' } : undefined} />{l}</div><div className="n" style={muted ? { color: 'var(--text-muted)' } : undefined}>{n} {s && <small>{s}</small>}</div></div>;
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
        <div className="dacts"><span className="dbtn" onClick={onSync}><RefreshCw size={12} />Re-sync</span><span className="dbtn danger" onClick={onDisconnect}><PlugZap size={12} />Disconnect</span></div>
      </div>
      <div className="dtiles">
        <div className="dtile"><div className="l">Total assets</div><div className="n">{t.assets.toLocaleString()}</div></div>
        <div className="dtile"><div className="l">Categories</div><div className="n">{t.cats}</div></div>
        <div className="dtile"><div className="l">Asset types</div><div className="n">{types.length}</div></div>
        <div className="dtile"><div className="l">MCP session</div><div className="n" style={{ fontSize: 12, paddingTop: 5, color: t.sync === 'ok' ? 'var(--text-success)' : 'var(--text-warning)' }}>{t.sync === 'ok' ? 'Live' : 'Degraded'}</div></div>
      </div>
      <div className="sec">Included by asset type <a onClick={onManage}>Manage assets →</a></div>
      {types.map(([k, v]) => {
        const IconComp = TYPE_ICON_MAP[k];
        return (
          <div className="tbar" key={k}>
            <div className="ic">{IconComp && <IconComp size={13} />}</div>
            <div className="info"><div className="row"><span>{k}</span><span className="n">{v.toLocaleString()}</span></div><div className="track"><div className="fill" style={{ width: `${Math.round((v / total) * 100)}%` }} /></div></div>
            <Toggle on onChange={() => {}} />
          </div>
        );
      })}
      <div className="sec" style={{ marginTop: 16 }}>Categories · L1–Ln <span className="hint">click to expand</span></div>
      <div className="cat-tree">{CATTREE.map((n) => <CatNodeRow key={n.n} node={n} depth={0} />)}</div>
      <div className="sec" style={{ marginTop: 16 }}>Connection</div>
      <div className="conn">
        <div className="crow"><span className="k"><Link size={12} />Catalog MCP endpoint</span><span className="v">{t.ep}</span></div>
        <div className="crow"><span className="k"><Key size={12} />Auth</span><span className="v">{t.auth}</span></div>
        <div className="crow"><span className="k"><PlugZap size={12} />Session</span><span className="badge-ok">{t.sync === 'ok' ? 'Connected' : 'Reconnecting'}</span></div>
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
        {has
          ? (open ? <ChevronDown size={12} style={{ flexShrink: 0 }} /> : <ChevronRight size={12} style={{ flexShrink: 0 }} />)
          : <span style={{ width: 12, display: 'inline-block', flexShrink: 0 }} />}
        <Folder size={12} style={{ color: depth === 0 ? 'var(--text-accent)' : 'var(--text-secondary)', flexShrink: 0 }} />
        <span className="nm">{node.n}</span><span className="lvl">L{depth + 1}</span><span className="cc">{node.c}</span>
      </div>
      {has && open && node.ch.map((c) => <CatNodeRow key={c.n} node={c} depth={depth + 1} />)}
    </>
  );
}

function Wizard({ userId, onClose, onSuccess }) {
  const [step, setStep] = useState(0);
  const [authed, setAuthed] = useState(false);
  const [newTenantId, setNewTenantId] = useState(null);
  const [trust, setTrust] = useState('review');
  const [schedule, setSchedule] = useState('ondemand');
  const [taxonomy, setTaxonomy] = useState('root');
  const [secs, setSecs] = useState(new Set(ONBOARD_CATS.map((c) => c.n)));

  const [tenantName, setTenantName] = useState('');
  const [serverUrl, setServerUrl] = useState('');
  //const [scopes, setScopes] = useState('');
  const [authStatus, setAuthStatus] = useState('idle');
  const [authError, setAuthError] = useState('');

  const pollIntervalRef = useRef(null);
  const pollTimeoutRef = useRef(null);
  const popupWatchRef = useRef(null);

  const clearAllTimers = () => {
    if (pollIntervalRef.current) { clearInterval(pollIntervalRef.current); pollIntervalRef.current = null; }
    if (pollTimeoutRef.current) { clearTimeout(pollTimeoutRef.current); pollTimeoutRef.current = null; }
    if (popupWatchRef.current) { clearTimeout(popupWatchRef.current); popupWatchRef.current = null; }
  };

  const [validateTenantDetailsQuery] = useLazyQuery(
  VALIDATE_TENANT_DETAILS,{fetchPolicy: "network-only",});

  const [addTenantMutation] = useMutation(ADD_TENANT);


  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { return () => clearAllTimers(); }, []);

  useEffect(() => {
  setAuthed(false);
  setAuthStatus("idle");
  setAuthError("");
  clearAllTimers();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [tenantName, serverUrl]);

  const handleClose = () => { clearAllTimers(); if (authed) { onSuccess?.(); } onClose(); };

  const fetchConnectionStatus = async () => {
    const accessToken = await getToken();
    if (!accessToken) {
      throw new Error('No access token available.');
    }
    const params = new URLSearchParams({ user_id: userId, server_url: serverUrl });
    const response = await fetch(`${API_BASE}/connection/status?${params.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const body = await response.json();
    if (!response.ok) {
      throw new Error(body?.status_message || `Status API failed with status ${response.status}`);
    }
    return body;
  };

  const startPolling = (popup) => {
    const startedAt = Date.now();
    let popupClosedAt = null;

    pollIntervalRef.current = setInterval(async () => {
      try {
        const body = await fetchConnectionStatus();
        console.debug('[MCP] status response', body);

        if (body.status_code === 200 && body.data === 'connected') {
          clearAllTimers();
          setAuthStatus('connected');
          setAuthed(true);
          setAuthError('');
          if (!popup.closed) { popup.close(); }
          return;
        }
      } catch (error) {
        console.debug('[MCP] poll error (transient)', error);
      }

      if (popup.closed && popupClosedAt === null) { popupClosedAt = Date.now(); }

      if (popupClosedAt !== null && Date.now() - popupClosedAt > POPUP_CLOSED_GRACE_MS) {
        clearAllTimers();
        setAuthStatus('timeout');
        setAuthError('Timed out waiting for authentication.');
        return;
      }

      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        clearAllTimers();
        setAuthStatus('timeout');
        setAuthError('Timed out waiting for authentication.');
      }
    }, POLL_INTERVAL_MS);

    pollTimeoutRef.current = setTimeout(() => {
      clearAllTimers();
      setAuthStatus((previousStatus) => {
        if (previousStatus === 'connected') { return previousStatus; }
        setAuthError('Timed out waiting for authentication.');
        return 'timeout';
      });
    }, POLL_TIMEOUT_MS);
  };

 const handleAuthenticate = async () => {
  const trimmedTenantName = tenantName.trim();
  const trimmedServerUrl = serverUrl.trim();

  if (!trimmedTenantName) {
    setAuthStatus("error");
    setAuthError("Tenant name is required.");
    return;
  }

  if (!trimmedServerUrl) {
    setAuthStatus("error");
    setAuthError("Catalog MCP endpoint is required.");
    return;
  }

  if (!userId) {
    setAuthStatus("error");
    setAuthError("User ID is not available.");
    return;
  }

  if (authStatus === "connecting") return;

  clearAllTimers();

  const popupWidth = 520;
  const popupHeight = 680;

  const popup = window.open(
    "",
    "mcp_oauth",
    `width=${popupWidth},
     height=${popupHeight},
     left=${window.screenX + (window.outerWidth - popupWidth) / 2},
     top=${window.screenY + (window.outerHeight - popupHeight) / 2},
     resizable=yes,
     scrollbars=yes`
  );

  if (!popup) {
    setAuthStatus("error");
    setAuthError(
      "Popup blocked. Please allow popups for this site and try again."
    );
    return;
  }

  setAuthStatus("connecting");
  setAuthError("");
  setAuthed(false);

  try {
    // Step 1: Validate tenant details.
    // const validationResponse = await validateTenantDetailsQuery({
    //   variables: {
    //     tenantName: trimmedTenantName,
    //     mcpEndpoint: trimmedServerUrl,
    //   },
    // });

    // const validationResult =
    //   validationResponse?.data?.validateTenantDetails;

    // if (!validationResult) {
    //   popup.close();
    //   setAuthStatus("error");
    //   setAuthError("Unable to validate tenant details.");
    //   return;
    // }

    // if (Number(validationResult.statusCode) !== 200) {
    //   popup.close();
    //   setAuthStatus("error");
    //   setAuthError(
    //     validationResult.statusMessage ||
    //       "Tenant details validation failed."
    //   );
    //   return;
    // }

    // Step 2: Add the tenant.
    const addTenantResponse = await addTenantMutation({
      variables: {
        federatedTenantName: trimmedTenantName,
        mcpEndpoint: trimmedServerUrl,
      },
    });

    const addTenantResult =
      addTenantResponse?.data?.addTenant;

    if (!addTenantResult) {
      popup.close();
      setAuthStatus("error");
      setAuthError("Unable to add tenant.");
      return;
    }

    if (Number(addTenantResult.statusCode) !== 200) {
      popup.close();
      setAuthStatus("error");
      setAuthError(
        addTenantResult.statusMessage ||
          "Failed to add tenant."
      );
      return;
    }

    setNewTenantId(addTenantResult.data?.federatedTenantId ?? null);
    console.debug(
      "[Tenant] added successfully",
      addTenantResult.data
    );

    // Step 3: Start endpoint authentication.
    const accessToken = await getToken();
    if (!accessToken) {
      popup.close();
      setAuthStatus("error");
      setAuthError("No access token available. Please log in again.");
      return;
    }
    const response = await fetch(`${API_BASE}/mcpconnect`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        server_url: trimmedServerUrl,
        user_id: userId,
      }),
    });

    const body = await response.json();

    if (!response.ok || body.status_code !== 200 || !body.data) {
      popup.close();
      setAuthStatus("error");
      setAuthError(
        body.status_message ||
          "Failed to initiate authentication."
      );
      return;
    }

    popup.location.href = body.data;
    startPolling(popup);
  } catch (error) {
    if (!popup.closed) {
      popup.close();
    }

    clearAllTimers();
    setAuthStatus("error");
    setAuthError(
      error?.graphQLErrors?.[0]?.message ||
        error?.networkError?.message ||
        error?.message ||
        "Unable to validate, add, or authenticate the tenant."
    );
  }
};

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length));
  const back = () => (step === 0 || step === STEPS.length ? handleClose() : setStep((s) => s - 1));
  const nextDisabled =
  (step === 0 &&
    (!tenantName.trim() ||
      !serverUrl.trim() ||
      !authed)) ||
  authStatus === "connecting";


  return (
    <div className="ov" onClick={handleClose}>
      <div className="wz" onClick={(e) => e.stopPropagation()}>
        <div className="h">
          <div className="hi"><Building2 size={17} /></div>
          <div>
  <div className="ht">Onboard a new tenant</div>

<div className="hs">
  {
    [
      "Connect the Catalog MCP and authenticate",
      "Preview discovered assets",
      "Configure onboarding",
      "Start sync",
      "Tenant onboarded",
    ][step]
  }
</div>
</div>
          <span className="x" onClick={handleClose}><X size={18} /></span>
        </div>
        <div className="steps">
          {STEPS.map((s, i) => (
            <div key={s} className={`st ${i < step ? 'done' : ''} ${i === step ? 'active' : ''}`}>
              <div className="sd">{i < step ? <Check size={11} /> : i + 1}</div><div className="sl">{s}</div>{i < STEPS.length - 1 && <div className="sc" />}
            </div>))}
        </div>
        <div className="bd">
          {step === 0 && (
  <>
    <div className="fl">
      <label className="fll">Tenant name</label>

      <input
        className="inp"
        style={{ fontFamily: "inherit" }}
        placeholder="e.g. ServiceNow"
        value={tenantName}
        onChange={(e) => setTenantName(e.target.value)}
      />
    </div>

    <div className="fl">
      <label className="fll">Catalog MCP endpoint</label>

      <input
        className="inp"
        placeholder="https://example.com/mcp"
        value={serverUrl}
        onChange={(e) => setServerUrl(e.target.value)}
      />

      <div className="flh">
        Streamable-HTTP MCP URL. Protocol and capabilities are negotiated
        automatically.
      </div>
    </div>

   
      <>
        <div className="fl" style={{ marginTop: 20 }}>
          <label className="fll">Auth (auto-detected)</label>

          <div className="flh">
            OAuth 2.1 server discovered. We register a client scoped to{" "}
            <b>catalog:read</b> + <b>asset:invoke</b>.
          </div>
        </div>

        <div className="authcard">
          {authed ? (
            <div
              style={{
                color: "var(--text-success)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: 14,
                fontSize: 12,
              }}
            >
              <CheckCircle2 size={28} />

              <strong>Authentication successful</strong>

              <span style={{ color: "var(--text-secondary)" }}>
                Connection established successfully.
              </span>
            </div>
          ) : (
            <>
              <Lock
                size={30}
                style={{
                  color: "var(--text-muted)",
                  margin: "0 auto 6px",
                }}
              />

              <div className="at">Authorize access</div>

              <div className="as">
                Opens the tenant&apos;s OAuth login. The hub only gets a
                scoped, short-lived token.
              </div>

              {(authStatus === "error" ||
                authStatus === "timeout") &&
                authError && (
                  <div
                    style={{
                      fontSize: 11,
                      color: "var(--text-danger)",
                      marginBottom: 10,
                      padding: "7px 10px",
                      background: "rgba(0,0,0,.04)",
                      borderRadius: 6,
                    }}
                  >
                    {authError}
                  </div>
                )}

              <button
                type="button"
                className="authbtn"
                onClick={handleAuthenticate}
                disabled={authStatus === "connecting"}
              >
                {authStatus === "connecting" ? (
                  <>
                    <Loader2
                      size={14}
                      className="oauth-spinner"
                    />
                    Opening authentication...
                  </>
                ) : (
                  <>
                    <ExternalLink size={14} />
                    Authenticate
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </>
    
  </>
)}
          {step === 1 && <>
            <div className="discg">
              <div className="dt"><div className="l">Assets found</div><div className="n">356</div></div>
              <div className="dt"><div className="l">Categories</div><div className="n">9</div></div>
              <div className="dt"><div className="l">MCP version</div><div className="n" style={{ fontSize: 13, paddingTop: 4 }}>2025-06-18</div></div>
              <div className="dt"><div className="l">Capabilities</div><div className="n" style={{ fontSize: 12, paddingTop: 5 }}>resources · tools · subscribe</div></div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '4px 0 6px' }}>
              <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-secondary)' }}>Choose sections to onboard · L1–L2</span>
              <span style={{ fontSize: 10, color: 'var(--text-accent)', cursor: 'pointer' }} onClick={() => setSecs(new Set(ONBOARD_CATS.map((c) => c.n)))}>Select all</span>
            </div>
            <div className="otree">{ONBOARD_CATS.map((n) => <OnboardNode key={n.n} node={n} depth={0} secs={secs} setSecs={setSecs} />)}</div>
            <div className="flh" style={{ marginTop: 6 }}>Tick an L1 section to onboard its full sub-tree (L1–L5). Unticked sections are skipped.</div>
          </>}
          {step === 2 && <>
            <div className="fl"><label className="fll">Taxonomy mapping</label>
              <div className="pick" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div className={`po ${taxonomy === 'root' ? 'on' : ''}`} onClick={() => setTaxonomy('root')}><div className="pic"><Folder size={14} /></div><div><div className="pt">Under tenant-root</div><div className="ps">Keep the tenant's own structure</div></div></div>
                <div className={`po ${taxonomy === 'suggest' ? 'on' : ''}`} onClick={() => setTaxonomy('suggest')}><div className="pic"><Wand2 size={14} /></div><div><div className="pt">Suggest mapping</div><div className="ps">Preview AI map to your L1–Ln</div></div></div>
              </div>
              <div className="flh">Default preserves provenance. "Suggest mapping" proposes matches to review per-category — nothing auto-filed.</div>
            </div>
            <div className="fl"><label className="fll">Trust tier</label>
              <div className="pick" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div className={`po ${trust === 'review' ? 'on' : ''}`} onClick={() => setTrust('review')}><div className="pic"><Eye size={14} /></div><div><div className="pt">Review first</div><div className="ps">Pending approval (default)</div></div></div>
                <div className={`po ${trust === 'trusted' ? 'on' : ''}`} onClick={() => setTrust('trusted')}><div className="pic"><ShieldCheck size={14} /></div><div><div className="pt">Trusted</div><div className="ps">Auto-publish as synced</div></div></div>
              </div>
            </div>
            <div className="fl"><label className="fll">Sync schedule</label>
              <div className="pick" style={{ gridTemplateColumns: '1fr 1fr' }}>
                {SCHEDULE_OPTIONS.map(({ k, t, Ic, s }) => (
                  <div key={k} className={`po ${schedule === k ? 'on' : ''}`} onClick={() => setSchedule(k)}><div className="pic"><Ic size={14} /></div><div><div className="pt">{t}</div><div className="ps">{s}</div></div></div>
                ))}
              </div>
            </div>
          </>}
          {step === 3 && <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 11 }}>
              {['Established MCP session · 356 resources', 'Assigned URN identities', 'Re-embedding into canonical vector space', 'Applying taxonomy mapping', 'Dedup / variant grouping'].map((s, i) => (
                <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ width: 24, height: 24, borderRadius: 6, background: i < 2 ? 'var(--bg-success)' : 'var(--surface-1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {i < 2 ? <Check size={13} style={{ color: 'var(--text-success)' }} /> : i === 2 ? <Loader2 size={13} style={{ color: 'var(--text-accent)' }} /> : <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--text-muted)', display: 'inline-block' }} />}
                  </span>
                  <span style={{ color: 'var(--text-primary)' }}>{s}</span>
                </div>
              ))}
            </div>
            {/* <div style={{ marginTop: 10, padding: '9px 11px', background: 'var(--surface-1)', borderRadius: 8, display: 'flex', gap: 7, fontSize: 10, color: 'var(--text-secondary)', lineHeight: 1.5, alignItems: 'flex-start' }}>
              <ShieldCheck size={13} style={{ color: 'var(--text-accent)', flexShrink: 0, marginTop: 1 }} /><span>We store only metadata + a re-generated embedding. Asset code, secrets, and runtime data stay at the tenant.</span>
            </div> */}
          </>}
          {step === 4 && <div className="done"><CheckCircle2 size={38} style={{ color: 'var(--text-success)', margin: '0 auto' }} /><div className="at" style={{ fontSize: 14, marginTop: 10 }}>Tenant onboarded</div><div className="as">356 assets indexed. Trust tier: Review first · Sync: On request.</div></div>}
        </div>
        <div className="foot">
  <span className="fb ghost" onClick={back}>
    {step === 0
      ? "Cancel"
      : step === STEPS.length
        ? "Close"
        : "Back"}
  </span>

  {step < STEPS.length && (
    <span
      className="fb primary"
      style={
        nextDisabled
          ? {
              opacity: 0.4,
              pointerEvents: "none",
            }
          : undefined
      }
      onClick={next}
    >
      {step === 2
        ? "Start sync"
        : step === 3
          ? "Finish"
          : "Continue"}
    </span>
  )}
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
          ? <><span className={`chk ${on ? '' : 'off'}`} onClick={toggle}>{on && <Check size={10} style={{ color: '#fff' }} />}</span><Folder size={12} style={{ color: 'var(--text-accent)', flexShrink: 0 }} /></>
          : <CornerDownRight size={11} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />}
        <span style={{ flex: 1 }}>{node.n}</span>
        <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 6, background: 'var(--surface-1)', color: 'var(--text-muted)' }}>L{depth + 1}</span>
        <span style={{ fontSize: 9, color: 'var(--text-muted)', minWidth: 26, textAlign: 'right' }}>{node.c}</span>
      </div>
      {node.ch.map((c) => <OnboardNode key={c.n} node={c} depth={depth + 1} secs={secs} setSecs={setSecs} />)}
    </>
  );
}
