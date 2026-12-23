
// =========================================================================
// ICE YACHT QC SUITE — PURE OFFLINE INTERACTIVE SVG CHARTS ENGINE
// =========================================================================
window.QcCharts = (function () {
  const PALETTE = [
    '#af865e', // ICE YACHT Bronze Gold
    '#3b82f6', // Marine Blue
    '#10b981', // Emerald
    '#ef4444', // Crimson
    '#f59e0b', // Amber
    '#8b5cf6', // Violet
    '#06b6d4', // Cyan
    '#ec4899', // Rose
    '#94a3b8', // Slate
  ];

  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function renderDonut(title, subtitle, slices, opts = {}) {
    // slices: [{ key, label, value, color }]
    const clean = (slices || []).filter(s => s.value > 0);
    const total = clean.reduce((a, b) => a + b.value, 0);
    if (!total) {
      return `<div class="chart-card"><div class="chart-title">${esc(title)}</div><div class="chart-empty">Grafik için sayısal veri bulunamadı.</div></div>`;
    }

    const size = 176, cx = 88, cy = 88, r = 64, strokeW = 24;
    const circ = 2 * Math.PI * r;
    let acc = 0;

    const arcs = clean.map((s, idx) => {
      const frac = s.value / total;
      const len = frac * circ;
      const offset = -acc * circ;
      acc += frac;
      const color = s.color || PALETTE[idx % PALETTE.length];
      const clickAttr = opts.onSliceClickFn ? `onclick="${opts.onSliceClickFn}('${esc(s.key ?? s.label)}')" style="cursor:pointer;"` : '';
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${strokeW}"
        stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}"
        stroke-dashoffset="${offset.toFixed(2)}"
        transform="rotate(-90 ${cx} ${cy})" ${clickAttr}>
        <title>${esc(s.label)}: ${s.value} (${Math.round(frac * 100)}%)</title>
      </circle>`;
    }).join('');

    const centerTop = opts.centerTop !== undefined ? opts.centerTop : String(total);
    const centerSub = opts.centerSub !== undefined ? opts.centerSub : 'TOPLAM';

    const legend = clean.map((s, idx) => {
      const pct = ((s.value / total) * 100).toFixed(1).replace(/\.0$/, '');
      const color = s.color || PALETTE[idx % PALETTE.length];
      const clickAttr = opts.onSliceClickFn ? `onclick="${opts.onSliceClickFn}('${esc(s.key ?? s.label)}')"` : '';
      const activeCls = opts.activeKey && opts.activeKey === (s.key ?? s.label) ? 'active' : '';
      return `<button type="button" class="chart-leg-item ${activeCls}" ${clickAttr}>
        <span class="chart-leg-dot" style="background:${color};"></span>
        <span class="chart-leg-lbl">${esc(s.label)}</span>
        <span class="chart-leg-val">${s.value} <small>(${pct}%)</small></span>
      </button>`;
    }).join('');

    return `
      <div class="chart-card">
        <div class="chart-hdr">
          <div>
            <div class="chart-title">${esc(title)}</div>
            ${subtitle ? `<div class="chart-sub">${esc(subtitle)}</div>` : ''}
          </div>
        </div>
        <div class="chart-donut-wrap">
          <svg viewBox="0 0 ${size} ${size}" class="chart-donut-svg">
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="${strokeW}"/>
            ${arcs}
            <text x="${cx}" y="${cy - 3}" text-anchor="middle" fill="#f1f5f9" font-size="22" font-weight="800">${esc(centerTop)}</text>
            <text x="${cx}" y="${cy + 15}" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-weight="700" letter-spacing="0.6">${esc(centerSub)}</text>
          </svg>
          <div class="chart-legend">${legend}</div>
        </div>
      </div>`;
  }

  function renderStackedBars(title, subtitle, rows, opts = {}) {
    // rows: [{ key, label, total, segments: [{ label, value, color }] }]
    const clean = (rows || []).filter(r => r.total > 0).slice(0, opts.maxItems || 10);
    if (!clean.length) {
      return `<div class="chart-card"><div class="chart-title">${esc(title)}</div><div class="chart-empty">Dağılım verisi bulunamadı.</div></div>`;
    }
    const maxVal = Math.max(...clean.map(r => r.total), 1);

    const barsHtml = clean.map(r => {
      const clickAttr = opts.onBarClickFn ? `onclick="${opts.onBarClickFn}('${esc(r.key ?? r.label)}')"` : '';
      const activeCls = opts.activeKey && opts.activeKey === (r.key ?? r.label) ? 'active' : '';
      const segsHtml = (r.segments || []).filter(sg => sg.value > 0).map(sg => {
        const wPct = (sg.value / maxVal) * 100;
        return `<div class="hbar-seg" style="width:${wPct.toFixed(2)}%;background:${sg.color};" title="${esc(sg.label)}: ${sg.value}"></div>`;
      }).join('');
      const detailTxt = (r.segments || []).filter(sg => sg.value > 0).map(sg => `${sg.short || sg.label}:${sg.value}`).join(' · ');
      return `
        <div class="hbar-row ${activeCls}" ${clickAttr} style="${opts.onBarClickFn ? 'cursor:pointer;' : ''}">
          <div class="hbar-meta">
            <span class="hbar-label" title="${esc(r.label)}">${esc(r.label)}</span>
            <span class="hbar-nums"><strong>${r.total}</strong>${detailTxt && r.segments.length > 1 ? ` <small>(${esc(detailTxt)})</small>` : ''}</span>
          </div>
          <div class="hbar-track">${segsHtml}</div>
        </div>`;
    }).join('');

    const legendItems = opts.legend || [];
    const legHtml = legendItems.length ? `<div class="hbar-legend">${legendItems.map(l =>
      `<span><i style="background:${l.color};"></i>${esc(l.label)}</span>`
    ).join('')}</div>` : '';

    return `
      <div class="chart-card">
        <div class="chart-hdr">
          <div>
            <div class="chart-title">${esc(title)}</div>
            ${subtitle ? `<div class="chart-sub">${esc(subtitle)}</div>` : ''}
          </div>
          ${legHtml}
        </div>
        <div class="hbar-list">${barsHtml}</div>
      </div>`;
  }

  function renderTrendLine(title, subtitle, points) {
    // points: [{ label, open, close, total }]
    if (!points || points.length < 2) return '';
    const W = 520, H = 190, padL = 36, padR = 16, padT = 16, padB = 34;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const maxV = Math.max(...points.map(p => Math.max(p.total || 0, p.open || 0, p.close || 0)), 1);

    const xAt = i => padL + (i / (points.length - 1)) * plotW;
    const yAt = v => padT + plotH - (v / maxV) * plotH;

    const poly = (key) => points.map((p, i) => `${xAt(i).toFixed(1)},${yAt(p[key] || 0).toFixed(1)}`).join(' ');
    const gridLines = [0, 0.25, 0.5, 0.75, 1].map(f => {
      const y = padT + plotH * (1 - f);
      const val = Math.round(maxV * f);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="rgba(148,163,184,0.14)" stroke-dasharray="3 3"/>
              <text x="${padL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" fill="#7c8ea8" font-size="9">${val}</text>`;
    }).join('');

    const step = Math.max(1, Math.ceil(points.length / 7));
    const xLabels = points.map((p, i) => (i % step === 0 || i === points.length - 1)
      ? `<text x="${xAt(i).toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="#8fa2be" font-size="9">${esc(String(p.label).slice(0, 10))}</text>`
      : ''
    ).join('');

    return `
      <div class="chart-card" style="grid-column:1/-1;">
        <div class="chart-hdr">
          <div>
            <div class="chart-title">${esc(title)}</div>
            ${subtitle ? `<div class="chart-sub">${esc(subtitle)}</div>` : ''}
          </div>
          <div class="hbar-legend">
            <span><i style="background:#ef4444;"></i>Open</span>
            <span><i style="background:#10b981;"></i>Close</span>
            <span><i style="background:#af865e;"></i>Total</span>
          </div>
        </div>
        <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;max-height:215px;display:block;">
          ${gridLines}
          <polyline fill="none" stroke="#af865e" stroke-width="2" stroke-dasharray="4 3" points="${poly('total')}"/>
          <polyline fill="none" stroke="#10b981" stroke-width="2.5" points="${poly('close')}"/>
          <polyline fill="none" stroke="#ef4444" stroke-width="2.5" points="${poly('open')}"/>
          ${xLabels}
        </svg>
      </div>`;
  }

  return { PALETTE, renderDonut, renderStackedBars, renderTrendLine };
})();
