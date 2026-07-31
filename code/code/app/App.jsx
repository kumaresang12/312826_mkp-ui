import { BrowserRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import CatalogPage from '../react-standalone/CatalogPage';
import ManageAssets from '../react-standalone/ManageAssets';
import TieredMarketplaceSettings from '../react-standalone/TieredMarketplaceSettings';

const TABS = [
  { path: '/settings', label: 'Settings' },
  { path: '/catalog',  label: 'Catalog' },
  { path: '/manage',   label: 'Manage assets' },
];

const navStyle = ({ isActive }) => ({
  fontSize: 13, padding: '6px 14px', borderRadius: 8, cursor: 'pointer',
  border: '0.5px solid rgba(20,40,40,.15)', textDecoration: 'none',
  background: isActive ? '#0d9488' : 'transparent',
  color: isActive ? '#fff' : 'inherit',
});

export default function App() {
  return (
    <BrowserRouter>
      <div style={{ fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif' }}>

        {/* ── Nav bar ── */}
        <nav style={{
          display: 'flex', gap: 8, padding: '10px 16px',
          position: 'sticky', top: 0, zIndex: 100,
          background: '#ffffff', borderBottom: '0.5px solid rgba(20,40,40,.12)',
        }}>
          {TABS.map((t) => (
            <NavLink key={t.path} to={t.path} style={navStyle}>
              {t.label}
            </NavLink>
          ))}
        </nav>

        {/* ── Routes ── */}
        <div style={{ padding: 16 }}>
          <Routes>
            {/* default redirect */}
            <Route path="/" element={<Navigate to="/settings" replace />} />

            {/* Settings — tenant list + category tree + connection details */}
            <Route path="/settings" element={<TieredMarketplaceSettings />} />

            {/* Catalog — end-user marketplace with federated tenant cards */}
            <Route path="/catalog" element={<CatalogPage />} />

            {/* Manage assets — review, approve, enable/disable per tenant */}
            <Route path="/manage" element={<ManageAssets />} />

            {/* catch-all → back to settings */}
            <Route path="*" element={<Navigate to="/settings" replace />} />
          </Routes>
        </div>

      </div>
    </BrowserRouter>
  );
}
