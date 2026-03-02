import { useState } from 'react';
import Badge from '../components/Badge';
import { generateDeepDivePDF } from '../utils/pdfGenerator';

const C = {
  bg:      '#0d0f14',
  card:    '#141720',
  border:  'rgba(255,255,255,0.07)',
  teal:    '#00d4aa',
  text:    '#e8eaf0',
  muted:   '#6b7280',
  danger:  '#ef4444',
  warning: '#f59e0b',
  success: '#10b981',
};

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        marginBottom: 10, paddingBottom: 6,
        borderBottom: `1px solid ${C.border}`,
      }}>
        <div style={{ width: 2, height: 14, background: C.teal, borderRadius: 1 }} />
        <div style={{ fontSize: 10, fontWeight: 700, color: C.teal, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          {title}
        </div>
      </div>
      {children}
    </div>
  );
}

function KV({ label, value, valueColor }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 6 }}>
      <div style={{ fontSize: 11, color: C.muted, flexShrink: 0, minWidth: 120 }}>{label}</div>
      <div style={{ fontSize: 11, color: valueColor || C.text, textAlign: 'right', fontWeight: 500 }}>{value || '—'}</div>
    </div>
  );
}

function StatusBadge({ rec }) {
  const color = rec === 'active' ? C.success : rec === 'lost' ? C.danger : C.muted;
  const label = rec === 'active' ? '🟢 Active' : rec === 'lost' ? '🔴 Lost' : '⚫ Dead';
  return <Badge label={label} color={color} size="lg" />;
}

function ConfidenceIndicator({ level }) {
  const map = { high: { color: C.success, label: 'High' }, medium: { color: C.warning, label: 'Medium' }, low: { color: C.danger, label: 'Low' } };
  const { color, label } = map[level] || { color: C.muted, label: level || '—' };
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
      <span style={{ fontSize: 11, color, fontWeight: 600 }}>{label}</span>
    </div>
  );
}

