import Badge from '../components/Badge';
import StatCard from '../components/StatCard';
import { STAGES, fmt, formatDate, daysUntil } from '../utils';

export default function BondTracker({ entities, opps }) {
  const bonds = [];

  // From entity bond_history JSON field
  entities.forEach(e => {
    let hist = [];
    try { hist = JSON.parse(e.bond_history || '[]'); } catch {}
    hist.forEach(b => {
      if (!b.measure && !b.amount) return;
      bonds.push({
        id: `${e.id}-${b.measure}`,
        entity_name: e.name,
        county: e.county || '—',
        measure: b.measure || '—',
        amount: b.amount || null,
        passed_date: b.passed_date || null,
        ballot_date: b.ballot_date || null,
        status: b.status || 'active',
        notes: b.notes || '',
        source: 'entity',
      });
    });
  });

  // From opportunity bond fields
  opps.forEach(o => {
    if (!o.bond_measure) return;
    const exists = bonds.find(b => b.entity_name === o.entity_name && b.measure === o.bond_measure);
    if (exists) {
      if (!exists.opp_stage) exists.opp_stage = o.stage;
      if (!exists.opp_name) exists.opp_name = o.name;
      return;
    }
    const isUpcoming = !o.bond_passed_date && o.name?.toLowerCase().includes('2026');
    bonds.push({
      id: `opp-${o.id}`,
      entity_name: o.entity_name || '—',
      county: o.county || '—',
      measure: o.bond_measure,
      amount: o.bond_amount || null,
      passed_date: o.bond_passed_date || null,
      ballot_date: o.name?.toLowerCase().includes('june 2026') ? '2026-06-02' : null,
      status: isUpcoming ? 'upcoming' : 'active',
      notes: '',
      opp_name: o.name,
      opp_stage: o.stage,
      source: 'opportunity',
    });
  });

  bonds.sort((a, b) => {
    if (a.status === 'upcoming' && b.status !== 'upcoming') return -1;
    if (b.status === 'upcoming' && a.status !== 'upcoming') return 1;
    return (parseFloat(b.amount) || 0) - (parseFloat(a.amount) || 0);
  });

  const active = bonds.filter(b => b.status === 'active');
  const upcoming = bonds.filter(b => b.status === 'upcoming');
  const totalActive = active.reduce((s, b) => s + (parseFloat(b.amount) || 0), 0);
  const totalUpcoming = upcoming.reduce((s, b) => s + (parseFloat(b.amount) || 0), 0);

  const COL = '1fr 110px 110px 110px 110px 100px';
  const HEADERS_ACTIVE = ['District / Entity', 'County', 'Measure', 'Bond Amount', 'Passed', 'Opp. Stage'];
  const HEADERS_UPCOMING = ['District / Entity', 'County', 'Measure', 'Amount', 'Ballot Date', 'Opp. Stage'];

  const rowBase = {
    display: 'grid', gridTemplateColumns: COL, gap: 12,
    padding: '14px 20px', alignItems: 'center',
    borderBottom: '1px solid rgba(255,255,255,0.05)',
    transition: 'background 0.15s',
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 32 }}>
        <StatCard label="Total Bond Capital" value={totalActive + totalUpcoming} isCurrency accent="#f59e0b" />
        <StatCard label="Active Bonds" value={fmt(totalActive)} sub={`${active.length} measures`} accent="#00d4aa" />
        <StatCard label="Upcoming Votes" value={upcoming.length} sub={fmt(totalUpcoming) + ' pending'} accent="#8b5cf6" />
        <StatCard label="Districts Tracked" value={bonds.length} sub="with bond history" accent="#3b82f6" />
      </div>

      {upcoming.length > 0 && (
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#8b5cf6', boxShadow: '0 0 8px #8b5cf6' }} />
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#8b5cf6' }}>
              Upcoming Ballot Measures
            </span>
          </div>
          <div style={{ background: '#141720', border: '1px solid rgba(139,92,246,0.25)', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ ...rowBase, background: 'rgba(139,92,246,0.08)', borderBottom: '1px solid rgba(139,92,246,0.2)' }}>
              {HEADERS_UPCOMING.map(h => (
                <div key={h} style={{ fontSize: 10, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{h}</div>
              ))}
            </div>
            {upcoming.map(b => {
              const days = b.ballot_date ? daysUntil(b.ballot_date) : null;
              const stageDef = STAGES.find(s => s.key === b.opp_stage);
              return (
                <div key={b.id} style={{ ...rowBase, borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(139,92,246,0.06)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13, color: '#e8eaf0' }}>{b.entity_name}</div>
                    {b.opp_name && <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{b.opp_name.substring(0, 55)}</div>}
                  </div>
                  <div style={{ fontSize: 12, color: '#9ca3af' }}>{b.county}</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#8b5cf6', fontFamily: "'DM Mono', monospace" }}>{b.measure}</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#e8eaf0', fontFamily: "'DM Mono', monospace" }}>{fmt(b.amount)}</div>
                  <div>
                    {b.ballot_date ? (
                      <>
                        <div style={{ fontSize: 12, color: '#e8eaf0' }}>{formatDate(b.ballot_date)}</div>
                        {days !== null && (
                          <div style={{ fontSize: 10, color: days < 90 ? '#f59e0b' : '#6b7280', marginTop: 1 }}>
                            {days > 0 ? `${days}d away` : 'PAST'}
                          </div>
                        )}
                      </>
                    ) : <span style={{ color: '#4b5563', fontSize: 12 }}>TBD</span>}
                  </div>
                  <div>{stageDef ? <Badge label={stageDef.label} color={stageDef.color} /> : <span style={{ color: '#4b5563', fontSize: 12 }}>—</span>}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#00d4aa', boxShadow: '0 0 8px #00d4aa' }} />
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#00d4aa' }}>
            Active Bond Programs
          </span>
        </div>
        <div style={{ background: '#141720', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ ...rowBase, background: 'rgba(0,212,170,0.06)', borderBottom: '1px solid rgba(0,212,170,0.15)' }}>
            {HEADERS_ACTIVE.map(h => (
              <div key={h} style={{ fontSize: 10, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{h}</div>
            ))}
          </div>
          {active.length === 0 && (
            <div style={{ padding: 40, textAlign: 'center', color: '#4b5563', fontSize: 13 }}>
              No active bonds logged yet. Bond info is pulled from opportunity records.
            </div>
          )}
          {active.map(b => {
            const stageDef = STAGES.find(s => s.key === b.opp_stage);
            return (
              <div key={b.id} style={{ ...rowBase }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,212,170,0.04)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13, color: '#e8eaf0' }}>{b.entity_name}</div>
                  {b.opp_name && <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{b.opp_name.substring(0, 55)}</div>}
                </div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>{b.county}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#00d4aa', fontFamily: "'DM Mono', monospace" }}>{b.measure}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#e8eaf0', fontFamily: "'DM Mono', monospace" }}>{fmt(b.amount)}</div>
                <div style={{ fontSize: 12, color: b.passed_date ? '#9ca3af' : '#4b5563' }}>
                  {b.passed_date ? formatDate(b.passed_date) : '—'}
                </div>
                <div>{stageDef ? <Badge label={stageDef.label} color={stageDef.color} /> : <span style={{ color: '#4b5563', fontSize: 12 }}>—</span>}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
