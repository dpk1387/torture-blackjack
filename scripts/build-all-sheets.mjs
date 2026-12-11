import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const TS_OUT_PATH = path.resolve(__dirname, '../src/lib/scoreSheetsDownload.ts');

const MAX_PLAYERS = 8;
const MAX_ROUNDS = 50;
const DATA_START_ROW = 5;
const DATA_END_ROW = DATA_START_ROW + MAX_ROUNDS * MAX_PLAYERS - 1; // 404

const FONT_NAME = 'Noto Sans JP';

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

function addScoreboardStrip(lr, lastColLetter, includeFp = true) {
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
    cName.value = { formula: `Overview!F${ovRow}` };
    if (includeFp) {
      cScore.value = {
        formula: `IF(Overview!I${ovRow}="-","-",Overview!I${ovRow}&IF(Overview!H${ovRow}>0," ("&Overview!H${ovRow}&" FP)",""))`,
      };
    } else {
      cScore.value = { formula: `IF(Overview!H${ovRow}="-","-",Overview!H${ovRow})` };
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

  lr.mergeCells(`L1:${lastColLetter}2`);
  lr.getCell('L1').value =
    'Enter numbers (1, 2, etc.) in outcome cells only; leave blank otherwise. Final End Score = (Absolute or Prev Score) + Relative Score.';
  applyStyle(lr.getCell('L1'), {
    font: FONT_SB_NAME,
    fill: FILL_SCOREBOARD,
    border: BORDER_THIN,
    alignment: { horizontal: 'left', vertical: 'middle', wrapText: true },
  });
  lr.getRow(1).height = 20;
  lr.getRow(2).height = 22;
}

// ===========================================================================
// LEVEL 0 WORKBOOK
// ===========================================================================
async function buildLevel0() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Torture Blackjack';
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;

  const ov = wb.addWorksheet('Overview', { views: [{ state: 'frozen', ySplit: 2 }] });
  ov.mergeCells('B1:L1');
  ov.getCell('B1').value = 'Torture Blackjack — Level 0 Score Sheet';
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

  const LR = `'Live Rounds'`;
  const seatRange = `${LR}!$B$${DATA_START_ROW}:$B$${DATA_END_ROW}`;
  const scoreRange = `${LR}!$D$${DATA_START_ROW}:$D$${DATA_END_ROW}`;
  const sumCol = (col) => `SUMIFS(${LR}!$${col}$${DATA_START_ROW}:$${col}$${DATA_END_ROW},${seatRange},ROW()-2)`;

  for (let p = 1; p <= MAX_PLAYERS; p++) {
    const r = 2 + p;
    const seatIdx = `ROW()-2`;
    const playedCount = `COUNTIFS(${seatRange},${seatIdx},${scoreRange},">-999999")`;
    const latestIdx = `(${playedCount}-1)*${MAX_PLAYERS}+(${seatIdx})`;
    const rowData = [
      `P${p}`,
      { formula: `IF(H${r}="-","-",1+COUNTIFS($H$3:$H$10,"<"&H${r}))` },
      { formula: `IF(${seatIdx}>$D$3,"-",IF(${playedCount}=0,0,INDEX(${scoreRange},${latestIdx})))` },
      { formula: sumCol('F') },
      { formula: sumCol('G') },
      { formula: sumCol('I') },
      { formula: sumCol('J') },
    ];
    rowData.forEach((val, idx) => {
      const c = ov.getCell(r, 6 + idx);
      c.value = val;
      applyStyle(c, { font: idx === 0 || idx === 2 ? FONT_BOLD : FONT_BODY, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
    });
    ov.getRow(r).height = 21;
  }

  ov.mergeCells('B12:L12');
  ov.getCell('B12').value = 'Level 0 Rules Summary';
  applyStyle(ov.getCell('B12'), { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });
  const notes = [
    ['Head-to-Head vs Dealer', 'Players compete strictly against the Dealer. Lower scores are better.'],
    ['Scoring', 'Blackjack: =-1 (resets to -1; natural BJ beats 3+-card 21) · Push: =0 (resets to 0; tie or beat Dealer without BJ) · Loss: +1 · Bust: +1.'],
    ['No Double Entry', 'Enter 1 in only one outcome column per player per round (leave unused cells blank).'],
  ];
  notes.forEach(([title, desc], idx) => {
    const r = 13 + idx;
    ov.mergeCells(r, 2, r, 4);
    ov.mergeCells(r, 5, r, 12);
    ov.getCell(r, 2).value = title;
    ov.getCell(r, 5).value = desc;
    applyStyle(ov.getCell(r, 2), { font: FONT_BOLD, fill: FILL_TOTAL, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 5), { font: FONT_MUTED, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle', wrapText: true } });
    ov.getRow(r).height = 22;
  });

  const ovWidths = { 1: 3, 2: 18, 3: 10, 4: 10, 5: 3, 6: 12, 7: 10, 8: 10, 9: 12, 10: 10, 11: 10, 12: 10 };
  Object.entries(ovWidths).forEach(([col, w]) => { ov.getColumn(Number(col)).width = w; });

  const lr = wb.addWorksheet('Live Rounds', { views: [{ state: 'frozen', xSplit: 4, ySplit: 4 }] });
  addScoreboardStrip(lr, 'K', false);

  lr.mergeCells('A3:E3');
  lr.getCell('A3').value = 'ROUND & PLAYER STATUS';
  applyStyle(lr.getCell('A3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_CORE, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.mergeCells('F3:H3');
  lr.getCell('F3').value = 'ABSOLUTE (=) · Resolves 1st';
  applyStyle(lr.getCell('F3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_ABS, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.mergeCells('I3:K3');
  lr.getCell('I3').value = 'RELATIVE (+/-) · Resolves 2nd';
  applyStyle(lr.getCell('I3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_REL, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
  lr.getRow(3).height = 20;

  const colDefs = [
    { header: 'Round', width: 9, group: 'core' },
    { header: 'Seat', width: 8, group: 'core' },
    { header: 'Player', width: 14, group: 'core' },
    { header: 'End Score', width: 13, group: 'core' },
    { header: 'Dealer?', width: 11, group: 'core' },
    { header: 'Blackjack (=-1)', width: 16, group: 'abs' },
    { header: 'Push (=0)', width: 12, group: 'abs' },
    { header: 'Abs Score', width: 13, group: 'yellow' },
    { header: 'Loss (+1)', width: 12, group: 'rel' },
    { header: 'Bust (+1)', width: 12, group: 'rel' },
    { header: 'Rel Score', width: 13, group: 'yellow' },
  ];

  colDefs.forEach((def, idx) => {
    const col = idx + 1;
    lr.getColumn(col).width = def.width;
    const c = lr.getCell(4, col);
    c.value = def.header;
    const fill = def.group === 'yellow' ? FILL_YELLOW_HEADER : def.group === 'abs' ? FILL_SECTION_ABS : def.group === 'rel' ? FILL_SECTION_REL : FILL_SECTION_CORE;
    applyStyle(c, { font: FONT_HEADER, fill, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle', wrapText: true } });
  });
  lr.getRow(4).height = 26;

  for (let roundNum = 1; roundNum <= MAX_ROUNDS; roundNum++) {
    const isAlt = roundNum % 2 === 0;
    for (let seat = 1; seat <= MAX_PLAYERS; seat++) {
      const r = DATA_START_ROW + (roundNum - 1) * MAX_PLAYERS + (seat - 1);
      const prevRow = r - MAX_PLAYERS;
      const prevScore = roundNum === 1 ? '0' : `IF(ISNUMBER(D${prevRow}),D${prevRow},0)`;
      const inactive = `B${r}>Overview!$D$3`;
      const hasInput = `COUNT(F${r}:G${r},I${r}:J${r})>0`;

      const absFormula = `IF(OR(${inactive},NOT(${hasInput})),"",IF(N(F${r})>0,-1,IF(N(G${r})>0,0,"")))`;
      const relFormula = `IF(OR(${inactive},NOT(${hasInput})),"",N(I${r})+N(J${r}))`;
      const scoreFormula = `IF(OR(${inactive},NOT(${hasInput})),"",IF(ISNUMBER(H${r}),H${r},${prevScore})+IF(ISNUMBER(K${r}),K${r},0))`;
      const dealerFormula = `IF(${inactive},"",MOD(A${r}-B${r},Overview!$D$3)=0)`;
      const playerFormula = `IF(${inactive},"—",INDEX(Overview!$F$3:$F$10,B${r}))`;

      const vals = [
        roundNum,
        seat,
        { formula: playerFormula },
        { formula: scoreFormula },
        { formula: dealerFormula },
        null,
        null,
        { formula: absFormula },
        null,
        null,
        { formula: relFormula },
      ];
      vals.forEach((v, idx) => {
        const col = idx + 1;
        const c = lr.getCell(r, col);
        if (v !== null) c.value = v;
        const isY = colDefs[idx].group === 'yellow';
        applyStyle(c, {
          font: col === 3 || col === 4 || isY ? FONT_BOLD : FONT_BODY,
          fill: isY ? FILL_YELLOW : isAlt ? FILL_ALT_ROUND : undefined,
          border: seat === 1 ? BORDER_ROUND_TOP : BORDER_THIN,
          alignment: { horizontal: 'center', vertical: 'middle' },
        });
      });
      // Single-outcome prevention across F:G,I:J
      [6, 7, 9, 10].forEach((col) => {
        lr.getCell(r, col).dataValidation = {
          type: 'custom',
          allowBlank: true,
          formulae: [`COUNT($F${r}:$G${r},$I${r}:$J${r})<=1`],
          showErrorMessage: true,
          errorStyle: 'stop',
          errorTitle: 'Double Entry Blocked',
          error: 'Only one outcome can apply per round in Level 0.',
        };
      });
      lr.getRow(r).height = 19;
    }
  }

  lr.addConditionalFormatting({
    ref: `A${DATA_START_ROW}:K${DATA_END_ROW}`,
    rules: [
      {
        type: 'expression',
        formulae: [`$B${DATA_START_ROW}>Overview!$D$3`],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFF3F4F6' } }, font: { color: { argb: 'FFCBD5E1' } } },
      },
    ],
  });

  return Buffer.from(await wb.xlsx.writeBuffer());
}

// ===========================================================================
// LEVEL 1 WORKBOOK
// ===========================================================================
async function buildLevel1() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Torture Blackjack';
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;

  const ov = wb.addWorksheet('Overview', { views: [{ state: 'frozen', ySplit: 2 }] });
  ov.mergeCells('B1:P1');
  ov.getCell('B1').value = 'Torture Blackjack — Level 1 Score Sheet';
  applyStyle(ov.getCell('B1'), { font: FONT_TITLE, alignment: { horizontal: 'left', vertical: 'middle' } });
  ov.getRow(1).height = 26;

  ['', 'Start', 'Current'].forEach((txt, idx) => {
    const c = ov.getCell(2, 2 + idx);
    c.value = txt;
    applyStyle(c, { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle' } });
  });

  [['LFS', 4, { formula: 'C3' }], ['Players', 5, 5]].forEach(([label, s, curr], idx) => {
    const r = 3 + idx;
    ov.getCell(r, 2).value = label;
    ov.getCell(r, 3).value = s;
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

  const LR = `'Live Rounds'`;
  const seatRange = `${LR}!$B$${DATA_START_ROW}:$B$${DATA_END_ROW}`;
  const scoreRange = `${LR}!$D$${DATA_START_ROW}:$D$${DATA_END_ROW}`;
  const fpRange = `${LR}!$G$${DATA_START_ROW}:$G$${DATA_END_ROW}`;
  const sumCol = (col) => `SUMIFS(${LR}!$${col}$${DATA_START_ROW}:$${col}$${DATA_END_ROW},${seatRange},ROW()-2)`;

  for (let p = 1; p <= MAX_PLAYERS; p++) {
    const r = 2 + p;
    const seatIdx = `ROW()-2`;
    const playedCount = `COUNTIFS(${seatRange},${seatIdx},${scoreRange},">-999999")`;
    const latestIdx = `(${playedCount}-1)*${MAX_PLAYERS}+(${seatIdx})`;
    const rowData = [
      `P${p}`,
      { formula: `IF(J${r}="-","-",1+COUNTIFS($J$3:$J$10,"<"&J${r})+COUNTIFS($J$3:$J$10,J${r},$H$3:$H$10,"<"&H${r}))` },
      { formula: `IF(${seatIdx}>$D$4,"-",SUMIFS(${fpRange},${seatRange},${seatIdx}))` },
      { formula: `IF(${seatIdx}>$D$4,"-",IF(${playedCount}=0,0,INDEX(${scoreRange},${latestIdx})))` },
      { formula: `IF(${seatIdx}>$D$4,"-",H${r}+I${r})` },
      { formula: sumCol('I') },
      { formula: sumCol('J') },
      { formula: sumCol('K') },
      { formula: sumCol('M') },
      { formula: sumCol('N') },
      { formula: sumCol('H') },
    ];
    rowData.forEach((val, idx) => {
      const c = ov.getCell(r, 6 + idx);
      c.value = val;
      applyStyle(c, { font: idx === 0 || idx === 2 || idx === 4 ? FONT_BOLD : FONT_BODY, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
    });
    ov.getRow(r).height = 21;
  }

  ov.mergeCells('B12:P12');
  ov.getCell('B12').value = 'Level 1 Rules Summary';
  applyStyle(ov.getCell('B12'), { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });
  const notes = [
    ['Fold (0) & Junk-Blind', 'Enter 1 in Fold (0) to exit at 0 change (carries Score & Armed forward). Cannot fold as Dealer or with negative score; causes Junk-Blind next round.'],
    ['1. Abs (=) & 2. Rel (+)', 'Blackjack: =-2 per BJ · Win: =-1 per Win · Push: =0 (Push skipped if BJ or Win applies) · Loss: +1 · Bust: +1.'],
    ['Forfeits & Ranking', 'Ranked by FP + Score sum (lower FP breaks ties). Reaching >= LFS arms a Forfeit; returning <= 0 triggers it and adds cumulative FP (e.g. 1 + 2 + 3 = 6 FP).'],
  ];
  notes.forEach(([title, desc], idx) => {
    const r = 13 + idx;
    ov.mergeCells(r, 2, r, 4);
    ov.mergeCells(r, 5, r, 16);
    ov.getCell(r, 2).value = title;
    ov.getCell(r, 5).value = desc;
    applyStyle(ov.getCell(r, 2), { font: FONT_BOLD, fill: FILL_TOTAL, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 5), { font: FONT_MUTED, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle', wrapText: true } });
    ov.getRow(r).height = 24;
  });

  const ovWidths = { 1: 3, 2: 20, 3: 10, 4: 10, 5: 3, 6: 12, 7: 8, 8: 8, 9: 9, 10: 9, 11: 11, 12: 9, 13: 9, 14: 9, 15: 9, 16: 9 };
  Object.entries(ovWidths).forEach(([col, w]) => { ov.getColumn(Number(col)).width = w; });

  const lr = wb.addWorksheet('Live Rounds', { views: [{ state: 'frozen', xSplit: 4, ySplit: 4 }] });
  addScoreboardStrip(lr, 'O', true);

  lr.mergeCells('A3:H3');
  lr.getCell('A3').value = 'ROUND & PLAYER STATUS';
  applyStyle(lr.getCell('A3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_CORE, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.mergeCells('I3:L3');
  lr.getCell('I3').value = 'ABSOLUTE (=) · Resolves 1st (Enter numbers)';
  applyStyle(lr.getCell('I3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_ABS, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.mergeCells('M3:O3');
  lr.getCell('M3').value = 'RELATIVE (+/-) · Resolves 2nd (Enter numbers)';
  applyStyle(lr.getCell('M3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_REL, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
  lr.getRow(3).height = 20;

  const colDefs = [
    { header: 'Round', width: 9, group: 'core' },
    { header: 'Seat', width: 8, group: 'core' },
    { header: 'Player', width: 14, group: 'core' },
    { header: 'End Score', width: 13, group: 'core' },
    { header: 'Dealer?', width: 10, group: 'core' },
    { header: 'Armed?', width: 10, group: 'core' },
    { header: 'FP', width: 8, group: 'yellow' },
    { header: 'Fold (0)', width: 10, group: 'core' },
    { header: 'Blackjack (=-2)', width: 16, group: 'abs' },
    { header: 'Win (=-1)', width: 12, group: 'abs' },
    { header: 'Push (=0)', width: 12, group: 'abs' },
    { header: 'Abs Score', width: 13, group: 'yellow' },
    { header: 'Loss (+1)', width: 12, group: 'rel' },
    { header: 'Bust (+1)', width: 12, group: 'rel' },
    { header: 'Rel Score', width: 13, group: 'yellow' },
  ];

  colDefs.forEach((def, idx) => {
    const col = idx + 1;
    lr.getColumn(col).width = def.width;
    const c = lr.getCell(4, col);
    c.value = def.header;
    const fill = def.group === 'yellow' ? FILL_YELLOW_HEADER : def.group === 'abs' ? FILL_SECTION_ABS : def.group === 'rel' ? FILL_SECTION_REL : FILL_SECTION_CORE;
    applyStyle(c, { font: FONT_HEADER, fill, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle', wrapText: true } });
  });
  lr.getRow(4).height = 26;

  for (let roundNum = 1; roundNum <= MAX_ROUNDS; roundNum++) {
    const isAlt = roundNum % 2 === 0;
    for (let seat = 1; seat <= MAX_PLAYERS; seat++) {
      const r = DATA_START_ROW + (roundNum - 1) * MAX_PLAYERS + (seat - 1);
      const prevRow = r - MAX_PLAYERS;
      const prevScore = roundNum === 1 ? '0' : `IF(ISNUMBER(D${prevRow}),D${prevRow},0)`;
      const prevArmed = roundNum === 1 ? 'FALSE' : `IF(F${prevRow}=TRUE,TRUE,FALSE)`;
      const prevFPCount = roundNum === 1 ? '0' : `COUNTIFS($B$${DATA_START_ROW}:B${r - 1},B${r},$G$${DATA_START_ROW}:G${r - 1},">0")`;
      const inactive = `B${r}>Overview!$D$4`;
      const hasInput = `OR(N(H${r})>0,COUNT(I${r}:K${r},M${r}:N${r})>0)`;

      // Level 1 Priority Rule: Fold carries prev score/armed; otherwise if BJ or Win applies, Push does not apply
      const absFormula = `IF(OR(${inactive},NOT(${hasInput}),N(H${r})>0),"",IF(OR(N(I${r})>0,N(J${r})>0),-2*N(I${r})-N(J${r}),IF(N(K${r})>0,0,"")))`;
      const relFormula = `IF(OR(${inactive},NOT(${hasInput}),N(H${r})>0),"",N(M${r})+N(N${r}))`;
      const scoreFormula = `IF(OR(${inactive},NOT(${hasInput})),"",IF(N(H${r})>0,${prevScore},IF(ISNUMBER(L${r}),L${r},${prevScore})+IF(ISNUMBER(O${r}),O${r},0)))`;
      const armedFormula = `IF(D${r}="","",IF(N(H${r})>0,${prevArmed},IF(D${r}>=Overview!$D$3,TRUE,IF(AND(${prevArmed},D${r}<=0),FALSE,${prevArmed}))))`;
      const fpFormula = `IF(D${r}="","",IF(N(H${r})>0,0,IF(AND(${prevArmed},D${r}<=0),${prevFPCount}+1,0)))`;
      const dealerFormula = `IF(${inactive},"",MOD(A${r}-B${r},Overview!$D$4)=0)`;
      const playerFormula = `IF(${inactive},"—",INDEX(Overview!$F$3:$F$10,B${r}))`;

      const vals = [
        roundNum, seat, { formula: playerFormula }, { formula: scoreFormula }, { formula: dealerFormula },
        { formula: armedFormula }, { formula: fpFormula }, null,
        null, null, null, { formula: absFormula },
        null, null, { formula: relFormula },
      ];
      vals.forEach((v, idx) => {
        const col = idx + 1;
        const c = lr.getCell(r, col);
        if (v !== null) c.value = v;
        const isY = colDefs[idx].group === 'yellow';
        applyStyle(c, {
          font: col === 3 || col === 4 || isY ? FONT_BOLD : FONT_BODY,
          fill: isY ? FILL_YELLOW : isAlt ? FILL_ALT_ROUND : undefined,
          border: seat === 1 ? BORDER_ROUND_TOP : BORDER_THIN,
          alignment: { horizontal: 'center', vertical: 'middle' },
        });
      });

      // Fold (H, col 8): cannot fold as Dealer or with negative score or combine with outcomes
      lr.getCell(r, 8).dataValidation = {
        type: 'custom',
        allowBlank: true,
        formulae: [`OR(N($H${r})=0,AND($E${r}=FALSE,${prevScore}>=0,COUNT($I${r}:$K${r},$M${r}:$N${r})=0))`],
        showErrorMessage: true,
        errorStyle: 'stop',
        errorTitle: 'Invalid Fold Entry',
        error: 'Dealer and negative-score players cannot fold, and Fold cannot be combined with other outcomes.',
      };
      // Prevent Push if Fold, BJ, or Win is entered
      lr.getCell(r, 11).dataValidation = {
        type: 'custom',
        allowBlank: true,
        formulae: [`OR(ISBLANK(K${r}),AND(N(H${r})=0,N(I${r})=0,N(J${r})=0))`],
        showErrorMessage: true,
        errorStyle: 'stop',
        errorTitle: 'Push Not Allowed',
        error: 'In Level 1, Push does not apply when Fold, Blackjack, or Win is scored.',
      };
      // Prevent BJ, Win, Loss, Bust if Fold is entered
      [
        [9, 'I'],
        [10, 'J'],
        [13, 'M'],
        [14, 'N'],
      ].forEach(([col, letter]) => {
        lr.getCell(r, col).dataValidation = {
          type: 'custom',
          allowBlank: true,
          formulae: [`OR(ISBLANK(${letter}${r}),N($H${r})=0)`],
          showErrorMessage: true,
          errorStyle: 'stop',
          errorTitle: 'Conflicting Fold Entry',
          error: 'Cannot score round outcomes on a Folded row.',
        };
      });
      lr.getRow(r).height = 19;
    }
  }

  lr.addConditionalFormatting({
    ref: `A${DATA_START_ROW}:O${DATA_END_ROW}`,
    rules: [
      {
        type: 'expression',
        formulae: [`$B${DATA_START_ROW}>Overview!$D$4`],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFF3F4F6' } }, font: { color: { argb: 'FFCBD5E1' } } },
      },
    ],
  });

  return Buffer.from(await wb.xlsx.writeBuffer());
}

// ===========================================================================
// LEVEL 2 WORKBOOK (Wide Single/Two-Line Row 4, Abs + Rel, Double-Entry Guard)
// ===========================================================================
async function buildLevel2() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Torture Blackjack';
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;

  const ov = wb.addWorksheet('Overview', { views: [{ state: 'frozen', ySplit: 2 }] });
  ov.mergeCells('B1:T1');
  ov.getCell('B1').value = 'Torture Blackjack — Level 2 Score Sheet';
  applyStyle(ov.getCell('B1'), { font: FONT_TITLE, alignment: { horizontal: 'left', vertical: 'middle' } });
  ov.getRow(1).height = 26;

  ['', 'Start', 'Current'].forEach((txt, idx) => {
    const c = ov.getCell(2, 2 + idx);
    c.value = txt;
    applyStyle(c, { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle' } });
  });

  const configRows = [
    ['LFS', 4, { formula: 'C3' }],
    ['HFS', 7, { formula: 'C4' }],
    ['Players', 5, 5],
    ['Standard Floor', -3, { formula: 'C6' }],
  ];
  configRows.forEach(([label, s, curr], idx) => {
    const r = 3 + idx;
    ov.getCell(r, 2).value = label;
    ov.getCell(r, 3).value = s;
    ov.getCell(r, 4).value = curr;
    applyStyle(ov.getCell(r, 2), { font: FONT_BOLD, fill: FILL_TOTAL, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 3), { font: FONT_BODY, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 4), { font: FONT_BOLD, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
  });

  const ovHeaders = [
    'Player', 'Rank', 'FP', 'Score', 'Active Floor',
    'Quad Split', 'Blackjack', 'Win', 'Push', 'Loss', 'Bust',
    'Dealer No-BJ Win', 'Lose to No-BJ Dealer', 'Breakthroughs', 'Fold',
  ];
  ovHeaders.forEach((title, idx) => {
    const c = ov.getCell(2, 6 + idx);
    c.value = title;
    applyStyle(c, { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle', wrapText: true } });
  });
  ov.getRow(2).height = 28;

  const LR = `'Live Rounds'`;
  const seatRange = `${LR}!$B$${DATA_START_ROW}:$B$${DATA_END_ROW}`;
  const scoreRange = `${LR}!$D$${DATA_START_ROW}:$D$${DATA_END_ROW}`;
  const fpRange = `${LR}!$G$${DATA_START_ROW}:$G$${DATA_END_ROW}`;
  const floorRange = `${LR}!$I$${DATA_START_ROW}:$I$${DATA_END_ROW}`;
  const btRange = `${LR}!$AE$${DATA_START_ROW}:$AE$${DATA_END_ROW}`;
  const sumCol = (col) => `SUMIFS(${LR}!$${col}$${DATA_START_ROW}:$${col}$${DATA_END_ROW},${seatRange},ROW()-2)`;

  for (let p = 1; p <= MAX_PLAYERS; p++) {
    const r = 2 + p;
    const seatIdx = `ROW()-2`;
    const playedCount = `COUNTIFS(${seatRange},${seatIdx},${scoreRange},">-999999")`;
    const latestIdx = `(${playedCount}-1)*${MAX_PLAYERS}+(${seatIdx})`;
    const rowData = [
      `P${p}`,
      { formula: `IF(I${r}="-","-",1+COUNTIFS($H$3:$H$10,"<"&H${r})+COUNTIFS($H$3:$H$10,H${r},$I$3:$I$10,"<"&I${r}))` },
      { formula: `IF(${seatIdx}>$D$5,"-",SUMIFS(${fpRange},${seatRange},${seatIdx}))` },
      { formula: `IF(${seatIdx}>$D$5,"-",IF(${playedCount}=0,0,INDEX(${scoreRange},${latestIdx})))` },
      { formula: `IF(${seatIdx}>$D$5,"-",IF(${playedCount}=0,$D$6,INDEX(${floorRange},${latestIdx})))` },
      { formula: `${sumCol('K')}&"-"&${sumCol('L')}&"-"&${sumCol('M')}` },
      { formula: `${sumCol('P')}&"-"&${sumCol('R')}&"-"&${sumCol('S')}` },
      { formula: `${sumCol('U')}&"-"&${sumCol('V')}` },
      { formula: `${sumCol('W')}&"-"&${sumCol('X')}` },
      { formula: `${sumCol('AB')}&"-"&${sumCol('AC')}` },
      { formula: `${sumCol('Y')}&"-"&${sumCol('Z')}` },
      { formula: sumCol('T') },
      { formula: sumCol('AA') },
      { formula: `COUNTIFS(${seatRange},${seatIdx},${btRange},TRUE)` },
      { formula: sumCol('J') },
    ];
    rowData.forEach((val, idx) => {
      const c = ov.getCell(r, 6 + idx);
      c.value = val;
      applyStyle(c, { font: idx === 0 || idx === 2 || idx === 3 ? FONT_BOLD : FONT_BODY, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
    });
    ov.getRow(r).height = 21;
  }

  ov.mergeCells('B12:T12');
  ov.getCell('B12').value = 'How to Use This Sheet & Level 2 Scoring Order';
  applyStyle(ov.getCell('B12'), { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });

  const notes = [
    ['Fold (0) & Junk-Blind', 'Enter 1 in Fold (0) to exit at 0 change (carries Score, Armed, and Floor forward). Cannot fold as Dealer or with score < 0; causes Junk-Blind next round.'],
    ['Double-Entry Prevention', 'Fold (0), Two Blackjacks (=-4), Quad Split, Sole BJ (-3), BJ (-2), Apex/God, and Dealer-only/Player-only columns block invalid entries and highlight red if pasted.'],
    ['1. Absolute (=) First', 'Two Blackjacks (=-4, Breakthrough), Quad Split (=(L-W); True Sweep 4-0-0 =-5; Freefall 0-0-4 =MAX(LFS, prev+3); optional Apex =-7, God =-8).'],
    ['2. Relative (+/-) Second', 'Push (+0), 2× Push (+0), Sole BJ (-3), BJ (-2), Dealer No-BJ Win (-2), Double Win (-2), Win (-1), Double Bust (+2), Bust (+1), Lose No-BJ Dealer (+2), Double Loss (+2), Loss (+1).'],
    ['3. Negative Floor (-3) & FP', 'Standard Floor (-3) caps how negative you can go unless relaxed by Breakthrough. Reaching >= HFS triggers HF immediately (+FP, =0). Ranked by FP first, then Score.'],
  ];
  notes.forEach(([title, desc], idx) => {
    const r = 13 + idx;
    ov.mergeCells(r, 2, r, 4);
    ov.mergeCells(r, 5, r, 20);
    ov.getCell(r, 2).value = title;
    ov.getCell(r, 5).value = desc;
    applyStyle(ov.getCell(r, 2), { font: FONT_BOLD, fill: FILL_TOTAL, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 5), { font: FONT_MUTED, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle', wrapText: true } });
    ov.getRow(r).height = idx >= 2 ? 28 : 24;
  });

  const ovWidths = {
    1: 3, 2: 20, 3: 10, 4: 10, 5: 3,
    6: 12, 7: 8, 8: 8, 9: 9, 10: 13, 11: 12,
    12: 14, 13: 10, 14: 10, 15: 10, 16: 10, 17: 17, 18: 19, 19: 14, 20: 9,
  };
  Object.entries(ovWidths).forEach(([col, w]) => { ov.getColumn(Number(col)).width = w; });

  const lr = wb.addWorksheet('Live Rounds', { views: [{ state: 'frozen', xSplit: 4, ySplit: 4 }] });
  addScoreboardStrip(lr, 'AE', true);

  lr.mergeCells('A3:J3');
  lr.getCell('A3').value = 'ROUND & PLAYER STATUS';
  applyStyle(lr.getCell('A3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_CORE, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.mergeCells('K3:Q3');
  lr.getCell('K3').value = 'ABSOLUTE (=) · Sets Base Score (Enter numbers, leave blank otherwise)';
  applyStyle(lr.getCell('K3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_ABS, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.mergeCells('R3:AD3');
  lr.getCell('R3').value = 'RELATIVE (+/-) · Always Adds to Base Score (Enter numbers, leave blank otherwise)';
  applyStyle(lr.getCell('R3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_REL, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.getCell('AE3').value = 'Status';
  applyStyle(lr.getCell('AE3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_CORE, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
  lr.getRow(3).height = 20;

  // Wide widths so Row 4 never wraps to 3 lines!
  const colDefs = [
    { header: 'Round', width: 9, group: 'core' },
    { header: 'Seat', width: 8, group: 'core' },
    { header: 'Player', width: 13, group: 'core' },
    { header: 'End Score', width: 12, group: 'core' },
    { header: 'Dealer?', width: 10, group: 'core' },
    { header: 'Armed?', width: 10, group: 'core' },
    { header: 'FP', width: 8, group: 'yellow' },
    { header: 'HF?', width: 8, group: 'yellow' },
    { header: 'Floor', width: 9, group: 'core' },
    { header: 'Fold (0)', width: 10, group: 'core' },

    { header: 'Quad W', width: 10, group: 'abs' },
    { header: 'Quad P', width: 10, group: 'abs' },
    { header: 'Quad L', width: 10, group: 'abs' },
    { header: 'Apex (=-7)', width: 13, group: 'abs' },
    { header: 'God (=-8)', width: 12, group: 'abs' },
    { header: 'Two Blackjacks\n(=-4)', width: 17, group: 'abs' },
    { header: 'Abs Score', width: 12, group: 'yellow' },

    { header: 'Sole BJ\n(-3)', width: 12, group: 'rel' },
    { header: 'BJ (-2)', width: 11, group: 'rel' },
    { header: 'Dealer No-BJ\nWin (-2)', width: 17, group: 'rel' },
    { header: 'Double Win\n(-2)', width: 14, group: 'rel' },
    { header: 'Win (-1)', width: 11, group: 'rel' },
    { header: '2× Push\n(+0)', width: 12, group: 'rel' },
    { header: 'Push (+0)', width: 11, group: 'rel' },
    { header: 'Double Bust\n(+2)', width: 15, group: 'rel' },
    { header: 'Bust (+1)', width: 12, group: 'rel' },
    { header: 'Lose No-BJ\nDealer (+2)', width: 16, group: 'rel' },
    { header: 'Double Loss\n(+2)', width: 15, group: 'rel' },
    { header: 'Loss (+1)', width: 12, group: 'rel' },
    { header: 'Rel Score', width: 12, group: 'yellow' },

    { header: 'BT?', width: 8, group: 'core' },
  ];

  colDefs.forEach((def, idx) => {
    const col = idx + 1;
    lr.getColumn(col).width = def.width;
    const c = lr.getCell(4, col);
    c.value = def.header;
    const fill = def.group === 'yellow' ? FILL_YELLOW_HEADER : def.group === 'abs' ? FILL_SECTION_ABS : def.group === 'rel' ? FILL_SECTION_REL : FILL_SECTION_CORE;
    applyStyle(c, { font: FONT_HEADER, fill, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle', wrapText: true } });
  });
  lr.getRow(4).height = 28; // Clean 1-2 line max height!

  for (let roundNum = 1; roundNum <= MAX_ROUNDS; roundNum++) {
    const isAltRound = roundNum % 2 === 0;
    for (let seat = 1; seat <= MAX_PLAYERS; seat++) {
      const r = DATA_START_ROW + (roundNum - 1) * MAX_PLAYERS + (seat - 1);
      const prevRow = r - MAX_PLAYERS;

      const prevScore = roundNum === 1 ? '0' : `IF(ISNUMBER(D${prevRow}),D${prevRow},0)`;
      const prevFloor = roundNum === 1 ? 'Overview!$D$6' : `IF(ISNUMBER(I${prevRow}),I${prevRow},Overview!$D$6)`;
      const prevArmed = roundNum === 1 ? 'FALSE' : `IF(F${prevRow}=TRUE,TRUE,FALSE)`;
      const prevFPCount = roundNum === 1 ? '0' : `COUNTIFS($B$${DATA_START_ROW}:B${r - 1},B${r},$G$${DATA_START_ROW}:G${r - 1},">0")`;

      const hasInput = `OR(N(J${r})>0,COUNT(K${r}:P${r},R${r}:AC${r})>0)`;
      const inactive = `B${r}>Overview!$D$5`;

      const btFormula = `IF(OR(${inactive},NOT(${hasInput})),"",IF(N(J${r})>0,FALSE,OR(N(P${r})>0,AND(N(K${r})=4,N(L${r})=0,N(M${r})=0),N(N${r})>0,N(O${r})>0)))`;

      const absFormula = `IF(OR(${inactive},NOT(${hasInput}),N(J${r})>0),"",IF(N(O${r})>0,-8,IF(N(N${r})>0,-7,IF(SUM(K${r}:M${r})>0,IF(AND(N(K${r})=4,N(L${r})=0,N(M${r})=0),-5,IF(AND(N(K${r})=0,N(L${r})=0,N(M${r})=4),MAX(Overview!$D$3,${prevScore}+3),N(M${r})-N(K${r}))),IF(N(P${r})>0,-4,"")))))`;

      // Mutually-exclusive Blackjack/Quad/Two-BJ/Fold guard in Rel Score; Push (+0) & 2× Push (+0) add 0
      const bjGuardTerm = `IF(N(R${r})>0,-3,-2*N(S${r}))`;
      const relFormula = `IF(OR(${inactive},NOT(${hasInput}),N(J${r})>0),"",IF(OR(N(P${r})>0,SUM(K${r}:M${r})>0),0,${bjGuardTerm}-2*N(T${r})-2*N(U${r})-N(V${r})+2*N(Y${r})+N(Z${r})+2*N(AA${r})+2*N(AB${r})+N(AC${r})))`;

      // Always Base + Relative! (Base = Abs Score Q if present, else Prev Score)
      const rawScore = `(IF(ISNUMBER(Q${r}),Q${r},${prevScore})+IF(ISNUMBER(AD${r}),AD${r},0))`;
      const clampedScore = `IF(AE${r}=TRUE,${rawScore},MAX(${prevFloor},${rawScore}))`;
      const hfFormula = `IF(OR(${inactive},NOT(${hasInput})),"",IF(N(J${r})>0,FALSE,(${clampedScore})>=Overview!$D$4))`;
      const scoreFormula = `IF(OR(${inactive},NOT(${hasInput})),"",IF(N(J${r})>0,${prevScore},IF(H${r}=TRUE,0,${clampedScore})))`;
      const floorFormula = `IF(D${r}="","",IF(N(J${r})>0,${prevFloor},IF(D${r}>=Overview!$D$6,Overview!$D$6,IF(AE${r}=TRUE,MIN(${prevFloor},D${r}),${prevFloor}))))`;
      const armedFormula = `IF(D${r}="","",IF(N(J${r})>0,${prevArmed},IF(H${r}=TRUE,FALSE,IF(D${r}>=Overview!$D$3,TRUE,IF(AND(${prevArmed},D${r}<=0),FALSE,${prevArmed})))))`;
      const fpFormula = `IF(D${r}="","",IF(N(J${r})>0,0,IF(OR(H${r}=TRUE,AND(${prevArmed},D${r}<=0)),${prevFPCount}+1,0)))`;
      const dealerFormula = `IF(${inactive},"",MOD(A${r}-B${r},Overview!$D$5)=0)`;
      const playerFormula = `IF(${inactive},"—",INDEX(Overview!$F$3:$F$10,B${r}))`;

      const rowValues = [
        roundNum, seat, { formula: playerFormula }, { formula: scoreFormula }, { formula: dealerFormula },
        { formula: armedFormula }, { formula: fpFormula }, { formula: hfFormula }, { formula: floorFormula }, null,
        null, null, null, null, null, null, { formula: absFormula },
        null, null, null, null, null, null, null, null, null, null, null, null, { formula: relFormula },
        { formula: btFormula },
      ];

      rowValues.forEach((val, idx) => {
        const col = idx + 1;
        const c = lr.getCell(r, col);
        if (val !== null) c.value = val;
        const isYellow = colDefs[idx].group === 'yellow';
        const fill = isYellow ? FILL_YELLOW : isAltRound ? FILL_ALT_ROUND : undefined;
        applyStyle(c, {
          font: col === 3 || col === 4 || isYellow ? FONT_BOLD : FONT_BODY,
          fill,
          border: seat === 1 ? BORDER_ROUND_TOP : BORDER_THIN,
          alignment: { horizontal: 'center', vertical: 'middle' },
        });
      });

      // Double-entry Data Validations:
      // 0) Fold (J, col 10) -> non-dealer, non-negative score, no other entries
      lr.getCell(r, 10).dataValidation = {
        type: 'custom',
        allowBlank: true,
        formulae: [`OR(N($J${r})=0,AND($E${r}=FALSE,${prevScore}>=0,COUNT($K${r}:$P${r},$R${r}:$AC${r})=0))`],
        showErrorMessage: true,
        errorStyle: 'stop',
        errorTitle: 'Invalid Fold Entry',
        error: 'Dealer and negative-score players cannot fold, and Fold cannot be combined with other outcomes.',
      };
      // 1) Blackjack tiers P (16) & R:S (18..19) -> at most 1 filled, and cannot combine with Fold or Quad Split
      [16, 18, 19].forEach((col) => {
        lr.getCell(r, col).dataValidation = {
          type: 'custom',
          allowBlank: true,
          formulae: [`AND(COUNT($P${r},$R${r}:$S${r})<=1,N($J${r})=0,SUM($K${r}:$M${r})=0)`],
          showErrorMessage: true,
          errorStyle: 'stop',
          errorTitle: 'Conflicting Blackjack Entry',
          error: 'Pick only one Blackjack tier and do not combine with Fold or Quad Split.',
        };
      });
      // 2) Apex / God (N:O, cols 14..15) -> at most 1, only on Quad 4-0-0, and no Fold
      [14, 15].forEach((col) => {
        lr.getCell(r, col).dataValidation = {
          type: 'custom',
          allowBlank: true,
          formulae: [`AND(COUNT($N${r}:$O${r})<=1,N($K${r})=4,N($L${r})=0,N($M${r})=0,N($J${r})=0)`],
          showErrorMessage: true,
          errorStyle: 'stop',
          errorTitle: 'Invalid Apex / God Entry',
          error: 'Apex and God require Quad W = 4 (0 P, 0 L) and are mutually exclusive.',
        };
      });
      // 3) Dealer No-BJ Win (T, col 20) -> only when Dealer? is TRUE and not Fold/Quad/Two-BJs
      lr.getCell(r, 20).dataValidation = {
        type: 'custom',
        allowBlank: true,
        formulae: [`AND($E${r}=TRUE,N($J${r})=0,N($P${r})=0,SUM($K${r}:$M${r})=0)`],
        showErrorMessage: true,
        errorStyle: 'stop',
        errorTitle: 'Dealer Only',
        error: 'Dealer No-BJ Win only applies to the Dealer on a standard hand.',
      };
      // 4) Lose to No-BJ Dealer (AA, col 27) -> only when Dealer? is FALSE and not Fold/Quad/Two-BJs
      lr.getCell(r, 27).dataValidation = {
        type: 'custom',
        allowBlank: true,
        formulae: [`AND($E${r}=FALSE,N($J${r})=0,N($P${r})=0,SUM($K${r}:$M${r})=0)`],
        showErrorMessage: true,
        errorStyle: 'stop',
        errorTitle: 'Players Only',
        error: 'Only non-Dealer standard hands can Lose to No-BJ Dealer.',
      };

      lr.getRow(r).height = 19;
    }
  }

  lr.addConditionalFormatting({
    ref: `A${DATA_START_ROW}:AE${DATA_END_ROW}`,
    rules: [
      {
        type: 'expression',
        formulae: [`$B${DATA_START_ROW}>Overview!$D$5`],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFF3F4F6' } }, font: { color: { argb: 'FFCBD5E1' } } },
      },
    ],
  });

  // Visual red warning if someone pastes conflicting BJ tiers
  lr.addConditionalFormatting({
    ref: `R${DATA_START_ROW}:S${DATA_END_ROW}`,
    rules: [
      {
        type: 'expression',
        formulae: [`COUNT($P${DATA_START_ROW},$R${DATA_START_ROW}:$S${DATA_START_ROW})>1`],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFFECACA' } }, font: { color: { argb: 'FF991B1B' }, bold: true } },
      },
    ],
  });

  return Buffer.from(await wb.xlsx.writeBuffer());
}

// ===========================================================================
// LEVEL 3 WORKBOOK (Level 2 + Press, Overbook, Table Curse in 7-step order)
// ===========================================================================
async function buildLevel3() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Torture Blackjack';
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;

  const ov = wb.addWorksheet('Overview', { views: [{ state: 'frozen', ySplit: 2 }] });
  ov.mergeCells('B1:W1');
  ov.getCell('B1').value = 'Torture Blackjack — Level 3 Score Sheet';
  applyStyle(ov.getCell('B1'), { font: FONT_TITLE, alignment: { horizontal: 'left', vertical: 'middle' } });
  ov.getRow(1).height = 26;

  ['', 'Start', 'Current'].forEach((txt, idx) => {
    const c = ov.getCell(2, 2 + idx);
    c.value = txt;
    applyStyle(c, { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle' } });
  });

  const configRows = [
    ['LFS', 4, { formula: 'C3' }],
    ['HFS', 7, { formula: 'C4' }],
    ['Players', 5, 5],
    ['Standard Floor', -3, { formula: 'C6' }],
  ];
  configRows.forEach(([label, s, curr], idx) => {
    const r = 3 + idx;
    ov.getCell(r, 2).value = label;
    ov.getCell(r, 3).value = s;
    ov.getCell(r, 4).value = curr;
    applyStyle(ov.getCell(r, 2), { font: FONT_BOLD, fill: FILL_TOTAL, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 3), { font: FONT_BODY, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 4), { font: FONT_BOLD, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
  });

  const ovHeaders = [
    'Player', 'Rank', 'FP', 'Score', 'Active Floor',
    'Quad Split', 'Blackjack', 'Win', 'Push', 'Loss', 'Bust',
    'Dealer No-BJ Win', 'Lose to No-BJ Dealer', 'Breakthroughs', 'Fold',
    'Presses', 'Overbooks', 'Curse Net',
  ];
  ovHeaders.forEach((title, idx) => {
    const c = ov.getCell(2, 6 + idx);
    c.value = title;
    applyStyle(c, { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle', wrapText: true } });
  });
  ov.getRow(2).height = 28;

  const LR = `'Live Rounds'`;
  const seatRange = `${LR}!$B$${DATA_START_ROW}:$B$${DATA_END_ROW}`;
  const scoreRange = `${LR}!$D$${DATA_START_ROW}:$D$${DATA_END_ROW}`;
  const fpRange = `${LR}!$G$${DATA_START_ROW}:$G$${DATA_END_ROW}`;
  const floorRange = `${LR}!$I$${DATA_START_ROW}:$I$${DATA_END_ROW}`;
  const btRange = `${LR}!$AH$${DATA_START_ROW}:$AH$${DATA_END_ROW}`;
  const sumCol = (col) => `SUMIFS(${LR}!$${col}$${DATA_START_ROW}:$${col}$${DATA_END_ROW},${seatRange},ROW()-2)`;

  for (let p = 1; p <= MAX_PLAYERS; p++) {
    const r = 2 + p;
    const seatIdx = `ROW()-2`;
    const playedCount = `COUNTIFS(${seatRange},${seatIdx},${scoreRange},">-999999")`;
    const latestIdx = `(${playedCount}-1)*${MAX_PLAYERS}+(${seatIdx})`;
    const rowData = [
      `P${p}`,
      { formula: `IF(I${r}="-","-",1+COUNTIFS($H$3:$H$10,"<"&H${r})+COUNTIFS($H$3:$H$10,H${r},$I$3:$I$10,"<"&I${r}))` },
      { formula: `IF(${seatIdx}>$D$5,"-",SUMIFS(${fpRange},${seatRange},${seatIdx}))` },
      { formula: `IF(${seatIdx}>$D$5,"-",IF(${playedCount}=0,0,INDEX(${scoreRange},${latestIdx})))` },
      { formula: `IF(${seatIdx}>$D$5,"-",IF(${playedCount}=0,$D$6,INDEX(${floorRange},${latestIdx})))` },
      { formula: `${sumCol('K')}&"-"&${sumCol('L')}&"-"&${sumCol('M')}` },
      { formula: `${sumCol('P')}&"-"&${sumCol('R')}&"-"&${sumCol('S')}` },
      { formula: `${sumCol('U')}&"-"&${sumCol('V')}` },
      { formula: `${sumCol('W')}&"-"&${sumCol('X')}` },
      { formula: `${sumCol('AB')}&"-"&${sumCol('AC')}` },
      { formula: `${sumCol('Y')}&"-"&${sumCol('Z')}` },
      { formula: sumCol('T') },
      { formula: sumCol('AA') },
      { formula: `COUNTIFS(${seatRange},${seatIdx},${btRange},TRUE)` },
      { formula: sumCol('J') },
      { formula: sumCol('AE') },
      { formula: sumCol('AF') },
      { formula: sumCol('AG') },
    ];
    rowData.forEach((val, idx) => {
      const c = ov.getCell(r, 6 + idx);
      c.value = val;
      applyStyle(c, { font: idx === 0 || idx === 2 || idx === 3 ? FONT_BOLD : FONT_BODY, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
    });
    ov.getRow(r).height = 21;
  }

  ov.mergeCells('B12:W12');
  ov.getCell('B12').value = 'How to Use This Sheet & Level 3 7-Step Scoring Order';
  applyStyle(ov.getCell('B12'), { font: FONT_HEADER, fill: FILL_HEADER, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });

  const notes = [
    ['Fold (0) & Junk-Blind', 'Enter 1 in Fold (0) to exit at 0 change (voids Press; carries Score, Armed, Floor). Cannot fold as Dealer or with score < 0; causes Junk-Blind next round.'],
    ['1. Abs (=) & 2. Rel (+/-)', 'Absolute (=) resolves first (Quad Splits, Two Blackjacks =-4 if NOT Overbooked). Relative (+/-) resolves next (Wins, Losses, Busts, Push +0).'],
    ['3. Press (2× Rel)', 'Enter 1 in Press to double Relative (+/-) modifiers (blocked at <= Standard Floor -3; voided on Fold; never doubles Abs, Overbook, or Curse).'],
    ['4. Overbook (+1)', 'Enter 1 in Overbook for non-Dealer universal split (+1 score penalty). Overbook hands cannot claim Two Blackjacks (=-4).'],
    ['5. Curse · 6. Floor · 7. FP', 'Enter signed Curse delta (♠/♦/♣ Push: +1, ♥ Bonus: -1), then Floor/Breakthrough clamp and Forfeit/HFS checks apply. Ranked by FP first, then Score.'],
  ];
  notes.forEach(([title, desc], idx) => {
    const r = 13 + idx;
    ov.mergeCells(r, 2, r, 4);
    ov.mergeCells(r, 5, r, 23);
    ov.getCell(r, 2).value = title;
    ov.getCell(r, 5).value = desc;
    applyStyle(ov.getCell(r, 2), { font: FONT_BOLD, fill: FILL_TOTAL, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle' } });
    applyStyle(ov.getCell(r, 5), { font: FONT_MUTED, border: BORDER_THIN, alignment: { horizontal: 'left', vertical: 'middle', wrapText: true } });
    ov.getRow(r).height = 26;
  });

  const ovWidths = {
    1: 3, 2: 20, 3: 10, 4: 10, 5: 3,
    6: 12, 7: 8, 8: 8, 9: 9, 10: 13, 11: 12,
    12: 14, 13: 10, 14: 10, 15: 10, 16: 10, 17: 17, 18: 19, 19: 14, 20: 9,
    21: 10, 22: 11, 23: 11,
  };
  Object.entries(ovWidths).forEach(([col, w]) => { ov.getColumn(Number(col)).width = w; });

  const lr = wb.addWorksheet('Live Rounds', { views: [{ state: 'frozen', xSplit: 4, ySplit: 4 }] });
  addScoreboardStrip(lr, 'AH', true);

  lr.mergeCells('A3:J3');
  lr.getCell('A3').value = 'ROUND & PLAYER STATUS';
  applyStyle(lr.getCell('A3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_CORE, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.mergeCells('K3:Q3');
  lr.getCell('K3').value = '1. ABSOLUTE (=) · Base Score';
  applyStyle(lr.getCell('K3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_ABS, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.mergeCells('R3:AD3');
  lr.getCell('R3').value = '2. RELATIVE (+/-) · Before Press';
  applyStyle(lr.getCell('R3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_REL, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.mergeCells('AE3:AG3');
  lr.getCell('AE3').value = '3–5. LEVEL 3 MODIFIERS (Press, Overbook, Curse)';
  applyStyle(lr.getCell('AE3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_L3, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });

  lr.getCell('AH3').value = 'Status';
  applyStyle(lr.getCell('AH3'), { font: FONT_SUBHEADER, fill: FILL_SECTION_CORE, border: BORDER_THIN, alignment: { horizontal: 'center', vertical: 'middle' } });
  lr.getRow(3).height = 20;

  const colDefs = [
    { header: 'Round', width: 9, group: 'core' },
    { header: 'Seat', width: 8, group: 'core' },
    { header: 'Player', width: 13, group: 'core' },
    { header: 'End Score', width: 12, group: 'core' },
    { header: 'Dealer?', width: 10, group: 'core' },
    { header: 'Armed?', width: 10, group: 'core' },
    { header: 'FP', width: 8, group: 'yellow' },
    { header: 'HF?', width: 8, group: 'yellow' },
    { header: 'Floor', width: 9, group: 'core' },
    { header: 'Fold (0)', width: 10, group: 'core' },

    { header: 'Quad W', width: 10, group: 'abs' },
    { header: 'Quad P', width: 10, group: 'abs' },
    { header: 'Quad L', width: 10, group: 'abs' },
    { header: 'Apex (=-7)', width: 13, group: 'abs' },
    { header: 'God (=-8)', width: 12, group: 'abs' },
    { header: 'Two Blackjacks\n(=-4)', width: 17, group: 'abs' },
    { header: 'Abs Score', width: 12, group: 'yellow' },

    { header: 'Sole BJ\n(-3)', width: 12, group: 'rel' },
    { header: 'BJ (-2)', width: 11, group: 'rel' },
    { header: 'Dealer No-BJ\nWin (-2)', width: 17, group: 'rel' },
    { header: 'Double Win\n(-2)', width: 14, group: 'rel' },
    { header: 'Win (-1)', width: 11, group: 'rel' },
    { header: '2× Push\n(+0)', width: 12, group: 'rel' },
    { header: 'Push (+0)', width: 11, group: 'rel' },
    { header: 'Double Bust\n(+2)', width: 15, group: 'rel' },
    { header: 'Bust (+1)', width: 12, group: 'rel' },
    { header: 'Lose No-BJ\nDealer (+2)', width: 16, group: 'rel' },
    { header: 'Double Loss\n(+2)', width: 15, group: 'rel' },
    { header: 'Loss (+1)', width: 12, group: 'rel' },
    { header: 'Rel Score', width: 12, group: 'yellow' },

    { header: 'Press\n(2× Rel)', width: 11, group: 'l3' },
    { header: 'Overbook\n(+1)', width: 11, group: 'l3' },
    { header: 'Curse\n(-/+)', width: 10, group: 'l3' },
    { header: 'BT?', width: 8, group: 'core' },
  ];

  colDefs.forEach((def, idx) => {
    const col = idx + 1;
    lr.getColumn(col).width = def.width;
    const c = lr.getCell(4, col);
    c.value = def.header;
    const fill = def.group === 'yellow'
      ? FILL_YELLOW_HEADER
      : def.group === 'abs'
        ? FILL_SECTION_ABS
        : def.group === 'rel'
          ? FILL_SECTION_REL
          : def.group === 'l3'
            ? FILL_SECTION_L3
            : FILL_SECTION_CORE;
    applyStyle(c, { font: FONT_HEADER, fill, border: BORDER_MED_BOTTOM, alignment: { horizontal: 'center', vertical: 'middle', wrapText: true } });
  });
  lr.getRow(4).height = 28;

  for (let roundNum = 1; roundNum <= MAX_ROUNDS; roundNum++) {
    const isAltRound = roundNum % 2 === 0;
    for (let seat = 1; seat <= MAX_PLAYERS; seat++) {
      const r = DATA_START_ROW + (roundNum - 1) * MAX_PLAYERS + (seat - 1);
      const prevRow = r - MAX_PLAYERS;

      const prevScore = roundNum === 1 ? '0' : `IF(ISNUMBER(D${prevRow}),D${prevRow},0)`;
      const prevFloor = roundNum === 1 ? 'Overview!$D$6' : `IF(ISNUMBER(I${prevRow}),I${prevRow},Overview!$D$6)`;
      const prevArmed = roundNum === 1 ? 'FALSE' : `IF(F${prevRow}=TRUE,TRUE,FALSE)`;
      const prevFPCount = roundNum === 1 ? '0' : `COUNTIFS($B$${DATA_START_ROW}:B${r - 1},B${r},$G$${DATA_START_ROW}:G${r - 1},">0")`;

      const hasInput = `OR(N(J${r})>0,COUNT(K${r}:P${r},R${r}:AC${r},AE${r}:AG${r})>0)`;
      const inactive = `B${r}>Overview!$D$5`;

      const btFormula = `IF(OR(${inactive},NOT(${hasInput})),"",IF(N(J${r})>0,FALSE,OR(AND(N(P${r})>0,N(AF${r})=0),AND(N(K${r})=4,N(L${r})=0,N(M${r})=0),N(N${r})>0,N(O${r})>0)))`;
      const absFormula = `IF(OR(${inactive},NOT(${hasInput}),N(J${r})>0),"",IF(N(O${r})>0,-8,IF(N(N${r})>0,-7,IF(SUM(K${r}:M${r})>0,IF(AND(N(K${r})=4,N(L${r})=0,N(M${r})=0),-5,IF(AND(N(K${r})=0,N(L${r})=0,N(M${r})=4),MAX(Overview!$D$3,${prevScore}+3),N(M${r})-N(K${r}))),IF(AND(N(P${r})>0,N(AF${r})=0),-4,"")))))`;

      const bjGuardTerm = `IF(N(R${r})>0,-3,-2*N(S${r}))`;
      const relFormula = `IF(OR(${inactive},NOT(${hasInput}),N(J${r})>0),"",IF(OR(AND(N(P${r})>0,N(AF${r})=0),SUM(K${r}:M${r})>0),0,${bjGuardTerm}-2*N(T${r})-2*N(U${r})-N(V${r})+2*N(Y${r})+N(Z${r})+2*N(AA${r})+2*N(AB${r})+N(AC${r})))`;

      const pressMult = `IF(AND(N(AE${r})>0,${prevScore}>Overview!$D$6),2,1)`;
      const overbookVal = `IF(AND(N(AF${r})>0,$E${r}=FALSE),1,0)`;
      const curseVal = `N(AG${r})`;

      const rawScore = `(IF(ISNUMBER(Q${r}),Q${r},${prevScore})+IF(ISNUMBER(AD${r}),AD${r},0)*${pressMult}+${overbookVal}+${curseVal})`;
      const clampedScore = `IF(AH${r}=TRUE,${rawScore},MAX(${prevFloor},${rawScore}))`;
      const hfFormula = `IF(OR(${inactive},NOT(${hasInput})),"",IF(N(J${r})>0,FALSE,(${clampedScore})>=Overview!$D$4))`;
      const scoreFormula = `IF(OR(${inactive},NOT(${hasInput})),"",IF(N(J${r})>0,${prevScore},IF(H${r}=TRUE,0,${clampedScore})))`;
      const floorFormula = `IF(D${r}="","",IF(N(J${r})>0,${prevFloor},IF(D${r}>=Overview!$D$6,Overview!$D$6,IF(AH${r}=TRUE,MIN(${prevFloor},D${r}),${prevFloor}))))`;
      const armedFormula = `IF(D${r}="","",IF(N(J${r})>0,${prevArmed},IF(H${r}=TRUE,FALSE,IF(D${r}>=Overview!$D$3,TRUE,IF(AND(${prevArmed},D${r}<=0),FALSE,${prevArmed})))))`;
      const fpFormula = `IF(D${r}="","",IF(N(J${r})>0,0,IF(OR(H${r}=TRUE,AND(${prevArmed},D${r}<=0)),${prevFPCount}+1,0)))`;
      const dealerFormula = `IF(${inactive},"",MOD(A${r}-B${r},Overview!$D$5)=0)`;
      const playerFormula = `IF(${inactive},"—",INDEX(Overview!$F$3:$F$10,B${r}))`;

      const rowValues = [
        roundNum, seat, { formula: playerFormula }, { formula: scoreFormula }, { formula: dealerFormula },
        { formula: armedFormula }, { formula: fpFormula }, { formula: hfFormula }, { formula: floorFormula }, null,
        null, null, null, null, null, null, { formula: absFormula },
        null, null, null, null, null, null, null, null, null, null, null, null, { formula: relFormula },
        null, null, null, { formula: btFormula },
      ];

      rowValues.forEach((val, idx) => {
        const col = idx + 1;
        const c = lr.getCell(r, col);
        if (val !== null) c.value = val;
        const isYellow = colDefs[idx].group === 'yellow';
        const fill = isYellow ? FILL_YELLOW : isAltRound ? FILL_ALT_ROUND : undefined;
        applyStyle(c, {
          font: col === 3 || col === 4 || isYellow ? FONT_BOLD : FONT_BODY,
          fill,
          border: seat === 1 ? BORDER_ROUND_TOP : BORDER_THIN,
          alignment: { horizontal: 'center', vertical: 'middle' },
        });
      });

      lr.getCell(r, 10).dataValidation = {
        type: 'custom',
        allowBlank: true,
        formulae: [`OR(N($J${r})=0,AND($E${r}=FALSE,${prevScore}>=0,COUNT($K${r}:$P${r},$R${r}:$AC${r},$AE${r}:$AG${r})=0))`],
        showErrorMessage: true,
        errorStyle: 'stop',
        errorTitle: 'Invalid Fold Entry',
        error: 'Dealer and negative-score players cannot fold, and Fold cannot be combined with Press or other outcomes.',
      };
      [16, 18, 19].forEach((col) => {
        lr.getCell(r, col).dataValidation = {
          type: 'custom',
          allowBlank: true,
          formulae: [`AND(COUNT($P${r},$R${r}:$S${r})<=1,N($J${r})=0,SUM($K${r}:$M${r})=0)`],
          showErrorMessage: true,
          errorStyle: 'stop',
          errorTitle: 'Conflicting Blackjack Entry',
          error: 'Pick only one Blackjack tier and do not combine with Fold or Quad Split.',
        };
      });
      [14, 15].forEach((col) => {
        lr.getCell(r, col).dataValidation = {
          type: 'custom',
          allowBlank: true,
          formulae: [`AND(COUNT($N${r}:$O${r})<=1,N($K${r})=4,N($L${r})=0,N($M${r})=0,N($J${r})=0)`],
          showErrorMessage: true,
          errorStyle: 'stop',
          errorTitle: 'Invalid Apex / God Entry',
          error: 'Apex and God require Quad W = 4 (0 P, 0 L) and are mutually exclusive.',
        };
      });
      lr.getCell(r, 20).dataValidation = {
        type: 'custom',
        allowBlank: true,
        formulae: [`AND($E${r}=TRUE,N($J${r})=0,N($P${r})=0,SUM($K${r}:$M${r})=0)`],
        showErrorMessage: true,
        errorStyle: 'stop',
        errorTitle: 'Dealer Only',
        error: 'Dealer No-BJ Win only applies to the Dealer on a standard hand.',
      };
      lr.getCell(r, 27).dataValidation = {
        type: 'custom',
        allowBlank: true,
        formulae: [`AND($E${r}=FALSE,N($J${r})=0,N($P${r})=0,SUM($K${r}:$M${r})=0)`],
        showErrorMessage: true,
        errorStyle: 'stop',
        errorTitle: 'Players Only',
        error: 'Only non-Dealer standard hands can Lose to No-BJ Dealer.',
      };
      lr.getCell(r, 31).dataValidation = {
        type: 'custom',
        allowBlank: true,
        formulae: [`OR(N($AE${r})=0,AND(${prevScore}>Overview!$D$6,N($J${r})=0))`],
        showErrorMessage: true,
        errorStyle: 'stop',
        errorTitle: 'Press Not Allowed',
        error: 'Cannot Press at or below Standard Floor, or on a Folded row.',
      };
      lr.getCell(r, 32).dataValidation = {
        type: 'custom',
        allowBlank: true,
        formulae: [`OR(N($AF${r})=0,AND($E${r}=FALSE,N($J${r})=0,N($P${r})=0))`],
        showErrorMessage: true,
        errorStyle: 'stop',
        errorTitle: 'Invalid Overbook Entry',
        error: 'Dealer cannot Overbook, and Overbook cannot combine with Fold or Two Blackjacks.',
      };

      lr.getRow(r).height = 19;
    }
  }

  lr.addConditionalFormatting({
    ref: `A${DATA_START_ROW}:AH${DATA_END_ROW}`,
    rules: [
      {
        type: 'expression',
        formulae: [`$B${DATA_START_ROW}>Overview!$D$5`],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFF3F4F6' } }, font: { color: { argb: 'FFCBD5E1' } } },
      },
    ],
  });

  lr.addConditionalFormatting({
    ref: `R${DATA_START_ROW}:S${DATA_END_ROW}`,
    rules: [
      {
        type: 'expression',
        formulae: [`COUNT($P${DATA_START_ROW},$R${DATA_START_ROW}:$S${DATA_START_ROW})>1`],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFFECACA' } }, font: { color: { argb: 'FF991B1B' }, bold: true } },
      },
    ],
  });

  return Buffer.from(await wb.xlsx.writeBuffer());
}

async function run() {
  const [b0, b1, b2, b3] = await Promise.all([buildLevel0(), buildLevel1(), buildLevel2(), buildLevel3()]);

  fs.writeFileSync(path.join(PUBLIC_DIR, 'Torture_Blackjack_Level0_Score_Sheet.xlsx'), b0);
  fs.writeFileSync(path.join(PUBLIC_DIR, 'Torture_Blackjack_Level1_Score_Sheet.xlsx'), b1);
  fs.writeFileSync(path.join(PUBLIC_DIR, 'Torture_Blackjack_Level2_Score_Sheet.xlsx'), b2);
  fs.writeFileSync(path.join(PUBLIC_DIR, 'Torture_Blackjack_Level3_Score_Sheet.xlsx'), b3);

  const tsContent = `// Auto-generated by scripts/build-all-sheets.mjs
const SHEETS_BASE64: Record<0 | 1 | 2 | 3, { filename: string; data: string }> = {
  0: {
    filename: 'Torture_Blackjack_Level0_Score_Sheet.xlsx',
    data: '${b0.toString('base64')}',
  },
  1: {
    filename: 'Torture_Blackjack_Level1_Score_Sheet.xlsx',
    data: '${b1.toString('base64')}',
  },
  2: {
    filename: 'Torture_Blackjack_Level2_Score_Sheet.xlsx',
    data: '${b2.toString('base64')}',
  },
  3: {
    filename: 'Torture_Blackjack_Level3_Score_Sheet.xlsx',
    data: '${b3.toString('base64')}',
  },
};

export function downloadScoreSheet(level: 0 | 1 | 2 | 3): void {
  const entry = SHEETS_BASE64[level];
  if (!entry) return;
  const binary = atob(entry.data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = entry.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
`;

  fs.writeFileSync(TS_OUT_PATH, tsContent, 'utf8');
  console.log('Generated all 4 score sheets and', TS_OUT_PATH);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
