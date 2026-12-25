
// =========================================================================
// ICE YACHT QC SUITE — PURE OFFLINE XLSX WRITER & READER (ZERO CDN)
// =========================================================================
window.XlsxEngine = (function () {
  const ENC = new TextEncoder();
  const DEC = new TextDecoder('utf-8');

  // --- CRC32 ---
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function base64ToUint8(b64) {
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  function uint8ToBase64(bytes) {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function xmlEsc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  // --- PKZIP STORE WRITER ---
  function buildZipBytes(entries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    const now = new Date();
    const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
    const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);

    for (const entry of entries) {
      const nameBytes = ENC.encode(entry.name);
      const data = entry.data;
      const crc = crc32(data);
      const size = data.length;

      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);
      localParts.push(lh, data);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      centralParts.push(ch);
      offset += lh.length + size;
    }

    const cdStart = offset;
    let cdSize = 0;
    for (const p of centralParts) cdSize += p.length;

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, cdStart, true);
    ev.setUint16(20, 0, true);

    const out = new Uint8Array(offset + cdSize + 22);
    let pos = 0;
    for (const p of localParts) { out.set(p, pos); pos += p.length; }
    for (const p of centralParts) { out.set(p, pos); pos += p.length; }
    out.set(eocd, pos);
    return out;
  }

  // --- PKZIP READER (STORE + DEFLATE via DecompressionStream) ---
  async function inflateRaw(u8) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Tarayıcınız DecompressionStream desteklemiyor.');
    }
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([u8]).stream().pipeThrough(ds);
    const buf = await new Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  }

  async function unzipMap(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const dv = new DataView(arrayBuffer);
    // Find EOCD from end
    let eocdPos = -1;
    const minPos = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minPos; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocdPos = i; break; }
    }
    if (eocdPos < 0) throw new Error('Geçerli bir Excel (.xlsx) arşivi değil.');

    const entryCount = dv.getUint16(eocdPos + 10, true);
    const cdOffset = dv.getUint32(eocdPos + 16, true);

    const map = new Map();
    let ptr = cdOffset;
    for (let i = 0; i < entryCount; i++) {
      if (dv.getUint32(ptr, true) !== 0x02014b50) break;
      const method = dv.getUint16(ptr + 10, true);
      const compSize = dv.getUint32(ptr + 20, true);
      const nameLen = dv.getUint16(ptr + 28, true);
      const extraLen = dv.getUint16(ptr + 30, true);
      const commentLen = dv.getUint16(ptr + 32, true);
      const lhOffset = dv.getUint32(ptr + 42, true);
      const name = DEC.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      ptr += 46 + nameLen + extraLen + commentLen;

      // Only decompress xml/rels needed for parsing
      if (!name.endsWith('.xml') && !name.endsWith('.rels')) continue;
      const lhNameLen = dv.getUint16(lhOffset + 26, true);
      const lhExtraLen = dv.getUint16(lhOffset + 28, true);
      const dataStart = lhOffset + 30 + lhNameLen + lhExtraLen;
      const slice = bytes.subarray(dataStart, dataStart + compSize);
      const raw = method === 0 ? slice : (method === 8 ? await inflateRaw(slice) : null);
      if (raw) map.set(name, DEC.decode(raw));
    }
    return map;
  }

  function colLettersToIdx(letters) {
    let idx = 0;
    for (let i = 0; i < letters.length; i++) {
      idx = idx * 26 + (letters.charCodeAt(i) - 64);
    }
    return idx - 1;
  }

  function colIdxToLetters(idx) {
    let n = idx + 1, s = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function excelSerialToDateTR(num) {
    const n = Number(num);
    if (!Number.isFinite(n) || n < 30000 || n > 60000) return String(num);
    const utcMs = Math.round((n - 25569) * 86400 * 1000);
    const d = new Date(utcMs);
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const yy = d.getUTCFullYear();
    return `${dd}.${mm}.${yy}`;
  }

  async function parseXlsxBuffer(arrayBuffer) {
    const files = await unzipMap(arrayBuffer);
    const parser = new DOMParser();

    // Shared strings
    const shared = [];
    if (files.has('xl/sharedStrings.xml')) {
      const doc = parser.parseFromString(files.get('xl/sharedStrings.xml'), 'application/xml');
      const sis = doc.getElementsByTagName('si');
      for (let i = 0; i < sis.length; i++) {
        const ts = sis[i].getElementsByTagName('t');
        let txt = '';
        for (let j = 0; j < ts.length; j++) txt += ts[j].textContent || '';
        shared.push(txt);
      }
    }

    // Detect date-formatted cell styles from styles.xml
    const dateStyleIds = new Set();
    if (files.has('xl/styles.xml')) {
      const sdoc = parser.parseFromString(files.get('xl/styles.xml'), 'application/xml');
      const customDateFmts = new Set();
      const numFmts = sdoc.getElementsByTagName('numFmt');
      for (let i = 0; i < numFmts.length; i++) {
        const code = (numFmts[i].getAttribute('formatCode') || '').toLowerCase();
        if (/[ymd]/.test(code) && !/\[h\]/.test(code)) {
          customDateFmts.add(numFmts[i].getAttribute('numFmtId'));
        }
      }
      const cellXfs = sdoc.getElementsByTagName('cellXfs')[0];
      if (cellXfs) {
        const xfs = cellXfs.getElementsByTagName('xf');
        for (let i = 0; i < xfs.length; i++) {
          const nid = xfs[i].getAttribute('numFmtId');
          const n = parseInt(nid, 10);
          if ((n >= 14 && n <= 22) || customDateFmts.has(nid)) {
            dateStyleIds.add(String(i));
          }
        }
      }
    }

    // Workbook sheets & rels
    const wbDoc = parser.parseFromString(files.get('xl/workbook.xml') || '<workbook/>', 'application/xml');
    const relDoc = parser.parseFromString(files.get('xl/_rels/workbook.xml.rels') || '<Relationships/>', 'application/xml');
    const relMap = {};
    const rels = relDoc.getElementsByTagName('Relationship');
    for (let i = 0; i < rels.length; i++) {
      relMap[rels[i].getAttribute('Id')] = rels[i].getAttribute('Target');
    }

    const sheets = [];
    const shNodes = wbDoc.getElementsByTagName('sheet');
    for (let s = 0; s < shNodes.length; s++) {
      const name = shNodes[s].getAttribute('name') || `Sheet${s + 1}`;
      const rid = shNodes[s].getAttribute('r:id') || shNodes[s].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      let target = relMap[rid] || `worksheets/sheet${s + 1}.xml`;
      target = target.replace(/^\/+/, '');
      if (!target.startsWith('xl/')) target = 'xl/' + target;
      const xml = files.get(target);
      if (!xml) continue;

      const sdoc = parser.parseFromString(xml, 'application/xml');
      const rowNodes = sdoc.getElementsByTagName('row');
      const rows = [];
      let maxCol = 0;

      for (let r = 0; r < rowNodes.length; r++) {
        const cNodes = rowNodes[r].getElementsByTagName('c');
        const arr = [];
        let hasAny = false;
        for (let c = 0; c < cNodes.length; c++) {
          const cell = cNodes[c];
          const ref = cell.getAttribute('r') || '';
          const m = ref.match(/^([A-Z]+)/);
          const ci = m ? colLettersToIdx(m[1]) : c;
          const t = cell.getAttribute('t');
          const st = cell.getAttribute('s');
          let val = '';
          if (t === 's') {
            const vEl = cell.getElementsByTagName('v')[0];
            if (vEl) val = shared[parseInt(vEl.textContent, 10)] ?? '';
          } else if (t === 'inlineStr') {
            const ts = cell.getElementsByTagName('t');
            for (let k = 0; k < ts.length; k++) val += ts[k].textContent || '';
          } else if (t === 'b') {
            const vEl = cell.getElementsByTagName('v')[0];
            val = vEl && vEl.textContent === '1' ? 'TRUE' : 'FALSE';
          } else if (t === 'e') {
            val = '';
          } else {
            const vEl = cell.getElementsByTagName('v')[0];
            if (vEl) {
              val = vEl.textContent || '';
              if (st && dateStyleIds.has(st) && /^\d+(\.\d+)?$/.test(val)) {
                val = excelSerialToDateTR(val);
              }
            }
          }
          if (String(val).trim() !== '') hasAny = true;
          arr[ci] = String(val);
          if (ci + 1 > maxCol) maxCol = ci + 1;
        }
        if (hasAny) rows.push(arr);
      }

      // Normalize row lengths
      const cleanRows = rows.map(r => {
        const out = new Array(Math.min(maxCol, 24)).fill('');
        for (let i = 0; i < out.length; i++) out[i] = r[i] ?? '';
        return out;
      });
      sheets.push({ name, rows: cleanRows });
    }
    return { sheets };
  }

  // =========================================================================
  // ORIGINAL CLEAN OOXML STYLESHEET FOR ALL 4 COMPANY FORMS
  // =========================================================================
  // Style IDs:
  // 0: default (Calibri 11)
  // 1: Title bold 16 center middle
  // 2: Header box small 9pt left top (Form No / Dök No)
  // 3: Meta label bold 10pt left middle thin border gray fill
  // 4: Meta value 10pt left middle thin border
  // 5: Table header bold 10pt center middle wrap thin border dark-slate fill white text
  // 6: Table cell 10pt center middle wrap thin border
  // 7: Table cell 10pt left middle wrap thin border
  // 8: Section bar bold 10pt left middle thin border light-gray fill
  // 9: Notes box 10pt left top wrap thin border
  // 10: Signature header bold 9.5pt center middle wrap thin border light-gray fill
  // 11: Signature blank box thin border
  // 12: Status OPEN bold 10pt center middle thin border soft-red fill dark-red text
  // 13: Status CLOSE bold 10pt center middle thin border soft-green fill dark-green text
  // 14: Checkbox cell 12pt bold center middle thin border
  // 15: Plain borderless photo canvas
  // 16: Logo container thin border
  // 17: Remark heading bold 10.5pt left middle wrap thin border soft-tint
  const CLEAN_STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="8">
    <font><sz val="10"/><color rgb="FF111827"/><name val="Calibri"/></font>
    <font><b/><sz val="15"/><color rgb="FF111827"/><name val="Calibri"/></font>
    <font><sz val="8.5"/><color rgb="FF374151"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF111827"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFB91C1C"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF047857"/><name val="Calibri"/></font>
    <font><b/><sz val="12"/><color rgb="FF111827"/><name val="Calibri"/></font>
  </fonts>
  <fills count="7">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF2ECE4"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF202F51"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEE2E2"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD1FAE5"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8F5F0"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="3">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FF94A3B8"/></left>
      <right style="thin"><color rgb="FF94A3B8"/></right>
      <top style="thin"><color rgb="FF94A3B8"/></top>
      <bottom style="thin"><color rgb="FF94A3B8"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="medium"><color rgb="FF1F2937"/></left>
      <right style="medium"><color rgb="FF1F2937"/></right>
      <top style="medium"><color rgb="FF1F2937"/></top>
      <bottom style="medium"><color rgb="FF1F2937"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="18">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="4" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>
    <xf numFmtId="0" fontId="5" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="6" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="7" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
  </cellXfs>
</styleSheet>`;

  // Generic OOXML workbook assembler
  function assembleXlsx({ sheetName, colWidths, rowsXml, merges, breaks, orientation, fitToWidth, drawingsXml, drawingRelsXml, mediaFiles, sharedStrings, margins, scale, pageBreakPreview, centerV }) {
    const safeSheet = String(sheetName || 'Sayfa1').replace(/[\\/?*\[\]:]/g, '').slice(0, 31) || 'Sayfa1';
    const ssXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${sharedStrings.length}" uniqueCount="${sharedStrings.length}">` +
      sharedStrings.map(s => `<si><t xml:space="preserve">${xmlEsc(s)}</t></si>`).join('') + `</sst>`;

    const colsXml = colWidths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');
    const mergeXml = merges.length ? `<mergeCells count="${merges.length}">${merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '';
    const breakXml = breaks && breaks.length ? `<rowBreaks count="${breaks.length}" manualBreakCount="${breaks.length}">${breaks.map(b => `<brk id="${b}" max="16383" man="1"/>`).join('')}</rowBreaks>` : '';
    const hasDraw = !!drawingsXml;

    // Determine exact max row number for dimension & Print_Area
    let maxRowNum = 1;
    for (let i = 0; i < rowsXml.length; i++) {
      const m = rowsXml[i].match(/<row r="(\d+)"/);
      if (m) {
        const rn = parseInt(m[1], 10);
        if (rn > maxRowNum) maxRowNum = rn;
      }
    }
    const lastColLet = colIdxToLetters(Math.max(0, colWidths.length - 1));
    const mg = Object.assign({ left: 0.2, right: 0.2, top: 0.25, bottom: 0.25 }, margins || {});
    const viewAttrs = pageBreakPreview
      ? 'tabSelected="1" view="pageBreakPreview" zoomScale="75" zoomScaleNormal="100" workbookViewId="0"'
      : 'tabSelected="1" workbookViewId="0"';
    const scaleAttr = scale ? `scale="${scale}" ` : '';
    const vCenterAttr = centerV ? ' verticalCentered="1"' : '';

    const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
  <dimension ref="A1:${lastColLet}${maxRowNum}"/>
  <sheetViews><sheetView ${viewAttrs}><selection activeCell="A1" sqref="A1"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="16"/>
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml.join('')}</sheetData>
  ${mergeXml}
  <printOptions horizontalCentered="1"${vCenterAttr}/>
  <pageMargins left="${mg.left}" right="${mg.right}" top="${mg.top}" bottom="${mg.bottom}" header="0" footer="0"/>
  <pageSetup paperSize="9" ${scaleAttr}orientation="${orientation || 'portrait'}" fitToWidth="${fitToWidth || 1}" fitToHeight="0"/>
  ${breakXml}
  ${hasDraw ? '<drawing r:id="rId1"/>' : ''}
</worksheet>`;

    const quotedSheet = safeSheet.replace(/'/g, "''");
    const wbXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="${xmlEsc(safeSheet)}" sheetId="1" r:id="rId1"/></sheets>
  <definedNames>
    <definedName name="_xlnm.Print_Area" localSheetId="0">'${xmlEsc(quotedSheet)}'!$A$1:$${lastColLet}$${maxRowNum}</definedName>
  </definedNames>
</workbook>`;

    const wbRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>
</Relationships>`;

    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Default Extension="jpeg" ContentType="image/jpeg"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>
  ${hasDraw ? '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>' : ''}
</Types>`;

    const entries = [
      { name: '[Content_Types].xml', data: ENC.encode(contentTypesXml) },
      { name: '_rels/.rels', data: ENC.encode(rootRelsXml) },
      { name: 'xl/workbook.xml', data: ENC.encode(wbXml) },
      { name: 'xl/_rels/workbook.xml.rels', data: ENC.encode(wbRelsXml) },
      { name: 'xl/styles.xml', data: ENC.encode(CLEAN_STYLES_XML) },
      { name: 'xl/sharedStrings.xml', data: ENC.encode(ssXml) },
      { name: 'xl/worksheets/sheet1.xml', data: ENC.encode(sheetXml) },
    ];

    if (hasDraw) {
      const sheetRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/>
</Relationships>`;
      entries.push(
        { name: 'xl/worksheets/_rels/sheet1.xml.rels', data: ENC.encode(sheetRelsXml) },
        { name: 'xl/drawings/drawing1.xml', data: ENC.encode(drawingsXml) },
        { name: 'xl/drawings/_rels/drawing1.xml.rels', data: ENC.encode(drawingRelsXml) }
      );
      for (const m of (mediaFiles || [])) {
        entries.push({ name: 'xl/media/' + m.name, data: m.bytes });
      }
    }
    return buildZipBytes(entries);
  }

  // Geometry helpers for aspect-preserving image anchoring
  function makeColCum(colWidths) {
    const cum = [0];
    for (const w of colWidths) cum.push(cum[cum.length - 1] + Math.round(w * 7 + 5) * 9525);
    return cum;
  }

  function emuToCol(x, colCum) {
    const n = colCum.length - 1;
    x = Math.max(0, Math.min(x, colCum[n] - 1));
    for (let c = 0; c < n; c++) {
      if (x < colCum[c + 1]) return [c, Math.round(x - colCum[c])];
    }
    return [n - 1, Math.round(colCum[n] - colCum[n - 1] - 1)];
  }

  function fitBoxInCells(imgW, imgH, colCum, cStart, cEndIncl, rStart0, rowCount, rowHeightPt, pad = 0.94) {
    const rowEmu = Math.round(rowHeightPt * 12700);
    const areaX0 = colCum[cStart];
    const areaW = colCum[cEndIncl + 1] - colCum[cStart];
    const areaH = rowCount * rowEmu;
    const scale = Math.min((areaW * pad) / imgW, (areaH * pad) / imgH);
    const dw = imgW * scale, dh = imgH * scale;
    const x0 = areaX0 + (areaW - dw) / 2, x1 = x0 + dw;
    const y0 = (areaH - dh) / 2, y1 = y0 + dh;
    const [c1, c1o] = emuToCol(x0, colCum);
    const [c2, c2o] = emuToCol(x1, colCum);
    let r1 = Math.floor(y0 / rowEmu), r1o = Math.round(y0 - r1 * rowEmu);
    let r2 = Math.floor(y1 / rowEmu), r2o = Math.round(y1 - r2 * rowEmu);
    if (r2 >= rowCount) { r2 = rowCount - 1; r2o = rowEmu - 1; }
    return [c1, c1o, rStart0 + r1, r1o, c2, c2o, rStart0 + r2, r2o];
  }

  function picAnchorXml(id, name, rid, box) {
    const [c1, c1o, r1, r1o, c2, c2o, r2, r2o] = box;
    return `<xdr:twoCellAnchor editAs="oneCell">` +
      `<xdr:from><xdr:col>${c1}</xdr:col><xdr:colOff>${c1o}</xdr:colOff><xdr:row>${r1}</xdr:row><xdr:rowOff>${r1o}</xdr:rowOff></xdr:from>` +
      `<xdr:to><xdr:col>${c2}</xdr:col><xdr:colOff>${c2o}</xdr:colOff><xdr:row>${r2}</xdr:row><xdr:rowOff>${r2o}</xdr:rowOff></xdr:to>` +
      `<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${id}" name="${xmlEsc(name)}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>` +
      `<xdr:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>` +
      `<xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:twoCellAnchor>`;
  }

  function redTextBoxXml(id, name, text, colCum, x0Emu, x1Emu, rStart0, rEnd0, rowHeightPt) {
    const sz = text.length > 160 ? 1800 : (text.length > 95 ? 2100 : 2400);
    const totalW = colCum[colCum.length - 1];
    // Keep text box aligned inside photo width (at least 72% of page width, with neat side inset)
    const minW = totalW * 0.72;
    let bx0 = x0Emu + 120000;
    let bx1 = x1Emu - 120000;
    if (bx1 - bx0 < minW) {
      bx0 = (totalW - minW) / 2;
      bx1 = bx0 + minW;
    }
    bx0 = Math.max(80000, bx0);
    bx1 = Math.min(totalW - 80000, bx1);
    const [c1, c1o] = emuToCol(bx0, colCum);
    const [c2, c2o] = emuToCol(bx1, colCum);
    const r2Off = Math.max(20000, Math.round(rowHeightPt * 12700) - 60000);
    return `<xdr:twoCellAnchor editAs="oneCell">` +
      `<xdr:from><xdr:col>${c1}</xdr:col><xdr:colOff>${c1o}</xdr:colOff><xdr:row>${rStart0}</xdr:row><xdr:rowOff>60000</xdr:rowOff></xdr:from>` +
      `<xdr:to><xdr:col>${c2}</xdr:col><xdr:colOff>${c2o}</xdr:colOff><xdr:row>${rEnd0}</xdr:row><xdr:rowOff>${r2Off}</xdr:rowOff></xdr:to>` +
      `<xdr:sp macro="" textlink=""><xdr:nvSpPr><xdr:cNvPr id="${id}" name="${xmlEsc(name)}"/><xdr:cNvSpPr txBox="1"/></xdr:nvSpPr>` +
      `<xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="FFFFFF"><a:alpha val="93000"/></a:srgbClr></a:solidFill>` +
      `<a:ln w="15875" cmpd="sng"><a:solidFill><a:srgbClr val="202F51"/></a:solidFill></a:ln></xdr:spPr>` +
      `<xdr:txBody><a:bodyPr vertOverflow="overflow" horzOverflow="clip" wrap="square" rtlCol="0" anchor="ctr" lIns="90000" tIns="45000" rIns="90000" bIns="45000"/>` +
      `<a:lstStyle/><a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="tr-TR" sz="${sz}" b="1"><a:solidFill><a:srgbClr val="DC2626"/></a:solidFill></a:rPr>` +
      `<a:t>${xmlEsc(text)}</a:t></a:r></a:p></xdr:txBody></xdr:sp><xdr:clientData/></xdr:twoCellAnchor>`;
  }

  function buildRow(rNum, cells, ht) {
    const hAttr = ht ? ` ht="${ht}" customHeight="1"` : '';
    return `<row r="${rNum}"${hAttr}>${cells.join('')}</row>`;
  }

  function cellS(rNum, colIdx, styleId, ssIdx) {
    const ref = colIdxToLetters(colIdx) + rNum;
    if (ssIdx === null || ssIdx === undefined) return `<c r="${ref}" s="${styleId}"/>`;
    return `<c r="${ref}" s="${styleId}" t="s"><v>${ssIdx}</v></c>`;
  }

  function cellN(rNum, colIdx, styleId, num) {
    const ref = colIdxToLetters(colIdx) + rNum;
    return `<c r="${ref}" s="${styleId}"><v>${num}</v></c>`;
  }

  function mergedRowCells(rNum, cStart, cEnd, styleId, ssIdx) {
    const out = [];
    for (let c = cStart; c <= cEnd; c++) out.push(cellS(rNum, c, styleId, c === cStart ? ssIdx : null));
    return out;
  }

  function getLogoAsset() {
    return {
      bytes: base64ToUint8(window.COMPANY_LOGO_B64),
      w: window.COMPANY_LOGO_DIMS.w,
      h: window.COMPANY_LOGO_DIMS.h,
    };
  }

  // =========================================================================
  // EXPORTER 1: KABA ZEMİN & DUVAR KAPAMA ÖNCESİ KONTROL FORMU
  // =========================================================================
  async function buildKapatmaXlsx({ meta, checklistItems, checklistState, notes, photos }) {
    const ss = [];
    const S = (t) => { ss.push(String(t ?? '')); return ss.length - 1; };
    const colWidths = [6, 12, 12, 12, 12, 12, 10, 10, 10, 16, 16, 16]; // 12 cols A..L
    const colCum = makeColCum(colWidths);

    // Full-page A4 Portrait geometry (minimal margins: L/R 0.08", T/B 0.08")
    const totalColPx = colWidths.reduce((acc, w) => acc + Math.round(w * 7 + 5), 0);
    const totalColPt = totalColPx * 0.75;
    const availW = (8.2677 - 0.16) * 72;  // 583.75 pt
    const availH = (11.6929 - 0.16) * 72; // 830.37 pt
    const fitScale = availW / totalColPt; // ~0.7288
    const maxPageH = availH / fitScale;   // ~1139.4 pt
    const SAFE_P1_MAX = 1050;             // ~90 pt safety margin so Page 1 NEVER overflows
    const PHOTO_ROWS = 32;
    const PHOTO_ROW_PT = Math.round(((maxPageH * 0.985) / PHOTO_ROWS) * 10) / 10; // ~35.1 pt -> fills full A4 height!

    const rowsXml = [];
    const merges = [
      'A1:B4', 'C1:I4', 'J1:L1', 'J2:L2', 'J3:L3', 'J4:L4',
      'A6:F6', 'G6:L6', 'A7:F7', 'G7:L7',
      'B9:F9', 'J9:L9',
    ];

    const pageCount = String(1 + photos.length);
    const hdrMeta = [
      ['Form No: ' + (meta.formNo || ''), 1],
      ['Yayın Tarihi: ' + (meta.issueDate || ''), 2],
      ['Revizyon No: ' + (meta.revNo || ''), 3],
      ['Revizyon Tarihi: ' + (meta.revDate || '') + '  |  Sayfa: ' + pageCount, 4],
    ];
    for (let r = 1; r <= 4; r++) {
      const cells = [
        ...mergedRowCells(r, 0, 1, 16, null),
        ...mergedRowCells(r, 2, 8, 1, r === 1 ? S('KABA ZEMİN & DUVAR KAPAMA ÖNCESİ KONTROL FORMU') : null),
        ...mergedRowCells(r, 9, 11, 2, S(hdrMeta[r - 1][0])),
      ];
      rowsXml.push(buildRow(r, cells, 20));
    }
    rowsXml.push(buildRow(5, [], 8));
    rowsXml.push(buildRow(6, [
      ...mergedRowCells(6, 0, 5, 3, S('Proje Adı / Project Name: ' + (meta.project || 'M/Y DAYS'))),
      ...mergedRowCells(6, 6, 11, 3, S('Kontrol Tarihi / Inspection Date: ' + (meta.dateTR || ''))),
    ], 22));
    rowsXml.push(buildRow(7, [
      ...mergedRowCells(7, 0, 5, 4, S('Kapatılacak Bölge & Kodu: ' + (meta.area || ''))),
      ...mergedRowCells(7, 6, 11, 4, S('Rapor No: ' + (meta.reportNo || ''))),
    ], 22));
    rowsXml.push(buildRow(8, [], 8));

    // Table header row 9
    rowsXml.push(buildRow(9, [
      cellS(9, 0, 5, S('No')),
      ...mergedRowCells(9, 1, 5, 5, S('KONTROL KONUSU / INSPECTION ITEM')),
      cellS(9, 6, 5, S('UYGUN\nCOMPLIANT')),
      cellS(9, 7, 5, S('UYGUN DEĞİL\nNON-COMP.')),
      cellS(9, 8, 5, S('KAPSAM DIŞI\nN/A')),
      ...mergedRowCells(9, 9, 11, 5, S('AÇIKLAMA / COMMENTS')),
    ], 34));

    // Pre-calculate flexible heights (rows 10..28) and auto-fit within SAFE_P1_MAX
    const fixedBeforeAndAfter = (4 * 20) + 8 + 22 + 22 + 8 + 34 + (22 + 26 + 24 + 24 + 24 + 24 + 24); // 342 pt
    const itemHeights = [];
    for (let i = 0; i < 16; i++) {
      const metaIt = checklistItems[i];
      const cmt = (checklistState[i].comment || '').trim();
      const lines = Math.max(2, Math.ceil(Math.max(metaIt.full.length / 56, cmt.length / 42)));
      itemHeights.push(Math.max(30, lines * 13.5 + 7));
    }
    const noteLines = Math.max(4, Math.ceil((notes || '').length / 115));
    let eachNoteH = Math.max(26, Math.ceil((noteLines * 14.5 + 12) / 3));

    const flexTotal = itemHeights.reduce((a, b) => a + b, 0) + (3 * eachNoteH);
    const flexBudget = SAFE_P1_MAX - fixedBeforeAndAfter;
    if (flexTotal > flexBudget && flexBudget > 480) {
      const ratio = flexBudget / flexTotal;
      for (let i = 0; i < 16; i++) {
        itemHeights[i] = Math.max(24, Math.round(itemHeights[i] * ratio * 10) / 10);
      }
      eachNoteH = Math.max(22, Math.round(eachNoteH * ratio * 10) / 10);
    }

    // 16 checklist items (rows 10..25)
    for (let i = 0; i < 16; i++) {
      const r = 10 + i;
      const metaIt = checklistItems[i];
      const st = checklistState[i];
      merges.push(`B${r}:F${r}`, `J${r}:L${r}`);
      const cmt = (st.comment || '').trim();
      rowsXml.push(buildRow(r, [
        cellN(r, 0, 6, i + 1),
        ...mergedRowCells(r, 1, 5, 7, S(metaIt.full)),
        cellS(r, 6, st.status === 'ok' ? 13 : 14, S(st.status === 'ok' ? '☑' : '☐')),
        cellS(r, 7, st.status === 'nc' ? 12 : 14, S(st.status === 'nc' ? '☑' : '☐')),
        cellS(r, 8, 14, S(st.status === 'na' ? '☑' : '☐')),
        ...mergedRowCells(r, 9, 11, 7, cmt ? S(cmt) : null),
      ], itemHeights[i]));
    }

    // Notes (rows 26..28 merged A26:L28)
    merges.push('A26:L28');
    for (let r = 26; r <= 28; r++) {
      rowsXml.push(buildRow(r, mergedRowCells(r, 0, 11, 9, r === 26 ? S(notes || 'NOTLAR/NOTES:') : null), eachNoteH));
    }

    // Approvers (rows 29..35)
    merges.push('A29:L29', 'A30:D30', 'E30:H30', 'I30:L30', 'A31:D32', 'E31:H32', 'I31:L32', 'A33:F33', 'G33:L33', 'A34:F35', 'G34:L35');
    rowsXml.push(buildRow(29, mergedRowCells(29, 0, 11, 8, S('ONAYLAYANLAR / APPROVED BY')), 22));
    rowsXml.push(buildRow(30, [
      ...mergedRowCells(30, 0, 3, 10, S('Elektrik İşleri Sorumlusu / Electrical Responsible')),
      ...mergedRowCells(30, 4, 7, 10, S('Üretim Sorumlusu / Production Responsible')),
      ...mergedRowCells(30, 8, 11, 10, S('Interior Sorumlusu / Interior Responsible')),
    ], 26));
    rowsXml.push(buildRow(31, [...mergedRowCells(31,0,3,11,null), ...mergedRowCells(31,4,7,11,null), ...mergedRowCells(31,8,11,11,null)], 24));
    rowsXml.push(buildRow(32, [...mergedRowCells(32,0,3,11,null), ...mergedRowCells(32,4,7,11,null), ...mergedRowCells(32,8,11,11,null)], 24));
    rowsXml.push(buildRow(33, [
      ...mergedRowCells(33, 0, 5, 10, S('Kalite Kontrol Sorumlusu / Quality Control Responsible')),
      ...mergedRowCells(33, 6, 11, 10, S('Proje Sorumlusu / Project Responsible')),
    ], 24));
    rowsXml.push(buildRow(34, [...mergedRowCells(34,0,5,11,null), ...mergedRowCells(34,6,11,11,null)], 24));
    rowsXml.push(buildRow(35, [...mergedRowCells(35,0,5,11,null), ...mergedRowCells(35,6,11,11,null)], 24));

    // Photo pages: 32 rows x 33.5 pt (~94% of A4 Portrait), strictly centered & 1 photo per page
    const breaks = [];
    const logo = getLogoAsset();
    const mediaFiles = [{ name: 'image1.png', bytes: logo.bytes }];
    const dRels = ['<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/>'];
    const anchors = [picAnchorXml(2, 'Logo', 'rId1', fitBoxInCells(logo.w, logo.h, colCum, 0, 1, 0, 4, 20, 0.88))];

    let nextRow = 36;
    let nextId = 10;
    for (let i = 0; i < photos.length; i++) {
      breaks.push(nextRow - 1);
      const p = photos[i];
      const blockStart0 = nextRow - 1;
      for (let k = 0; k < PHOTO_ROWS; k++) {
        rowsXml.push(buildRow(nextRow + k, [cellS(nextRow + k, 0, 15, null)], PHOTO_ROW_PT));
      }
      merges.push(`A${nextRow}:L${nextRow + PHOTO_ROWS - 1}`);
      const buf = new Uint8Array(await p.blob.arrayBuffer());
      mediaFiles.push({ name: `image${i + 2}.jpeg`, bytes: buf });
      dRels.push(`<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${i + 2}.jpeg"/>`);
      const picBox = fitBoxInCells(p.width, p.height, colCum, 0, 11, blockStart0, PHOTO_ROWS, PHOTO_ROW_PT, 0.995);
      anchors.push(picAnchorXml(nextId++, `Foto_${i + 1}`, `rId${i + 2}`, picBox));
      if ((p.comment || '').trim()) {
        const px0 = colCum[picBox[0]] + picBox[1];
        const px1 = colCum[picBox[4]] + picBox[5];
        const txtLen = p.comment.trim().length;
        const rStart = txtLen > 120 ? (blockStart0 + 27) : (blockStart0 + 28);
        const rEnd = blockStart0 + 30;
        anchors.push(redTextBoxXml(nextId++, `Not_${i + 1}`, p.comment.trim(), colCum, px0, px1, rStart, rEnd, PHOTO_ROW_PT));
      }
      nextRow += PHOTO_ROWS;
    }

    const drawingsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${anchors.join('')}</xdr:wsDr>`;
    const drawingRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${dRels.join('')}</Relationships>`;

    return assembleXlsx({
      sheetName: 'Kapama Kontrol',
      colWidths, rowsXml, merges, breaks, orientation: 'portrait', fitToWidth: 1,
      margins: { left: 0.08, right: 0.08, top: 0.08, bottom: 0.08 },
      scale: Math.floor(fitScale * 100),
      pageBreakPreview: true,
      centerV: true,
      drawingsXml, drawingRelsXml, mediaFiles, sharedStrings: ss,
    });
  }

  // =========================================================================
  // EXPORTER 2: BORU DEVRE KONTROL RAPORU (FR6-FR63 Bilge System Format)
  // =========================================================================
  async function buildBoruXlsx({ meta, photos }) {
    const ss = [];
    const S = (t) => { ss.push(String(t ?? '')); return ss.length - 1; };
    const colWidths = [11, 11, 11, 11, 11, 11, 11, 11, 11, 12, 6, 18]; // 12 cols A..L
    const colCum = makeColCum(colWidths);
    const rowsXml = [];
    const merges = [
      'A1:C4', 'D1:I4', 'J1:L1', 'J2:L2', 'J3:L3', 'J4:L4',
      'A6:C6', 'D6:I6', 'J6:K6',
      'A7:C7', 'D7:I7', 'J7:K7',
      'A9:B9', 'C9:L9', 'A10:B10', 'C10:L10',
      'A12:L12', 'A13:L13', 'A14:L14',
    ];

    for (let r = 1; r <= 4; r++) {
      const mTxt = r === 1 ? 'Dök.No: ' + (meta.docNo || '') :
                   r === 2 ? 'Yayın Tarihi: ' + (meta.issueDate || '') :
                   r === 3 ? 'Rev.No: ' + (meta.revNo || '') : 'Rev.Tarihi: ' + (meta.revDate || '');
      rowsXml.push(buildRow(r, [
        ...mergedRowCells(r, 0, 2, 16, null),
        ...mergedRowCells(r, 3, 8, 1, r === 1 ? S('KALİTE KONTROL FORMU') : null),
        ...mergedRowCells(r, 9, 11, 2, S(mTxt)),
      ], 19));
    }
    rowsXml.push(buildRow(5, [], 8));
    rowsXml.push(buildRow(6, [
      ...mergedRowCells(6, 0, 2, 3, S('PROJE NO/ADI:')),
      ...mergedRowCells(6, 3, 8, 4, S(meta.project || 'M/Y DAYS')),
      ...mergedRowCells(6, 9, 10, 3, S('TARİH')),
      cellS(6, 11, 4, S(meta.dateTR || '')),
    ], 21));
    rowsXml.push(buildRow(7, [
      ...mergedRowCells(7, 0, 2, 3, S('RAPOR NO:')),
      ...mergedRowCells(7, 3, 8, 4, S(meta.reportNo || '')),
      ...mergedRowCells(7, 9, 10, 3, S('DECK')),
      cellS(7, 11, 4, S(meta.deck || '')),
    ], 21));
    rowsXml.push(buildRow(8, [], 8));
    rowsXml.push(buildRow(9, [
      ...mergedRowCells(9, 0, 1, 3, S('LOKASYON:')),
      ...mergedRowCells(9, 2, 11, 4, S(meta.location || '')),
    ], 21));
    rowsXml.push(buildRow(10, [
      ...mergedRowCells(10, 0, 1, 3, S('KONU:')),
      ...mergedRowCells(10, 2, 11, 4, S(meta.subject || '')),
    ], 22));
    rowsXml.push(buildRow(11, [], 8));
    rowsXml.push(buildRow(12, mergedRowCells(12, 0, 11, 4, S('Working Pressure : ' + (meta.workingPressure || '-'))), 21));
    rowsXml.push(buildRow(13, mergedRowCells(13, 0, 11, 4, S('Test Pressure : ' + (meta.testPressure || '-'))), 21));
    rowsXml.push(buildRow(14, mergedRowCells(14, 0, 11, 4, S('Test Ortamı / Süre : ' + (meta.testMedium || 'Air / Water') + '  |  Sonuç: ' + (meta.result || 'Uygun'))), 21));

    // Photo 2-per-row grid starting at row 16
    const logo = getLogoAsset();
    const mediaFiles = [{ name: 'image1.png', bytes: logo.bytes }];
    const dRels = ['<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/>'];
    const anchors = [picAnchorXml(2, 'Logo', 'rId1', fitBoxInCells(logo.w, logo.h, colCum, 0, 2, 0, 4, 19, 0.88))];

    let curRow = 15;
    let nextId = 10;
    const totalPairs = Math.max(1, Math.ceil(photos.length / 2));
    for (let pair = 0; pair < totalPairs; pair++) {
      const pL = photos[pair * 2];
      const pR = photos[pair * 2 + 1];
      const startRow0 = curRow - 1;
      for (let k = 0; k < 12; k++) {
        rowsXml.push(buildRow(curRow + k, [cellS(curRow + k, 0, 15, null)], 20));
      }
      merges.push(`A${curRow}:F${curRow + 11}`, `G${curRow}:L${curRow + 11}`);
      if (pL) {
        const idx = pair * 2;
        mediaFiles.push({ name: `image${idx + 2}.jpeg`, bytes: new Uint8Array(await pL.blob.arrayBuffer()) });
        dRels.push(`<Relationship Id="rId${idx + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${idx + 2}.jpeg"/>`);
        anchors.push(picAnchorXml(nextId++, `Foto_${idx + 1}`, `rId${idx + 2}`, fitBoxInCells(pL.width, pL.height, colCum, 0, 5, startRow0, 12, 20, 0.93)));
      }
      if (pR) {
        const idx = pair * 2 + 1;
        mediaFiles.push({ name: `image${idx + 2}.jpeg`, bytes: new Uint8Array(await pR.blob.arrayBuffer()) });
        dRels.push(`<Relationship Id="rId${idx + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${idx + 2}.jpeg"/>`);
        anchors.push(picAnchorXml(nextId++, `Foto_${idx + 1}`, `rId${idx + 2}`, fitBoxInCells(pR.width, pR.height, colCum, 6, 11, startRow0, 12, 20, 0.93)));
      }
      curRow += 12;
      if ((pL && pL.comment) || (pR && pR.comment)) {
        merges.push(`A${curRow}:F${curRow}`, `G${curRow}:L${curRow}`);
        rowsXml.push(buildRow(curRow, [
          ...mergedRowCells(curRow, 0, 5, 6, pL && pL.comment ? S(pL.comment) : null),
          ...mergedRowCells(curRow, 6, 11, 6, pR && pR.comment ? S(pR.comment) : null),
        ], 26));
        curRow++;
      }
    }

    // NOT section
    merges.push(`A${curRow}:L${curRow}`, `A${curRow + 1}:L${curRow + 4}`);
    rowsXml.push(buildRow(curRow, mergedRowCells(curRow, 0, 11, 8, S('NOT')), 20));
    for (let k = 1; k <= 4; k++) {
      rowsXml.push(buildRow(curRow + k, mergedRowCells(curRow + k, 0, 11, 9, k === 1 ? S(meta.notes || '') : null), 20));
    }
    curRow += 5;

    // İLGİLİ DÖKÜMANLAR
    merges.push(`A${curRow}:L${curRow}`, `A${curRow + 1}:L${curRow + 1}`);
    rowsXml.push(buildRow(curRow, mergedRowCells(curRow, 0, 11, 8, S('İLGİLİ DÖKÜMANLAR')), 20));
    rowsXml.push(buildRow(curRow + 1, mergedRowCells(curRow + 1, 0, 11, 4, S(meta.relatedDocs || '')), 24));
    curRow += 3;

    // Signatures
    merges.push(`A${curRow}:E${curRow}`, `F${curRow}:I${curRow}`, `J${curRow}:L${curRow}`,
                `A${curRow + 1}:E${curRow + 2}`, `F${curRow + 1}:I${curRow + 2}`, `J${curRow + 1}:L${curRow + 2}`);
    rowsXml.push(buildRow(curRow, [
      ...mergedRowCells(curRow, 0, 4, 10, S('ÜRETİM SORUMLUSU')),
      ...mergedRowCells(curRow, 5, 8, 10, S('KALİTE KONTROL SORUMLUSU')),
      ...mergedRowCells(curRow, 9, 11, 10, S('OTHER / CLASS')),
    ], 22));
    rowsXml.push(buildRow(curRow + 1, [...mergedRowCells(curRow+1,0,4,11,null), ...mergedRowCells(curRow+1,5,8,11,null), ...mergedRowCells(curRow+1,9,11,11,null)], 24));
    rowsXml.push(buildRow(curRow + 2, [...mergedRowCells(curRow+2,0,4,11,null), ...mergedRowCells(curRow+2,5,8,11,null), ...mergedRowCells(curRow+2,9,11,11,null)], 24));

    const drawingsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${anchors.join('')}</xdr:wsDr>`;
    const drawingRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${dRels.join('')}</Relationships>`;

    return assembleXlsx({
      sheetName: 'Boru Devre Kontrol',
      colWidths, rowsXml, merges, breaks: [], orientation: 'portrait', fitToWidth: 1,
      drawingsXml, drawingRelsXml, mediaFiles, sharedStrings: ss,
    });
  }

  // =========================================================================
  // EXPORTER 3: KK REMARK RAPORU (Kalite Kontrol Raporu KK-XX Format)
  // =========================================================================
  async function buildKKRemarkXlsx({ meta, items }) {
    const ss = [];
    const S = (t) => { ss.push(String(t ?? '')); return ss.length - 1; };
    const colWidths = [11, 11, 11, 11, 11, 11, 11, 11, 11, 13, 16]; // 11 cols A..K
    const colCum = makeColCum(colWidths);
    const rowsXml = [];
    const merges = [
      'A1:C4', 'D1:I4', 'J1:K1', 'J2:K2', 'J3:K3', 'J4:K4',
      'A6:C6', 'D6:I6', 'A7:C7', 'D7:I7',
      'A9:K9', 'A10:K10', 'A12:K12', 'A13:K14',
    ];

    for (let r = 1; r <= 4; r++) {
      const mTxt = r === 1 ? 'Dök.No: ' + (meta.docNo || '') :
                   r === 2 ? 'Yayın Tarihi: ' + (meta.issueDate || '') :
                   r === 3 ? 'Rev.No: ' + (meta.revNo || '') : 'Rev.Tarihi: ' + (meta.revDate || '');
      rowsXml.push(buildRow(r, [
        ...mergedRowCells(r, 0, 2, 16, null),
        ...mergedRowCells(r, 3, 8, 1, r === 1 ? S('KALİTE KONTROL FORMU') : null),
        ...mergedRowCells(r, 9, 10, 2, S(mTxt)),
      ], 19));
    }
    rowsXml.push(buildRow(5, [], 8));
    rowsXml.push(buildRow(6, [
      ...mergedRowCells(6, 0, 2, 3, S('PROJE NO/ADI:')),
      ...mergedRowCells(6, 3, 8, 4, S(meta.project || 'M/Y DAYS')),
      cellS(6, 9, 3, S('TARİH')),
      cellS(6, 10, 4, S(meta.dateTR || '')),
    ], 21));
    rowsXml.push(buildRow(7, [
      ...mergedRowCells(7, 0, 2, 3, S('RAPOR NO:')),
      ...mergedRowCells(7, 3, 8, 4, S(meta.reportNo || 'KK-01')),
      cellS(7, 9, 3, S('LOKASYON')),
      cellS(7, 10, 4, S(meta.location || '')),
    ], 21));
    rowsXml.push(buildRow(8, [], 8));
    rowsXml.push(buildRow(9, mergedRowCells(9, 0, 10, 8, S('KONU')), 20));
    rowsXml.push(buildRow(10, mergedRowCells(10, 0, 10, 4, S(meta.subject || '')), 24));
    rowsXml.push(buildRow(11, [], 8));
    rowsXml.push(buildRow(12, mergedRowCells(12, 0, 10, 8, S('REMARKLAR / NOTLAR')), 20));
    const genText = `${meta.reportNo || 'KK'}-) ${meta.generalNote || ''}`;
    rowsXml.push(buildRow(13, mergedRowCells(13, 0, 10, 9, S(genText)), 24));
    rowsXml.push(buildRow(14, mergedRowCells(14, 0, 10, 9, null), 24));

    const logo = getLogoAsset();
    const mediaFiles = [{ name: 'image1.png', bytes: logo.bytes }];
    const dRels = ['<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/>'];
    const anchors = [picAnchorXml(2, 'Logo', 'rId1', fitBoxInCells(logo.w, logo.h, colCum, 0, 2, 0, 4, 19, 0.88))];

    let curRow = 16;
    let nextId = 10;
    let imgCounter = 2;
    const breaks = [];

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const remCode = it.remarkNo || `${meta.reportNo || 'KK'}.${String(i + 1).padStart(2, '0')}`;
      const lineTxt = `${remCode}-) [${it.departman || 'Üretim'}] ${it.aciklama || ''}`;
      const lines = Math.max(1, Math.ceil(lineTxt.length / 95));
      merges.push(`A${curRow}:K${curRow}`);
      rowsXml.push(buildRow(curRow, mergedRowCells(curRow, 0, 10, 17, S(lineTxt)), Math.max(24, lines * 16 + 10)));
      curRow++;

      if (it.blob) {
        const start0 = curRow - 1;
        for (let k = 0; k < 14; k++) rowsXml.push(buildRow(curRow + k, [cellS(curRow + k, 0, 15, null)], 20));
        merges.push(`A${curRow}:K${curRow + 13}`);
        mediaFiles.push({ name: `image${imgCounter}.jpeg`, bytes: new Uint8Array(await it.blob.arrayBuffer()) });
        dRels.push(`<Relationship Id="rId${imgCounter}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${imgCounter}.jpeg"/>`);
        anchors.push(picAnchorXml(nextId++, `RemFoto_${i + 1}`, `rId${imgCounter}`, fitBoxInCells(it.width || 1200, it.height || 900, colCum, 1, 9, start0, 14, 20, 0.94)));
        imgCounter++;
        curRow += 15;
      } else {
        curRow++;
      }
      if ((i + 1) % 2 === 0 && i < items.length - 1) breaks.push(curRow - 1);
    }

    // Preparer / Signature block
    merges.push(`A${curRow}:F${curRow}`, `G${curRow}:K${curRow}`, `A${curRow + 1}:F${curRow + 2}`, `G${curRow + 1}:K${curRow + 2}`);
    rowsXml.push(buildRow(curRow, [
      ...mergedRowCells(curRow, 0, 5, 10, S('HAZIRLAYAN')),
      ...mergedRowCells(curRow, 6, 10, 10, S('İMZA')),
    ], 22));
    rowsXml.push(buildRow(curRow + 1, [
      ...mergedRowCells(curRow + 1, 0, 5, 6, S(meta.preparer || 'Muhammet Furkan Lafcı')),
      ...mergedRowCells(curRow + 1, 6, 10, 11, null),
    ], 24));
    rowsXml.push(buildRow(curRow + 2, [
      ...mergedRowCells(curRow + 2, 0, 5, 6, null),
      ...mergedRowCells(curRow + 2, 6, 10, 11, null),
    ], 24));

    const drawingsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${anchors.join('')}</xdr:wsDr>`;
    const drawingRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${dRels.join('')}</Relationships>`;

    return assembleXlsx({
      sheetName: (meta.reportNo || 'KK-Rapor').slice(0, 30),
      colWidths, rowsXml, merges, breaks, orientation: 'portrait', fitToWidth: 1,
      drawingsXml, drawingRelsXml, mediaFiles, sharedStrings: ss,
    });
  }

  // =========================================================================
  // EXPORTER 4: M/Y DAYS KALİTE KONTROL REMARK TAKİP LİSTESİ (LANDSCAPE)
  // =========================================================================
  async function buildRemarkListXlsx({ remarks, dateTR, photoMap }) {
    const ss = [];
    const S = (t) => { ss.push(String(t ?? '')); return ss.length - 1; };
    // Exact 11 columns A..K matching Kalite Kontrol Remark Takip Listesi 27.05.2025.xlsx
    const colWidths = [8, 11, 12, 16, 52, 16, 16, 18, 24, 13, 34];
    const colCum = makeColCum(colWidths);
    const rowsXml = [];
    const merges = ['A1:C4', 'D1:J4'];

    for (let r = 1; r <= 4; r++) {
      const kTxt = r === 1 ? 'Form No :' : r === 2 ? 'Yayın Tarihi : ' + (dateTR || '') : r === 3 ? 'Revizyon No :' : 'Revizyon Tarihi :';
      rowsXml.push(buildRow(r, [
        ...mergedRowCells(r, 0, 2, 16, null),
        ...mergedRowCells(r, 3, 9, 1, r === 1 ? S('M/Y DAYS KALİTE KONTROL REMARK TAKİP LİSTESİ') : null),
        cellS(r, 10, 2, S(kTxt)),
      ], 20));
    }
    rowsXml.push(buildRow(5, [], 8));

    const headers = [
      'Sıra No', 'Rapor No', 'Remark No', 'İlgili Departman', 'Açıklama',
      'Remark Yazılma Tarihi', 'Remark Kapama Tarihi', 'Lokasyon',
      'Varsa İlgili Fotoğraf', 'Durum', 'Not'
    ];
    rowsXml.push(buildRow(6, headers.map((h, i) => cellS(6, i, 5, S(h))), 32));

    const logo = getLogoAsset();
    const mediaFiles = [{ name: 'image1.png', bytes: logo.bytes }];
    const dRels = ['<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/>'];
    const anchors = [picAnchorXml(2, 'Logo', 'rId1', fitBoxInCells(logo.w, logo.h, colCum, 0, 2, 0, 4, 20, 0.88))];

    let nextId = 10;
    let imgCounter = 2;

    for (let i = 0; i < remarks.length; i++) {
      const rem = remarks[i];
      const r = 7 + i;
      const isClose = String(rem.durum || '').toLowerCase().includes('close') || String(rem.durum || '').toLowerCase().includes('kapal');
      const photoAsset = photoMap && photoMap[rem.id];
      const textLines = Math.max(2, Math.ceil((rem.aciklama || '').length / 48));
      const rowHt = photoAsset ? Math.max(105, textLines * 16 + 12) : Math.max(36, textLines * 15 + 10);

      rowsXml.push(buildRow(r, [
        cellN(r, 0, 6, rem.siraNo || (i + 1)),
        cellS(r, 1, 6, S(rem.raporNo || '')),
        cellS(r, 2, 6, S(rem.remarkNo || '')),
        cellS(r, 3, 6, S(rem.departman || 'Üretim')),
        cellS(r, 4, 7, S(rem.aciklama || '')),
        cellS(r, 5, 6, S(rem.yazilmaTarihi || '')),
        cellS(r, 6, 6, S(rem.kapamaTarihi || '')),
        cellS(r, 7, 6, S(rem.lokasyon || '')),
        cellS(r, 8, 6, photoAsset ? null : S('-')),
        cellS(r, 9, isClose ? 13 : 12, S(isClose ? 'Close' : 'Open')),
        cellS(r, 10, 7, S(rem.notText || '')),
      ], rowHt));

      if (photoAsset && photoAsset.bytes) {
        mediaFiles.push({ name: `image${imgCounter}.jpeg`, bytes: photoAsset.bytes });
        dRels.push(`<Relationship Id="rId${imgCounter}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${imgCounter}.jpeg"/>`);
        // Anchor photo directly inside cell I{r} (col 8, row r-1)
        const cellW = colCum[9] - colCum[8];
        const cellH = Math.round(rowHt * 12700);
        const sc = Math.min((cellW * 0.90) / (photoAsset.w || 800), (cellH * 0.90) / (photoAsset.h || 600));
        const dw = (photoAsset.w || 800) * sc;
        const dh = (photoAsset.h || 600) * sc;
        const cxOff = Math.round((cellW - dw) / 2);
        const cyOff = Math.round((cellH - dh) / 2);
        anchors.push(picAnchorXml(nextId++, `RemImg_${i + 1}`, `rId${imgCounter}`, [
          8, cxOff, r - 1, cyOff,
          8, Math.round(cxOff + dw), r - 1, Math.round(cyOff + dh)
        ]));
        imgCounter++;
      }
    }

    const drawingsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${anchors.join('')}</xdr:wsDr>`;
    const drawingRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${dRels.join('')}</Relationships>`;

    return assembleXlsx({
      sheetName: 'QC Remark Takip Listesi',
      colWidths, rowsXml, merges, breaks: [], orientation: 'landscape', fitToWidth: 1,
      drawingsXml, drawingRelsXml, mediaFiles, sharedStrings: ss,
    });
  }


  // =========================================================================
  // EXPORTER 5: GENERIC FILTERED TABLE EXPORT (.XLSX)
  // =========================================================================
  async function buildGenericTableXlsx({ title, sheetName, headers, rows }) {
    const ss = [];
    const S = (t) => { ss.push(String(t ?? '')); return ss.length - 1; };
    const colCount = Math.max(1, headers.length);
    const colWidths = headers.map((h, ci) => {
      let maxL = Math.max(10, String(h || '').length + 4);
      for (let i = 0; i < Math.min(rows.length, 40); i++) {
        const l = String((rows[i] && rows[i][ci]) || '').length;
        if (l > maxL) maxL = Math.min(54, l + 4);
      }
      return maxL;
    });
    const rowsXml = [];
    const merges = [];
    if (colCount > 1) merges.push(`A1:${colIdxToLetters(colCount - 1)}1`);
    rowsXml.push(buildRow(1, mergedRowCells(1, 0, colCount - 1, 1, S(title || sheetName || 'Rapor')), 28));
    rowsXml.push(buildRow(2, headers.map((h, i) => cellS(2, i, 5, S(h || ('Sütun ' + (i + 1))))), 26));
    for (let i = 0; i < rows.length; i++) {
      const r = 3 + i;
      const row = rows[i] || [];
      let maxLines = 1;
      const cells = headers.map((_, ci) => {
        const val = String(row[ci] ?? '');
        const lines = Math.ceil(val.length / Math.max(12, colWidths[ci] - 2));
        if (lines > maxLines) maxLines = Math.min(6, lines);
        const low = val.trim().toLowerCase();
        let st = 7;
        if (/^(open|açık|acik|not ready)$/.test(low)) st = 12;
        else if (/^(close|closed|kapatıldı|kapalı|kapali|\+)$/.test(low)) st = 13;
        return cellS(r, ci, st, val ? S(val) : null);
      });
      rowsXml.push(buildRow(r, cells, Math.max(22, maxLines * 15 + 8)));
    }
    return assembleXlsx({
      sheetName: String(sheetName || 'Filtreli Liste').slice(0, 30),
      colWidths, rowsXml, merges, breaks: [], orientation: 'landscape', fitToWidth: 1,
      drawingsXml: null, drawingRelsXml: null, mediaFiles: [], sharedStrings: ss,
    });
  }

  return {
    base64ToUint8,
    uint8ToBase64,
    parseXlsxBuffer,
    buildKapatmaXlsx,
    buildBoruXlsx,
    buildKKRemarkXlsx,
    buildRemarkListXlsx,
    buildGenericTableXlsx,
  };
})();
