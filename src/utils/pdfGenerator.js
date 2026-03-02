// Dynamically loads jsPDF from CDN and generates the Executive Summary PDF
function loadJsPDF() {
  return new Promise((resolve, reject) => {
    if (window.jspdf) { resolve(window.jspdf.jsPDF); return; }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    script.onload = () => resolve(window.jspdf.jsPDF);
    script.onerror = () => reject(new Error('Failed to load jsPDF'));
    document.head.appendChild(script);
  });
}

function statusDot(doc, x, y, rec) {
  const colors = { active: [16, 185, 129], lost: [239, 68, 68], dead: [107, 114, 128] };
  const c = colors[rec] || [107, 114, 128];
  doc.setFillColor(...c);
  doc.circle(x, y, 2, 'F');
  return x + 6;
}

function fmt(n) {
  const x = parseFloat(n);
  if (!x || isNaN(x)) return '—';
  if (x >= 1e6) return `$${(x / 1e6).toFixed(1)}M`;
  if (x >= 1e3) return `$${(x / 1e3).toFixed(0)}K`;
  return `$${x}`;
}

const BRAND = {
  bg:      [13, 15, 20],
  card:    [20, 23, 32],
  teal:    [0, 212, 170],
  blue:    [0, 112, 243],
  text:    [232, 234, 240],
  muted:   [107, 114, 128],
  danger:  [239, 68, 68],
  warning: [245, 158, 11],
  success: [16, 185, 129],
};

function drawHeader(doc, entityName, date) {
  // Dark background header
  doc.setFillColor(...BRAND.bg);
  doc.rect(0, 0, 210, 35, 'F');
  // Gradient accent line
  doc.setFillColor(...BRAND.teal);
  doc.rect(0, 0, 105, 1.5, 'F');
  doc.setFillColor(...BRAND.blue);
  doc.rect(105, 0, 105, 1.5, 'F');
  // TW logo box
  doc.setFillColor(...BRAND.teal);
  doc.roundedRect(10, 8, 18, 18, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('TW', 19, 19.5, { align: 'center' });
  // Title
  doc.setTextColor(...BRAND.text);
  doc.setFontSize(13);
  doc.text('TWIP Intelligence Platform', 34, 15);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...BRAND.muted);
  doc.text('TenCate West — Opportunity Deep Dive', 34, 21);
  // Date right-aligned
  doc.setFontSize(8);
  doc.text(date, 200, 15, { align: 'right' });
  doc.setFontSize(9);
  doc.setTextColor(...BRAND.teal);
  doc.setFont('helvetica', 'bold');
  doc.text(entityName, 200, 22, { align: 'right' });
}

function sectionTitle(doc, y, label) {
  doc.setFillColor(...BRAND.teal);
  doc.rect(10, y, 2, 6, 'F');
  doc.setTextColor(...BRAND.teal);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text(label.toUpperCase(), 15, y + 4.5);
  doc.setDrawColor(...BRAND.card);
  doc.setLineWidth(0.3);
  doc.line(15, y + 6.5, 200, y + 6.5);
  return y + 11;
}

function kv(doc, x, y, key, value, valueColor) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...BRAND.muted);
  doc.text(key, x, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...(valueColor || BRAND.text));
  doc.text(String(value || '—'), x, y + 4);
  return y + 9;
}

function snapshotTable(doc, y, rows) {
  const colW = [80, 110];
  rows.forEach(([k, v, vColor], i) => {
    const bg = i % 2 === 0 ? BRAND.card : [17, 20, 28];
    doc.setFillColor(...bg);
    doc.rect(10, y, 190, 9, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...BRAND.muted);
    doc.text(k, 14, y + 6);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...(vColor || BRAND.text));
    doc.text(String(v || '—'), 95, y + 6);
    y += 9;
  });
  return y + 4;
}

