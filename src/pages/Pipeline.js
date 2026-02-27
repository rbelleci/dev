import { useState } from 'react';
import Badge from '../components/Badge';
import { STAGES, fmt } from '../utils';

function FilterBtn({ active, label, count, color, onClick }) {
  return (
    <button onClick={onClick} style={{
      background: active ? color + '20' : 'rgba(255,255,255,0.04)',
      border: `1px solid ${active ? color + '60' : 'rgba(255,255,255,0.08)'}`,
      borderRadius: 20, padding: '5px 14px', cursor: 'pointer',
      fontSize: 11, fontWeight: 600, color: active ? color : '#6b7280',
      display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.15s',
    }}>
      {label}
      <span style={{
        background: active ? color + '30' : 'rgba(255,255,255,0.06)',
        borderRadius: 10, padding: '1px 6px', fontSize: 10,
      }}>{count}</span>
    </button>
  );
}

export default function Pipeline({ opps }) {
  const [filter, setFilter] = useState('all');
  const filtered = filter === 'all' ? opps : opps.filter(o => o.stage === filter);

  return (
    <div>
      {/* Filter bar */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        <FilterBtn active={filter === 'all'} label="All" count={opps.length} color="#6b7280" onClick={() => setFilter('all')} />
        {STAGES.map(s => (
          <FilterBtn key={s.key} active={filter === s.key} label={s.label}
            count={opps.filter(o => o.stage === s.key).length} color={s.color}
            onClick={() => setFilter(s.key)} />
        ))}
      </div>

      {/* Table */}
      <div style={{ background: '#141720', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 150px 120px 140px 80px 80px',
          gap: 12, padding: '12px 20px',
          background: 'rgba(255,255,255,0.03)',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
        }}>
          {['Opportunity', 'Entity', 'Stage', 'Value Range', 'Priority', 'County'].map(h => (
            <div key={h} style={{ fontSize: 10, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{h}</div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div style={{ padding: 40, textAlign: 'center', color: '#4b5563', fontSize: 13 }}>No items in this stage.</div>
        )}

        {filtered.map((o, i) => {
          const stageDef = STAGES.find(s => s.key === o.stage);
          const prioColor = o.priority === 'high' ? '#ef4444' : o.priority === 'medium' ? '#f59e0b' : '#6b7280';
          return (
            <div key={o.id} style={{
              display: 'grid', gridTemplateColumns: '1fr 150px 120px 140px 80px 80px',
              gap: 12, padding: '13px 20px', alignItems: 'center',
              borderBottom: i < filtered.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
              transition: 'background 0.15s',
            }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.025)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13, color: '#e8eaf0' }}>{o.name}</div>
                {o.bond_measure && (
                  <div style={{ fontSize: 10, color: '#8b5cf6', marginTop: 3 }}>
                    Bond: {o.bond_measure}{o.bond_amount ? ` · ${fmt(o.bond_amount)}` : ''}
                  </div>
                )}
                {o.rfp_expected_date && (
                  <div style={{ fontSize: 10, color: '#f59e0b', marginTop: 2 }}>
                    RFP: {new Date(o.rfp_expected_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                  </div>
                )}
              </div>
              <div style={{ fontSize: 12, color: '#9ca3af' }}>{o.entity_name || '—'}</div>
              <div>{stageDef && <Badge label={stageDef.label} color={stageDef.color} />}</div>
              <div style={{ fontSize: 12, color: '#9ca3af', fontFamily: "'DM Mono', monospace" }}>
                {fmt(o.value_low)}{o.value_high && o.value_high !== o.value_low ? `–${fmt(o.value_high)}` : ''}
              </div>
              <div><Badge label={o.priority || '—'} color={prioColor} /></div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>{o.county || '—'}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
