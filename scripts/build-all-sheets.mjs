import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const SHEETS_DIR = path.resolve(PUBLIC_DIR, 'sheets');
const TS_OUT_PATH = path.resolve(__dirname, '../src/lib/scoreSheetsDownload.ts');

const MAX_PLAYERS = 8;
const MAX_ROUNDS = 50;
const DATA_START_ROW = 5;
const DATA_END_ROW = DATA_START_ROW + MAX_ROUNDS * MAX_PLAYERS - 1; // 404

const FONT_NAME = 'Noto Sans JP';
const CHECKBOX_NUMFMT_SENTINEL = ';;"CB"';

const BORDER_THIN = {
  top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  right: { style: 'thin', color: { argb: 'FFD1D5DB' } },
};

const BORDER_ROUND_TOP = {
  top: { style: 'medium', color: { argb: 'FF64748B' } },
  left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  right: { style: 'thin', color: { argb: 'FFD1D5DB' } },
};

const BORDER_MED_BOTTOM = {
  top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  bottom: { style: 'medium', color: { argb: 'FF374151' } },
  right: { style: 'thin', color: { argb: 'FFD1D5DB' } },
};

const FILL_HEADER = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
const FILL_SCOREBOARD = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
const FILL_SCOREBOARD_VAL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
const FILL_SECTION_ABS = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
const FILL_SECTION_REL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
const FILL_SECTION_L3 = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3E8FF' } };
const FILL_SECTION_CORE = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E7EB' } };
const FILL_YELLOW = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF08A' } };
const FILL_YELLOW_HEADER = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE047' } };
const FILL_TOTAL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
const FILL_ALT_ROUND = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };

const FONT_TITLE = { name: FONT_NAME, size: 12, bold: true, color: { argb: 'FF111827' } };
const FONT_HEADER = { name: FONT_NAME, size: 9, bold: true, color: { argb: 'FF111827' } };
const FONT_SUBHEADER = { name: FONT_NAME, size: 8, bold: true, color: { argb: 'FF374151' } };
const FONT_BODY = { name: FONT_NAME, size: 9, bold: false, color: { argb: 'FF111827' } };
const FONT_BOLD = { name: FONT_NAME, size: 9, bold: true, color: { argb: 'FF111827' } };
const FONT_MUTED = { name: FONT_NAME, size: 8, italic: true, color: { argb: 'FF4B5563' } };
const FONT_SB_NAME = { name: FONT_NAME, size: 9, bold: true, color: { argb: 'FFE2E8F0' } };
const FONT_SB_VAL = { name: FONT_NAME, size: 10, bold: true, color: { argb: 'FF34D399' } };

function applyStyle(cell, { font, fill, border, alignment, numFmt } = {}) {
  if (font) cell.font = font;
  if (fill) cell.fill = fill;
  if (border) cell.border = border;
  if (alignment) cell.alignment = alignment;
  if (numFmt) cell.numFmt = numFmt;
}

function sheetPrefix(name) {
  return /[^A-Za-z0-9_]/.test(name) ? `'${name}'!` : `${name}!`;
}

// ===========================================================================
// FORMULA HELPERS (Excel 2010–365 + Google Sheets compatible)
// ===========================================================================
function isBjExpr(ref) {
  return `UPPER(TRIM(${ref}&""))="BJ"`;
}

function isBustExpr(ref, variant = 'standard') {
  if (variant === 't31') {
    return `OR(UPPER(TRIM(${ref}&""))="BUST",UPPER(TRIM(${ref}&""))="B",AND(ISNUMBER(${ref}),${ref}>=32))`;
  }
  return `OR(UPPER(TRIM(${ref}&""))="BUST",UPPER(TRIM(${ref}&""))="B",AND(ISNUMBER(${ref}),${ref}>=22))`;
}

function handRankExpr(ref, variant = 'standard') {
  if (variant === 't31') {
    return `IF(${isBjExpr(ref)},32,IF(AND(ISNUMBER(${ref}),${ref}>=2,${ref}<=31),${ref},""))`;
  }
  return `IF(${isBjExpr(ref)},22,IF(AND(ISNUMBER(${ref}),${ref}>=2,${ref}<=21),${ref},""))`;
}

function otherRowsMinExpr(col, r, rStart, rEnd) {
  if (r === rStart) return `MIN($${col}$${r + 1}:$${col}$${rEnd})`;
  if (r === rEnd) return `MIN($${col}$${rStart}:$${col}$${r - 1})`;
  return `MIN($${col}$${rStart}:$${col}$${r - 1},$${col}$${r + 1}:$${col}$${rEnd})`;
}

function otherRowsCountExpr(col, r, rStart, rEnd) {
  if (r === rStart) return `COUNT($${col}$${r + 1}:$${col}$${rEnd})`;
  if (r === rEnd) return `COUNT($${col}$${rStart}:$${col}$${r - 1})`;
  return `COUNT($${col}$${rStart}:$${col}$${r - 1},$${col}$${r + 1}:$${col}$${rEnd})`;
}

function compareQuadExactExpr(handRef, rankRef, dHands, dRanks, variant = 'standard') {
  const isPresent = (dh) => `AND(${dh}<>"",${dh}<>0)`;
  const winTerm = (dh, dr) =>
    `IF(${isPresent(dh)},IF(AND(ISNUMBER(${dr}),${dr}>0),IF(${rankRef}>${dr},1,0),1),0)`;
  const lossTerm = (dh, dr) =>
    `IF(${isPresent(dh)},IF(AND(ISNUMBER(${dr}),${dr}>0),IF(${rankRef}<${dr},1,0),0),0)`;
  const wTerms = dHands.map((dh, i) => winTerm(dh, dRanks[i])).join('+');
  const lTerms = dHands.map((dh, i) => lossTerm(dh, dRanks[i])).join('+');
  const dActiveCount = dHands.map((dh) => `IF(${isPresent(dh)},1,0)`).join('+');
  return `IF(${isBustExpr(handRef, variant)},"LOSS",IF((${dActiveCount})=0,"WIN",IF(AND((${wTerms})>=1,(${lTerms})=0),"WIN",IF(AND((${lTerms})>=1,(${wTerms})=0),"LOSS","PUSH"))))`;
}

async function injectNativeCheckboxes(xlsxBuffer) {
  const zip = await JSZip.loadAsync(xlsxBuffer);
  const stylesXml = await zip.file('xl/styles.xml')?.async('string');
  if (!stylesXml) return xlsxBuffer;

  const sentinelFmtIds = new Set();
  let updatedStyles = stylesXml.replace(
    /<numFmt\s+numFmtId="(\d+)"\s+formatCode=";;(?:&quot;|")CB(?:&quot;|")"\s*\/>/g,
    (_, id) => {
      sentinelFmtIds.add(id);
      return '';
    }
  );

  if (sentinelFmtIds.size === 0) {
    return xlsxBuffer;
  }

  updatedStyles = updatedStyles.replace(/<numFmts\b[^>]*>([\s\S]*?)<\/numFmts>/, (_, inner) => {
    const remaining = (inner.match(/<numFmt\b/g) || []).length;
    if (remaining === 0) return '';
    return `<numFmts count="${remaining}">${inner}</numFmts>`;
  });

  const cbExt =
    '<extLst><ext uri="{C7286773-470A-42A8-94C5-96B5CB345126}" xmlns:xfpb="http://schemas.microsoft.com/office/spreadsheetml/2022/featurepropertybag"><xfpb:xfComplement i="0"/></ext></extLst>';

  let matchIndex = 0;
  updatedStyles = updatedStyles.replace(/<xf\b([\s\S]*?)<\/xf>/g, (fullMatch, body) => {
    matchIndex++;
    if (matchIndex <= 1) return fullMatch;
    const numFmtMatch = body.match(/numFmtId="(\d+)"/);
    if (!numFmtMatch || !sentinelFmtIds.has(numFmtMatch[1])) return fullMatch;
    let newBody = body.replace(/numFmtId="\d+"/, 'numFmtId="0"');
    if (!/applyNumberFormat=/.test(newBody)) {
      newBody = newBody.replace(/^(\s*<xf\b)/, '$1 applyNumberFormat="0"');
    }
    if (newBody.includes('<extLst>')) {
      newBody = newBody.replace(/<\/extLst>/, `${cbExt.replace(/^<extLst>/, '').replace(/<\/extLst>$/, '')}</extLst>`);
    } else {
      newBody = newBody.replace(/(\/?>)$/, `${cbExt}</xf>`).replace(/<xf\b([^>]*)\/>$/, `<xf$1>${cbExt}</xf>`);
    }
    return fullMatch.startsWith('<xf') && fullMatch.endsWith('/>')
      ? `<xf ${newBody.replace(/^<xf\s*/, '')}`
      : `<xf${newBody}</xf>`;
  });

  zip.file('xl/styles.xml', updatedStyles);

  const sheetFiles = Object.keys(zip.files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f));
  for (const sheetPath of sheetFiles) {
    let sheetXml = await zip.file(sheetPath).async('string');
    if (sheetXml.includes('t="b"')) {
      sheetXml = sheetXml.replace(/<c\b([^>]*\bt="b"[^>]*)>([\s\S]*?)<\/c>/g, (full, attrs, inside) => {
        if (attrs.includes('fba="1"')) return full;
        return `<c ${attrs} fba="1">${inside}</c>`;
      });
      zip.file(sheetPath, sheetXml);
    }
  }

  return zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

function addScoreboardStrip(lr, lastVisibleColLetter, includeFp = true, checkboxColsHint = 'E5:E404', ovName = 'Overview') {
  const ovPfx = sheetPrefix(ovName);
  lr.mergeCells('A1:C2');
  lr.getCell('A1').value = 'LIVE SCOREBOARD\n(All Players)';
  applyStyle(lr.getCell('A1'), {
    font: FONT_SB_NAME,
    fill: FILL_SCOREBOARD,
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
  });

  for (let p = 1; p <= MAX_PLAYERS; p++) {
    const col = 3 + p; // D..K
    const ovRow = 2 + p;
    const cName = lr.getCell(1, col);
    const cScore = lr.getCell(2, col);
    cName.value = { formula: `${ovPfx}F${ovRow}` };
    if (includeFp) {
      cScore.value = {
        formula: `IF(${ovPfx}I${ovRow}="-","-",${ovPfx}I${ovRow}&IF(${ovPfx}H${ovRow}>0," ("&${ovPfx}H${ovRow}&" FP)",""))`,
      };
    } else {
      cScore.value = { formula: `IF(${ovPfx}H${ovRow}="-","-",${ovPfx}H${ovRow})` };
    }
    applyStyle(cName, {
      font: FONT_SB_NAME,
      fill: FILL_SCOREBOARD,
      border: BORDER_THIN,
      alignment: { horizontal: 'center', vertical: 'middle' },
    });
    applyStyle(cScore, {
      font: FONT_SB_VAL,
      fill: FILL_SCOREBOARD_VAL,
      border: BORDER_THIN,
      alignment: { horizontal: 'center', vertical: 'middle' },
    });
  }

  const endCol = lastVisibleColLetter.length === 1 && lastVisibleColLetter < 'L' ? 'O' : lastVisibleColLetter;
  lr.mergeCells(`L1:${endCol}2`);
  lr.getCell('L1').value =
    `Enter each hand — all scores & forfeits calculate automatically! Excel 365 renders checkboxes natively; in Google Sheets, select (${checkboxColsHint}) and click Insert → Checkbox once (DO NOT select Rows 1–4, only Row 5 and below!).`;
  applyStyle(lr.getCell('L1'), {
    font: FONT_SB_NAME,
    fill: FILL_SCOREBOARD,
    border: BORDER_THIN,
    alignment: { horizontal: 'left', vertical: 'middle', wrapText: true },
  });

  lr.getRow(1).height = 20;
  lr.getRow(2).height = 22;
}

function addDealerCheckboxCF(lr) {
  lr.addConditionalFormatting({
    ref: `E${DATA_START_ROW}:E${DATA_END_ROW}`,
    rules: [
      {
        type: 'expression',
        formulae: [`$E${DATA_START_ROW}=TRUE`],
        style: {
          fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFFEF3C7' } },
          font: { color: { argb: 'FF92400E' }, bold: true },
        },
      },
      {
        type: 'expression',
        formulae: [`$E${DATA_START_ROW}=FALSE`],
        style: { font: { color: { argb: 'FFCBD5E1' } } },
      },
    ],
  });
}

