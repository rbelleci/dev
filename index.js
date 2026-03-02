export default function Badge({ label, color = '#6b7280', size = 'sm' }) {
  const pad = size === 'lg' ? '4px 12px' : '2px 8px';
  const fs = size === 'lg' ? 11 : 10;
  return (
    <span style={{
      display: 'inline-block', padding: pad, borderRadius: 20,
      fontSize: fs, fontWeight: 700,
      background: color + '22', color, border: `1px solid ${color}40`,
      letterSpacing: '0.03em', textTransform: 'uppercase', whiteSpace: 'nowrap',
    }}>
      {label}
    </span>
  );
}
