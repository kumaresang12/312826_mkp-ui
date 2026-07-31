// ── Manage / review assets for a tenant ──
// Binds to: AssetApi.list(), AssetApi.patch(), AssetApi.bulk(), ChangeApi.list().
// Works standalone (route) OR embedded inside the settings detail pane.
import { useMemo, useState } from 'react';
import { AssetApi, ChangeApi } from '../api';
import { useAsync, usePolling } from '../hooks';
import { Toggle } from './Toggle';
import './ManageAssets.css';

const TYPE_ICON = {
  agent: 'ti-robot', mcp: 'ti-plug', skill: 'ti-wand', workflow: 'ti-git-branch',
};
const TABS = [
  { key: 'all', label: 'All' }, { key: 'active', label: 'Active' },
  { key: 'pending', label: 'Pending review' }, { key: 'deprecated', label: 'Deprecated' },
  { key: 'removed', label: 'Removed' },
];

export function ManageAssets({ tenantId, tenantName, onBack }) {
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [selected, setSelected] = useState(new Set());

  const assets = useAsync(
    () => AssetApi.list({ tenant: tenantId, pageSize: 200 }).then((r) => r.items),
    [tenantId],
  );
  const changes = usePolling(() => ChangeApi.list(tenantId), 15000);

  const rows = assets.data ?? [];
  const categories = useMemo(
    () => [...new Set(rows.map((a) => a.categoryPath[0]).filter(Boolean))],
    [rows],
  );
  const visible = rows.filter((a) =>
    (tab === 'all' || a.status === tab || (tab === 'active' && a.status === 'updated')) &&
    (!q || a.name.toLowerCase().includes(q.toLowerCase())) &&
    (cat === 'all' || a.categoryPath[0] === cat),
  );
  const pendingCount = rows.filter((a) => a.status === 'pending').length;

  const toggleSel = (urn) =>
    setSelected((s) => { const n = new Set(s); n.has(urn) ? n.delete(urn) : n.add(urn); return n; });

  const bulk = async (action) => {
    await AssetApi.bulk({ urns: [...selected], action });
    setSelected(new Set()); assets.reload();
  };
  const approve = async (urn) => {
    await AssetApi.patch(urn, { status: 'active', enabled: true }); assets.reload();
  };
  const setEnabled = async (urn, enabled) => {
    await AssetApi.patch(urn, { enabled });
  };

  return (
    <div className="rai mgr">
      <div className="mgr-bc">
        {onBack
          ? <a onClick={onBack}><i className="ti ti-arrow-left" /> Back to tenant</a>
          : <a><i className="ti ti-arrow-left" /> Tiered marketplace</a>}
        <i className="ti ti-chevron-right" /><span>{tenantName}</span>
        <i className="ti ti-chevron-right" /><span className="cur">Manage assets</span>
      </div>

      {pendingCount > 0 && (
        <div className="mgr-pend">
          <i className="ti ti-clock-hour-4" />
          <span><b>{pendingCount} assets pending review.</b> They stay hidden until approved.</span>
          <button className="btn" onClick={() => setTab('pending')}>Review all</button>
        </div>
      )}

      <div className="mgr-tb">
        <div className="search" style={{ flex: 1 }}>
          <i className="ti ti-search" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${rows.length} assets…`} />
        </div>
        <select className="btn" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="mgr-stabs">
        {TABS.map((t) => {
          const n = rows.filter((a) => t.key === 'all' ? true
            : t.key === 'active' ? (a.status === 'active' || a.status === 'updated')
            : a.status === t.key).length;
          return (
            <div key={t.key} className={`mgr-stab ${tab === t.key ? 'active' : ''}`}
              onClick={() => { setTab(t.key); setSelected(new Set()); }}>
              {t.label}<span className="cnt">{n}</span>
            </div>
          );
        })}
      </div>

      {selected.size > 0 && (
        <div className="mgr-bulk">
          <span>{selected.size} selected</span>
          <div className="mgr-bulk-actions">
            <button className="btn primary" onClick={() => bulk('approve')}>Approve</button>
            <button className="btn" onClick={() => bulk('enable')}>Enable</button>
            <button className="btn" onClick={() => bulk('disable')}>Disable</button>
          </div>
        </div>
      )}

      <div className="mgr-split">
        <div className="mgr-left">
          <div className="mgr-thead">
            <div /><div>Asset</div><div>Type</div><div>Version</div><div>Status</div><div style={{ textAlign: 'right' }}>Action</div>
          </div>
          {assets.loading && <div className="loading">Loading assets…</div>}
          {visible.map((a) => (
            <Row key={a.urn} a={a}
              selected={selected.has(a.urn)}
              onSelect={() => toggleSel(a.urn)}
              onApprove={() => approve(a.urn)}
              onToggle={(v) => setEnabled(a.urn, v)} />
          ))}
        </div>
        <div className="mgr-feed">
          <div className="mgr-feed-h"><i className="ti ti-history" /> Recent changes</div>
          <div className="mgr-feed-body">
            {(changes ?? []).map((c) => (
              <div key={c.id} className="fitem">
                <div className="fitem-act">{c.action}</div>
                <div className="fitem-name">{c.assetName} · {c.detail}</div>
                <div className="fitem-time">{new Date(c.at).toLocaleTimeString()}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ a, selected, onSelect, onApprove, onToggle }) {
  const pending = a.status === 'pending';
  const removed = a.status === 'removed';
  return (
    <div className={`mgr-row ${removed ? 'removed' : ''}`}>
      <div className={`cbx ${selected ? 'on' : ''}`} onClick={onSelect}>{selected && <i className="ti ti-check" />}</div>
      <div className="min0">
        <div className={`a-name ${removed ? 'strike' : ''}`}>{a.name}</div>
        <div className="a-cat"><i className="ti ti-folder" /> {a.categoryPath.join(' › ')}</div>
      </div>
      <div className="tp"><i className={`ti ${TYPE_ICON[a.type]}`} /> {a.type}</div>
      <div className="ver">
        {a.previousVersion
          ? <><span className="old">{a.previousVersion}</span><i className="ti ti-arrow-right" /><span className="bump">{a.version}</span></>
          : <>v{a.version}</>}
      </div>
      <div><StatusPill status={a.status} /></div>
      <div className="act">
        {pending ? <button className="iconbtn ok" onClick={onApprove} title="Approve"><i className="ti ti-check" /></button>
          : removed ? null
          : <Toggle on={a.enabled} onChange={onToggle} />}
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  const map = {
    active: ['active', 'Active'], updated: ['updated', 'Updated'],
    pending: ['pending', 'Pending'], deprecated: ['deprecated', 'Deprecated'],
    removed: ['removed', 'Removed at source'],
  };
  const [cls, label] = map[status];
  return <span className={`stat ${cls}`}>{label}</span>;
}
