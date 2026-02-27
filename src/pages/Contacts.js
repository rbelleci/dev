import { useState } from 'react';
import Badge from '../components/Badge';
import { INF_COLORS } from '../utils';

export default function Contacts({ contacts }) {
  const [search, setSearch] = useState('');
  const filtered = contacts.filter(c =>
    !search ||
    `${c.first_name} ${c.last_name}`.toLowerCase().includes(search.toLowerCase()) ||
    c.entity_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search contacts…"
          style={{
            background: '#141720', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 8, padding: '9px 14px', fontSize: 13, color: '#e8eaf0',
            width: 280, outline: 'none',
          }}
        />
      </div>
      <div style={{ background: '#141720', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{
          display: 'grid', gridTemplateColumns: '170px 1fr 160px 120px 120px',
          gap: 12, padding: '12px 20px',
          background: 'rgba(255,255,255,0.03)',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
        }}>
          {['Name', 'Organization', 'Role', 'Influence', 'Last Contact'].map(h => (
            <div key={h} style={{ fontSize: 10, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{h}</div>
          ))}
        </div>
        {filtered.length === 0 && (
          <div style={{ padding: 40, textAlign: 'center', color: '#4b5563', fontSize: 13 }}>No contacts found.</div>
        )}
        {filtered.map((c, i) => {
          const infColor = INF_COLORS[c.influence_level] || '#6b7280';
          return (
            <div key={c.id} style={{
              display: 'grid', gridTemplateColumns: '170px 1fr 160px 120px 120px',
              gap: 12, padding: '12px 20px', alignItems: 'center',
              borderBottom: i < filtered.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
              transition: 'background 0.15s',
            }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.025)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13, color: '#e8eaf0' }}>
                  {c.first_name} {c.last_name}
                </div>
                {c.email && <div style={{ fontSize: 10, color: '#4b5563', marginTop: 2 }}>{c.email}</div>}
              </div>
              <div style={{ fontSize: 12, color: '#9ca3af' }}>{c.entity_name || '—'}</div>
              <div style={{ fontSize: 11, color: '#6b7280', textTransform: 'capitalize' }}>
                {(c.role_type || '').replace(/_/g, ' ')}
              </div>
              <div>{c.influence_level && <Badge label={c.influence_level.replace(/_/g, ' ')} color={infColor} />}</div>
              <div style={{ fontSize: 11, color: '#4b5563' }}>
                {c.last_contact_date ? new Date(c.last_contact_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