function addInputCheckboxCF(lr, specs) {
  specs.forEach(([colLetter, bg, fg]) => {
    lr.addConditionalFormatting({
      ref: `${colLetter}${DATA_START_ROW}:${colLetter}${DATA_END_ROW}`,
      rules: [
        {
          type: 'expression',
          formulae: [`$${colLetter}${DATA_START_ROW}=TRUE`],
          style: {
            fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: bg } },
            font: { color: { argb: fg }, bold: true },
          },
        },
        {
          type: 'expression',
          formulae: [`$${colLetter}${DATA_START_ROW}=FALSE`],
          style: { font: { color: { argb: 'FFE2E8F0' } } },
        },
      ],
    });
  });
}

// ===========================================================================
// LEVEL 0 SHEETS (Single Hand, Dealer S17 / S27)
// ===========================================================================
function addLevel0Sheets(wb, ovName = 'Overview', lrName = 'Live Rounds', variant = 'standard') {
  const isT31 = variant === 't31';
  const ovPfx = sheetPrefix(ovName);
  const lrPfx = sheetPrefix(lrName);
  const gameTitle = isT31 ? 'Torture 31' : 'Torture Blackjack';
  const maxHandLabel = isT31 ? '2–31, BJ, or Bust' : '2–21, BJ, or Bust';
  const bjRank = isT31 ? 32 : 22;

  const ov = wb.addWorksheet(ovName, { views: [{ state: 'frozen', ySplit: 2 }] });
  ov.mergeCells('B1:L1');
  ov.getCell('B1').value = `${gameTitle} — Level 0 Score Sheet (Auto-Scored Hand Entry)`;
  applyStyle(ov.getCell('B1'), { font: FONT_TITLE, alignment: { horizontal: 'left', vertical: 'middle' } });
  ov.getRow(1).height = 26;

  ['', 'Start', 'Current'].forEach((txt, idx) => {
    const c = ov.getCell(2, 2 + idx);
    c.value = txt;
    applyStyle(c, { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle' } });
  });

  [['Players', 5, 5]].forEach(([label, startVal, currVal], idx) => {
    const r = 3 + idx;
    ov.getCell(r, 2).value = label;
    ov.getCell(r, 3).value = startVal;
    ov.getCell(r, 4).value = currVal;
    applyStyle(ov.getCell(r, 2), { font: FONT_BOLD, fill: FILL_TOTAL, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 3), { font: FONT_BODY, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 4), { font: FONT_BOLD, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
  });

  const ovHeaders = ['Player', 'Rank', 'Score', 'Blackjack', 'Push', 'Loss', 'Bust'];
  ovHeaders.forEach((title, idx) => {
    const c = ov.getCell(2, 6 + idx);
    c.value = title;
    applyStyle(c, { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle' } });
  });
  ov.getRow(2).height = 28;

  const seatRange = `${lrPfx}$B$${DATA_START_ROW}:$B$${DATA_END_ROW}`;
  const scoreRange = `${lrPfx}$D$${DATA_START_ROW}:$D$${DATA_END_ROW}`;
  const outRange = `${lrPfx}$G$${DATA_START_ROW}:$G$${DATA_END_ROW}`;
  const countOut = (label) => `COUNTIFS(${outRange},"${label}",${seatRange},ROW()-2)`;

  for (let p = 1; p <= MAX_PLAYERS; p++) {
    const r = 2 + p;
    const seatIdx = `ROW()-2`;
    const playedCount = `COUNTIFS(${seatRange},${seatIdx},${scoreRange},">-999999")`;
    const latestIdx = `(${playedCount}-1)*${MAX_PLAYERS}+(${seatIdx})`;
    const rowData = [
      `P${p}`,
      { formula: `IF(H${r}="-","-",1+COUNTIFS($H$3:$H$10,"<"&H${r}))` },
      { formula: `IF(${seatIdx}>$D$3,"-",IF(${playedCount}=0,0,INDEX(${scoreRange},${latestIdx})))` },
      { formula: countOut('Blackjack (=-1)') },
      { formula: countOut('Push (=0)') },
      { formula: countOut('Loss (+1)') },
      { formula: countOut('Bust (+1)') },
    ];
    rowData.forEach((val, idx) => {
      const c = ov.getCell(r, 6 + idx);
      c.value = val;
      applyStyle(c, { font: idx === 0 || idx === 2 ? FONT_BOLD : FONT_BODY, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
    });
    ov.getRow(r).height = 21;
  }

  ov.mergeCells('B12:L12');
  ov.getCell('B12').value = `Level 0 Rules Summary (${isT31 ? 'S27 Dealer · Target 31' : 'S17 Dealer · Target 21'}) & Instructions`;
  applyStyle(ov.getCell('B12'), { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });

  const notes = [
    ['Hand Entry', `Enter each player\'s hand in Col F (${maxHandLabel}). Lower score wins. Dealer button rotates clockwise each round (Col E).`],
    ['Level 0 Scoring', isT31 ? 'Target 31: Blackjack (A-10-10) scores =-1 (ties dealer BJ at =0). Lowest surviving hand or Bust scores +1. Tying or beating dealer scores =0.' : 'Target 21: Natural Blackjack scores =-1 (ties dealer BJ at =0). Lowest surviving hand or Bust scores +1. Tying or beating dealer scores =0.'],
    ['Google Sheets Checkboxes', 'Dealer? (Col E) is auto-calculated. In Google Sheets, select E5:E404 (DO NOT select Rows 1–4, only Row 5 and below!) and click Insert → Checkbox once after importing to hide FALSE text.'],
  ];

  notes.forEach(([title, desc], idx) => {
    const r = 13 + idx;
    ov.mergeCells(r, 2, r, 4);
    ov.mergeCells(r, 5, r, 12);
    ov.getCell(r, 2).value = title;
    ov.getCell(r, 5).value = desc;
    applyStyle(ov.getCell(r, 2), { font: FONT_BOLD, fill: FILL_TOTAL, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 5), { font: FONT_MUTED, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle', wrapText: true } });
    ov.getRow(r).height = 24;
  });

  const ovColWidths = { 1: 3, 2: 18, 3: 14, 4: 14, 5: 3, 6: 12, 7: 8, 8: 10, 9: 13, 10: 10, 11: 10, 12: 10 };
  Object.entries(ovColWidths).forEach(([col, w]) => { ov.getColumn(Number(col)).width = w; });

  const lr = wb.addWorksheet(lrName, { views: [{ state: 'frozen', xSplit: 5, ySplit: 4 }] });
  addScoreboardStrip(lr, 'I', false, 'E5:E404', ovName);

  lr.mergeCells('A3:E3');
  lr.getCell('A3').value = 'ROUND & PLAYER STATUS';
  applyStyle(lr.getCell('A3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_CORE, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.mergeCells('F3:I3');
  lr.getCell('F3').value = `HAND ENTRY & AUTO SCORING (${maxHandLabel})`;
  applyStyle(lr.getCell('F3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_ABS, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
  lr.getRow(3).height = 20;

  const colDefs = [
    { header: 'Round', width: 9, group: 'core' },
    { header: 'Seat', width: 8, group: 'core' },
    { header: 'Player', width: 13, group: 'core' },
    { header: 'End Score', width: 12, group: 'core' },
    { header: 'Dealer?', width: 10, group: 'core', checkbox: true },
    { header: `Hand\n(${maxHandLabel})`, width: 15, group: 'abs' },
    { header: 'Outcome\n(Auto)', width: 16, group: 'core' },
    { header: 'Abs (=)', width: 11, group: 'yellow' },
    { header: 'Rel (+/-)', width: 11, group: 'yellow' },
    { header: '_Rank', width: 8, group: 'hidden', hidden: true },
  ];

  colDefs.forEach((def, idx) => {
    const col = idx + 1;
    const cDef = lr.getColumn(col);
    cDef.width = def.width;
    if (def.hidden) cDef.hidden = true;
    const c = lr.getCell(4, col);
    c.value = def.header;
    const fill = def.group === 'yellow' ? FILL_YELLOW_HEADER : def.group === 'abs' ? FILL_SECTION_ABS : FILL_SECTION_CORE;
    applyStyle(c, { font: FONT_HEADER, fill, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle', wrapText: true } });
  });
  lr.getRow(4).height = 28;

  for (let roundNum = 1; roundNum <= MAX_ROUNDS; roundNum++) {
    const isAlt = roundNum % 2 === 0;
    const rStart = DATA_START_ROW + (roundNum - 1) * MAX_PLAYERS;
    const rEnd = rStart + MAX_PLAYERS - 1;
    const maxRank = `MAX($J$${rStart}:$J$${rEnd})`;
    const minRank = `MIN($J$${rStart}:$J$${rEnd})`;
    const liveCount = `COUNT($J$${rStart}:$J$${rEnd})`;
    const dealerIsBJ = `COUNTIFS($E$${rStart}:$E$${rEnd},TRUE,$J$${rStart}:$J$${rEnd},${bjRank})>0`;
    const anyNonDealerBJ = `COUNTIFS($E$${rStart}:$E$${rEnd},FALSE,$J$${rStart}:$J$${rEnd},${bjRank})>0`;

    for (let seat = 1; seat <= MAX_PLAYERS; seat++) {
      const r = rStart + (seat - 1);
      const prevRow = r - MAX_PLAYERS;
      const prevScore = roundNum === 1 ? '0' : `IF(ISNUMBER(D${prevRow}),D${prevRow},0)`;
      const inactive = `B${r}>${ovPfx}$D$3`;
      const hasHand = `AND(NOT(${inactive}),TRIM(F${r}&"")<>"")`;

      const rankFormula = `IF(NOT(${hasHand}),"",${handRankExpr(`F${r}`, variant)})`;
      const outcomeFormula = `IF(NOT(${hasHand}),"",IF(J${r}=${bjRank},IF(IF(E${r}=TRUE,${anyNonDealerBJ},${dealerIsBJ}),"Push (=0)","Blackjack (=-1)"),IF(${isBustExpr(`F${r}`, variant)},"Bust (+1)",IF(AND(${liveCount}>0,J${r}=${minRank},J${r}<${maxRank}),"Loss (+1)","Push (=0)"))))`;
      const absFormula = `IF(G${r}="","",IF(G${r}="Blackjack (=-1)",-1,IF(G${r}="Push (=0)",0,"")))`;
      const relFormula = `IF(G${r}="","",IF(OR(G${r}="Loss (+1)",G${r}="Bust (+1)"),1,0))`;
      const scoreFormula = `IF(G${r}="","",IF(ISNUMBER(H${r}),H${r},${prevScore})+IF(ISNUMBER(I${r}),I${r},0))`;
      const dealerFormula = `IF(${inactive},FALSE,MOD(A${r}-B${r},${ovPfx}$D$3)=0)`;
      const playerFormula = `IF(${inactive},"—",INDEX(${ovPfx}$F$3:$F$10,B${r}))`;

      const vals = [
        roundNum,
        seat,
        { formula: playerFormula },
        { formula: scoreFormula },
        { formula: dealerFormula },
        null,
        { formula: outcomeFormula },
        { formula: absFormula },
        { formula: relFormula },
        { formula: rankFormula },
      ];
      vals.forEach((v, idx) => {
        const col = idx + 1;
        const c = lr.getCell(r, col);
        if (v !== null) c.value = v;
        const isY = colDefs[idx].group === 'yellow';
        const isCb = Boolean(colDefs[idx].checkbox);
        applyStyle(c, {
          font: col === 3 || col === 4 || isY ? FONT_BOLD : FONT_BODY,
          fill: isY ? FILL_YELLOW : isAlt ? FILL_ALT_ROUND : undefined,
          border: seat === 1 ? BORDER_ROUND_TOP : BORDER_THIN,
          alignment: { horizontal: 'center', vertical: 'middle' },
          numFmt: isCb ? CHECKBOX_NUMFMT_SENTINEL : undefined,
        });
      });
      lr.getRow(r).height = 19;
    }
  }

  addDealerCheckboxCF(lr);
}

// ===========================================================================
// LEVEL 1 SHEETS (Multi-player, Fold, Splits, LFS Forfeits)
// ===========================================================================
function addLevel1Sheets(wb, ovName = 'Overview', lrName = 'Live Rounds', variant = 'standard') {
  const isT31 = variant === 't31';
  const ovPfx = sheetPrefix(ovName);
  const lrPfx = sheetPrefix(lrName);
  const gameTitle = isT31 ? 'Torture 31' : 'Torture Blackjack';
  const maxHandLabel = isT31 ? '2–31, BJ, or Bust' : '2–21, BJ, or Bust';
  const bjRank = isT31 ? 32 : 22;

  const ov = wb.addWorksheet(ovName, { views: [{ state: 'frozen', ySplit: 2 }] });
  ov.mergeCells('B1:P1');
  ov.getCell('B1').value = `${gameTitle} — Level 1 Score Sheet (Auto-Scored Hand Entry)`;
  applyStyle(ov.getCell('B1'), { font: FONT_TITLE, alignment: { horizontal: 'left', vertical: 'middle' } });
  ov.getRow(1).height = 26;

  ['', 'Start', 'Current'].forEach((txt, idx) => {
    const c = ov.getCell(2, 2 + idx);
    c.value = txt;
    applyStyle(c, { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle' } });
  });

  const configRows = [
    ['Forfeit 1 (LFS)', 3, { formula: 'C3' }],
    ['Forfeit 2', 5, { formula: 'IF(ISNUMBER(C4),C4,"")' }],
    ['Forfeit 3', 7, { formula: 'IF(ISNUMBER(C5),C5,"")' }],
    ['Forfeit 4 (opt.)', null, { formula: 'IF(ISNUMBER(C6),C6,"")' }],
    ['Players', 5, 5],
  ];
  configRows.forEach(([label, s, curr], idx) => {
    const r = 3 + idx;
    ov.getCell(r, 2).value = label;
    if (s !== null) ov.getCell(r, 3).value = s;
    ov.getCell(r, 4).value = curr;
    applyStyle(ov.getCell(r, 2), { font: FONT_BOLD, fill: FILL_TOTAL, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 3), { font: FONT_BODY, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 4), { font: FONT_BOLD, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
  });

  const ovHeaders = ['Player', 'Rank', 'FP', 'Score', 'Final', 'Blackjack', 'Win', 'Push', 'Loss', 'Bust', 'Fold'];
  ovHeaders.forEach((title, idx) => {
    const c = ov.getCell(2, 6 + idx);
    c.value = title;
    applyStyle(c, { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle' } });
  });
  ov.getRow(2).height = 28;

  const seatRange = `${lrPfx}$B$${DATA_START_ROW}:$B$${DATA_END_ROW}`;
  const scoreRange = `${lrPfx}$D$${DATA_START_ROW}:$D$${DATA_END_ROW}`;
  const fpRange = `${lrPfx}$H$${DATA_START_ROW}:$H$${DATA_END_ROW}`;
  const out1Range = `${lrPfx}$S$${DATA_START_ROW}:$S$${DATA_END_ROW}`;
  const out2Range = `${lrPfx}$T$${DATA_START_ROW}:$T$${DATA_END_ROW}`;
  const countHands = (label) =>
    `COUNTIFS(${out1Range},"${label}",${seatRange},ROW()-2)+COUNTIFS(${out2Range},"${label}",${seatRange},ROW()-2)`;
  const countChecked = (col) => `COUNTIFS(${lrPfx}$${col}$${DATA_START_ROW}:$${col}$${DATA_END_ROW},TRUE,${seatRange},ROW()-2)`;

  for (let p = 1; p <= MAX_PLAYERS; p++) {
    const r = 2 + p;
    const seatIdx = `ROW()-2`;
    const playedCount = `COUNTIFS(${seatRange},${seatIdx},${scoreRange},">-999999")`;
    const latestIdx = `(${playedCount}-1)*${MAX_PLAYERS}+(${seatIdx})`;
    const rowData = [
      `P${p}`,
      { formula: `IF(J${r}="-","-",1+COUNTIFS($J$3:$J$10,"<"&J${r})+COUNTIFS($J$3:$J$10,J${r},$H$3:$H$10,"<"&H${r}))` },
      { formula: `IF(${seatIdx}>$D$7,"-",SUMIFS(${fpRange},${seatRange},${seatIdx}))` },
      { formula: `IF(${seatIdx}>$D$7,"-",IF(${playedCount}=0,0,INDEX(${scoreRange},${latestIdx})))` },
      { formula: `IF(${seatIdx}>$D$7,"-",H${r}+I${r})` },
      { formula: countHands('BJ') },
      { formula: countHands('WIN') },
      { formula: countHands('PUSH') },
      { formula: countHands('LOSS') },
      { formula: countHands('BUST') },
      { formula: countChecked('I') },
    ];
    rowData.forEach((val, idx) => {
      const c = ov.getCell(r, 6 + idx);
      c.value = val;
      applyStyle(c, { font: idx === 0 || idx === 2 || idx === 4 ? FONT_BOLD : FONT_BODY, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
    });
    ov.getRow(r).height = 21;
  }

  ov.mergeCells('B12:P12');
  ov.getCell('B12').value = `Level 1 Rules Summary (${isT31 ? 'Target 31 · 3-Card Deal' : 'Target 21'}) & Instructions`;
  applyStyle(ov.getCell('B12'), { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });

  const notes = [
    ['Hand Entry & Splits', `Enter hand totals in Hand 1 (Col K) and Hand 2 (Col L) if split (${maxHandLabel}). Leave Mode blank or type SINGLE/SPLIT.`],
    ['Level 1 Scoring', isT31 ? 'Target 31: Blackjack (=-2, A-10-10), Win (=-1), Push (=0), Loss/Bust (+1), Split Sweep (=-3). Fold (0) carries Junk-Blind.' : 'Target 21: Blackjack (=-2), Win (=-1), Push (=0), Loss/Bust (+1), Split Sweep (=-3). Fold (0) carries Junk-Blind.'],
    ['Forfeits & Checkboxes', 'Set Forfeit thresholds in C3:C6 (defaults 3, 5, 7, opt. 4th). Ranked by FP + Score (lower FP breaks ties). In Google Sheets, select E5:E404, I5:I404 (DO NOT select Rows 1–4, only Row 5 and below!) and click Insert → Checkbox once.'],
  ];

  notes.forEach(([title, desc], idx) => {
    const r = 13 + idx;
    ov.mergeCells(r, 2, r, 4);
    ov.mergeCells(r, 5, r, 16);
    ov.getCell(r, 2).value = title;
    ov.getCell(r, 5).value = desc;
    applyStyle(ov.getCell(r, 2), { font: FONT_BOLD, fill: FILL_TOTAL, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 5), { font: FONT_MUTED, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle', wrapText: true } });
    ov.getRow(r).height = 26;
  });

  const ovWidths = { 1: 3, 2: 18, 3: 14, 4: 14, 5: 3, 6: 12, 7: 8, 8: 8, 9: 10, 10: 10, 11: 10, 12: 8, 13: 8, 14: 8, 15: 8, 16: 8 };
  Object.entries(ovWidths).forEach(([col, w]) => { ov.getColumn(Number(col)).width = w; });

  const lr = wb.addWorksheet(lrName, { views: [{ state: 'frozen', xSplit: 4, ySplit: 4 }] });
  addScoreboardStrip(lr, 'P', true, 'E5:E404, I5:I404', ovName);

  lr.mergeCells('A3:I3');
  lr.getCell('A3').value = 'ROUND & PLAYER STATUS (Forfeit Thresholds from Overview)';
  applyStyle(lr.getCell('A3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_CORE, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.mergeCells('J3:L3');
  lr.getCell('J3').value = `HAND ENTRY (Single/Split, ${maxHandLabel})`;
  applyStyle(lr.getCell('J3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_ABS, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.mergeCells('M3:P3');
  lr.getCell('M3').value = 'AUTO-CALCULATED SCORES (Hand 1 + Hand 2)';
  applyStyle(lr.getCell('M3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_REL, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
  lr.getRow(3).height = 20;

  const colDefs = [
    { header: 'Round', width: 8, group: 'core' },
    { header: 'Seat', width: 7, group: 'core' },
    { header: 'Player', width: 12, group: 'core' },
    { header: 'End Score', width: 11, group: 'core' },
    { header: 'Dealer?', width: 9, group: 'core', checkbox: true },
    { header: 'Armed?', width: 9, group: 'core' },
    { header: 'Peak', width: 8, group: 'core' },
    { header: 'FP', width: 7, group: 'yellow' },
    { header: 'Fold (0)', width: 9, group: 'core', checkbox: true, input: true },

    { header: 'Mode', width: 10, group: 'abs' },
    { header: 'Hand 1', width: 11, group: 'abs' },
    { header: 'Hand 2', width: 11, group: 'abs' },

    { header: 'Abs (=)', width: 10, group: 'yellow' },
    { header: 'Rel (+/-)', width: 10, group: 'yellow' },
    { header: 'Score Δ', width: 9, group: 'core' },
    { header: 'Result', width: 22, group: 'core' },

    { header: '_EffMode', width: 8, hidden: true },
    { header: '_R1', width: 6, hidden: true },
    { header: '_R2', width: 6, hidden: true },
    { header: '_Out1', width: 7, hidden: true },
    { header: '_Out2', width: 7, hidden: true },
    { header: '_MinRank', width: 8, hidden: true },
    { header: '_MaxRank', width: 8, hidden: true },
    { header: '_HasBJ', width: 7, hidden: true },
  ];

  colDefs.forEach((def, idx) => {
    const col = idx + 1;
    const cDef = lr.getColumn(col);
    cDef.width = def.width;
    if (def.hidden) cDef.hidden = true;
    const c = lr.getCell(4, col);
    c.value = def.header;
    const fill = def.group === 'yellow' ? FILL_YELLOW_HEADER : def.group === 'abs' ? FILL_SECTION_ABS : FILL_SECTION_CORE;
    applyStyle(c, { font: FONT_HEADER, fill, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle', wrapText: true } });
  });
  lr.getRow(4).height = 28;

  for (let roundNum = 1; roundNum <= MAX_ROUNDS; roundNum++) {
    const isAlt = roundNum % 2 === 0;
    const rStart = DATA_START_ROW + (roundNum - 1) * MAX_PLAYERS;
    const rEnd = rStart + MAX_PLAYERS - 1;

    const roundMaxRank = `MAX($X$${rStart}:$X$${rEnd})`;
    const roundLiveCount = `COUNT($X$${rStart}:$X$${rEnd})`;
    const roundBJCount = `COUNTIF($Y$${rStart}:$Y$${rEnd},TRUE)`;

    for (let seat = 1; seat <= MAX_PLAYERS; seat++) {
      const r = rStart + (seat - 1);
      const prevRow = r - MAX_PLAYERS;

      const prevScore = roundNum === 1 ? '0' : `IF(ISNUMBER(D${prevRow}),D${prevRow},0)`;
      const prevArmed = roundNum === 1 ? 'FALSE' : `IF(F${prevRow}=TRUE,TRUE,FALSE)`;
      const prevPeak = roundNum === 1 ? '0' : `IF(ISNUMBER(G${prevRow}),G${prevRow},0)`;

      const inactive = `B${r}>${ovPfx}$D$7`;
      const anyHand = `OR(TRIM(K${r}&"")<>"",TRIM(L${r}&"")<>"")`;
      const isFold = `I${r}=TRUE`;

      const effModeFormula = `IF(OR(${inactive},AND(NOT(${isFold}),NOT(${anyHand}))),"",IF(${isFold},"FOLD",IF(UPPER(TRIM(J${r}&""))="SPLIT","SPLIT",IF(TRIM(L${r}&"")<>"","SPLIT","SINGLE"))))`;
      const em = `Q${r}`;

      const r1Formula = `IF(OR(${em}="",${em}="FOLD",TRIM(K${r}&"")=""),"",${handRankExpr(`K${r}`, variant)})`;
      const r2Formula = `IF(OR(${em}<>"SPLIT",TRIM(L${r}&"")=""),"",${handRankExpr(`L${r}`, variant)})`;

      const minRankFormula = `IF(OR(${em}="",${em}="FOLD"),"",IF(${em}="SINGLE",R${r},IF(COUNT(R${r},S${r})>0,MIN(R${r},S${r}),"")))`;
      const maxRankFormula = `IF(OR(${em}="",${em}="FOLD"),"",IF(${em}="SINGLE",R${r},IF(COUNT(R${r},S${r})>0,MAX(R${r},S${r}),"")))`;
      const hasBjFormula = `OR(R${r}=${bjRank},S${r}=${bjRank})`;

      const otherMin = otherRowsMinExpr('V', r, rStart, rEnd);
      const otherCount = otherRowsCountExpr('V', r, rStart, rEnd);

      const outExpr = (handCol, rankCol) =>
        `IF(${isBjExpr(`${handCol}${r}`)},"BJ",IF(${isBustExpr(`${handCol}${r}`, variant)},"BUST",IF(AND(${roundLiveCount}>0,${rankCol}${r}=${roundMaxRank}),"WIN",IF(AND(${otherCount}>0,${roundLiveCount}>0,${rankCol}${r}<=${otherMin},${rankCol}${r}<${roundMaxRank}),"LOSS","PUSH"))))`;

      const out1Formula = `IF(OR(${em}="",${em}="FOLD",TRIM(K${r}&"")=""),"",${outExpr('K', 'R')})`;
      const out2Formula = `IF(OR(${em}<>"SPLIT",TRIM(L${r}&"")=""),"",${outExpr('L', 'S')})`;

      const isSplitSweep = `AND(${em}="SPLIT",OR(T${r}="WIN",T${r}="BJ"),OR(U${r}="WIN",U${r}="BJ"))`;
      const absFormula = `IF(OR(${em}="",${em}="FOLD"),"",IF(${isSplitSweep},-3,""))`;

      const h1Rel = `IF(T${r}="BJ",-2,IF(T${r}="WIN",-1,IF(OR(T${r}="LOSS",T${r}="BUST"),1,0)))`;
      const h2Rel = `IF(${em}<>"SPLIT",0,IF(U${r}="BJ",-2,IF(U${r}="WIN",-1,IF(OR(U${r}="LOSS",U${r}="BUST"),1,0))))`;
      const relFormula = `IF(OR(${em}="",${em}="FOLD",${isSplitSweep}),"",${h1Rel}+${h2Rel})`;

      const deltaFormula = `IF(${em}="","",IF(${isFold},0,IF(ISNUMBER(M${r}),M${r}-${prevScore},N${r})))`;
      const scoreFormula = `IF(${em}="","",IF(${isFold},${prevScore},IF(AND(${prevArmed},${prevScore}+O${r}<=0),0,${prevScore}+O${r})))`;

      const armedFormula = `IF(D${r}="","",IF(${isFold},${prevArmed},IF(D${r}>=${ovPfx}$D$3,TRUE,IF(AND(${prevArmed},${prevScore}+O${r}<=0),FALSE,${prevArmed}))))`;
      const peakFormula = `IF(D${r}="","",IF(${isFold},${prevPeak},IF(AND(${prevArmed},${prevScore}+O${r}<=0),0,IF(OR(${prevArmed},D${r}>=${ovPfx}$D$3),MAX(${prevPeak},D${r}),0))))`;

      const peakTier = `IF(AND(ISNUMBER(${ovPfx}$D$6),${prevPeak}>=${ovPfx}$D$6),4,IF(AND(ISNUMBER(${ovPfx}$D$5),${prevPeak}>=${ovPfx}$D$5),3,IF(AND(ISNUMBER(${ovPfx}$D$4),${prevPeak}>=${ovPfx}$D$4),2,1)))`;
      const fpFormula = `IF(D${r}="","",IF(${isFold},0,IF(AND(${prevArmed},${prevScore}+O${r}<=0),${peakTier},0)))`;

      const resultFormula = `IF(${em}="","",IF(${isFold},"Fold (0)",IF(${isSplitSweep},"Split Sweep (=-3)",IF(${em}="SPLIT",T${r}&" / "&U${r}&" ("&IF(O${r}>0,"+"&O${r},O${r})&")",T${r}&" ("&IF(O${r}>0,"+"&O${r},O${r})&")"))))`;

      const dealerFormula = `IF(${inactive},FALSE,MOD(A${r}-B${r},${ovPfx}$D$7)=0)`;
      const playerFormula = `IF(${inactive},"—",INDEX(${ovPfx}$F$3:$F$10,B${r}))`;

      const rowVals = [
        roundNum,
        seat,
        { formula: playerFormula },
        { formula: scoreFormula },
        { formula: dealerFormula },
        { formula: armedFormula },
        { formula: peakFormula },
        { formula: fpFormula },
        null, // Fold checkbox

        null, // Mode
        null, // H1
        null, // H2

        { formula: absFormula },
        { formula: relFormula },
        { formula: deltaFormula },
        { formula: resultFormula },

        { formula: effModeFormula },
        { formula: r1Formula },
        { formula: r2Formula },
        { formula: out1Formula },
        { formula: out2Formula },
        { formula: minRankFormula },
        { formula: maxRankFormula },
        { formula: hasBjFormula },
      ];

      rowVals.forEach((val, idx) => {
        const col = idx + 1;
        const c = lr.getCell(r, col);
        if (val !== null) c.value = val;
        const isY = colDefs[idx].group === 'yellow';
        const isCb = Boolean(colDefs[idx].checkbox);
        applyStyle(c, {
          font: col === 3 || col === 4 || isY ? FONT_BOLD : FONT_BODY,
          fill: isY ? FILL_YELLOW : isAlt ? FILL_ALT_ROUND : undefined,
          border: seat === 1 ? BORDER_ROUND_TOP : BORDER_THIN,
          alignment: { horizontal: 'center', vertical: 'middle' },
          numFmt: isCb ? CHECKBOX_NUMFMT_SENTINEL : undefined,
        });
      });
      lr.getRow(r).height = 19;
    }
  }

  addDealerCheckboxCF(lr);
  addInputCheckboxCF(lr, [['I', 'FFFEE2E2', 'FF991B1B']]);
}

// ===========================================================================
// LEVEL 2 & LEVEL 3 ADVANCED SHEETS (Standard, Torture 31, Torture Freebet)
// ===========================================================================
function addAdvancedSheets(wb, level, ovName = 'Overview', lrName = 'Live Rounds', variant = 'standard') {
  const isL3 = level === 3;
  const isT31 = variant === 't31';
  const isFreebet = variant === 'freebet';
  const ovPfx = sheetPrefix(ovName);
  const lrPfx = sheetPrefix(lrName);

  const gameTitle = isT31 ? 'Torture 31' : isFreebet ? 'Torture Freebet' : 'Torture Blackjack';
  const maxHandLabel = isT31 ? '2–31, BJ, or Bust' : '2–21, BJ, or Bust';
  const bjRank = isT31 ? 32 : 22;

  const ovMaxColLetter = isL3 ? 'W' : 'T';
  const ov = wb.addWorksheet(ovName, { views: [{ state: 'frozen', ySplit: 2 }] });
  ov.mergeCells(`B1:${ovMaxColLetter}1`);
  ov.getCell('B1').value = `${gameTitle} — Level ${level} Score Sheet (Auto-Scored Hand Entry)`;
  applyStyle(ov.getCell('B1'), { font: FONT_TITLE, alignment: { horizontal: 'left', vertical: 'middle' } });
  ov.getRow(1).height = 26;

  ['', 'Start', 'Current'].forEach((txt, idx) => {
    const c = ov.getCell(2, 2 + idx);
    c.value = txt;
    applyStyle(c, { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle' } });
  });

  const configRows = isL3
    ? [
        ['Forfeit 1 (LFS)', 3, { formula: 'C3' }],
        ['Forfeit 2', 5, { formula: 'IF(ISNUMBER(C4),C4,"")' }],
        ['Forfeit 3', 7, { formula: 'IF(ISNUMBER(C5),C5,"")' }],
        ['Forfeit 4 (opt.)', null, { formula: 'IF(ISNUMBER(C6),C6,"")' }],
        ['HFS (Auto)', { formula: 'MAX(C3:C6)' }, { formula: 'MAX(D3:D6)' }],
        ['Forfeit Scoring', 'Linear', { formula: 'C8' }],
        ['Players', 5, 5],
        ['Standard Floor', -3, { formula: 'C10' }],
      ]
    : [
        ['Forfeit 1 (LFS)', 3, { formula: 'C3' }],
        ['Forfeit 2', 5, { formula: 'IF(ISNUMBER(C4),C4,"")' }],
        ['Forfeit 3', 7, { formula: 'IF(ISNUMBER(C5),C5,"")' }],
        ['Forfeit 4 (opt.)', null, { formula: 'IF(ISNUMBER(C6),C6,"")' }],
        ['HFS (Auto)', { formula: 'MAX(C3:C6)' }, { formula: 'MAX(D3:D6)' }],
        ['Players', 5, 5],
        ['Standard Floor', -3, { formula: 'C9' }],
      ];

  configRows.forEach(([label, s, curr], idx) => {
    const r = 3 + idx;
    ov.getCell(r, 2).value = label;
    if (s !== null) ov.getCell(r, 3).value = s;
    ov.getCell(r, 4).value = curr;
    applyStyle(ov.getCell(r, 2), { font: FONT_BOLD, fill: FILL_TOTAL, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 3), { font: FONT_BODY, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 4), { font: FONT_BOLD, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
  });

  if (isL3) {
    ov.getCell('C8').dataValidation = {
      type: 'list',
      allowBlank: false,
      formulae: ['"Linear,Threshold-Equal"'],
      showErrorMessage: true,
      errorStyle: 'stop',
      errorTitle: 'Invalid Forfeit Scoring Mode',
      error: 'Choose either Linear or Threshold-Equal.',
    };
  }

  const ovHeaders = [
    'Player', 'Rank', 'FP', 'Score', 'Active Floor',
    isT31 ? 'Sextuple' : 'Quad Split', 'Blackjack', 'Win', 'Push', 'Loss', 'Bust',
    'Dealer No-BJ Win', 'Lose to No-BJ Dealer', 'Breakthroughs', 'Fold',
    ...(isL3 ? ['Presses', 'Overbooks', 'Curse Net'] : []),
  ];
  ovHeaders.forEach((title, idx) => {
    const c = ov.getCell(2, 6 + idx);
    c.value = title;
    applyStyle(c, { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle', wrapText: true } });
  });
  ov.getRow(2).height = 28;

  const playersCell = isL3 ? '$D$9' : '$D$8';
  const stdFloorCell = isL3 ? '$D$10' : '$D$9';

  // Live Rounds column mapping differences between Level 2 and Level 3:
  const C = isL3
    ? {
        curseCard: 'S', press: 'T', overbook: 'U', curseHits: 'V', curseDelta: 'W',
        abs: 'X', rel: 'Y', bt: 'Z', result: 'AA',
        effMode: 'AB', r1: 'AC', r2: 'AD', r3: 'AE', r4: 'AF',
        stdMin: 'AG', stdMaxH: 'AH', stdHasBJ: 'AI', dNoBj: 'AJ', dBest: 'AK',
        out1: 'AL', out2: 'AM', out3: 'AN', out4: 'AO',
        qw: 'AP', qp: 'AQ', ql: 'AR', loseNoBj: 'AS',
      }
    : {
        abs: 'S', rel: 'T', bt: 'U', result: 'V',
        effMode: 'W', r1: 'X', r2: 'Y', r3: 'Z', r4: 'AA',
        stdMin: 'AB', stdMaxH: 'AC', stdHasBJ: 'AD', dNoBj: 'AE', dBest: 'AF',
        out1: 'AG', out2: 'AH', out3: 'AI', out4: 'AJ',
        qw: 'AK', qp: 'AL', ql: 'AM', loseNoBj: 'AN',
      };

  const seatRange = `${lrPfx}$B$${DATA_START_ROW}:$B$${DATA_END_ROW}`;
  const scoreRange = `${lrPfx}$D$${DATA_START_ROW}:$D$${DATA_END_ROW}`;
  const fpRange = `${lrPfx}$H$${DATA_START_ROW}:$H$${DATA_END_ROW}`;
  const floorRange = `${lrPfx}$J$${DATA_START_ROW}:$J$${DATA_END_ROW}`;
  const dealerRange = `${lrPfx}$E$${DATA_START_ROW}:$E$${DATA_END_ROW}`;
  const btRange = `${lrPfx}$${C.bt}$${DATA_START_ROW}:$${C.bt}$${DATA_END_ROW}`;
  const out1Range = `${lrPfx}$${C.out1}$${DATA_START_ROW}:$${C.out1}$${DATA_END_ROW}`;
  const out2Range = `${lrPfx}$${C.out2}$${DATA_START_ROW}:$${C.out2}$${DATA_END_ROW}`;
  const effModeRange = `${lrPfx}$${C.effMode}$${DATA_START_ROW}:$${C.effMode}$${DATA_END_ROW}`;
  const dNoBjRange = `${lrPfx}$${C.dNoBj}$${DATA_START_ROW}:$${C.dNoBj}$${DATA_END_ROW}`;
  const loseNoBjRange = `${lrPfx}$${C.loseNoBj}$${DATA_START_ROW}:$${C.loseNoBj}$${DATA_END_ROW}`;
  const sumCol = (col) => `SUMIFS(${lrPfx}$${col}$${DATA_START_ROW}:$${col}$${DATA_END_ROW},${seatRange},ROW()-2)`;
  const countChecked = (col) => `COUNTIFS(${lrPfx}$${col}$${DATA_START_ROW}:$${col}$${DATA_END_ROW},TRUE,${seatRange},ROW()-2)`;
  const countStdOut = (label) =>
    `COUNTIFS(${out1Range},"${label}",${effModeRange},"<>QUAD",${seatRange},ROW()-2)+COUNTIFS(${out2Range},"${label}",${effModeRange},"<>QUAD",${seatRange},ROW()-2)`;

  for (let p = 1; p <= MAX_PLAYERS; p++) {
    const r = 2 + p;
    const seatIdx = `ROW()-2`;
    const playedCount = `COUNTIFS(${seatRange},${seatIdx},${scoreRange},">-999999")`;
    const latestIdx = `(${playedCount}-1)*${MAX_PLAYERS}+(${seatIdx})`;
    const rowData = [
      `P${p}`,
      { formula: `IF(I${r}="-","-",1+COUNTIFS($H$3:$H$10,"<"&H${r})+COUNTIFS($H$3:$H$10,H${r},$I$3:$I$10,"<"&I${r}))` },
      { formula: `IF(${seatIdx}>${playersCell},"-",SUMIFS(${fpRange},${seatRange},${seatIdx}))` },
      { formula: `IF(${seatIdx}>${playersCell},"-",IF(${playedCount}=0,0,INDEX(${scoreRange},${latestIdx})))` },
      { formula: `IF(${seatIdx}>${playersCell},"-",IF(${playedCount}=0,${stdFloorCell},INDEX(${floorRange},${latestIdx})))` },
      { formula: `${sumCol(C.qw)}&"-"&${sumCol(C.qp)}&"-"&${sumCol(C.ql)}` },
      { formula: countStdOut('BJ') },
      { formula: countStdOut('WIN') },
      { formula: countStdOut('PUSH') },
      { formula: countStdOut('LOSS') },
      { formula: countStdOut('BUST') },
      { formula: `COUNTIFS(${dNoBjRange},TRUE,${dealerRange},TRUE,${seatRange},${seatIdx})` },
      { formula: `COUNTIFS(${loseNoBjRange},TRUE,${seatRange},${seatIdx})` },
      { formula: `COUNTIFS(${seatRange},${seatIdx},${btRange},TRUE)` },
      { formula: countChecked('K') },
      ...(isL3 ? [{ formula: countChecked(C.press) }, { formula: countChecked(C.overbook) }, { formula: sumCol(C.curseDelta) }] : []),
    ];
    rowData.forEach((val, idx) => {
      const c = ov.getCell(r, 6 + idx);
      c.value = val;
      applyStyle(c, { font: idx === 0 || idx === 2 || idx === 3 ? FONT_BOLD : FONT_BODY, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
    });
    ov.getRow(r).height = 21;
  }

  ov.mergeCells(`B13:${ovMaxColLetter}13`);
  ov.getCell('B13').value = `How to Use This Sheet & Level ${level} Auto-Scoring Rules`;
  applyStyle(ov.getCell('B13'), { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });

  const cbRangeHint = isL3 ? 'E5:E404, K5:K404, N5:N404, P5:P404, T5:T404, U5:U404' : 'E5:E404, K5:K404, N5:N404, P5:P404';
  const notes = isL3
    ? [
        ['Hand Entry & Mode', `Choose Single, Split, or Quad in Mode (or leave blank to auto-detect from H1–H4). Enter ${maxHandLabel} per hand, and check 2× H1 / 2× H2 if you Doubled (Players only; Dealer & Quad cannot Double).`],
        ['Checkboxes & Google Sheets', `Input checkboxes (Fold, 2× H1, 2× H2, Press, Overbook) start blank to prevent FALSE clutter. In Google Sheets, select ${cbRangeHint} (DO NOT select Rows 1–4, only Row 5 and below!) and click Insert → Checkbox once after importing.`],
        ['1. Abs (=) & 2. Rel (+/-)', isT31 ? 'Sextuple Splits (Apex 6-0-0 -7, God -8, 6-0-0=-5, 0-0-6=Freefall), Two BJs (=-4), Split Sweep (=-3), Triple Split Sweep (=-4). Double (-2/+1), Triple (-3/+2).' : 'Quad Splits (all 4 BJ=God 6-0-0 -8, all 4 21/BJ=Apex 5-0-0 -7, 4-0-0=-5, 0-0-4=Freefall), Two BJs (=-4, blocked if Overbooked), Split Sweep (=-3, blocked if Overbooked). Double Bust / Loss vs D (+2; +1 if Dealer busted/tied).'],
        ['3. Press & 4. Overbook', 'Press doubles all Relative (+/-) scores (blocked at < 0). Overbook (+1, non-Dealer) requires Split/Quad and blocks Two BJs (=-4) & Split Sweep (=-3).'],
        ['5. Curse · 6. Floor · 7. FP', `In ${lrName}, enter each round\'s Curse Card once in Seat 1 of Col S (e.g. Jh, As, 4d, Kc); it syncs to all seats in that round. ♣ Push (+1) auto-scores; for ♠/♦/♥ enter Curse Hits (#) in Col V. Config Forfeits in C3:C6 & mode in C8.`],
      ]
    : [
        ['Hand Entry & Mode', `Choose Single, Split, or Quad in Mode (or leave blank to auto-detect from H1–H4). Enter ${maxHandLabel} per hand, and check 2× H1 / 2× H2 if you Doubled (Players only; Dealer & Quad cannot Double).`],
        ['Checkboxes & Google Sheets', `Input checkboxes (Fold, 2× H1, 2× H2) start blank to prevent FALSE clutter. In Google Sheets, select ${cbRangeHint} (DO NOT select Rows 1–4, only Row 5 and below!) and click Insert → Checkbox once after importing.`],
        ['1. Abs (=) First', isT31 ? 'Two BJs (=-4), Split Sweep (=-3), Triple Split Sweep (=-4, Breakthrough), Sextuple Split (Apex -7, God -8, True Sweep -5, Freefall).' : 'Two BJs (=-4, Breakthrough), Split Sweep (=-3), Quad Split (all 4 BJ=God 6-0-0 -8, all 4 21/BJ=Apex 5-0-0 -7, 4-0-0=-5, 0-0-4=Freefall, else =L-W).'],
        ['2. Relative (+/-) Second', isFreebet ? 'Free Splits (Hand 2 = Free Hand: Loss/Bust +0). Dealer 22 Push: If Dealer busts on 22, all live non-BJ player hands push and score +1. Sole BJ (-3), BJ (-2), Dealer No-BJ Win (-2), Win (-1), Push (+0).' : 'Sole BJ (-3), BJ (-2), Dealer No-BJ Win (-2), 2× Win (-2), Win (-1), Push (+0), 2× Bust (+2), Bust (+1), Lose No-BJ Dealer (+2), 2× Loss vs Dealer (+2; +1 if Dealer busted/tied), Loss (+1).'],
        ['3. Floor (-3) & Forfeits', 'Enter all Forfeit thresholds in C3:C6 (HFS auto-calculates in D7). Reaching >= HFS resets =0 & adds max FP; returning <= 0 awards crossed Peak tier FP. Ranked by FP, then Score.'],
      ];

  const ovMaxColNum = isL3 ? 23 : 20;
  notes.forEach(([title, desc], idx) => {
    const r = 14 + idx;
    ov.mergeCells(r, 2, r, 4);
    ov.mergeCells(r, 5, r, ovMaxColNum);
    ov.getCell(r, 2).value = title;
    ov.getCell(r, 5).value = desc;
    applyStyle(ov.getCell(r, 2), { font: FONT_BOLD, fill: FILL_TOTAL, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 5), { font: FONT_MUTED, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle', wrapText: true } });
    ov.getRow(r).height = 26;
  });

  const ovWidths = {
    1: 3, 2: 20, 3: 14, 4: 14, 5: 3,
    6: 12, 7: 8, 8: 8, 9: 9, 10: 13, 11: 12,
    12: 11, 13: 9, 14: 9, 15: 9, 16: 9, 17: 16, 18: 18, 19: 14, 20: 9,
    ...(isL3 ? { 21: 10, 22: 11, 23: 11 } : {}),
  };
  Object.entries(ovWidths).forEach(([col, w]) => { ov.getColumn(Number(col)).width = w; });

  const lastVisibleColLetter = isL3 ? 'AA' : 'V';
  const lr = wb.addWorksheet(lrName, { views: [{ state: 'frozen', xSplit: 4, ySplit: 4 }] });
  addScoreboardStrip(lr, lastVisibleColLetter, true, cbRangeHint, ovName);

  lr.mergeCells('A3:K3');
  lr.getCell('A3').value = 'ROUND & PLAYER STATUS';
  applyStyle(lr.getCell('A3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_CORE, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.mergeCells('L3:R3');
  lr.getCell('L3').value = `HAND ENTRY (Single/Split/Quad, ${maxHandLabel}, 2× Players Only)`;
  applyStyle(lr.getCell('L3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_ABS, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  if (isL3) {
    lr.mergeCells('S3:W3');
    lr.getCell('S3').value = 'LEVEL 3 MODIFIERS (Curse per Round in Seat 1, Press, Overbook)';
    applyStyle(lr.getCell('S3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_L3, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

    lr.mergeCells('X3:AA3');
    lr.getCell('X3').value = 'AUTO-CALCULATED SCORES';
    applyStyle(lr.getCell('X3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_REL, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
  } else {
    lr.mergeCells('S3:V3');
    lr.getCell('S3').value = 'AUTO-CALCULATED SCORES';
    applyStyle(lr.getCell('S3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_REL, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
  }
  lr.getRow(3).height = 20;

  const colDefs = [
    { header: 'Round', width: 8, group: 'core' },
    { header: 'Seat', width: 7, group: 'core' },
    { header: 'Player', width: 12, group: 'core' },
    { header: 'End Score', width: 11, group: 'core' },
    { header: 'Dealer?', width: 9, group: 'core', checkbox: true },
    { header: 'Armed?', width: 9, group: 'core' },
    { header: 'Peak', width: 8, group: 'core' },
    { header: 'FP', width: 7, group: 'yellow' },
    { header: 'HF?', width: 7, group: 'yellow' },
    { header: 'Floor', width: 8, group: 'core' },
    { header: 'Fold (0)', width: 9, group: 'core', checkbox: true, input: true },

    { header: 'Mode', width: 10, group: 'abs' },
    { header: 'Hand 1', width: 10, group: 'abs' },
    { header: '2× H1', width: 8, group: 'abs', checkbox: true, input: true },
    { header: 'Hand 2\n(Split/Q)', width: 10, group: 'abs' },
    { header: '2× H2', width: 8, group: 'abs', checkbox: true, input: true },
    { header: isT31 ? 'Hand 3\n(3K/S)' : 'Hand 3\n(Quad)', width: 10, group: 'abs' },
    { header: isT31 ? 'Hand 4\n(Sext)' : 'Hand 4\n(Quad)', width: 10, group: 'abs' },

    ...(isL3
      ? [
          { header: 'Curse\nCard', width: 9, group: 'l3' },
          { header: 'Press\n(2× Rel)', width: 10, group: 'l3', checkbox: true, input: true },
          { header: 'Overbook\n(+1)', width: 10, group: 'l3', checkbox: true, input: true },
          { header: 'Curse\nHits (#)', width: 10, group: 'l3' },
          { header: 'Curse\n(+/-)', width: 10, group: 'yellow' },
        ]
      : []),

    { header: 'Abs (=)', width: 10, group: 'yellow' },
    { header: isL3 ? 'Rel (+/-)\nw/ Press' : 'Rel (+/-)', width: 11, group: 'yellow' },
    { header: 'BT?', width: 7, group: 'core' },
    { header: 'Result\n(Auto)', width: 25, group: 'core' },

    // 18 hidden helper columns
    { header: '_EffMode', width: 8, hidden: true },
    { header: '_R1', width: 6, hidden: true },
    { header: '_R2', width: 6, hidden: true },
    { header: '_R3', width: 6, hidden: true },
    { header: '_R4', width: 6, hidden: true },
    { header: '_StdMin', width: 7, hidden: true },
    { header: '_StdMaxH', width: 7, hidden: true },
    { header: '_StdHasBJ', width: 7, hidden: true },
    { header: '_DNoBJWin', width: 7, hidden: true },
    { header: '_DBest', width: 7, hidden: true },
    { header: '_Out1', width: 7, hidden: true },
    { header: '_Out2', width: 7, hidden: true },
    { header: '_Out3', width: 7, hidden: true },
    { header: '_Out4', width: 7, hidden: true },
    { header: '_QW', width: 6, hidden: true },
    { header: '_QP', width: 6, hidden: true },
    { header: '_QL', width: 6, hidden: true },
    { header: '_LoseNoBJ', width: 7, hidden: true },
  ];

  colDefs.forEach((def, idx) => {
    const col = idx + 1;
    const cDef = lr.getColumn(col);
    cDef.width = def.width;
    if (def.hidden) cDef.hidden = true;
    const c = lr.getCell(4, col);
    c.value = def.header;
    const fill =
      def.group === 'yellow'
        ? FILL_YELLOW_HEADER
        : def.group === 'abs'
          ? FILL_SECTION_ABS
          : def.group === 'l3'
            ? FILL_SECTION_L3
            : FILL_SECTION_CORE;
    applyStyle(c, { font: FONT_HEADER, fill, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle', wrapText: true } });
  });
  lr.getRow(4).height = 28;

  for (let roundNum = 1; roundNum <= MAX_ROUNDS; roundNum++) {
    const isAltRound = roundNum % 2 === 0;
    const rStart = DATA_START_ROW + (roundNum - 1) * MAX_PLAYERS;
    const rEnd = rStart + MAX_PLAYERS - 1;

    const stdMax = `MAX($${C.stdMaxH}$${rStart}:$${C.stdMaxH}$${rEnd})`;
    const stdLiveCount = `COUNT($${C.stdMaxH}$${rStart}:$${C.stdMaxH}$${rEnd})`;
    const bjParticipantCount = `COUNTIF($${C.stdHasBJ}$${rStart}:$${C.stdHasBJ}$${rEnd},TRUE)`;

    const dMatch = `MATCH(TRUE,$E$${rStart}:$E$${rEnd},0)`;
    const dM = `IFERROR(INDEX($M$${rStart}:$M$${rEnd},${dMatch}),"")`;
    const dO = `IFERROR(INDEX($O$${rStart}:$O$${rEnd},${dMatch}),"")`;
    const dQ = `IFERROR(INDEX($Q$${rStart}:$Q$${rEnd},${dMatch}),"")`;
    const dR = `IFERROR(INDEX($R$${rStart}:$R$${rEnd},${dMatch}),"")`;
    const dX = `IFERROR(INDEX($${C.r1}$${rStart}:$${C.r1}$${rEnd},${dMatch}),"")`;
    const dY = `IFERROR(INDEX($${C.r2}$${rStart}:$${C.r2}$${rEnd},${dMatch}),"")`;
    const dZ = `IFERROR(INDEX($${C.r3}$${rStart}:$${C.r3}$${rEnd},${dMatch}),"")`;
    const dAA = `IFERROR(INDEX($${C.r4}$${rStart}:$${C.r4}$${rEnd},${dMatch}),"")`;

    // Freebet Dealer 22 flag
    const dIsExact22 = isFreebet ? `OR(${dM}=22,${dO}=22)` : 'FALSE';

    // Per-round Curse Card entered once on Seat 1 ($S$<rStart>)
    const roundCurseCell = `$${C.curseCard || 'S'}$${rStart}`;
    const cTxt = `UPPER(TRIM(${roundCurseCell}&""))`;
    const cSuit = `RIGHT(${cTxt},1)`;
    const isClubsCurse = `OR(${cSuit}="C",${cSuit}="♣")`;
    const isHeartsCurse = `OR(${cSuit}="H",${cSuit}="♥")`;
    const isPosCurse = `OR(${cSuit}="S",${cSuit}="♠",${cSuit}="D",${cSuit}="♦")`;

    for (let seat = 1; seat <= MAX_PLAYERS; seat++) {
      const r = rStart + (seat - 1);
      const prevRow = r - MAX_PLAYERS;

      const prevScore = roundNum === 1 ? '0' : `IF(ISNUMBER(D${prevRow}),D${prevRow},0)`;
      const prevFloor = roundNum === 1 ? `${ovPfx}${stdFloorCell}` : `IF(ISNUMBER(J${prevRow}),J${prevRow},${ovPfx}${stdFloorCell})`;
      const prevArmed = roundNum === 1 ? 'FALSE' : `IF(F${prevRow}=TRUE,TRUE,FALSE)`;
      const prevPeak = roundNum === 1 ? '0' : `IF(ISNUMBER(G${prevRow}),G${prevRow},0)`;

      const inactive = `B${r}>${ovPfx}${playersCell}`;
      const anyHandEntered = `OR(TRIM(M${r}&"")<>"",TRIM(O${r}&"")<>"",TRIM(Q${r}&"")<>"",TRIM(R${r}&"")<>"")`;
      const modeUpper = `UPPER(TRIM(L${r}&""))`;

      const effModeFormula = `IF(OR(${inactive},AND(K${r}<>TRUE,NOT(${anyHandEntered}))),"",IF(K${r}=TRUE,"FOLD",IF(${modeUpper}="SINGLE","SINGLE",IF(${modeUpper}="SPLIT","SPLIT",IF(${modeUpper}="QUAD","QUAD",IF(OR(TRIM(Q${r}&"")<>"",TRIM(R${r}&"")<>""),"QUAD",IF(TRIM(O${r}&"")<>"","SPLIT","SINGLE")))))))`;
      const em = `${C.effMode}${r}`;

      const r1Formula = `IF(OR(${em}="",${em}="FOLD",TRIM(M${r}&"")=""),"",${handRankExpr(`M${r}`, variant)})`;
      const r2Formula = `IF(OR(${em}="",${em}="FOLD",${em}="SINGLE",TRIM(O${r}&"")=""),"",${handRankExpr(`O${r}`, variant)})`;
      const r3Formula = `IF(OR(${em}<>"QUAD",TRIM(Q${r}&"")=""),"",${handRankExpr(`Q${r}`, variant)})`;
      const r4Formula = `IF(OR(${em}<>"QUAD",TRIM(R${r}&"")=""),"",${handRankExpr(`R${r}`, variant)})`;

      const isStdRow = `OR(${em}="SINGLE",${em}="SPLIT")`;
      const stdMinFormula = `IF(AND(${isStdRow},COUNT(${C.r1}${r},${C.r2}${r})>0),MIN(${C.r1}${r},${C.r2}${r}),"")`;
      const stdMaxHFormula = `IF(AND(${isStdRow},COUNT(${C.r1}${r},${C.r2}${r})>0),MAX(${C.r1}${r},${C.r2}${r}),"")`;
      const stdHasBJFormula = `AND(${isStdRow},OR(${C.r1}${r}=${bjRank},${C.r2}${r}=${bjRank}))`;

      const dNoBjFormula = `AND(${stdLiveCount}>0,${stdMax}<${bjRank},OR(AND(ISNUMBER(${dX}),${dX}=${stdMax}),AND(ISNUMBER(${dY}),${dY}=${stdMax})))`;
      const dBestFormula = `IF(COUNT(${dX},${dY},${dZ},${dAA})=0,"",MAX(${dX},${dY},${dZ},${dAA}))`;

      const otherStdMin = otherRowsMinExpr(C.stdMin, r, rStart, rEnd);
      const otherStdCount = otherRowsCountExpr(C.stdMin, r, rStart, rEnd);

      const stdOutExpr = (handCol, rankCol) =>
        `IF(${isBjExpr(`${handCol}${r}`)},"BJ",IF(${isBustExpr(`${handCol}${r}`, variant)},"BUST",IF(AND(${stdLiveCount}>0,${rankCol}${r}=${stdMax}),"WIN",IF(AND(${otherStdCount}>0,${stdLiveCount}>0,${rankCol}${r}<=${otherStdMin},${rankCol}${r}<${stdMax}),"LOSS","PUSH"))))`;

      const quadCompare1 = compareQuadExactExpr(`M${r}`, `${C.r1}${r}`, [dM, dO, dQ, dR], [dX, dY, dZ, dAA], variant);
      const quadCompare2 = compareQuadExactExpr(`O${r}`, `${C.r2}${r}`, [dM, dO, dQ, dR], [dX, dY, dZ, dAA], variant);
      const quadCompare3 = compareQuadExactExpr(`Q${r}`, `${C.r3}${r}`, [dM, dO, dQ, dR], [dX, dY, dZ, dAA], variant);
      const quadCompare4 = compareQuadExactExpr(`R${r}`, `${C.r4}${r}`, [dM, dO, dQ, dR], [dX, dY, dZ, dAA], variant);

      const out1Formula = `IF(OR(${em}="",${em}="FOLD",TRIM(M${r}&"")=""),"",IF(${em}="QUAD",${quadCompare1},${stdOutExpr('M', C.r1)}))`;
      const out2Formula = `IF(OR(${em}="",${em}="FOLD",${em}="SINGLE",TRIM(O${r}&"")=""),"",IF(${em}="QUAD",${quadCompare2},${stdOutExpr('O', C.r2)}))`;
      const out3Formula = `IF(OR(${em}<>"QUAD",TRIM(Q${r}&"")=""),"",${quadCompare3})`;
      const out4Formula = `IF(OR(${em}<>"QUAD",TRIM(R${r}&"")=""),"",${quadCompare4})`;

      const countQuadRes = (lbl) =>
        `IF(${em}<>"QUAD",0,IF(${C.out1}${r}="${lbl}",1,0)+IF(${C.out2}${r}="${lbl}",1,0)+IF(${C.out3}${r}="${lbl}",1,0)+IF(${C.out4}${r}="${lbl}",1,0))`;
      const qwFormula = countQuadRes('WIN');
      const qpFormula = countQuadRes('PUSH');
      const qlFormula = countQuadRes('LOSS');

      const tiedDealerHigh = `OR(AND(ISNUMBER(${C.r1}${r}),${C.r1}${r}=${stdMax}),AND(ISNUMBER(${C.r2}${r}),${C.r2}${r}=${stdMax}))`;
      const loseNoBjFormula = `AND(${isStdRow},E${r}<>TRUE,${C.dNoBj}${r}=TRUE,NOT(${tiedDealerHigh}))`;

      const notOverbooked = isL3 ? `${C.overbook}${r}<>TRUE` : 'TRUE';
      const bjCount = `(IF(${C.out1}${r}="BJ",1,0)+IF(${C.out2}${r}="BJ",1,0))`;
      const isTwoBjs = `AND(${isStdRow},${notOverbooked},${bjCount}=2)`;
      const isSplitSweep = `AND(${em}="SPLIT",${notOverbooked},NOT(${isTwoBjs}),OR(${C.out1}${r}="WIN",${C.out1}${r}="BJ"),OR(${C.out2}${r}="WIN",${C.out2}${r}="BJ"))`;

      const allQuadBJs = `AND(${em}="QUAD",${isBjExpr(`M${r}`)},${isBjExpr(`O${r}`)},${isBjExpr(`Q${r}`)},${isBjExpr(`R${r}`)})`;
      const allQuadTop = isT31
        ? `AND(${em}="QUAD",NOT(${allQuadBJs}),OR(${C.r1}${r}=31,${C.r1}${r}=32),OR(${C.r2}${r}=31,${C.r2}${r}=32),OR(${C.r3}${r}=31,${C.r3}${r}=32),OR(${C.r4}${r}=31,${C.r4}${r}=32))`
        : `AND(${em}="QUAD",NOT(${allQuadBJs}),OR(${C.r1}${r}=21,${C.r1}${r}=22),OR(${C.r2}${r}=21,${C.r2}${r}=22),OR(${C.r3}${r}=21,${C.r3}${r}=22),OR(${C.r4}${r}=21,${C.r4}${r}=22))`;
      const isTrueSweep = `AND(${em}="QUAD",NOT(${allQuadBJs}),NOT(${allQuadTop}),${C.qw}${r}=4,${C.qp}${r}=0,${C.ql}${r}=0)`;
      const isFreefall = `AND(${em}="QUAD",${C.qw}${r}=0,${C.qp}${r}=0,${C.ql}${r}=4)`;

      const btFormula = `IF(${em}="","",IF(${em}="FOLD",FALSE,OR(${isTwoBjs},${allQuadBJs},${allQuadTop},${isTrueSweep})))`;
      const absFormula = `IF(OR(${em}="",${em}="FOLD"),"",IF(${em}="QUAD",IF(${allQuadBJs},-8,IF(${allQuadTop},-7,IF(${isTrueSweep},-5,IF(${isFreefall},MAX(${ovPfx}$D$3,${prevScore}+3),${C.ql}${r}-${C.qw}${r})))),IF(${isTwoBjs},-4,IF(${isSplitSweep},MIN(${prevFloor},-3),""))))`;

      // Standard Relative (+/-) calculation (Dealer Double Down banned: E<>TRUE):
      const bjRelTerm = `IF(${bjCount}=0,0,IF(AND(${bjCount}=1,${bjParticipantCount}=1),-3,-2*${bjCount}))`;

      const dWinH1 = `IF(${C.out1}${r}="WIN",IF(AND(E${r}=TRUE,${C.dNoBj}${r}=TRUE),-2,IF(AND(E${r}<>TRUE,N${r}=TRUE),-2,-1)),0)`;
      const dWinH2FirstFlag = `AND(E${r}=TRUE,${C.dNoBj}${r}=TRUE,${C.out1}${r}<>"WIN")`;
      const dWinH2 = `IF(${C.out2}${r}="WIN",IF(${dWinH2FirstFlag},-2,IF(AND(E${r}<>TRUE,P${r}=TRUE),-2,-1)),0)`;
      const winRelTerm = `(${dWinH1}+${dWinH2})`;

      const loss1Val = `IF(AND(E${r}<>TRUE,N${r}=TRUE),IF(AND(ISNUMBER(${C.dBest}${r}),${C.r1}${r}<${C.dBest}${r}),2,1),1)`;
      const loss2Val = `IF(AND(E${r}<>TRUE,P${r}=TRUE),IF(AND(ISNUMBER(${C.dBest}${r}),${C.r2}${r}<${C.dBest}${r}),2,1),1)`;
      const bust1Val = `IF(AND(E${r}<>TRUE,N${r}=TRUE),2,1)`;
      const bust2Val = `IF(AND(E${r}<>TRUE,P${r}=TRUE),2,1)`;

      const repL1 = `(${C.out1}${r}="LOSS")`;
      const repL2 = `AND(NOT(${repL1}),${C.out2}${r}="LOSS")`;
      const repB1 = `AND(NOT(${repL1}),NOT(${repL2}),${C.out1}${r}="BUST")`;
      const repB2 = `AND(NOT(${repL1}),NOT(${repL2}),NOT(${repB1}),${C.out2}${r}="BUST")`;
      const extraNoBj = `AND(NOT(${repL1}),NOT(${repL2}),NOT(${repB1}),NOT(${repB2}))`;

      const h1LB = `IF(${C.out1}${r}="LOSS",IF(AND(${C.loseNoBj}${r}=TRUE,${repL1}),2,${loss1Val}),IF(${C.out1}${r}="BUST",IF(AND(${C.loseNoBj}${r}=TRUE,${repB1}),2,${bust1Val}),0))`;
      const h2LB = `IF(${C.out2}${r}="LOSS",IF(AND(${C.loseNoBj}${r}=TRUE,${repL2}),2,${loss2Val}),IF(${C.out2}${r}="BUST",IF(AND(${C.loseNoBj}${r}=TRUE,${repB2}),2,${bust2Val}),0))`;
      const extraLB = `IF(AND(${C.loseNoBj}${r}=TRUE,${extraNoBj}),2,0)`;
      const lbRelTerm = `(${h1LB}+${h2LB}+${extraLB})`;

      // Freebet Dealer 22 push tax: if Dealer busts on 22, live player pushes score +1
      const freebet22Tax = isFreebet
        ? `IF(AND(E${r}<>TRUE,${dIsExact22},OR(${C.out1}${r}="PUSH",${C.out2}${r}="PUSH")),1,0)`
        : '0';

      const baseRelExpr = `IF(OR(${em}="QUAD",${isTwoBjs},${isSplitSweep}),0,${bjRelTerm}+${winRelTerm}+${lbRelTerm}+${freebet22Tax})`;
      const pressMult = isL3 ? `IF(AND(${C.press}${r}=TRUE,${prevScore}>=0),2,1)` : '1';
      const relFormula = `IF(OR(${em}="",${em}="FOLD"),"",(${baseRelExpr})*${pressMult})`;

      // Level 3 Curse & Overbook
      const quadPushed = `AND(${em}="QUAD",${C.bt}${r}<>TRUE,${C.qp}${r}>0,${C.qw}${r}=${C.ql}${r})`;
      const stdPushed = `AND(${isStdRow},NOT(${isTwoBjs}),NOT(${isSplitSweep}),OR(${C.out1}${r}="PUSH",${C.out2}${r}="PUSH"))`;
      const curseFormula = isL3
        ? `IF(OR(${em}="",${em}="FOLD"),"",IF(${isClubsCurse},IF(OR(${quadPushed},${stdPushed}),1,0),IF(${isHeartsCurse},-MAX(0,N(${C.curseHits}${r})),IF(${isPosCurse},MAX(0,N(${C.curseHits}${r})),0))))`
        : '';

      const overbookVal = isL3 ? `IF(AND(${C.overbook}${r}=TRUE,E${r}<>TRUE),1,0)` : '0';
      const curseVal = isL3 ? `N(${C.curseDelta}${r})` : '0';

      const rawScore = `(IF(ISNUMBER(${C.abs}${r}),${C.abs}${r},${prevScore})+IF(ISNUMBER(${C.rel}${r}),${C.rel}${r},0)+${overbookVal}+${curseVal})`;
      const clampedScore = `IF(${C.bt}${r}=TRUE,${rawScore},MAX(${prevFloor},${rawScore}))`;
      const hfFormula = `IF(${em}="","",IF(${em}="FOLD",FALSE,(${clampedScore})>=${ovPfx}$D$7))`;
      const scoreFormula = `IF(${em}="","",IF(${em}="FOLD",${prevScore},IF(I${r}=TRUE,0,${clampedScore})))`;
      const floorFormula = `IF(D${r}="","",IF(${em}="FOLD",${prevFloor},IF(D${r}>=${ovPfx}${stdFloorCell},${ovPfx}${stdFloorCell},IF(${C.bt}${r}=TRUE,MIN(${prevFloor},D${r}),${prevFloor}))))`;
      const armedFormula = `IF(D${r}="","",IF(${em}="FOLD",${prevArmed},IF(I${r}=TRUE,FALSE,IF(D${r}>=${ovPfx}$D$3,TRUE,IF(AND(${prevArmed},D${r}<=0),FALSE,${prevArmed})))))`;
      const peakFormula = `IF(D${r}="","",IF(${em}="FOLD",${prevPeak},IF(OR(I${r}=TRUE,AND(${prevArmed},D${r}<=0)),0,IF(OR(${prevArmed},D${r}>=${ovPfx}$D$3),MAX(${prevPeak},D${r}),0))))`;

      const tierCountFormula = `(1+(IF(ISNUMBER(${ovPfx}$D$4),1,0))+(IF(ISNUMBER(${ovPfx}$D$5),1,0))+(IF(ISNUMBER(${ovPfx}$D$6),1,0)))`;
      const peakTierFormula = `IF(AND(ISNUMBER(${ovPfx}$D$6),${prevPeak}>=${ovPfx}$D$6),4,IF(AND(ISNUMBER(${ovPfx}$D$5),${prevPeak}>=${ovPfx}$D$5),3,IF(AND(ISNUMBER(${ovPfx}$D$4),${prevPeak}>=${ovPfx}$D$4),2,1)))`;
      const fpFormula = isL3
        ? (() => {
            const peakThreshFormula = `IF(AND(ISNUMBER(${ovPfx}$D$6),${prevPeak}>=${ovPfx}$D$6),${ovPfx}$D$6,IF(AND(ISNUMBER(${ovPfx}$D$5),${prevPeak}>=${ovPfx}$D$5),${ovPfx}$D$5,IF(AND(ISNUMBER(${ovPfx}$D$4),${prevPeak}>=${ovPfx}$D$4),${ovPfx}$D$4,${ovPfx}$D$3)))`;
            const hfFpFormula = `IF(${ovPfx}$D$8="Threshold-Equal",${ovPfx}$D$7,${tierCountFormula})`;
            const triggerFpFormula = `IF(${ovPfx}$D$8="Threshold-Equal",${peakThreshFormula},${peakTierFormula})`;
            return `IF(D${r}="","",IF(${em}="FOLD",0,IF(I${r}=TRUE,${hfFpFormula},IF(AND(${prevArmed},(${clampedScore})<=0),${triggerFpFormula},0))))`;
          })()
        : `IF(D${r}="","",IF(${em}="FOLD",0,IF(I${r}=TRUE,${tierCountFormula},IF(AND(${prevArmed},(${clampedScore})<=0),${peakTierFormula},0))))`;

      const quadResText = `IF(${allQuadBJs},"God (6-0-0 = -8)",IF(${allQuadTop},"Apex (5-0-0 = -7)",IF(${isTrueSweep},"True Sweep (4-0-0 = -5)",IF(${isFreefall},"Freefall (0-0-4 = Floor)",${C.qw}${r}&"-"&${C.qp}${r}&"-"&${C.ql}${r}&" ("&IF(ISNUMBER(${C.abs}${r}),${C.abs}${r},${C.rel}${r})&")"))))`;
      const dNoBjText = `IF(AND(E${r}=TRUE,${C.dNoBj}${r}=TRUE),"Dealer No-BJ Win (-2)",IF(${C.loseNoBj}${r}=TRUE,"Lose No-BJ Dealer (+2)",""))`;
      const stdResText = `IF(${isTwoBjs},"Two Blackjacks (=-4)",IF(${isSplitSweep},"Split Sweep (=-3)",IF(${dNoBjText}<>"",${dNoBjText},IF(${em}="SPLIT",${C.out1}${r}&" / "&${C.out2}${r}&" ("&IF(ISNUMBER(${C.abs}${r}),${C.abs}${r},IF(${C.rel}${r}>0,"+"&${C.rel}${r},${C.rel}${r}))&")",${C.out1}${r}&" ("&IF(ISNUMBER(${C.abs}${r}),${C.abs}${r},IF(${C.rel}${r}>0,"+"&${C.rel}${r},${C.rel}${r}))&")"))))`;
      const resultFormula = `IF(${em}="","",IF(${em}="FOLD","Fold (0)",IF(${em}="QUAD",${quadResText},${stdResText})))`;

      const dealerFormula = `IF(${inactive},FALSE,MOD(A${r}-B${r},${ovPfx}${playersCell})=0)`;
      const playerFormula = `IF(${inactive},"—",INDEX(${ovPfx}$F$3:$F$10,B${r}))`;

      const rowVals = [
        roundNum,
        seat,
        { formula: playerFormula },
        { formula: scoreFormula },
        { formula: dealerFormula },
        { formula: armedFormula },
        { formula: peakFormula },
        { formula: fpFormula },
        { formula: hfFormula },
        { formula: floorFormula },
        null, // Fold checkbox

        null, // Mode
        null, // H1
        null, // 2x H1
        null, // H2
        null, // 2x H2
        null, // H3
        null, // H4

        ...(isL3
          ? [
              null, // Curse Card
              null, // Press
              null, // Overbook
              null, // Curse Hits
              { formula: curseFormula },
            ]
          : []),

        { formula: absFormula },
        { formula: relFormula },
        { formula: btFormula },
        { formula: resultFormula },

        // 18 hidden helper columns
        { formula: effModeFormula },
        { formula: r1Formula },
        { formula: r2Formula },
        { formula: r3Formula },
        { formula: r4Formula },
        { formula: stdMinFormula },
        { formula: stdMaxHFormula },
        { formula: stdHasBJFormula },
        { formula: dNoBjFormula },
        { formula: dBestFormula },
        { formula: out1Formula },
        { formula: out2Formula },
        { formula: out3Formula },
        { formula: out4Formula },
        { formula: qwFormula },
        { formula: qpFormula },
        { formula: qlFormula },
        { formula: loseNoBjFormula },
      ];

      rowVals.forEach((val, idx) => {
        const col = idx + 1;
        const c = lr.getCell(r, col);
        if (val !== null) c.value = val;
        const isY = colDefs[idx].group === 'yellow';
        const isCb = Boolean(colDefs[idx].checkbox);
        applyStyle(c, {
          font: col === 3 || col === 4 || isY ? FONT_BOLD : FONT_BODY,
          fill: isY ? FILL_YELLOW : isAltRound ? FILL_ALT_ROUND : undefined,
          border: seat === 1 ? BORDER_ROUND_TOP : BORDER_THIN,
          alignment: { horizontal: 'center', vertical: 'middle' },
          numFmt: isCb ? CHECKBOX_NUMFMT_SENTINEL : undefined,
        });
      });
      lr.getRow(r).height = 19;
    }
  }

  addDealerCheckboxCF(lr);
  addInputCheckboxCF(
    lr,
    isL3
      ? [
          ['K', 'FFFEE2E2', 'FF991B1B'],
          ['N', 'FFDCFCE7', 'FF166534'],
          ['P', 'FFDCFCE7', 'FF166534'],
          ['T', 'FFEDE9FE', 'FF5B21B6'],
          ['U', 'FFFEF3C7', 'FF92400E'],
        ]
      : [
          ['K', 'FFFEE2E2', 'FF991B1B'],
          ['N', 'FFDCFCE7', 'FF166534'],
          ['P', 'FFDCFCE7', 'FF166534'],
        ]
  );
}

// ===========================================================================
// WORKBOOK BUILDERS
// ===========================================================================
async function buildLevel0(variant = 'standard') {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Torture Blackjack';
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;
  addLevel0Sheets(wb, 'Overview', 'Live Rounds', variant);
  const rawBuf = Buffer.from(await wb.xlsx.writeBuffer());
  return injectNativeCheckboxes(rawBuf);
}

async function buildLevel1(variant = 'standard') {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Torture Blackjack';
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;
  addLevel1Sheets(wb, 'Overview', 'Live Rounds', variant);
  const rawBuf = Buffer.from(await wb.xlsx.writeBuffer());
  return injectNativeCheckboxes(rawBuf);
}

async function buildAdvancedWorkbook(level, variant = 'standard') {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Torture Blackjack';
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;
  addAdvancedSheets(wb, level, 'Overview', 'Live Rounds', variant);
  const rawBuf = Buffer.from(await wb.xlsx.writeBuffer());
  return injectNativeCheckboxes(rawBuf);
}

async function buildAllLevelsWorkbook(variant = 'standard') {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Torture Blackjack';
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;

  if (variant === 'freebet') {
    addAdvancedSheets(wb, 2, 'L2 Overview', 'L2 Live Rounds', 'freebet');
    addAdvancedSheets(wb, 3, 'L3 Overview', 'L3 Live Rounds', 'freebet');
  } else {
    addLevel0Sheets(wb, 'L0 Overview', 'L0 Live Rounds', variant);
    addLevel1Sheets(wb, 'L1 Overview', 'L1 Live Rounds', variant);
    addAdvancedSheets(wb, 2, 'L2 Overview', 'L2 Live Rounds', variant);
    addAdvancedSheets(wb, 3, 'L3 Overview', 'L3 Live Rounds', variant);
  }

  const rawBuf = Buffer.from(await wb.xlsx.writeBuffer());
  return injectNativeCheckboxes(rawBuf);
}

// ===========================================================================
// MASTER RUN SCRIPT
// ===========================================================================
async function run() {
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.mkdirSync(SHEETS_DIR, { recursive: true });

  console.log('Generating 13 Score Sheet Workbooks across all 3 game variants...');

  const workbooks = [
    // Standard Torture Blackjack (5 workbooks)
    { name: 'Torture_Blackjack_Level0_Score_Sheet.xlsx', build: () => buildLevel0('standard') },
    { name: 'Torture_Blackjack_Level1_Score_Sheet.xlsx', build: () => buildLevel1('standard') },
    { name: 'Torture_Blackjack_Level2_Score_Sheet.xlsx', build: () => buildAdvancedWorkbook(2, 'standard') },
    { name: 'Torture_Blackjack_Level3_Score_Sheet.xlsx', build: () => buildAdvancedWorkbook(3, 'standard') },
    { name: 'Torture_Blackjack_All_Levels_Score_Sheet.xlsx', build: () => buildAllLevelsWorkbook('standard') },

    // Torture 31 (5 workbooks)
    { name: 'Torture_31_Level0_Score_Sheet.xlsx', build: () => buildLevel0('t31') },
    { name: 'Torture_31_Level1_Score_Sheet.xlsx', build: () => buildLevel1('t31') },
    { name: 'Torture_31_Level2_Score_Sheet.xlsx', build: () => buildAdvancedWorkbook(2, 't31') },
    { name: 'Torture_31_Level3_Score_Sheet.xlsx', build: () => buildAdvancedWorkbook(3, 't31') },
    { name: 'Torture_31_All_Levels_Score_Sheet.xlsx', build: () => buildAllLevelsWorkbook('t31') },

    // Torture Freebet (3 workbooks)
    { name: 'Torture_Freebet_Level2_Score_Sheet.xlsx', build: () => buildAdvancedWorkbook(2, 'freebet') },
    { name: 'Torture_Freebet_Level3_Score_Sheet.xlsx', build: () => buildAdvancedWorkbook(3, 'freebet') },
    { name: 'Torture_Freebet_All_Levels_Score_Sheet.xlsx', build: () => buildAllLevelsWorkbook('freebet') },
  ];

  for (const item of workbooks) {
    console.log(`Building ${item.name}...`);
    const buf = await item.build();
    fs.writeFileSync(path.join(PUBLIC_DIR, item.name), buf);
    fs.writeFileSync(path.join(SHEETS_DIR, item.name), buf);
  }

  // Generate lightweight TS helper without bloating bundle
  const tsContent = `// Auto-generated by scripts/build-all-sheets.mjs
export type GameVariantKey = 'standard' | 't31' | 'freebet';
export type ScoreSheetKey = 0 | 1 | 2 | 3 | 'all';

export interface ScoreSheetMeta {
  level: ScoreSheetKey;
  title: string;
  desc: string;
  filename: string;
}

export interface GameSheetsCatalog {
  key: GameVariantKey;
  name: string;
  tagline: string;
  badge: string;
  desc: string;
  sheets: ScoreSheetMeta[];
}

export const GAME_SHEETS_CATALOG: GameSheetsCatalog[] = [
  {
    key: 'standard',
    name: 'Torture Blackjack',
    tagline: 'Standard 21 · Levels 0–3',
    badge: 'Standard',
    desc: 'The original game. S17 Dealer, Junk Chain, Fold (0), Forfeits, Standard Floor (-3), Quad Splits, Level 3 Press, Overbooking, & Table Curses.',
    sheets: [
      {
        level: 0,
        title: 'Level 0 Score Sheet',
        desc: 'S17 Dealer · Lowest non-busted hand (incl. Dealer) loses (+1); Blackjack (=-1, beats 3+-card 21), Push (=0), Bust (+1)',
        filename: 'Torture_Blackjack_Level0_Score_Sheet.xlsx',
      },
      {
        level: 1,
        title: 'Level 1 Score Sheet',
        desc: 'All-table scoring · Fold (0), Splits, Forfeits (LFS), BJ (=-2), Win (=-1), Push (=0), Loss/Bust (+1), Score + FP ranking',
        filename: 'Torture_Blackjack_Level1_Score_Sheet.xlsx',
      },
      {
        level: 2,
        title: 'Level 2 Score Sheet',
        desc: 'Abs + Rel scoring, Fold (0), Push (+0), Negative Floor (-3), Breakthroughs, Quad Splits, HFS reset, FP-first ranking',
        filename: 'Torture_Blackjack_Level2_Score_Sheet.xlsx',
      },
      {
        level: 3,
        title: 'Level 3 Score Sheet',
        desc: 'All Level 2 rules plus Press (2× Rel), Overbook (+1, no Two BJs), & per-round Table Curse (-/+) in 7-step order',
        filename: 'Torture_Blackjack_Level3_Score_Sheet.xlsx',
      },
      {
        level: 'all',
        title: 'All Levels Score Sheet (Levels 0–3)',
        desc: 'Complete 8-tab workbook with separate Overview & Live Rounds sheets for Levels 0, 1, 2, and 3',
        filename: 'Torture_Blackjack_All_Levels_Score_Sheet.xlsx',
      },
    ],
  },
  {
    key: 't31',
    name: 'Torture 31',
    tagline: 'Target 31 · 3 Cards · Sextuple Splits · Levels 0–3',
    badge: 'Torture 31',
    desc: 'Target 31, 3 starting cards, A-10-10 Blackjack, S27 Dealer (Levels 0–1), 3-of-a-kind splits, Triple Split Sweep (=-4), Double & Triple Downs, and Sextuple Splits.',
    sheets: [
      {
        level: 0,
        title: 'Level 0 Score Sheet',
        desc: 'Target 31 · 3 starting cards, S27 Dealer (stands on Soft 27+, hits 26 or less), Blackjack (A-10-10 = -1), Push (=0), Bust (+1)',
        filename: 'Torture_31_Level0_Score_Sheet.xlsx',
      },
      {
        level: 1,
        title: 'Level 1 Score Sheet',
        desc: 'Target 31 · Pair & 3-of-a-Kind Splits, Fold (0), Split Sweep (=-3), Triple Split Sweep (=-4), LFS Forfeits',
        filename: 'Torture_31_Level1_Score_Sheet.xlsx',
      },
      {
        level: 2,
        title: 'Level 2 Score Sheet',
        desc: 'Target 31 · Double Down (2x: -2/+1), Triple Down (3x: -3/+2), Sextuple Splits (6 hands), Apex (-7), God (-8), Floor (-3)',
        filename: 'Torture_31_Level2_Score_Sheet.xlsx',
      },
      {
        level: 3,
        title: 'Level 3 Score Sheet',
        desc: 'Target 31 · Level 2 rules plus Press (2× Rel), Overbook (+1 into 3 hands), per-round Table Curse, Sextuple Splits',
        filename: 'Torture_31_Level3_Score_Sheet.xlsx',
      },
      {
        level: 'all',
        title: 'All Levels Score Sheet (Levels 0–3)',
        desc: 'Complete 8-tab workbook with separate Overview & Live Rounds sheets for Torture 31 Levels 0, 1, 2, and 3',
        filename: 'Torture_31_All_Levels_Score_Sheet.xlsx',
      },
    ],
  },
  {
    key: 'freebet',
    name: 'Torture Freebet',
    tagline: 'Free Splits & Doubles · Dealer 22 Push · Levels 2–3 Only',
    badge: 'Freebet',
    desc: 'Free splits on non-10 pairs (Hand 2 = Free Hand: Loss/Bust = +0), free doubles with loss shields, and table-wide Push (+1) on Dealer 22.',
    sheets: [
      {
        level: 2,
        title: 'Level 2 Score Sheet',
        desc: 'Free Splits on non-10 pairs (Free Hand = +0 on Loss/Bust), Free Doubles, Dealer 22 Push (+1), Quad Splits, Floor (-3)',
        filename: 'Torture_Freebet_Level2_Score_Sheet.xlsx',
      },
      {
        level: 3,
        title: 'Level 3 Score Sheet',
        desc: 'Free Splits & Doubles, Dealer 22 Push (+1), Press (2× Rel), Overbook (+1), and per-round Table Curses',
        filename: 'Torture_Freebet_Level3_Score_Sheet.xlsx',
      },
      {
        level: 'all',
        title: 'All Levels Score Sheet (Levels 2–3)',
        desc: 'Complete 4-tab workbook with separate Overview & Live Rounds sheets for Torture Freebet Levels 2 and 3',
        filename: 'Torture_Freebet_All_Levels_Score_Sheet.xlsx',
      },
    ],
  },
];

export function downloadScoreSheet(
  variantOrLevel: GameVariantKey | ScoreSheetKey,
  level?: ScoreSheetKey
): void {
  let v: GameVariantKey = 'standard';
  let l: ScoreSheetKey = 'all';

  if (typeof variantOrLevel === 'number' || variantOrLevel === 'all') {
    v = 'standard';
    l = variantOrLevel;
  } else {
    v = variantOrLevel;
    l = level ?? 'all';
  }

  const group = GAME_SHEETS_CATALOG.find((cat) => cat.key === v);
  const item = group?.sheets.find((entry) => entry.level === l);
  const filename = item?.filename || \`Torture_Blackjack_\${l === 'all' ? 'All_Levels' : \`Level\${l}\`}_Score_Sheet.xlsx\`;

  const a = document.createElement('a');
  a.href = \`/sheets/\${filename}\`;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
`;

  fs.writeFileSync(TS_OUT_PATH, tsContent, 'utf8');
  console.log('Successfully generated all 13 Excel workbooks and updated scoreSheetsDownload.ts!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
