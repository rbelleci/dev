export const STAGES = [
  { key: 'design_phase',   label: 'Design Phase',  color: '#00d4aa' },
  { key: 'planning_phase', label: 'Planning',       color: '#f59e0b' },
  { key: 'rfp_out',        label: 'RFP Out',        color: '#f97316' },
  { key: 'bid_submitted',  label: 'Bid Submitted',  color: '#3b82f6' },
  { key: 'monitor',        label: 'Monitor',        color: '#8b5cf6' },
  { key: 'won',            label: 'Won',            color: '#10b981' },
  { key: 'lost',           label: 'Lost',           color: '#ef4444' },
  { key: 'dead',           label: 'Dead',           color: '#374151' },
];

export const INF_COLORS = {
  decision_maker: '#ef4444',
  influencer:     '#f97316',
  gatekeeper:     '#f59e0b',
  informational:  '#6b7280',
};

export const REL_COLORS = {
  cold:        '#6b7280',
  warm:        '#f59e0b',
  active:      '#00d4aa',
  key_account: '#3b82f6',
  dead:        '#ef4444',
};

export function fmt(n) {
  const x = parseFloat(n);
  if (!x) return '—';
  if (x >= 1e9) return `$${(x / 1e9).toFixed(2)}B`;
  if (x >= 1e6) return `$${(x / 1e6).toFixed(1)}M`;
  if (x >= 1e3) return `$${(x / 1e3).toFixed(0)}K`;
  return `$${x}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return null;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  return Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24));
}
