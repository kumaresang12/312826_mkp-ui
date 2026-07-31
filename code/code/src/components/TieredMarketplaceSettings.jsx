// ── Tiered marketplace settings (V2) ──
// Master-detail: searchable tenant list + detail pane with asset-type bars,
// L1–Ln category tree, and connection block. "Manage assets" opens ManageAssets.
// Binds to: TenantApi.list/patch/sync/disconnect, TaxonomyApi.tree.
import { useMemo, useState } from 'react';
import { TenantApi, TaxonomyApi } from '../api';
import { useAsync } from '../hooks';
import { Toggle } from './Toggle';
import { ManageAssets } from './ManageAssets';
import './TieredMarketplaceSettings.css';

const TYPE_ICON = {
  agent: 'ti-robot', mcp: 'ti-plug', skill: 'ti-wand', workflow: 'ti-git-branch',
};

export function TieredMarketplaceSettings() {
  const tenants = useAsync(() => TenantApi.list(), []);
  const [sel, setSel] = useState(null);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [managing, setManaging] = useState(null);

  const list = tenants.data ?? [];
  const selected = list.find((t) => t.id === sel) ?? list[0] ?? null;

  const visible = list.filter((t) => {
    if (q && !t.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (filter === 'live') return t.enabled && t.sync === 'ok';
    if (filter === 'attention') return t.enabled && (t.sync === 'warn' || t.sync === 'err');
    if (filter === 'off') return !t.enabled;
    return true;
  });

  const summary = useMemo(() => ({
    connected: list.filter((t) => t.enabled).length,
    total: list.length,
    assets: list.filter((t) => t.enabled).reduce((s, t) => s + t.assetCount, 0),
    live: list.filter((t) => t.enabled && t.sync === 'ok').length,
    enabled: list.filter((t) => t.enabled).length,
    attention: list.filter((t) => t.enabled && (t.sync === 'warn' || t.sync === 'err')).length,
  }), [list]);

  const toggleTenant = async (t, enabled) => {
    await TenantApi.patch(t.id, { enabled });
    tenants.reload();
  };

  if (managing) {
    return <ManageAssets tenantId={managing.id} tenantName={managing.name}
      onBack={() => setManaging(null)} />;
  }

  return (
    <div className="rai tms">
      <nav className="tabnav">
        <div className="nav-item"><i className="ti ti-hierarchy" /> Process hierarchy</div>
        <div className="nav-item"><i className="ti ti-shield" /> IAM &amp; RBAC</div>
        <div className="nav-item"><i className="ti ti-player-play" /> Runtime</div>
        <div className="nav-item"><i className="ti ti-circle-check" /> Validation</div>
        <div className="nav-item active"><i className="ti ti-building-community" /> Tiered marketplace</div>
        <div className="nav-item"><i className="ti ti-bell" /> Notifications</div>
      </nav>

      <div className="tms-top">
        <div>
          <div className="tms-title">Tiered marketplace</div>
          <div className="tms-sub">Connect tenant Catalog MCPs. Select a tenant to configure it, or add a new one.</div>
        </div>
        <button className="btn primary"><i className="ti ti-plus" /> Add tenant</button>
      </div>

      <div className="tms-tiles">
        <Tile label="Tenants" icon="ti-building-community" value={`${summary.connected}`} sub={`/ ${summary.total} connected`} />
        <Tile label="Total assets" icon="ti-package" value={summary.assets.toLocaleString()} />
        <Tile label="Live MCP sessions" icon="ti-plug-connected" value={`${summary.live}`} sub={`/ ${summary.enabled}`} />
        <Tile label="Needs attention" icon="ti-alert-triangle" value={`${summary.attention}`} warn />
      </div>

      <div className="tms-body">
        <div className="tms-list">
          <div className="tms-list-tools">
            <div className="search">
              <i className="ti ti-search" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${list.length} tenants…`} />
            </div>
            <div className="tms-filters">
              {['all', 'live', 'attention', 'off'].map((f) => (
                <span key={f} className={`fchip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>
                  {f === 'all' ? 'All' : f === 'live' ? 'Live' : f === 'attention' ? 'Needs attention' : 'Off'}
                </span>
              ))}
            </div>
          </div>
          <div className="tms-rows">
            {tenants.loading && <div className="loading">Loading tenants…</div>}
            {visible.map((t) => (
              <div key={t.id} className={`trow ${selected?.id === t.id ? 'sel' : ''}`} onClick={() => setSel(t.id)}>
                <div className="tlogo" style={{ background: t.color + '22', color: t.color }}>{t.abbr}</div>
                <div className="tinfo">
                  <div className="tname">{t.name}</div>
                  <div className="tsub"><span className={`sdot ${t.sync}`} />{t.enabled ? (t.assetCount ? `${t.assetCount} assets` : t.statusLabel) : 'Disabled'}</div>
                </div>
                <Toggle on={t.enabled} onChange={(v) => toggleTenant(t, v)} ariaLabel={`Enable ${t.name}`} />
              </div>
            ))}
          </div>
        </div>

        <div className="tms-detail">
          {selected
            ? <TenantDetail tenant={selected} onManage={() => setManaging(selected)} />
            : <div className="empty"><i className="ti ti-hand-click" />Select a tenant</div>}
        </div>
      </div>
    </div>
  );
}

