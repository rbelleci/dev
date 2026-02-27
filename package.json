import Badge from '../components/Badge';
import StatCard from '../components/StatCard';
import { STAGES, fmt } from '../utils';

function SectionTitle({ children }) {
  return (
    <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 14 }}>
      {children}
    </div>
  );
}

export default function Dashboard({ opps, contacts, entities }) {
  const active = opps.filter(o => !['won', 'lost'].includes(o.stage));
  const won = opps.filter(o => o.stage === 'won');
  const totalValue = active.reduce((s, o) => s + ((parseFloat(o.value_low) + parseFloat(o.value_high || o.value_low)) / 2 || 0), 0);
  const wonValue = won.reduce((s, o) => s + (parseFloat(o.value_high) || parseFloat(o.value_low) || 0), 0);

  const stageGroups = STAGES.slice(0, 5).map(s => ({
    ...s,
    items: opps.filter(o => o.stage === s.key),
  }));

  const highPriority = active.filter(o => o.priority === 'high').slice(0, 8);

  const needsAttention = active.filter(o => {
    if (!o.last_touched) return true;
    const days = (new Date() - new Date(o.last_touched)) / (1000 * 60 * 60 * 24);
    return days > 30;
  });

  return (
    <div>
      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 32 }}>
        <StatCard label="Active Pipeline" value={totalValue} isCurrency sub={`${active.length} opportunities`} accent="#00d4aa" />
        <StatCard label="Won Revenue" value={wonValue} isCurrency sub={`${won.length} closed`} accent="#10b981" />
        <StatCard label="Entities Tracked" value={entities.length} accent="#3b82f6" />
        <StatCard label="Contacts" value={contacts.length} accent="#f59e0b" />
      </div>

      {/* Needs attention alert */}
      {needsAttention.length > 0 && (
        <div style={{
          background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)',
          borderRadius: 10, padding: '12px 18px', marginBottom: 28,
          display: 'flex', alignItems: 'center', gap: 12,
        }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', boxShadow: '0 0 8px #ef4444', flexShrink: 0 }} />
          <div style={{ fontSize: 12, color: '#fca5a5' }}>
            <strong>{needsAttention.length} opportunities</strong> haven't been touched in 30+ days —{' '}
            {needsAttention.slice(0, 3).map(o => o.name).join(', ')}
            {needsAttention.length > 3 && ` +${needsAttention.length - 3} more`}
          </div>
        </div>
      )}

      {/* Pipeline by stage */}
      <div style={{ marginBottom: 32 }}>
        <SectionTitle>Pipeline by Stage</SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12 }}>
          {stageGroups.map(s => (
            <div key={s.key} style={{
              background: '#141720', border: `1px solid ${s.color}30`,
              borderRadius: 10, padding: '14px 16px', position: 'relative', overflow: 'hidden',
            }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: s.color }} />
              <div style={{ fontSize: 10, color: s.color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
                {s.label}
              </div>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#e8eaf0', fontFamily: "'DM Mono', monospace" }}>
                {s.items.length}
              </div>
              <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                {fmt(s.items.reduce((sum, o) => sum + ((parseFloat(o.value_low) + parseFloat(o.value_high || o.value_low)) / 2 || 0), 0))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* High priority */}
      <SectionTitle>High Priority Opportunities</SectionTitle>
      <div style={{ background: '#141720', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, overflow: 'hidden', marginBottom: 32 }}>
        {highPriority.length === 0 && (
          <div style={{ padding: 32, color: '#6b7280', fontSize: 13 }}>No high priority items.</div>
        )}
        {highPriority.map((o, i) => {
          const stageDef = STAGES.find(s => s.key === o.stage);
          return (
            <div key={o.id} style={{
              display: 'grid', gridTemplateColumns: '1fr 140px 130px 80px',
              gap: 12, padding: '14px 20px', alignItems: 'center',
              borderBottom: i < highPriority.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
              transition: 'background 0.15s',
            }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.025)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13, color: '#e8eaf0' }}>{o.name}</div>
                <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{o.entity_name} · {o.county}</div>
              </div>
              <div>{stageDef && <Badge label={stageDef.label} color={stageDef.color} />}</div>
              <div style={{ fontSize: 12, color: '#9ca3af', fontFamily: "'DM Mono', monospace" }}>
                {fmt(o.value_low)}–{fmt(o.value_high)}
              </div>
              <Badge label="HIGH" color="#ef4444" />
            </div>
          );
        })}
      </div>

      {/* Won deals */}
      {won.length > 0 && (
        <>
          <SectionTitle>Won Deals</SectionTitle>
          <div style={{ background: '#141720', border: '1px solid rgba(16,185,129,0.15)', borderRadius: 12, overflow: 'hidden' }}>
            {won.map((o, i) => (
              <div key={o.id} style={{
                display: 'grid', gridTemplateColumns: '1fr 140px 130px',
                gap: 12, padding: '14px 20px', alignItems: 'center',
                borderBottom: i < won.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
              }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13, color: '#e8eaf0' }}>{o.name}</div>
                  <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{o.entity_name}</div>
                </div>
                <Badge label="WON" color="#10b981" />
                <div style={{ fontSize: 12, color: '#9ca3af', fontFamily: "'DM Mono', monospace" }}>
                  {fmt(o.value_low)}–{fmt(o.value_high)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
