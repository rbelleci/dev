import { useState, useCallback } from 'react';
import Badge from '../components/Badge';
import DeepDivePanel from './DeepDivePanel';
import { STAGES, fmt } from '../utils';
import { runDeepDive } from '../utils/deepDiveApi';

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

function DeepDiveButton({ onClick, loading, error }) {
  return (
    <div>
      <button
        onClick={onClick}
        disabled={loading}
        title={error ? `Last error: ${error}` : 'Run a comprehensive AI deep dive on this opportunity'}
        style={{
          padding: '4px 10px', borderRadius: 6, cursor: loading ? 'default' : 'pointer',
          background: loading ? 'rgba(0,212,170,0.06)' : 'rgba(0,212,170,0.12)',
          border: `1px solid ${error ? 'rgba(239,68,68,0.4)' : 'rgba(0,212,170,0.3)'}`,
          color: error ? '#ef4444' : '#00d4aa',
          fontSize: 10, fontWeight: 700, letterSpacing: '0.05em',
          opacity: loading ? 0.7 : 1, transition: 'all 0.15s',
          whiteSpace: 'nowrap',
          display: 'flex', alignItems: 'center', gap: 5,
        }}
      >
        {loading ? (
          <>
            <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⟳</span>
            Researching…
          </>
        ) : error ? (
          <>⚠ Retry</>
        ) : (
          <>🔍 Deep Dive</>
        )}
      </button>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export default function Pipeline({ opps, entities, allContacts, allFields, onRefresh }) {
  const [filter, setFilter] = useState('all');
  const [deepDiveState, setDeepDiveState] = useState({});
  const [openPanel, setOpenPanel] = useState(null);

  const filtered = filter === 'all' ? opps : opps.filter(o => o.stage === filter);

  const handleDeepDive = useCallback(async (opp) => {
    const id = opp.id;
    const cached = deepDiveState[id];
    // Show cached result if less than 30 minutes old
    if (cached?.result && (Date.now() - cached.cachedAt) < 30 * 60 * 1000) {
      const entity = (entities || []).find(e => e.id === opp.entity_id);
      setOpenPanel({ opp, entity, result: cached.result });
      return;
    }

    setDeepDiveState(prev => ({ ...prev, [id]: { loading: true, error: null, result: null, cachedAt: null } }));

    try {
      const entity = (entities || []).find(e => e.id === opp.entity_id);
      const fields = (allFields || []).filter(f => f.entity_id === opp.entity_id);
      const contacts = (allContacts || []).filter(c => c.entity_id === opp.entity_id);

      const result = await runDeepDive(opp, entity, fields, contacts);

      setDeepDiveState(prev => ({
        ...prev,
        [id]: { loading: false, error: null, result, cachedAt: Date.now() },
      }));
      setOpenPanel({ opp, entity, result });
    } catch (err) {
      setDeepDiveState(prev => ({
        ...prev,
        [id]: { loading: false, error: err.message, result: null, cachedAt: null },
      }));
    }
  }, [deepDiveState, entities, allFields, allContacts]);

  const applyDBUpdates = useCallback(async (opp, result) => {
    if (!result?.db_updates) return;
    try {
      const { sb } = await import('../supabase');
      const dbUp = result.db_updates;
      const now = new Date().toISOString().slice(0, 10);

      if (dbUp.opportunity_updates) {
        const oppUp = { last_touched: now };
        if (dbUp.opportunity_updates.stage) oppUp.stage = dbUp.opportunity_updates.stage;
        if (dbUp.opportunity_updates.notes) {
          oppUp.notes = opp.notes
            ? `${opp.notes}\n\n[Deep Dive ${now}] ${dbUp.opportunity_updates.notes}`
            : `[Deep Dive ${now}] ${dbUp.opportunity_updates.notes}`;
        }
        await sb.from('opportunities').update(oppUp).eq('id', opp.id);
      }

      if (dbUp.entity_updates && opp.entity_id) {
        const eUp = {};
        if (dbUp.entity_updates.research_completeness != null) eUp.research_completeness = dbUp.entity_updates.research_completeness;
        if (dbUp.entity_updates.notes) {
          const entity = (entities || []).find(e => e.id === opp.entity_id);
          eUp.notes = entity?.notes
            ? `${entity.notes}\n\n${dbUp.entity_updates.notes}`
            : dbUp.entity_updates.notes;
        }
        if (Object.keys(eUp).length > 0) {
          await sb.from('entities').update(eUp).eq('id', opp.entity_id);
        }
      }

      if ((dbUp.new_contacts || []).length > 0) {
        const toInsert = dbUp.new_contacts
          .filter(c => c.name || c.first_name)
          .map(c => {
            const parts = (c.name || '').split(' ');
            return {
              entity_id: opp.entity_id,
              first_name: c.first_name || parts[0] || '',
              last_name: c.last_name || parts.slice(1).join(' ') || '',
              title: c.title || '',
              role_type: c.role_type || 'informational',
              email: c.email || null,
              phone: c.phone || null,
              influence_level: c.influence_level || 'informational',
              notes: c.notes || null,
            };
          });
        if (toInsert.length > 0) {
          await sb.from('contacts').insert(toInsert);
        }
      }

      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('DB update failed:', err);
    }
  }, [entities, onRefresh]);

  const handleStatusChange = useCallback(async (newStage) => {
    if (!openPanel) return;
    const { opp, result } = openPanel;
    try {
      const { sb } = await import('../supabase');
      const now = new Date().toISOString().slice(0, 10);
      const appendedNotes = opp.notes
        ? `${opp.notes}\n\n[Deep Dive ${now}] ${result.status_reason}`
        : `[Deep Dive ${now}] ${result.status_reason}`;

      await sb.from('opportunities').update({
        stage: newStage,
        outcome: newStage,
        outcome_date: now,
        outcome_notes: result.status_reason,
        notes: appendedNotes,
        last_touched: now,
      }).eq('id', opp.id);

      if (result.db_updates?.entity_updates && opp.entity_id) {
        const eUp = {};
        const eu = result.db_updates.entity_updates;
        if (eu.research_completeness != null) eUp.research_completeness = eu.research_completeness;
        if (eu.notes) {
          const entity = (entities || []).find(e => e.id === opp.entity_id);
          eUp.notes = entity?.notes ? `${entity.notes}\n\n${eu.notes}` : eu.notes;
        }
        if (Object.keys(eUp).length > 0) {
          await sb.from('entities').update(eUp).eq('id', opp.entity_id);
        }
      }

      if (onRefresh) onRefresh();
      setOpenPanel(null);
    } catch (err) {
      console.error('Status update failed:', err);
    }
  }, [openPanel, entities, onRefresh]);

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

      {/* In-progress toast */}
      {Object.values(deepDiveState).some(v => v.loading) && (
        <div style={{
          background: 'rgba(0,212,170,0.06)', border: '1px solid rgba(0,212,170,0.2)',
          borderRadius: 10, padding: '10px 16px', marginBottom: 16,
          fontSize: 12, color: '#00d4aa', display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</span>
          Deep dive in progress — researching via web search (30-60 seconds)…
        </div>
      )}

      {/* Table */}
      <div style={{ background: '#141720', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 150px 120px 140px 80px 80px 110px',
          gap: 12, padding: '12px 20px',
          background: 'rgba(255,255,255,0.03)',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
        }}>
          {['Opportunity', 'Entity', 'Stage', 'Value Range', 'Priority', 'County', ''].map((h, i) => (
            <div key={i} style={{ fontSize: 10, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{h}</div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div style={{ padding: 40, textAlign: 'center', color: '#4b5563', fontSize: 13 }}>No items in this stage.</div>
        )}

        {filtered.map((o, i) => {
          const stageDef = STAGES.find(s => s.key === o.stage);
          const prioColor = o.priority === 'high' ? '#ef4444' : o.priority === 'medium' ? '#f59e0b' : '#6b7280';
          const ddState = deepDiveState[o.id] || {};

          return (
            <div key={o.id} style={{
              display: 'grid', gridTemplateColumns: '1fr 150px 120px 140px 80px 80px 110px',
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
                {ddState.result && (
                  <div style={{ fontSize: 9, color: '#00d4aa', marginTop: 2 }}>
                    ✓ Deep dive ready · {new Date(ddState.cachedAt).toLocaleTimeString()}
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
              <div>
                <DeepDiveButton
                  onClick={() => {
                    if (ddState.result) {
                      const entity = (entities || []).find(e => e.id === o.entity_id);
                      setOpenPanel({ opp: o, entity, result: ddState.result });
                    } else {
                      handleDeepDive(o);
                    }
                  }}
                  loading={ddState.loading}
                  error={ddState.error}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Deep Dive Results Panel */}
      {openPanel && (
        <DeepDivePanel
          result={openPanel.result}
          opportunity={openPanel.opp}
          entity={openPanel.entity}
          onClose={() => {
            applyDBUpdates(openPanel.opp, openPanel.result);
            setOpenPanel(null);
          }}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
}
