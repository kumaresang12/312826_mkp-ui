// ── Tiered marketplace settings (V1) ──
// The earlier layout: master toggle gates a per-tenant list; each tenant expands
// to asset-type toggles + category toggles. No category tree / no manage drill-in.
// Kept for reference / A-B. Binds to: TenantApi.list/patch.
import { useState } from 'react';
import { TenantApi } from '../api';
import { useAsync } from '../hooks';
import { Toggle } from './Toggle';
import './TieredMarketplaceSettingsV1.css';

const TYPE_ICON = {
  agent: 'ti-robot', mcp: 'ti-plug', skill: 'ti-wand', workflow: 'ti-git-branch',
};

export function TieredMarketplaceSettingsV1() {
  const tenants = useAsync(() => TenantApi.list(), []);
  const [master, setMaster] = useState(true);
  const [expanded, setExpanded] = useState(null);

  const list = tenants.data ?? [];
  const active = list.filter((t) => t.enabled).length;
  const assets = list.filter((t) => t.enabled).reduce((s, t) => s + t.assetCount, 0);

  const toggleTenant = async (t, enabled) => {
    await TenantApi.patch(t.id, { enabled }); tenants.reload();
  };

  return (
    <div className="rai tms1">
      <nav className="tabnav">
        <div className="nav-item"><i className="ti ti-hierarchy" /> Process hierarchy</div>
        <div className="nav-item"><i className="ti ti-shield" /> IAM &amp; RBAC</div>
        <div className="nav-item"><i className="ti ti-player-play" /> Runtime</div>
        <div className="nav-item"><i className="ti ti-circle-check" /> Validation</div>
        <div className="nav-item active"><i className="ti ti-building-community" /> Tiered marketplace</div>
        <div className="nav-item"><i className="ti ti-bell" /> Notifications</div>
      </nav>

      <div className="tms1-main">
        <div className="tms1-title">Tiered marketplace</div>
        <div className="tms1-sub">Control which tenant catalogs are aggregated into the marketplace.</div>

        <div className={`master ${master ? 'on' : ''}`}>
          <div className="master-left">
            <div className={`master-icon ${master ? 'on' : ''}`}><i className="ti ti-building-community" /></div>
            <div>
              <div className="master-label">Tiered marketplace
                <span className={`pill ${master ? 'on' : 'off'}`}>{master ? 'Enabled' : 'Disabled'}</span>
              </div>
              <div className="master-desc">Aggregate asset catalogs from multiple tenants into a single unified view.</div>
            </div>
          </div>
          <Toggle on={master} onChange={setMaster} ariaLabel="Enable tiered marketplace" />
        </div>

        {!master
          ? <div className="banner"><i className="ti ti-info-circle" /> Enable tiered marketplace above to configure tenants.</div>
          : (
            <div className="cfg">
              <div className="summary"><i className="ti ti-building-community" />
                <span><b>{active}</b> of <b>{list.length}</b> tenants active</span>
                <span className="right">{assets.toLocaleString()} total assets</span>
              </div>
              {tenants.loading && <div className="loading">Loading…</div>}
              {list.map((t) => (
                <div key={t.id} className={`tcard ${t.enabled ? 'on' : ''}`}>
                  <div className="tcard-head" onClick={() => t.enabled && setExpanded(expanded === t.id ? null : t.id)}>
                    <div className="tlogo" style={{ background: t.color + '22', color: t.color }}>{t.abbr}</div>
                    <div className="tinfo">
                      <div className="tname">{t.name}</div>
                      <div className="tsub"><span className={`sdot ${t.sync}`} />{t.statusLabel}</div>
                    </div>
                    <div className="tstats">
                      <div className="stat-col"><div className="n">{t.assetCount}</div><div className="l">assets</div></div>
                      <div className="stat-col"><div className="n">{Object.values(t.typeCounts).filter((v) => v > 0).length}</div><div className="l">types</div></div>
                    </div>
                    {t.enabled && <i className={`ti ${expanded === t.id ? 'ti-chevron-up' : 'ti-chevron-down'}`} />}
                    <Toggle on={t.enabled} onChange={(v) => toggleTenant(t, v)} ariaLabel={`Enable ${t.name}`} />
                  </div>
                  {expanded === t.id && t.enabled && (
                    <div className="tcard-body">
                      <div className="body-label">Asset types included</div>
                      <div className="chips">
                        {Object.keys(t.typeCounts).map((k) => (
                          <span key={k} className={`at-chip ${t.typeCounts[k] > 0 ? 'on' : ''}`}>
                            <i className={`ti ${TYPE_ICON[k]}`} /> {k}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <div className="save-row">
                <button className="btn">Discard</button>
                <button className="btn primary">Save changes</button>
              </div>
            </div>
          )}
      </div>
    </div>
  );
}