function Tile({ label, icon, value, sub, warn }) {
  return (
    <div className="tms-tile">
      <div className="tile-l"><i className={`ti ${icon}`} style={warn ? { color: 'var(--text-warning)' } : undefined} /> {label}</div>
      <div className="tile-n">{value} {sub && <small>{sub}</small>}</div>
    </div>
  );
}

function TenantDetail({ tenant, onManage }) {
  const tree = useAsync(() => TaxonomyApi.tree(tenant.id), [tenant.id]);
  if (!tenant.enabled) {
    return <div className="empty"><i className="ti ti-plug-off" /><b>{tenant.name}</b> is disabled<span style={{ fontSize: 11 }}>Enable it to connect its Catalog MCP.</span></div>;
  }
  const total = tenant.assetCount || 1;
  const types = Object.entries(tenant.typeCounts).filter(([, v]) => v > 0);
  return (
    <>
      <div className="d-head">
        <div className="d-logo" style={{ background: tenant.color + '22', color: tenant.color }}>{tenant.abbr}</div>
        <div><div className="d-name">{tenant.name}</div><div className="d-meta"><span className={`sdot ${tenant.sync}`} />{tenant.statusLabel}</div></div>
        <div className="d-actions">
          <button className="btn" onClick={() => TenantApi.sync(tenant.id)}><i className="ti ti-refresh" /> Re-sync</button>
          <button className="btn danger" onClick={() => TenantApi.disconnect(tenant.id)}><i className="ti ti-plug-off" /> Disconnect</button>
        </div>
      </div>

      <div className="d-tiles">
        <div className="d-tile"><div className="d-tile-l">Total assets</div><div className="d-tile-n">{tenant.assetCount.toLocaleString()}</div></div>
        <div className="d-tile"><div className="d-tile-l">Categories</div><div className="d-tile-n">{tenant.categoryCount}</div></div>
        <div className="d-tile"><div className="d-tile-l">Asset types</div><div className="d-tile-n">{types.length}</div></div>
        <div className="d-tile"><div className="d-tile-l">MCP session</div><div className="d-tile-n" style={{ fontSize: 12, paddingTop: 5, color: tenant.sync === 'ok' ? 'var(--text-success)' : 'var(--text-warning)' }}>{tenant.sync === 'ok' ? 'Live' : 'Degraded'}</div></div>
      </div>

      <div className="sec-t">Included by asset type <a className="manage-link" onClick={onManage}>Manage assets →</a></div>
      {types.map(([k, v]) => (
        <div className="tbar" key={k}>
          <div className="tbar-ic"><i className={`ti ${TYPE_ICON[k]}`} /></div>
          <div className="tbar-info">
            <div className="tbar-top"><span>{k}</span><span className="n">{v.toLocaleString()}</span></div>
            <div className="tbar-track"><div className="tbar-fill" style={{ width: `${Math.round((v / total) * 100)}%` }} /></div>
          </div>
          <Toggle on onChange={() => {}} />
        </div>
      ))}

      <div className="sec-t" style={{ marginTop: 16 }}>Categories · L1–Ln <span className="hint">click to expand</span></div>
      <div className="cat-tree">
        {tree.loading && <div className="loading">Loading…</div>}
        {(tree.data ?? []).map((n) => <CatNode key={n.name} node={n} depth={0} />)}
      </div>

      <div className="sec-t" style={{ marginTop: 16 }}>Connection</div>
      <div className="conn">
        <div className="conn-row"><span className="k"><i className="ti ti-link" /> Catalog MCP endpoint</span><span className="v">{tenant.mcpEndpoint}</span></div>
        <div className="conn-row"><span className="k"><i className="ti ti-key" /> Auth</span><span className="v">{tenant.authMethod}</span></div>
        <div className="conn-row"><span className="k"><i className="ti ti-plug-connected" /> Session</span><span className={tenant.sync === 'ok' ? 'badge-ok' : 'badge-warn'}>{tenant.sync === 'ok' ? 'Connected' : 'Reconnecting'}</span></div>
      </div>
    </>
  );
}

function CatNode({ node, depth }) {
  const [open, setOpen] = useState(depth === 0);
  const hasCh = node.children && node.children.length > 0;
  return (
    <>
      <div className="cat-node" style={{ paddingLeft: 12 + depth * 18 }} onClick={() => hasCh && setOpen(!open)}>
        <i className={`ti ${hasCh ? (open ? 'ti-chevron-down' : 'ti-chevron-right') : 'ti-point'}`} style={{ width: 12 }} />
        <i className="ti ti-folder" style={{ color: depth === 0 ? 'var(--text-accent)' : 'var(--text-secondary)' }} />
        <span className="nm">{node.name}</span>
        <span className="lvl">L{node.level}</span>
        <span className="cnt">{node.count}</span>
      </div>
      {hasCh && open && node.children.map((c) => <CatNode key={c.name} node={c} depth={depth + 1} />)}
    </>
  );
}
