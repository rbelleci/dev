import { useState, useEffect, useCallback } from 'react';
import { sb } from './supabase';
import Dashboard from './pages/Dashboard';
import Pipeline from './pages/Pipeline';
import BondTracker from './pages/BondTracker';
import Entities from './pages/Entities';
import Contacts from './pages/Contacts';

const TABS = [
  { key: 'dashboard', label: 'Dashboard',    icon: '◈' },
  { key: 'pipeline',  label: 'Pipeline',     icon: '⬡' },
  { key: 'bonds',     label: 'Bond Tracker', icon: '◎', badge: 'NEW' },
  { key: 'entities',  label: 'Entities',     icon: '⬡' },
  { key: 'contacts',  label: 'Contacts',     icon: '◉' },
];

export default function App() {
  const [tab, setTab]           = useState('dashboard');
  const [opps, setOpps]         = useState([]);
  const [entities, setEntities] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [fields, setFields]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [refreshed, setRefreshed] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [
        { data: o, error: oe },
        { data: e, error: ee },
        { data: c, error: ce },
        { data: f, error: fe },
      ] = await Promise.all([
        sb.from('opportunities').select('*, entities(name, county)').order('created_at', { ascending: false }),
        sb.from('entities').select('*').order('name'),
        sb.from('contacts').select('*, entities(name)').order('last_name'),
        sb.from('fields').select('*'),
      ]);
      if (oe || ee || ce || fe) throw oe || ee || ce || fe;
      setOpps((o || []).map(x => ({ ...x, entity_name: x.entities?.name, county: x.entities?.county })));
      setEntities(e || []);
      setContacts((c || []).map(x => ({ ...x, entity_name: x.entities?.name })));
      setFields(f || []);
      setRefreshed(new Date().toLocaleTimeString());
    } catch (err) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0d0f14' }}>
      {/* ── Sidebar ── */}
      <aside style={{
        width: 210, background: '#0a0c10',
        borderRight: '1px solid rgba(255,255,255,0.06)',
        display: 'flex', flexDirection: 'column',
        position: 'sticky', top: 0, height: '100vh', flexShrink: 0,
      }}>
        {/* Logo */}
        <div style={{ padding: '22px 18px 18px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 8,
              background: 'linear-gradient(135deg, #00d4aa, #0070f3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13, fontWeight: 800, color: '#fff', flexShrink: 0,
            }}>TW</div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#e8eaf0', letterSpacing: '0.05em' }}>TWIP</div>
              <div style={{ fontSize: 9, color: '#4b5563', letterSpacing: '0.12em', textTransform: 'uppercase' }}>TenCate West</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ padding: '14px 10px', flex: 1, overflowY: 'auto' }}>
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)} style={{
              display: 'flex', alignItems: 'center', gap: 10, width: '100%',
              padding: '9px 10px', borderRadius: 8, marginBottom: 2,
              background: tab === t.key ? 'rgba(0,212,170,0.1)' : 'transparent',
              border: tab === t.key ? '1px solid rgba(0,212,170,0.2)' : '1px solid transparent',
              cursor: 'pointer', transition: 'all 0.15s',
              color: tab === t.key ? '#00d4aa' : '#6b7280',
              fontSize: 12, fontWeight: tab === t.key ? 600 : 400,
              textAlign: 'left',
            }}>
              <span style={{ fontSize: 14 }}>{t.icon}</span>
              {t.label}
              {t.badge && (
                <span style={{
                  marginLeft: 'auto', background: '#8b5cf630', color: '#8b5cf6',
                  fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 4,
                }}>{t.badge}</span>
              )}
            </button>
          ))}
        </nav>

        {/* Refresh */}
        <div style={{ padding: '14px 14px 18px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <button onClick={load} disabled={loading} style={{
            width: '100%', padding: '8px', borderRadius: 8, cursor: loading ? 'default' : 'pointer',
            background: 'rgba(0,212,170,0.08)', border: '1px solid rgba(0,212,170,0.2)',
            color: '#00d4aa', fontSize: 11, fontWeight: 600,
            opacity: loading ? 0.5 : 1, transition: 'opacity 0.15s',
          }}>
            {loading ? '⟳ Loading…' : '↻ Refresh'}
          </button>
          {refreshed && (
            <div style={{ fontSize: 9, color: '#374151', marginTop: 6, textAlign: 'center' }}>
              Updated {refreshed}
            </div>
          )}
        </div>
      </aside>

      {/* ── Main content ── */}
      <main style={{ flex: 1, overflow: 'auto' }}>
        <div style={{ padding: '28px 36px', maxWidth: 1400, margin: '0 auto' }}>
          {/* Page header */}
          <div style={{ marginBottom: 28, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: '#e8eaf0' }}>
              {TABS.find(t => t.key === tab)?.label}
            </h1>
            <div style={{ fontSize: 11, color: '#374151' }}>
              {opps.length} opps · {entities.length} entities · {contacts.length} contacts
            </div>
          </div>

          {/* Error state */}
          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 10, padding: '14px 20px', marginBottom: 24, color: '#fca5a5', fontSize: 13,
            }}>
              ⚠ Error loading data: {error}
            </div>
          )}

          {/* Loading state */}
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: '#374151', fontSize: 13 }}>
              <div>
                <div style={{ marginBottom: 8, textAlign: 'center', fontSize: 20 }}>⟳</div>
                Loading live data from Supabase…
              </div>
            </div>
          ) : (
            <>
              {tab === 'dashboard' && <Dashboard opps={opps} contacts={contacts} entities={entities} />}
              {tab === 'pipeline'  && <Pipeline  opps={opps} entities={entities} allContacts={contacts} allFields={fields} onRefresh={load} />}
              {tab === 'bonds'     && <BondTracker entities={entities} opps={opps} />}
              {tab === 'entities'  && <Entities  entities={entities} />}
              {tab === 'contacts'  && <Contacts  contacts={contacts} />}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
