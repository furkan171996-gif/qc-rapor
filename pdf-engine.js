
// =========================================================================
// ICE YACHT QC SUITE — PURE OFFLINE DIRECT PDF 1.4 GENERATOR (ZERO CDN)
// High-DPI Canvas-to-PDF Engine: 100% Turkish Unicode + Zero Layout Shift
// =========================================================================
window.PdfEngine = (function () {
  const ENC = new TextEncoder();

  // Brand Palette (ICE YACHT Deep Navy & Bronze Gold)
  const C_NAVY   = '#202F51';
  const C_GOLD   = '#AF865E';
  const C_IVORY  = '#F3EFE9';
  const C_BORDER = '#94A3B8';
  const C_TEXT   = '#111827';
  const C_MUTED  = '#475569';
  const C_RED    = '#DC2626';
  const C_RED_BG = '#FEE2E2';
  const C_OK     = '#047857';
  const C_OK_BG  = '#D1FAE5';
  const C_WARN   = '#B45309';
  const C_WARN_BG = '#FEF3C7';

  // A4 dimensions in PDF points (72 pt/in) and High-DPI canvas pixels (~170 DPI)
  const A4_P = { wPt: 595.28, hPt: 841.89, wPx: 1414, hPx: 2000 };
  const A4_L = { wPt: 841.89, hPt: 595.28, wPx: 2000, hPx: 1414 };
  const FONT_FAMILY = "'Segoe UI', Roboto, Arial, Helvetica, sans-serif";

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = src;
    });
  }

  async function loadLogoImage() {
    if (!window.COMPANY_LOGO_B64) return null;
    try {
      return await loadImage('data:image/png;base64,' + window.COMPANY_LOGO_B64);
    } catch (e) { return null; }
  }

  async function loadBlobImage(blob) {
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    try {
      return await loadImage(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function createPageCanvas(dim) {
    const canvas = document.createElement('canvas');
    canvas.width = dim.wPx;
    canvas.height = dim.hPx;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, dim.wPx, dim.hPx);
    return { canvas, ctx, W: dim.wPx, H: dim.hPx, wPt: dim.wPt, hPt: dim.hPt };
  }

  async function finalizeCanvasToPage(pg, quality = 0.88) {
    const blob = await new Promise((res, rej) =>
      pg.canvas.toBlob(b => b ? res(b) : rej(new Error('PDF sayfa oluşturulamadı')), 'image/jpeg', quality)
    );
    const jpegBytes = new Uint8Array(await blob.arrayBuffer());
    const out = { jpegBytes, imgW: pg.W, imgH: pg.H, pageWpt: pg.wPt, pageHpt: pg.hPt };
    // Free mobile GPU/RAM immediately
    pg.canvas.width = 0;
    pg.canvas.height = 0;
    return out;
  }

  // --- PURE JAVASCRIPT PDF 1.4 BINARY ASSEMBLER ---
  function buildPdfFromJpegPages(pages) {
    if (!pages || !pages.length) throw new Error('PDF için en az 1 sayfa gereklidir.');
    const parts = [];
    let byteOffset = 0;
    const pushBytes = (u8) => { parts.push(u8); byteOffset += u8.length; };
    const pushStr = (s) => { pushBytes(ENC.encode(s)); };

    // PDF 1.4 header + binary comment marker
    pushBytes(new Uint8Array([0x25,0x50,0x44,0x46,0x2D,0x31,0x2E,0x34,0x0A,0x25,0xE2,0xE3,0xCF,0xD3,0x0A]));

    const totalObjs = 2 + pages.length * 3;
    const offsets = new Array(totalObjs + 1).fill(0);

    // Obj 1: Catalog
    offsets[1] = byteOffset;
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // Obj 2: Pages
    const kidRefs = [];
    for (let i = 0; i < pages.length; i++) kidRefs.push(`${5 + i * 3} 0 R`);
    offsets[2] = byteOffset;
    pushStr(`2 0 obj\n<< /Type /Pages /Count ${pages.length} /Kids [ ${kidRefs.join(' ')} ] >>\nendobj\n`);

    // Per-page objects: Image XObject, Content Stream, Page Dictionary
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      const imgObj = 3 + i * 3;
      const cntObj = 4 + i * 3;
      const pgObj  = 5 + i * 3;

      offsets[imgObj] = byteOffset;
      pushStr(
        `${imgObj} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.imgW} /Height ${p.imgH} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpegBytes.length} >>\nstream\n`
      );
      pushBytes(p.jpegBytes);
      pushStr('\nendstream\nendobj\n');

      const wS = p.pageWpt.toFixed(2);
      const hS = p.pageHpt.toFixed(2);
      const streamStr = `q\n${wS} 0 0 ${hS} 0 0 cm\n/Im0 Do\nQ\n`;
      const streamBytes = ENC.encode(streamStr);

      offsets[cntObj] = byteOffset;
      pushStr(`${cntObj} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`);
      pushBytes(streamBytes);
      pushStr('endstream\nendobj\n');

      offsets[pgObj] = byteOffset;
      pushStr(
        `${pgObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wS} ${hS}] ` +
        `/Resources << /XObject << /Im0 ${imgObj} 0 R >> >> /Contents ${cntObj} 0 R >>\nendobj\n`
      );
    }

    // XREF table
    const xrefPos = byteOffset;
    pushStr(`xref\n0 ${totalObjs + 1}\n`);
    pushStr('0000000000 65535 f \n');
    for (let id = 1; id <= totalObjs; id++) {
      pushStr(String(offsets[id]).padStart(10, '0') + ' 00000 n \n');
    }

    // Trailer
    pushStr(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

    const out = new Uint8Array(byteOffset);
    let pos = 0;
    for (const part of parts) { out.set(part, pos); pos += part.length; }
    return out;
  }

  // --- CANVAS DRAWING PRIMITIVES ---
  function setFont(ctx, sizePx, weight = '400') {
    ctx.font = `${weight} ${sizePx}px ${FONT_FAMILY}`;
  }

  function wrapText(ctx, text, maxW) {
    const raw = String(text ?? '').replace(/\r/g, '');
    if (!raw.trim()) return [];
    const paras = raw.split('\n');
    const lines = [];
    for (const para of paras) {
      if (!para.trim()) { lines.push(''); continue; }
      const words = para.split(/\s+/);
      let cur = '';
      for (const word of words) {
        const test = cur ? (cur + ' ' + word) : word;
        if (ctx.measureText(test).width <= maxW) {
          cur = test;
        } else {
          if (cur) lines.push(cur);
          // Break single oversized token if needed
          if (ctx.measureText(word).width > maxW) {
            let chunk = '';
            for (const ch of word) {
              if (ctx.measureText(chunk + ch).width > maxW && chunk) {
                lines.push(chunk);
                chunk = ch;
              } else {
                chunk += ch;
              }
            }
            cur = chunk;
          } else {
            cur = word;
          }
        }
      }
      if (cur) lines.push(cur);
    }
    return lines;
  }

  function drawCell(ctx, x, y, w, h, opts = {}) {
    if (opts.fill) {
      ctx.fillStyle = opts.fill;
      ctx.fillRect(x, y, w, h);
    }
    ctx.strokeStyle = opts.border || C_BORDER;
    ctx.lineWidth = opts.lineW || 1.2;
    ctx.strokeRect(x, y, w, h);

    if (opts.text !== undefined && opts.text !== null && String(opts.text) !== '') {
      const padX = opts.padX !== undefined ? opts.padX : 10;
      const padY = opts.padY !== undefined ? opts.padY : 6;
      const fontSize = opts.fontSize || 17;
      const weight = opts.bold ? '700' : '400';
      const lineH = opts.lineH || Math.round(fontSize * 1.28);
      setFont(ctx, fontSize, weight);
      ctx.fillStyle = opts.color || C_TEXT;
      ctx.textBaseline = 'middle';

      const maxW = Math.max(10, w - padX * 2);
      let lines = wrapText(ctx, opts.text, maxW);
      const maxLines = opts.maxLines || Math.max(1, Math.floor((h - padY * 2) / lineH));
      if (lines.length > maxLines) {
        lines = lines.slice(0, maxLines);
        if (lines[maxLines - 1].length > 3) {
          lines[maxLines - 1] = lines[maxLines - 1].slice(0, -2) + '…';
        }
      }

      const blockH = lines.length * lineH;
      let startY = opts.valign === 'top'
        ? (y + padY + lineH / 2)
        : (y + (h - blockH) / 2 + lineH / 2);

      const align = opts.align || 'left';
      ctx.textAlign = align;
      const tx = align === 'center' ? (x + w / 2) : (align === 'right' ? (x + w - padX) : (x + padX));

      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 2, y + 2, w - 4, h - 4);
      ctx.clip();
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], tx, startY + i * lineH);
      }
      ctx.restore();
    }
  }

  function drawImageFit(ctx, img, x, y, w, h, pad = 6) {
    if (!img) return;
    const aw = Math.max(1, w - pad * 2);
    const ah = Math.max(1, h - pad * 2);
    const sc = Math.min(aw / img.naturalWidth, ah / img.naturalHeight);
    const dw = img.naturalWidth * sc;
    const dh = img.naturalHeight * sc;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  function drawCheckboxIcon(ctx, x, y, w, h, checked, color) {
    const sz = Math.min(24, w * 0.42, h * 0.48);
    const bx = x + (w - sz) / 2;
    const by = y + (h - sz) / 2;
    ctx.save();
    ctx.strokeStyle = checked ? color : '#64748B';
    ctx.lineWidth = checked ? 2.4 : 1.6;
    ctx.fillStyle = checked ? color : '#FFFFFF';
    ctx.fillRect(bx, by, sz, sz);
    ctx.strokeRect(bx, by, sz, sz);
    if (checked) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(bx + sz * 0.22, by + sz * 0.52);
      ctx.lineTo(bx + sz * 0.44, by + sz * 0.74);
      ctx.lineTo(bx + sz * 0.80, by + sz * 0.28);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCompanyHeader(ctx, logoImg, M, W, title, rightLines) {
    const H_HDR = 112;
    const CW = W - M * 2;
    const logoW = 155;
    const rightW = 290;
    const titleW = CW - logoW - rightW;

    // Gold top accent rule
    ctx.fillStyle = C_GOLD;
    ctx.fillRect(M, M - 6, CW, 6);

    drawCell(ctx, M, M, logoW, H_HDR, { fill: '#FFFFFF', border: C_NAVY, lineW: 1.8 });
    drawImageFit(ctx, logoImg, M, M, logoW, H_HDR, 8);

    drawCell(ctx, M + logoW, M, titleW, H_HDR, {
      fill: '#FFFFFF', border: C_NAVY, lineW: 1.8,
      text: title, bold: true, fontSize: 27, align: 'center', color: C_NAVY, padX: 16
    });

    const rowH = H_HDR / rightLines.length;
    for (let i = 0; i < rightLines.length; i++) {
      drawCell(ctx, M + logoW + titleW, M + i * rowH, rightW, rowH, {
        fill: '#FAF8F5', border: C_NAVY, lineW: 1.2,
        text: rightLines[i], fontSize: 15, color: C_TEXT, padX: 9
      });
    }
    return M + H_HDR;
  }

  function drawFooter(ctx, M, W, H, leftText, pageNum, totalPages) {
    const y = H - 30;
    ctx.strokeStyle = C_GOLD;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(M, y - 14);
    ctx.lineTo(W - M, y - 14);
    ctx.stroke();
    setFont(ctx, 14, '600');
    ctx.fillStyle = C_MUTED;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(leftText, M, y);
    ctx.textAlign = 'right';
    ctx.fillText(`Sayfa ${pageNum} / ${totalPages}`, W - M, y);
  }

  // =========================================================================
  // PDF BUILDER 1: KABA ZEMİN & DUVAR KAPAMA ÖNCESİ KONTROL FORMU
  // =========================================================================
  async function buildKapatmaPdf({ meta, checklistItems, checklistState, notes, photos }) {
    const logoImg = await loadLogoImage();
    const pages = [];
    const totalPages = 1 + photos.length;

    // --- PAGE 1: CHECKLIST FORM ---
    const pg = createPageCanvas(A4_P);
    const { ctx, W, H } = pg;
    const M = 52;
    const CW = W - M * 2;

    let y = drawCompanyHeader(ctx, logoImg, M, W, 'KABA ZEMİN & DUVAR KAPAMA ÖNCESİ KONTROL FORMU', [
      'Form No: ' + (meta.formNo || '-'),
      'Yayın Tarihi: ' + (meta.issueDate || '-'),
      'Revizyon No: ' + (meta.revNo || '-'),
      `Sayfa Sayısı: ${totalPages}`,
    ]);
    y += 12;

    // Metadata 2x2 grid
    const mH = 38;
    const half = CW / 2;
    drawCell(ctx, M, y, half, mH, { fill: C_IVORY, bold: true, fontSize: 17, text: 'Proje Adı / Project Name: ' + (meta.project || 'M/Y DAYS') });
    drawCell(ctx, M + half, y, half, mH, { fill: C_IVORY, bold: true, fontSize: 17, text: 'Kontrol Tarihi / Inspection Date: ' + (meta.dateTR || '-') });
    y += mH;
    drawCell(ctx, M, y, half, mH, { fill: '#FFFFFF', fontSize: 16.5, text: 'Kapatılacak Bölge & Kodu: ' + (meta.area || '-') });
    drawCell(ctx, M + half, y, half, mH, { fill: '#FFFFFF', fontSize: 16.5, text: 'Rapor No: ' + (meta.reportNo || '-') });
    y += mH + 12;

    // Table columns (sum = CW = 1310)
    const cW = [54, 526, 84, 84, 84, CW - 832]; // No, Item, Uyg, UygD, N/A, Comments (478)
    const cX = [M];
    for (let i = 0; i < cW.length - 1; i++) cX.push(cX[i] + cW[i]);

    const thH = 54;
    const headers = ['No', 'KONTROL KONUSU / INSPECTION ITEM', 'UYGUN\nCOMP.', 'UYGUN DEĞİL\nNON-C.', 'KAPSAM DIŞI\nN/A', 'AÇIKLAMA / COMMENTS'];
    for (let i = 0; i < headers.length; i++) {
      drawCell(ctx, cX[i], y, cW[i], thH, {
        fill: C_NAVY, border: C_NAVY, color: '#FFFFFF', bold: true,
        fontSize: i >= 2 && i <= 4 ? 13.5 : 16, align: (i === 1 || i === 5) ? 'left' : 'center', text: headers[i]
      });
    }
    y += thH;

    // Budget remaining height cleanly for 16 items + Notes + Approvers + Footer
    const APPROVER_H = 228;
    const FOOTER_RESERVE = 56;
    const availForTableAndNotes = (H - FOOTER_RESERVE - APPROVER_H - 14) - y;

    // Measure natural row heights for 16 items + notes box
    setFont(ctx, 15.5, '400');
    const rawItemH = checklistItems.map((it, idx) => {
      const l1 = wrapText(ctx, it.full, cW[1] - 18).length;
      const cmt = (checklistState[idx].comment || '').trim();
      const l2 = cmt ? wrapText(ctx, cmt, cW[5] - 18).length : 1;
      return Math.max(46, Math.max(l1, l2) * 21 + 14);
    });
    const noteLines = wrapText(ctx, notes || 'NOTLAR/NOTES:', CW - 24).length;
    const rawNotesH = Math.max(118, Math.min(220, noteLines * 22 + 24));

    const sumRaw = rawItemH.reduce((a, b) => a + b, 0) + rawNotesH + 12;
    const scaleY = sumRaw > availForTableAndNotes ? (availForTableAndNotes / sumRaw) : 1;
    const itemFont = scaleY < 0.85 ? 14 : 15.5;
    const itemLineH = Math.round(itemFont * 1.24);

    for (let i = 0; i < 16; i++) {
      const rh = Math.max(34, Math.floor(rawItemH[i] * scaleY));
      const it = checklistItems[i];
      const st = checklistState[i];
      const rowBg = st.status === 'nc' ? '#FFF5F5' : (i % 2 === 1 ? '#F8FAFC' : '#FFFFFF');

      drawCell(ctx, cX[0], y, cW[0], rh, { fill: rowBg, bold: true, fontSize: 15, align: 'center', text: String(i + 1) });
      drawCell(ctx, cX[1], y, cW[1], rh, { fill: rowBg, fontSize: itemFont, lineH: itemLineH, text: it.full });

      drawCell(ctx, cX[2], y, cW[2], rh, { fill: st.status === 'ok' ? C_OK_BG : rowBg });
      drawCheckboxIcon(ctx, cX[2], y, cW[2], rh, st.status === 'ok', C_OK);

      drawCell(ctx, cX[3], y, cW[3], rh, { fill: st.status === 'nc' ? C_RED_BG : rowBg });
      drawCheckboxIcon(ctx, cX[3], y, cW[3], rh, st.status === 'nc', C_RED);

      drawCell(ctx, cX[4], y, cW[4], rh, { fill: st.status === 'na' ? '#E2E8F0' : rowBg });
      drawCheckboxIcon(ctx, cX[4], y, cW[4], rh, st.status === 'na', '#475569');

      drawCell(ctx, cX[5], y, cW[5], rh, { fill: rowBg, fontSize: itemFont, lineH: itemLineH, text: (st.comment || '').trim() });
      y += rh;
    }

    y += 10;
    const notesH = Math.max(84, (H - FOOTER_RESERVE - APPROVER_H - 10) - y);
    drawCell(ctx, M, y, CW, notesH, {
      fill: '#FAF8F5', border: C_NAVY, lineW: 1.4,
      text: notes || 'NOTLAR/NOTES:', fontSize: scaleY < 0.85 ? 14.5 : 16,
      valign: 'top', padX: 12, padY: 10
    });
    y += notesH + 10;

    // Approvers Block
    drawCell(ctx, M, y, CW, 34, { fill: C_NAVY, border: C_NAVY, color: '#FFFFFF', bold: true, fontSize: 16, align: 'center', text: 'ONAYLAYANLAR / APPROVED BY' });
    y += 34;
    const w3 = CW / 3;
    drawCell(ctx, M, y, w3, 36, { fill: C_IVORY, bold: true, fontSize: 13.5, align: 'center', text: 'Elektrik İşleri Sorumlusu / Electrical Resp.' });
    drawCell(ctx, M + w3, y, w3, 36, { fill: C_IVORY, bold: true, fontSize: 13.5, align: 'center', text: 'Üretim Sorumlusu / Production Resp.' });
    drawCell(ctx, M + w3 * 2, y, w3, 36, { fill: C_IVORY, bold: true, fontSize: 13.5, align: 'center', text: 'Interior Sorumlusu / Interior Resp.' });
    y += 36;
    drawCell(ctx, M, y, w3, 56, { fill: '#FFFFFF' });
    drawCell(ctx, M + w3, y, w3, 56, { fill: '#FFFFFF' });
    drawCell(ctx, M + w3 * 2, y, w3, 56, { fill: '#FFFFFF' });
    y += 56;
    const w2 = CW / 2;
    drawCell(ctx, M, y, w2, 34, { fill: C_IVORY, bold: true, fontSize: 14, align: 'center', text: 'Kalite Kontrol Sorumlusu / Quality Control Resp.' });
    drawCell(ctx, M + w2, y, w2, 34, { fill: C_IVORY, bold: true, fontSize: 14, align: 'center', text: 'Proje Sorumlusu / Project Resp.' });
    y += 34;
    drawCell(ctx, M, y, w2, 62, { fill: '#FFFFFF' });
    drawCell(ctx, M + w2, y, w2, 62, { fill: '#FFFFFF' });

    drawFooter(ctx, M, W, H, `ICE YACHT · ${meta.project || 'M/Y DAYS'} · ${meta.area || 'Kapama Öncesi Kontrol'}`, 1, totalPages);
    pages.push(await finalizeCanvasToPage(pg, 0.90));

    // --- PAGES 2..N: TRUE FULL-PAGE EDGE-TO-EDGE PHOTOS + SLEEK RED CAPTION ---
    for (let i = 0; i < photos.length; i++) {
      const p = photos[i];
      const img = await loadBlobImage(p.blob);
      const isLandscape = img && img.naturalWidth > img.naturalHeight * 1.05;
      const pageDim = isLandscape ? A4_L : A4_P;
      const ppg = createPageCanvas(pageDim);
      const pctx = ppg.ctx;
      const PW = ppg.W, PH = ppg.H;

      if (img) {
        const imgR = img.naturalWidth / img.naturalHeight;
        const pageR = PW / PH;
        const ratioDiff = Math.abs(imgR - pageR) / pageR;

        if (ratioDiff <= 0.20) {
          // Standard 3:4, 4:3, 2:3, 3:2 photos -> 100% edge-to-edge full-bleed cover (only ~3% subtle trim)
          const sc = Math.max(PW / img.naturalWidth, PH / img.naturalHeight);
          const dw = img.naturalWidth * sc;
          const dh = img.naturalHeight * sc;
          pctx.drawImage(img, (PW - dw) / 2, (PH - dh) / 2, dw, dh);
        } else {
          // Ultra-tall (e.g. 9:20) or ultra-wide photos -> fill 100% of full height/width cleanly without cropping annotations
          pctx.fillStyle = '#0F172A';
          pctx.fillRect(0, 0, PW, PH);
          const sc = Math.min(PW / img.naturalWidth, PH / img.naturalHeight);
          const dw = img.naturalWidth * sc;
          const dh = img.naturalHeight * sc;
          pctx.drawImage(img, (PW - dw) / 2, (PH - dh) / 2, dw, dh);
        }
      }

      // Compact floating translucent top pills (does NOT eat vertical photo space!)
      const pillPadX = 18;
      const topY = 24;
      const pillH = 40;
      const leftLbl = `FOTO #${i + 1}  ·  ${meta.area || 'Kapama Öncesi Kontrol'}`;
      const rightLbl = `${meta.project || 'M/Y DAYS'}  |  ${meta.dateTR || ''}  |  ${i + 2}/${totalPages}`;

      setFont(pctx, 16, '700');
      const lw = Math.min(PW * 0.60, pctx.measureText(leftLbl).width + pillPadX * 2);
      const rw = Math.min(PW * 0.36, pctx.measureText(rightLbl).width + pillPadX * 2);

      // Left pill
      pctx.save();
      pctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      pctx.fillRect(24, topY, lw, pillH);
      pctx.strokeStyle = C_GOLD;
      pctx.lineWidth = 2;
      pctx.strokeRect(24, topY, lw, pillH);
      pctx.fillStyle = '#FFFFFF';
      pctx.textBaseline = 'middle';
      pctx.textAlign = 'left';
      pctx.beginPath(); pctx.rect(24 + 8, topY, lw - 16, pillH); pctx.clip();
      pctx.fillText(leftLbl, 24 + pillPadX, topY + pillH / 2);
      pctx.restore();

      // Right pill
      pctx.save();
      pctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      pctx.fillRect(PW - 24 - rw, topY, rw, pillH);
      pctx.strokeStyle = C_GOLD;
      pctx.lineWidth = 2;
      pctx.strokeRect(PW - 24 - rw, topY, rw, pillH);
      pctx.fillStyle = '#DFC19E';
      pctx.textBaseline = 'middle';
      pctx.textAlign = 'right';
      pctx.fillText(rightLbl, PW - 24 - pillPadX, topY + pillH / 2);
      pctx.restore();

      // Crisp translucent white + red remark box near bottom of full-page photo
      const cmt = (p.comment || '').trim();
      if (cmt) {
        const capW = PW - 84;
        setFont(pctx, 28, '700');
        let lines = wrapText(pctx, cmt, capW - 44);
        const fSz = lines.length > 3 ? 22 : (lines.length > 2 ? 25 : 28);
        setFont(pctx, fSz, '700');
        lines = wrapText(pctx, cmt, capW - 44);
        const lh = Math.round(fSz * 1.32);
        const capH = Math.min(300, Math.max(78, lines.length * lh + 32));
        const capX = (PW - capW) / 2;
        const capY = PH - capH - 42;

        pctx.save();
        pctx.fillStyle = 'rgba(255, 255, 255, 0.93)';
        pctx.fillRect(capX, capY, capW, capH);
        pctx.strokeStyle = C_NAVY;
        pctx.lineWidth = 2.8;
        pctx.strokeRect(capX, capY, capW, capH);
        pctx.fillStyle = C_RED;
        pctx.textAlign = 'center';
        pctx.textBaseline = 'middle';
        const startY = capY + (capH - lines.length * lh) / 2 + lh / 2;
        for (let k = 0; k < lines.length; k++) {
          pctx.fillText(lines[k], capX + capW / 2, startY + k * lh);
        }
        pctx.restore();
      }

      pages.push(await finalizeCanvasToPage(ppg, 0.87));
    }

    return buildPdfFromJpegPages(pages);
  }

  // =========================================================================
  // PDF BUILDER 2: BORU DEVRE KONTROL RAPORU
  // =========================================================================
  async function buildBoruPdf({ meta, photos }) {
    const logoImg = await loadLogoImage();
    const pages = [];
    const M = 52;
    const CW = A4_P.wPx - M * 2;

    // First 4 photos go on Page 1 (2x2 grid); additional photos paginate cleanly 4 per page
    const firstBatch = photos.slice(0, 4);
    const extraBatches = [];
    for (let i = 4; i < photos.length; i += 4) extraBatches.push(photos.slice(i, i + 4));
    const totalPages = 1 + extraBatches.length;

    const pg = createPageCanvas(A4_P);
    const { ctx, W, H } = pg;
    let y = drawCompanyHeader(ctx, logoImg, M, W, 'KALİTE KONTROL FORMU\n(BORU DEVRE & BASINÇ TESTİ)', [
      'Dök. No: ' + (meta.docNo || '-'),
      'Yayın Tarihi: ' + (meta.issueDate || '-'),
      'Rev. No: ' + (meta.revNo || '-'),
      `Sayfa: 1 / ${totalPages}`,
    ]);
    y += 14;

    const rH = 38;
    const col1 = 210, col2 = 580, col3 = 180, col4 = CW - col1 - col2 - col3;
    drawCell(ctx, M, y, col1, rH, { fill: C_IVORY, bold: true, fontSize: 16, text: 'PROJE NO/ADI:' });
    drawCell(ctx, M + col1, y, col2, rH, { fill: '#FFFFFF', bold: true, fontSize: 17, text: meta.project || 'M/Y DAYS' });
    drawCell(ctx, M + col1 + col2, y, col3, rH, { fill: C_IVORY, bold: true, fontSize: 16, text: 'TARİH:' });
    drawCell(ctx, M + col1 + col2 + col3, y, col4, rH, { fill: '#FFFFFF', fontSize: 16, text: meta.dateTR || '-' });
    y += rH;

    drawCell(ctx, M, y, col1, rH, { fill: C_IVORY, bold: true, fontSize: 16, text: 'RAPOR NO:' });
    drawCell(ctx, M + col1, y, col2, rH, { fill: '#FFFFFF', bold: true, fontSize: 17, text: meta.reportNo || '-' });
    drawCell(ctx, M + col1 + col2, y, col3, rH, { fill: C_IVORY, bold: true, fontSize: 16, text: 'DECK:' });
    drawCell(ctx, M + col1 + col2 + col3, y, col4, rH, { fill: '#FFFFFF', fontSize: 16, text: meta.deck || '-' });
    y += rH + 8;

    drawCell(ctx, M, y, col1, rH, { fill: C_IVORY, bold: true, fontSize: 16, text: 'LOKASYON:' });
    drawCell(ctx, M + col1, y, CW - col1, rH, { fill: '#FFFFFF', fontSize: 17, text: meta.location || '-' });
    y += rH;
    drawCell(ctx, M, y, col1, rH, { fill: C_IVORY, bold: true, fontSize: 16, text: 'KONU:' });
    drawCell(ctx, M + col1, y, CW - col1, rH, { fill: '#FFFFFF', fontSize: 17, text: meta.subject || '-' });
    y += rH + 10;

    // Pressure & Test Parameters strip
    const isNc = String(meta.result || '').includes('Uygun Değil');
    const pW = CW / 4;
    drawCell(ctx, M, y, pW, 56, { fill: '#FAF8F5', bold: true, fontSize: 15.5, text: 'Working Pressure:\n' + (meta.workingPressure || '-') });
    drawCell(ctx, M + pW, y, pW, 56, { fill: '#FAF8F5', bold: true, fontSize: 15.5, text: 'Test Pressure:\n' + (meta.testPressure || '-') });
    drawCell(ctx, M + pW * 2, y, pW, 56, { fill: '#FAF8F5', bold: true, fontSize: 15.5, text: 'Ortam / Süre:\n' + (meta.testMedium || '-') });
    drawCell(ctx, M + pW * 3, y, pW, 56, {
      fill: isNc ? C_RED_BG : C_OK_BG, color: isNc ? C_RED : C_OK,
      bold: true, fontSize: 15.5, align: 'center', text: 'SONUÇ:\n' + (meta.result || 'Uygun')
    });
    y += 68;

    // Photo grid (up to 4 photos in 2x2)
    const footerAndBottom = 385; // Notes + Related Docs + Signatures + Footer
    const gridH = Math.max(360, H - footerAndBottom - y);
    const rowsCount = firstBatch.length > 2 ? 2 : 1;
    const cellW = (CW - 14) / 2;
    const cellH = (gridH - (rowsCount - 1) * 14) / rowsCount;

    for (let i = 0; i < firstBatch.length; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const px = M + col * (cellW + 14);
      const py = y + row * (cellH + 14);
      const p = firstBatch[i];
      const capH = (p.comment || '').trim() ? 42 : 0;
      drawCell(ctx, px, py, cellW, cellH, { fill: '#F8FAFC', border: '#CBD5E1' });
      const im = await loadBlobImage(p.blob);
      drawImageFit(ctx, im, px, py, cellW, cellH - capH, 8);
      if (capH) {
        drawCell(ctx, px, py + cellH - capH, cellW, capH, { fill: '#FFFFFF', border: '#CBD5E1', fontSize: 14, bold: true, color: C_NAVY, align: 'center', text: p.comment.trim() });
      }
    }
    if (!firstBatch.length) {
      drawCell(ctx, M, y, CW, gridH, { fill: '#F8FAFC', color: C_MUTED, align: 'center', fontSize: 18, text: 'Test fotoğrafı eklenmedi.' });
    }
    y += gridH + 14;

    // NOT
    drawCell(ctx, M, y, CW, 30, { fill: C_NAVY, border: C_NAVY, color: '#FFFFFF', bold: true, fontSize: 15, text: 'NOT' });
    y += 30;
    drawCell(ctx, M, y, CW, 88, { fill: '#FFFFFF', fontSize: 15.5, valign: 'top', padY: 8, text: meta.notes || '-' });
    y += 96;

    // İLGİLİ DÖKÜMANLAR
    drawCell(ctx, M, y, CW, 30, { fill: C_NAVY, border: C_NAVY, color: '#FFFFFF', bold: true, fontSize: 15, text: 'İLGİLİ DÖKÜMANLAR' });
    y += 30;
    drawCell(ctx, M, y, CW, 42, { fill: '#FFFFFF', fontSize: 15.5, text: meta.relatedDocs || '-' });
    y += 52;

    // Signatures
    const sW = CW / 3;
    drawCell(ctx, M, y, sW, 32, { fill: C_IVORY, bold: true, fontSize: 14, align: 'center', text: 'ÜRETİM SORUMLUSU' });
    drawCell(ctx, M + sW, y, sW, 32, { fill: C_IVORY, bold: true, fontSize: 14, align: 'center', text: 'KALİTE KONTROL SORUMLUSU' });
    drawCell(ctx, M + sW * 2, y, sW, 32, { fill: C_IVORY, bold: true, fontSize: 14, align: 'center', text: 'OTHER / CLASS' });
    y += 32;
    drawCell(ctx, M, y, sW, 66, { fill: '#FFFFFF' });
    drawCell(ctx, M + sW, y, sW, 66, { fill: '#FFFFFF' });
    drawCell(ctx, M + sW * 2, y, sW, 66, { fill: '#FFFFFF' });

    drawFooter(ctx, M, W, H, `ICE YACHT · ${meta.project || 'M/Y DAYS'} · ${meta.location || 'Boru Devre Kontrol'}`, 1, totalPages);
    pages.push(await finalizeCanvasToPage(pg, 0.89));

    // Additional photo pages (if > 4 photos)
    for (let b = 0; b < extraBatches.length; b++) {
      const batch = extraBatches[b];
      const epg = createPageCanvas(A4_P);
      const ectx = epg.ctx;
      let ey = drawCompanyHeader(ectx, logoImg, M, W, 'BORU DEVRE KONTROL — EK FOTOĞRAFLAR', [
        'Rapor No: ' + (meta.reportNo || '-'),
        'Tarih: ' + (meta.dateTR || '-'),
        'Deck: ' + (meta.deck || '-'),
        `Sayfa: ${b + 2} / ${totalPages}`,
      ]) + 18;
      const eGridH = H - 70 - ey;
      const eCellW = (CW - 14) / 2;
      const eCellH = (eGridH - 14) / 2;
      for (let i = 0; i < batch.length; i++) {
        const col = i % 2, row = Math.floor(i / 2);
        const px = M + col * (eCellW + 14), py = ey + row * (eCellH + 14);
        const p = batch[i];
        const capH = (p.comment || '').trim() ? 46 : 0;
        drawCell(ectx, px, py, eCellW, eCellH, { fill: '#F8FAFC', border: '#CBD5E1' });
        const im = await loadBlobImage(p.blob);
        drawImageFit(ectx, im, px, py, eCellW, eCellH - capH, 10);
        if (capH) drawCell(ectx, px, py + eCellH - capH, eCellW, capH, { fill: '#FFFFFF', fontSize: 14.5, bold: true, color: C_NAVY, align: 'center', text: p.comment.trim() });
      }
      drawFooter(ectx, M, W, H, `ICE YACHT · ${meta.project || 'M/Y DAYS'} · ${meta.location || ''}`, b + 2, totalPages);
      pages.push(await finalizeCanvasToPage(epg, 0.88));
    }

    return buildPdfFromJpegPages(pages);
  }

  // =========================================================================
  // PDF BUILDER 3: KK REMARK RAPORU (KK-XX)
  // =========================================================================
  async function buildKKRemarkPdf({ meta, items }) {
    const logoImg = await loadLogoImage();
    const M = 52;
    const CW = A4_P.wPx - M * 2;
    const rawPages = [];

    function startNewKKPage(isFirst) {
      const pg = createPageCanvas(A4_P);
      const { ctx, W } = pg;
      let y = drawCompanyHeader(ctx, logoImg, M, W, 'KALİTE KONTROL FORMU', [
        'Rapor No: ' + (meta.reportNo || 'KK-01'),
        'Tarih: ' + (meta.dateTR || '-'),
        'Lokasyon: ' + (meta.location || '-'),
        'Proje: ' + (meta.project || 'M/Y DAYS'),
      ]) + 14;

      if (isFirst) {
        const rH = 38;
        drawCell(ctx, M, y, 180, rH, { fill: C_IVORY, bold: true, fontSize: 16, text: 'KONU:' });
        drawCell(ctx, M + 180, y, CW - 180, rH, { fill: '#FFFFFF', bold: true, fontSize: 17, text: meta.subject || '-' });
        y += rH + 10;

        drawCell(ctx, M, y, CW, 30, { fill: C_NAVY, border: C_NAVY, color: '#FFFFFF', bold: true, fontSize: 15, text: 'REMARKLAR / GENEL NOT' });
        y += 30;
        const gTxt = `${meta.reportNo || 'KK'}-) ${meta.generalNote || ''}`;
        setFont(ctx, 16, '400');
        const gH = Math.max(54, Math.min(130, wrapText(ctx, gTxt, CW - 24).length * 22 + 20));
        drawCell(ctx, M, y, CW, gH, { fill: '#FAF8F5', fontSize: 16, valign: 'top', padY: 9, text: gTxt });
        y += gH + 16;
      }
      return { pg, y };
    }

    let cur = startNewKKPage(true);
    const MAX_Y = A4_P.hPx - 74;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const remCode = it.remarkNo || `${meta.reportNo || 'KK'}.${String(i + 1).padStart(2, '0')}`;
      const heading = `${remCode}-) [${it.departman || 'Üretim'}] ${it.aciklama || ''}`;
      setFont(cur.pg.ctx, 16.5, '700');
      const hLines = wrapText(cur.pg.ctx, heading, CW - 24).length;
      const headH = Math.max(42, hLines * 23 + 18);
      const photoH = it.blob ? 540 : 0;
      const blockH = headH + photoH + 20;

      if (cur.y + blockH > MAX_Y && cur.y > 260) {
        rawPages.push(cur.pg);
        cur = startNewKKPage(false);
      }

      drawCell(cur.pg.ctx, M, cur.y, CW, headH, { fill: C_IVORY, border: C_NAVY, lineW: 1.4, bold: true, fontSize: 16.5, color: C_NAVY, text: heading });
      cur.y += headH;
      if (it.blob) {
        drawCell(cur.pg.ctx, M, cur.y, CW, photoH, { fill: '#F8FAFC', border: '#CBD5E1' });
        const im = await loadBlobImage(it.blob);
        drawImageFit(cur.pg.ctx, im, M, cur.y, CW, photoH, 12);
        cur.y += photoH;
      }
      cur.y += 18;
    }

    // Preparer / Signature block at bottom
    if (cur.y + 110 > MAX_Y) {
      rawPages.push(cur.pg);
      cur = startNewKKPage(false);
    }
    const half = CW / 2;
    drawCell(cur.pg.ctx, M, cur.y, half, 34, { fill: C_IVORY, bold: true, fontSize: 15, align: 'center', text: 'HAZIRLAYAN' });
    drawCell(cur.pg.ctx, M + half, cur.y, half, 34, { fill: C_IVORY, bold: true, fontSize: 15, align: 'center', text: 'İMZA' });
    cur.y += 34;
    drawCell(cur.pg.ctx, M, cur.y, half, 66, { fill: '#FFFFFF', bold: true, fontSize: 17, align: 'center', text: meta.preparer || 'Muhammet Furkan Lafcı' });
    drawCell(cur.pg.ctx, M + half, cur.y, half, 66, { fill: '#FFFFFF' });
    rawPages.push(cur.pg);

    // Stamp page numbers & encode JPEGs
    const pages = [];
    for (let i = 0; i < rawPages.length; i++) {
      const p = rawPages[i];
      drawFooter(p.ctx, M, p.W, p.H, `ICE YACHT · ${meta.project || 'M/Y DAYS'} · ${meta.reportNo || 'KK Raporu'}`, i + 1, rawPages.length);
      pages.push(await finalizeCanvasToPage(p, 0.88));
    }
    return buildPdfFromJpegPages(pages);
  }

  // =========================================================================
  // PDF BUILDER 4: QC REMARK TAKİP LİSTESİ (LANDSCAPE A4)
  // =========================================================================
  async function buildRemarkListPdf({ remarks, dateTR }) {
    const headers = ['No', 'Rapor No', 'Remark No', 'Departman', 'Lokasyon', 'Açıklama', 'Yazılma', 'Kapama', 'Durum', 'Not'];
    const rows = remarks.map((r, i) => [
      String(r.siraNo || (i + 1)),
      r.raporNo || '-',
      r.remarkNo || '-',
      r.departman || 'Üretim',
      r.lokasyon || '-',
      r.aciklama || '',
      r.yazilmaTarihi || '-',
      r.kapamaTarihi || '-',
      String(r.durum || 'Open').toLowerCase().includes('close') ? 'CLOSE' : 'OPEN',
      r.notText || '',
    ]);
    return buildGenericTablePdf({
      title: 'M/Y DAYS KALİTE KONTROL REMARK TAKİP LİSTESİ',
      subtitle: `Rapor Tarihi: ${dateTR || '-'}  |  Toplam: ${remarks.length} kayıt`,
      headers,
      rows,
      colWeights: [0.42, 0.75, 0.85, 0.95, 1.15, 3.2, 0.85, 0.85, 0.72, 1.5],
    });
  }

  // =========================================================================
  // PDF BUILDER 5: GENERIC FILTERED TABLE PDF (A4 LANDSCAPE, MULTI-PAGE)
  // =========================================================================
  async function buildGenericTablePdf({ title, subtitle, headers, rows, colWeights }) {
    const logoImg = await loadLogoImage();
    const M = 46;
    const W = A4_L.wPx;
    const H = A4_L.hPx;
    const CW = W - M * 2;
    const colCount = Math.max(1, headers.length);

    // Auto-calculate proportional column widths
    let weights = colWeights && colWeights.length === colCount ? colWeights.slice() : headers.map((h, ci) => {
      let avg = String(h || '').length;
      const sample = Math.min(rows.length, 30);
      let sum = 0;
      for (let i = 0; i < sample; i++) sum += Math.min(90, String((rows[i] && rows[i][ci]) || '').length);
      if (sample > 0) avg = Math.max(avg, sum / sample);
      return Math.max(0.65, Math.min(3.6, avg / 14));
    });
    const wSum = weights.reduce((a, b) => a + b, 0);
    const cW = weights.map(w => (w / wSum) * CW);
    const cX = [M];
    for (let i = 0; i < cW.length - 1; i++) cX.push(cX[i] + cW[i]);

    const fontSize = colCount > 10 ? 12.5 : (colCount > 7 ? 13.5 : 15);
    const lineH = Math.round(fontSize * 1.28);

    function startLandscapePage() {
      const pg = createPageCanvas(A4_L);
      const { ctx } = pg;
      const hdrH = 82;
      ctx.fillStyle = C_GOLD;
      ctx.fillRect(M, M - 5, CW, 5);
      drawCell(ctx, M, M, 115, hdrH, { fill: '#FFFFFF', border: C_NAVY, lineW: 1.6 });
      drawImageFit(ctx, logoImg, M, M, 115, hdrH, 6);
      drawCell(ctx, M + 115, M, CW - 115, hdrH, {
        fill: '#FFFFFF', border: C_NAVY, lineW: 1.6,
        text: title + (subtitle ? ('\n' + subtitle) : ''),
        bold: true, fontSize: 21, color: C_NAVY, align: 'center'
      });

      const y0 = M + hdrH + 10;
      const thH = 42;
      for (let c = 0; c < colCount; c++) {
        drawCell(ctx, cX[c], y0, cW[c], thH, {
          fill: C_NAVY, border: C_NAVY, color: '#FFFFFF', bold: true,
          fontSize: Math.min(14.5, fontSize + 0.5), align: 'center', text: headers[c] || `Sütun ${c + 1}`, padX: 6
        });
      }
      return { pg, y: y0 + thH };
    }

    const rawPages = [];
    let cur = startLandscapePage();
    const MAX_Y = H - 64;

    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
      const row = rows[rIdx] || [];
      setFont(cur.pg.ctx, fontSize, '400');
      let maxLines = 1;
      for (let c = 0; c < colCount; c++) {
        const l = wrapText(cur.pg.ctx, String(row[c] ?? ''), Math.max(20, cW[c] - 12)).length;
        if (l > maxLines) maxLines = l;
      }
      maxLines = Math.min(7, maxLines);
      const rh = Math.max(32, maxLines * lineH + 12);

      if (cur.y + rh > MAX_Y) {
        rawPages.push(cur.pg);
        cur = startLandscapePage();
      }

      const rowBg = rIdx % 2 === 1 ? '#F8FAFC' : '#FFFFFF';
      for (let c = 0; c < colCount; c++) {
        const val = String(row[c] ?? '').trim();
        const low = val.toLowerCase();
        let fill = rowBg, color = C_TEXT, bold = false, align = c === 0 ? 'center' : 'left';
        if (/^(open|açık|acik|not ready)$/.test(low)) {
          fill = C_RED_BG; color = C_RED; bold = true; align = 'center';
        } else if (/^(close|closed|kapatıldı|kapalı|kapali|\+)$/.test(low)) {
          fill = C_OK_BG; color = C_OK; bold = true; align = 'center';
        } else if (/^(ready|devam ediyor|\/)$/.test(low)) {
          fill = C_WARN_BG; color = C_WARN; bold = true; align = 'center';
        }
        drawCell(cur.pg.ctx, cX[c], cur.y, cW[c], rh, {
          fill, color, bold, align, fontSize, lineH, padX: 6, padY: 5, text: val, maxLines: 7
        });
      }
      cur.y += rh;
    }
    rawPages.push(cur.pg);

    const pages = [];
    for (let i = 0; i < rawPages.length; i++) {
      const p = rawPages[i];
      drawFooter(p.ctx, M, W, H, `ICE YACHT · ${title}`, i + 1, rawPages.length);
      pages.push(await finalizeCanvasToPage(p, 0.89));
    }
    return buildPdfFromJpegPages(pages);
  }

  return {
    buildKapatmaPdf,
    buildBoruPdf,
    buildKKRemarkPdf,
    buildRemarkListPdf,
    buildGenericTablePdf,
  };
})();
