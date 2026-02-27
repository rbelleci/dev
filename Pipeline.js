import { useState } from 'react';
import Badge from '../components/Badge';
import { REL_COLORS } from '../utils';

export default function Entities({ entities }) {
  const [search, setSearch] = useState('');
  const filtered = entities.filter(e =>
    !search || e.name?.toLowerCase().includes(search.toLowerCase()) || e.county?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search entities…"
          style={{
            background: '#141720', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 8, padding: '9px 14px', fontSize: 13, color: '#e8eaf0',
            width: 280, outline: 'none',
          }}
        />
      </div>
      <div style={{ background: '#141720', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 120px 140px 100px 80px',
          gap: 12, padding: '12px 20px',
          background: 'rgba(255,255,255,0.03)',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
        }}>
          {['Entity', 'County', 'Type', 'Relationship', 'Research'].map(h => (
            <div key={h} style={{ fontSize: 10, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{h}</div>
          ))}
        </div>
        {filtered.length === 0 && (
          <div style={{ padding: 40, textAlign: 'center', color: '#4b5563', fontSize: 13 }}>No entities found.</div>
        )}
        {filtered.map((e, i) => {
          const relColor = REL_COLORS[e.relationship_status] || '#6b7280';
          const resNum = parseInt(e.research_completeness) || 0;
          const resColor = resNum >= 75 ? '#10b981' : resNum >= 40 ? '#f59e0b' : '#ef4444';
          return (
            <div key={e.id} style={{
              display: 'grid', gridTemplateColumns: '1fr 120px 140px 100px 80px',
              gap: 12, padding: '12px 20px', alignItems: 'center',
              borderBottom: i < filtered.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
              transition: 'background 0.15s',
            }}
              onMouseEnter={ev => ev.currentTarget.style.background = 'rgba(255,255,255,0.025)'}
              onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}>
              <div style={{ fontWeight: 600, fontSize: 13, color: '#e8eaf0' }}>{e.name}</div>
              <div style={{ fontSize: 12, color: '#9ca3af' }}>{e.county || '—'}</div>
              <div style={{ fontSize: 11, color: '#6b7280', textTransform: 'capitalize' }}>
                {(e.type || '').replace(/_/g, ' ')}
              </div>
              <div>{e.relationship_status && <Badge label={e.relationship_status.replace(/_/g, ' ')} color={relColor} />}</div>
              <div style={{ fontSize: 12, color: resColor, fontFamily: "'DM Mono', monospace" }}>
                {resNum > 0 ? `${resNum}%` : '—'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
