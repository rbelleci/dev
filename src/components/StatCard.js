import { fmt } from '../utils';

export default function StatCard({ label, value, sub, accent = '#00d4aa', isCurrency = false }) {
  const display = isCurrency ? fmt(value) : value;
  return (
    <div style={{
      background: '#141720', border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: 12, padding: '20px 24px', position: 'relative', overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 2,
        background: `linear-gradient(90deg, ${accent}, transparent)`,
      }} />
      <div style={{ fontSize: 28, fontWeight: 700, color: accent, fontFamily: "'DM Mono', monospace" }}>
        {display}
      </div>
      <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
        {label}
      </div>
      {sub && <div style={{ fontSize: 11, color: '#4b5563', marginTop: 2 }}>{sub}</div>}
    </div>
  );
}