export default function DeepDivePanel({ result, opportunity, entity, onClose, onStatusChange }) {
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState(null);
  const [statusConfirm, setStatusConfirm] = useState(
    result?.status_recommendation && result.status_recommendation !== 'active'
  );

  const handleDownloadPDF = async () => {
    setPdfLoading(true);
    setPdfError(null);
    try {
      await generateDeepDivePDF(result, opportunity, entity);
    } catch (err) {
      setPdfError(err.message);
    } finally {
      setPdfLoading(false);
    }
  };

  if (!result) return null;

  const rec = result.status_recommendation;
  const recColor = rec === 'active' ? C.success : rec === 'lost' ? C.danger : C.muted;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end',
    }}>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(2px)' }}
      />

      {/* Panel */}
      <div style={{
        position: 'relative', width: 540, height: '100vh',
        background: C.bg, borderLeft: `1px solid ${C.border}`,
        overflowY: 'auto', display: 'flex', flexDirection: 'column',
        animation: 'slideIn 0.2s ease-out',
      }}>
        <style>{`
          @keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
        `}</style>

        {/* Header */}
        <div style={{
          padding: '20px 24px 16px',
          borderBottom: `1px solid ${C.border}`,
          background: C.card,
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ fontSize: 10, color: C.teal, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>
                Deep Dive
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.text, lineHeight: 1.3 }}>
                {opportunity?.name}
              </div>
              <div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}>
                {entity?.name || opportunity?.entity_name} · {opportunity?.county}
              </div>
            </div>
            <button onClick={onClose} style={{
              background: 'transparent', border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 6, padding: '6px 10px', cursor: 'pointer',
              color: C.muted, fontSize: 13, flexShrink: 0,
            }}>✕</button>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <button
              onClick={handleDownloadPDF}
              disabled={pdfLoading}
              style={{
                flex: 1, padding: '9px 14px', borderRadius: 8, cursor: pdfLoading ? 'default' : 'pointer',
                background: `${C.teal}15`, border: `1px solid ${C.teal}40`,
                color: C.teal, fontSize: 12, fontWeight: 600,
                opacity: pdfLoading ? 0.6 : 1, transition: 'opacity 0.15s',
              }}
            >
              {pdfLoading ? '⟳ Generating PDF…' : '⬇ Download Executive Summary PDF'}
            </button>
            <button onClick={onClose} style={{
              padding: '9px 14px', borderRadius: 8, cursor: 'pointer',
              background: 'rgba(255,255,255,0.04)', border: `1px solid ${C.border}`,
              color: C.muted, fontSize: 12,
            }}>Close</button>
          </div>
          {pdfError && (
            <div style={{ marginTop: 8, fontSize: 11, color: C.danger }}>{pdfError}</div>
          )}
        </div>

        {/* Status Change Alert */}
        {statusConfirm && (
          <div style={{
            margin: '16px 24px 0',
            background: `${recColor}10`,
            border: `1px solid ${recColor}40`,
            borderRadius: 10, padding: '14px 16px',
          }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: recColor, marginBottom: 6 }}>
              {rec === 'lost' ? '🔴 Research indicates this project was lost' : '⚫ Research indicates this project is dead'}
            </div>
            <div style={{ fontSize: 11, color: C.text, marginBottom: 10 }}>
              {result.status_reason}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => { onStatusChange(rec); setStatusConfirm(false); }}
                style={{
                  padding: '7px 16px', borderRadius: 7, cursor: 'pointer',
                  background: recColor, border: 'none',
                  color: '#fff', fontSize: 11, fontWeight: 700,
                }}
              >
                Confirm — Mark as {rec.charAt(0).toUpperCase() + rec.slice(1)}
              </button>
              <button
                onClick={() => setStatusConfirm(false)}
                style={{
                  padding: '7px 14px', borderRadius: 7, cursor: 'pointer',
                  background: 'rgba(255,255,255,0.06)', border: `1px solid ${C.border}`,
                  color: C.muted, fontSize: 11,
                }}
              >
                Keep Current Status
              </button>
            </div>
          </div>
        )}

        {/* Content */}
        <div style={{ padding: '20px 24px', flex: 1 }}>

          {/* Summary */}
          <Section title="Executive Summary">
            <div style={{
              fontSize: 12, color: C.text, lineHeight: 1.65,
              background: C.card, borderRadius: 8, padding: '12px 14px',
              borderLeft: `3px solid ${C.teal}`,
            }}>
              {result.summary}
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <div>
                <div style={{ fontSize: 10, color: C.muted, marginBottom: 3 }}>Recommendation</div>
                <StatusBadge rec={rec} />
              </div>
              <div>
                <div style={{ fontSize: 10, color: C.muted, marginBottom: 3 }}>Confidence</div>
                <ConfidenceIndicator level={result.confidence} />
              </div>
            </div>
          </Section>

          {/* Project Overview */}
          {result.project_overview && (
            <Section title="Project Overview">
              <KV label="Scope" value={result.project_overview.scope} />
              <KV label="Funding" value={result.project_overview.funding} />
              <KV label="Current Phase" value={(result.project_overview.current_phase || '').replace(/_/g, ' ')} />
            </Section>
          )}

          {/* Timeline */}
          {result.timeline && (
            <Section title="Decision Timeline">
              <KV label="Design Completion" value={result.timeline.design_completion} />
              <KV label="Specs Finalized ⚡" value={result.timeline.specs_finalized} valueColor={C.warning} />
              <KV label="Commission Approval" value={result.timeline.commission_approval} />
              <KV label="RFP Publication" value={result.timeline.rfp_publication} />
              <KV label="Construction Start" value={result.timeline.construction_start} />
              {result.timeline.critical_window_days && (
                <div style={{
                  marginTop: 8, background: `${C.warning}10`, border: `1px solid ${C.warning}30`,
                  borderRadius: 6, padding: '8px 10px',
                  fontSize: 11, color: C.warning, fontWeight: 600,
                }}>
                  ⏱ {result.timeline.critical_window_days} days to influence specifications
                </div>
              )}
            </Section>
          )}

          {/* Key Contacts */}
          {(result.key_contacts || []).length > 0 && (
            <Section title="Key Contacts">
              {result.key_contacts.map((c, i) => {
                const infColor = c.influence_level === 'decision_maker' ? C.danger :
                                 c.influence_level === 'influencer' ? C.warning : C.muted;
                return (
                  <div key={i} style={{
                    background: C.card, borderRadius: 8, padding: '10px 12px',
                    marginBottom: 8, border: `1px solid ${C.border}`,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: C.text }}>{c.name}</div>
                        <div style={{ fontSize: 10, color: C.muted, marginTop: 2 }}>
                          {c.title} · {(c.role_type || '').replace(/_/g, ' ')}
                        </div>
                      </div>
                      <Badge label={(c.influence_level || '').replace(/_/g, ' ')} color={infColor} />
                    </div>
                    {(c.email || c.phone) && (
                      <div style={{ display: 'flex', gap: 12, marginTop: 6 }}>
                        {c.email && <a href={`mailto:${c.email}`} style={{ fontSize: 10, color: C.teal, textDecoration: 'none' }}>✉ {c.email}</a>}
                        {c.phone && <span style={{ fontSize: 10, color: C.muted }}>✆ {c.phone}</span>}
                      </div>
                    )}
                    {c.notes && (
                      <div style={{ fontSize: 10, color: C.muted, marginTop: 5, fontStyle: 'italic' }}>{c.notes}</div>
                    )}
                  </div>
                );
              })}
            </Section>
          )}

          {/* Competitive Landscape */}
          {result.competitive_landscape && (
            <Section title="Competitive Landscape">
              <KV label="Existing Vendor" value={result.competitive_landscape.existing_vendor} />
              <KV label="Existing Product" value={result.competitive_landscape.existing_product} />
              <KV label="Active Competitors" value={result.competitive_landscape.active_competitors} valueColor={C.danger} />
              <KV label="Design Firm" value={result.competitive_landscape.design_firm} valueColor={C.teal} />
              <KV label="Design Firm Tendencies" value={result.competitive_landscape.design_firm_tendencies} />
            </Section>
          )}

          {/* Pivot Cool Positioning */}
          {result.pivot_cool_positioning && (
            <Section title="Pivot Cool Positioning">
              <div style={{
                background: `${C.teal}10`, border: `1px solid ${C.teal}30`,
                borderRadius: 8, padding: '10px 12px', marginBottom: 10,
              }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: C.teal, marginBottom: 4 }}>Primary Angle</div>
                <div style={{ fontSize: 11, color: C.text }}>{result.pivot_cool_positioning.primary_angle}</div>
              </div>
              <KV label="PFAS Relevance" value={(result.pivot_cool_positioning.pfas_relevance || '').toUpperCase()}
                  valueColor={result.pivot_cool_positioning.pfas_relevance === 'high' ? C.danger : C.warning} />
              {result.pivot_cool_positioning.community_opposition && (
                <KV label="Community Groups" value={result.pivot_cool_positioning.community_opposition} valueColor={C.success} />
              )}
              {(result.pivot_cool_positioning.differentiators || []).length > 0 && (
                <div style={{ marginTop: 6 }}>
                  {result.pivot_cool_positioning.differentiators.map((d, i) => (
                    <div key={i} style={{ fontSize: 11, color: C.text, marginBottom: 3 }}>
                      <span style={{ color: C.teal }}>✓</span> {d}
                    </div>
                  ))}
                </div>
              )}
            </Section>
          )}

          {/* Win Strategy */}
          {result.win_strategy && (
            <Section title="Win Strategy">
              <div style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 10, color: C.muted, marginBottom: 3 }}>Why Us</div>
                <div style={{ fontSize: 11, color: C.text }}>{result.win_strategy.why_us}</div>
              </div>
              <div style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 10, color: C.muted, marginBottom: 3 }}>Entry Strategy</div>
                <div style={{ fontSize: 11, color: C.text }}>{result.win_strategy.entry_strategy}</div>
              </div>
              {(result.win_strategy.risks || []).length > 0 && (
                <div>
                  <div style={{ fontSize: 10, color: C.muted, marginBottom: 6 }}>Risks</div>
                  {result.win_strategy.risks.map((r, i) => {
                    const rColor = r.level === 'high' ? C.danger : r.level === 'medium' ? C.warning : C.muted;
                    return (
                      <div key={i} style={{
                        display: 'flex', gap: 8, marginBottom: 5,
                        background: `${rColor}08`, borderRadius: 6, padding: '6px 10px',
                        border: `1px solid ${rColor}20`,
                      }}>
                        <Badge label={r.level} color={rColor} />
                        <span style={{ fontSize: 11, color: C.text }}>{r.description}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </Section>
          )}

          {/* Action Items */}
          {(result.action_items || []).length > 0 && (
            <Section title="Priority Actions">
              {result.action_items.map((a, i) => (
                <div key={i} style={{
                  background: C.card, borderRadius: 8, padding: '10px 12px',
                  marginBottom: 8, border: `1px solid ${C.border}`,
                  display: 'flex', gap: 10, alignItems: 'flex-start',
                }}>
                  <div style={{
                    width: 22, height: 22, borderRadius: '50%',
                    background: C.teal, color: C.bg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 10, fontWeight: 800, flexShrink: 0,
                  }}>{a.priority}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: C.text }}>{a.action}</div>
                    <div style={{ fontSize: 10, color: C.muted, marginTop: 2 }}>{a.reason}</div>
                  </div>
                  <div style={{
                    fontSize: 10, color: C.warning, fontWeight: 600,
                    background: `${C.warning}15`, borderRadius: 4, padding: '2px 6px',
                    flexShrink: 0, whiteSpace: 'nowrap',
                  }}>{a.deadline}</div>
                </div>
              ))}
            </Section>
          )}

          {/* Intelligence Gaps */}
          {(result.intelligence_gaps || []).length > 0 && (
            <Section title="Intelligence Gaps">
              {result.intelligence_gaps.map((g, i) => (
                <div key={i} style={{ fontSize: 11, color: C.muted, marginBottom: 5, display: 'flex', gap: 6 }}>
                  <span style={{ color: C.muted }}>☐</span> {g}
                </div>
              ))}
            </Section>
          )}

          {/* Sources */}
          {(result.sources || []).length > 0 && (
            <Section title="Research Sources">
              {result.sources.map((s, i) => (
                <div key={i} style={{ fontSize: 10, color: C.muted, marginBottom: 4, wordBreak: 'break-all' }}>
                  <a href={s} target="_blank" rel="noreferrer" style={{ color: C.teal }}>{s}</a>
                </div>
              ))}
            </Section>
          )}

          <div style={{ height: 40 }} />
        </div>
      </div>
    </div>
  );
}