export async function generateDeepDivePDF(result, opportunity, entity) {
  const JsPDF = await loadJsPDF();
  const doc = new JsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const date = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const entityName = entity?.name || opportunity?.entity_name || 'Unknown Entity';

  // ── PAGE 1: Cover / Snapshot ──
  doc.setFillColor(...BRAND.bg);
  doc.rect(0, 0, 210, 297, 'F');

  drawHeader(doc, entityName, date);

  // Project name banner
  doc.setFillColor(...BRAND.card);
  doc.rect(10, 40, 190, 18, 'F');
  doc.setFillColor(...BRAND.teal);
  doc.rect(10, 40, 3, 18, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...BRAND.text);
  doc.text(result.project_overview?.name || opportunity?.name || 'Deep Dive Report', 18, 49);

  const recColor = result.status_recommendation === 'active' ? BRAND.success :
                   result.status_recommendation === 'lost'   ? BRAND.danger : BRAND.muted;
  statusDot(doc, 18, 54.5, result.status_recommendation);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...recColor);
  doc.text(result.status_recommendation?.toUpperCase() || 'ACTIVE', 26, 56);

  // Snapshot table
  let y = 68;
  y = sectionTitle(doc, y, 'Opportunity Snapshot');
  const valueStr = `${fmt(result.project_overview?.value_low || opportunity?.value_low)} – ${fmt(result.project_overview?.value_high || opportunity?.value_high)}`;
  const critDays = result.timeline?.critical_window_days;

  const snapshotRows = [
    ['Status', (result.status_recommendation || 'Active').toUpperCase(), recColor],
    ['Pipeline Value', valueStr],
    ['Scope', result.project_overview?.scope || `${opportunity?.fields_count || '?'} fields`],
    ['Current Phase', (result.project_overview?.current_phase || opportunity?.stage || '—').replace(/_/g, ' ')],
    ['Funding', result.project_overview?.funding || opportunity?.funding_source || '—'],
    ['Critical Window', critDays ? `${critDays} days remaining` : '—', critDays && critDays < 30 ? BRAND.danger : BRAND.warning],
    ['Confidence', (result.confidence || '—').toUpperCase()],
  ];
  y = snapshotTable(doc, y, snapshotRows);

  // Summary box
  y = sectionTitle(doc, y + 4, 'Executive Summary');
  doc.setFillColor(...BRAND.card);
  doc.roundedRect(10, y, 190, 24, 2, 2, 'F');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(...BRAND.text);
  const summaryLines = doc.splitTextToSize(result.summary || 'No summary available.', 182);
  doc.text(summaryLines.slice(0, 3), 14, y + 7);
  y += 32;

  // Timeline
  y = sectionTitle(doc, y, 'Decision Timeline');
  const tl = result.timeline || {};
  const tlRows = [
    ['Design Completion', tl.design_completion],
    ['Specs Finalized (CRITICAL)', tl.specs_finalized, BRAND.warning],
    ['Commission Approval', tl.commission_approval],
    ['RFP Publication', tl.rfp_publication],
    ['Construction Start', tl.construction_start],
  ];
  y = snapshotTable(doc, y, tlRows);

  // ── PAGE 2: Contacts + Competitive + Strategy ──
  doc.addPage();
  doc.setFillColor(...BRAND.bg);
  doc.rect(0, 0, 210, 297, 'F');
  drawHeader(doc, entityName, date);
  y = 42;

  // Key Contacts
  y = sectionTitle(doc, y, 'Key Contacts');
  (result.key_contacts || []).slice(0, 6).forEach(c => {
    doc.setFillColor(...BRAND.card);
    doc.roundedRect(10, y, 190, 22, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...BRAND.text);
    doc.text(c.name || '—', 14, y + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...BRAND.muted);
    doc.text(`${c.title || ''} · ${(c.role_type || '').replace(/_/g, ' ')}`, 14, y + 11);
    const infColor = c.influence_level === 'decision_maker' ? BRAND.danger :
                     c.influence_level === 'influencer' ? BRAND.warning : BRAND.muted;
    doc.setTextColor(...infColor);
    doc.text((c.influence_level || '').replace(/_/g, ' ').toUpperCase(), 200, y + 6, { align: 'right' });
    doc.setTextColor(...BRAND.muted);
    if (c.email) doc.text(`✉ ${c.email}`, 14, y + 16);
    if (c.phone) doc.text(`✆ ${c.phone}`, c.email ? 100 : 14, y + 16);
    const noteLines = doc.splitTextToSize(c.notes || '', 100);
    doc.setFontSize(7);
    doc.text(noteLines[0] || '', 100, y + 11);
    y += 25;
  });

  y += 4;

  // Competitive Landscape
  y = sectionTitle(doc, y, 'Competitive Landscape');
  const cl = result.competitive_landscape || {};
  const clRows = [
    ['Existing Vendor', cl.existing_vendor],
    ['Existing Product', cl.existing_product],
    ['Active Competitors', cl.active_competitors],
    ['Design Firm', cl.design_firm],
    ['Design Firm Tendencies', cl.design_firm_tendencies],
  ];
  y = snapshotTable(doc, y, clRows);
  y += 4;

  // Pivot Cool Positioning
  y = sectionTitle(doc, y, 'Pivot Cool Positioning');
  const pp = result.pivot_cool_positioning || {};
  doc.setFillColor(...BRAND.card);
  doc.roundedRect(10, y, 190, 30, 2, 2, 'F');
  doc.setFillColor(...BRAND.teal);
  doc.roundedRect(10, y, 3, 30, 2, 0, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BRAND.teal);
  doc.text('Primary Angle', 16, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...BRAND.text);
  const angleLines = doc.splitTextToSize(pp.primary_angle || '—', 180);
  doc.text(angleLines.slice(0, 2), 16, y + 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...BRAND.muted);
  doc.text('PFAS Relevance:', 16, y + 22);
  const pfasColor = pp.pfas_relevance === 'high' ? BRAND.danger :
                    pp.pfas_relevance === 'medium' ? BRAND.warning : BRAND.muted;
  doc.setTextColor(...pfasColor);
  doc.text((pp.pfas_relevance || '—').toUpperCase(), 42, y + 22);
  y += 36;

  // ── PAGE 3: Win Strategy + Actions + Gaps ──
  doc.addPage();
  doc.setFillColor(...BRAND.bg);
  doc.rect(0, 0, 210, 297, 'F');
  drawHeader(doc, entityName, date);
  y = 42;

  // Win Strategy
  y = sectionTitle(doc, y, 'Win Strategy');
  const ws = result.win_strategy || {};
  doc.setFillColor(...BRAND.card);
  doc.roundedRect(10, y, 190, 30, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BRAND.teal);
  doc.text('Why Us', 14, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...BRAND.text);
  const whyLines = doc.splitTextToSize(ws.why_us || '—', 182);
  doc.text(whyLines.slice(0, 2), 14, y + 11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...BRAND.teal);
  doc.text('Entry Strategy', 14, y + 20);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...BRAND.text);
  const entryLines = doc.splitTextToSize(ws.entry_strategy || '—', 182);
  doc.text(entryLines[0] || '', 14, y + 25);
  y += 36;

  // Risks
  if ((ws.risks || []).length > 0) {
    y = sectionTitle(doc, y, 'Risks');
    (ws.risks || []).slice(0, 5).forEach(r => {
      const rColor = r.level === 'high' ? BRAND.danger : r.level === 'medium' ? BRAND.warning : BRAND.muted;
      doc.setFillColor(...BRAND.card);
      doc.roundedRect(10, y, 190, 11, 1, 1, 'F');
      doc.setFillColor(...rColor);
      doc.rect(10, y, 3, 11, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(...rColor);
      doc.text((r.level || '').toUpperCase(), 16, y + 7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...BRAND.text);
      const descLines = doc.splitTextToSize(r.description || '', 155);
      doc.text(descLines[0] || '', 34, y + 7);
      y += 13;
    });
    y += 4;
  }

  // Priority Actions
  y = sectionTitle(doc, y, 'Priority Actions This Week');
  (result.action_items || []).slice(0, 5).forEach((a, i) => {
    doc.setFillColor(...BRAND.card);
    doc.roundedRect(10, y, 190, 18, 2, 2, 'F');
    doc.setFillColor(...BRAND.teal);
    doc.circle(16.5, y + 9, 4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...BRAND.bg);
    doc.text(String(a.priority || i + 1), 16.5, y + 11.5, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...BRAND.text);
    doc.text(a.action || '', 24, y + 7);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...BRAND.muted);
    doc.text(a.reason || '', 24, y + 12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...BRAND.warning);
    doc.text(a.deadline || '', 200, y + 7, { align: 'right' });
    y += 21;
  });
  y += 4;

  // Intelligence Gaps
  y = sectionTitle(doc, y, 'Intelligence Gaps');
  (result.intelligence_gaps || []).slice(0, 6).forEach(gap => {
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...BRAND.muted);
    doc.text(`☐  ${gap}`, 14, y);
    y += 6;
  });
  y += 4;

  // Sources + footer
  if ((result.sources || []).length > 0) {
    y = sectionTitle(doc, y, 'Research Sources');
    (result.sources || []).slice(0, 6).forEach(src => {
      doc.setFontSize(7);
      doc.setTextColor(...BRAND.muted);
      doc.text(`• ${(src || '').slice(0, 90)}`, 14, y);
      y += 5;
    });
  }

  // Footer on all pages
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFillColor(10, 12, 18);
    doc.rect(0, 287, 210, 10, 'F');
    doc.setFontSize(6.5);
    doc.setTextColor(...BRAND.muted);
    doc.text('TWIP Intelligence System — Confidential', 10, 293);
    doc.text(`Page ${i} of ${pageCount}`, 200, 293, { align: 'right' });
    doc.text(`Generated ${date}`, 105, 293, { align: 'center' });
  }

  const safeName = (entityName + '_deep_dive').replace(/[^a-z0-9_-]/gi, '_');
  doc.save(`${safeName}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
