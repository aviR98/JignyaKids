import { File } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { COLOR_SPECS } from '@/engine/puzzleGenerator';
import { selectMissedSkillsForWorksheet, type MasteryRecord } from '@/engine/srsEngine';
import { palette, pdfPalette } from '@/theme/tokens';

export type WorksheetOptions = {
  nickname: string;
  ageBand: string;
  records: MasteryRecord[];
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildWorksheetActivityHtml(record: MasteryRecord, index: number): string {
  const label = escapeHtml(record.skillLabel);
  const domain = escapeHtml(record.domain.toUpperCase());

  let practiceArea = `
    <div class="trace-box">
      <span class="guide-text">${label} &nbsp;·&nbsp; ${label}</span>
    </div>
  `;

  if (record.domain === 'addition') {
    const m = /^math-add-(\d+)-plus-(\d+)$/.exec(record.skillId);
    const a = m ? Math.min(10, Number(m[1])) : 3;
    const b = m ? Math.min(10, Number(m[2])) : 2;
    const leftDots = Array.from({ length: a }, () => '<span class="dot"></span>').join('');
    const rightDots = Array.from({ length: b }, () => '<span class="dot dot-sky"></span>').join('');
    practiceArea = `
      <div class="dots-row">
        <span class="dot-group">${leftDots}</span>
        <span class="op">+</span>
        <span class="dot-group">${rightDots}</span>
        <span class="prompt-note">= _____</span>
      </div>
    `;
  } else if (record.domain === 'counting') {
    const m = /^count-dots-(\d+)$/.exec(record.skillId);
    const count = m ? Math.min(12, Number(m[1])) : 4;
    const dots = Array.from({ length: count }, () => '<span class="dot"></span>').join('');
    practiceArea = `
      <div class="dots-row">
        <span class="dot-group">${dots}</span>
        <span class="prompt-note">Count &amp; write: _____</span>
      </div>
    `;
  } else if (record.domain === 'colors') {
    const m = /^color-match-([a-z]+)$/.exec(record.skillId);
    const spec = COLOR_SPECS.find((c) => c.id === m?.[1]);
    const hex = spec ? spec.hex : palette.primary;
    practiceArea = `
      <div class="shapes-row">
        <div class="swatch" style="background:${hex};"></div>
        <div class="shape circle"></div>
        <div class="shape square"></div>
        <span class="prompt-note">Color the circle ${escapeHtml(spec?.name ?? 'to match')}!</span>
      </div>
    `;
  } else if (record.domain === 'shapes') {
    const shapeKind = /^shape-sort-([a-z]+)$/.exec(record.skillId)?.[1] ?? 'circle';
    const stroke = palette.text;
    let svg = `<circle cx="24" cy="24" r="18" fill="none" stroke="${stroke}" stroke-width="3" stroke-dasharray="5 4" />`;
    if (shapeKind === 'square') {
      svg = `<rect x="7" y="7" width="34" height="34" rx="6" fill="none" stroke="${stroke}" stroke-width="3" stroke-dasharray="5 4" />`;
    } else if (shapeKind === 'triangle') {
      svg = `<polygon points="24,6 42,40 6,40" fill="none" stroke="${stroke}" stroke-width="3" stroke-dasharray="5 4" />`;
    } else if (shapeKind === 'diamond') {
      svg = `<polygon points="24,4 42,24 24,44 6,24" fill="none" stroke="${stroke}" stroke-width="3" stroke-dasharray="5 4" />`;
    } else if (shapeKind === 'star') {
      svg = `<polygon points="24,4 30,17 44,18 33,28 36,42 24,35 12,42 15,28 4,18 18,17" fill="none" stroke="${stroke}" stroke-width="3" stroke-dasharray="4 3" />`;
    }
    practiceArea = `
      <div class="shapes-row">
        <svg width="48" height="48" viewBox="0 0 48 48">${svg}</svg>
        <svg width="48" height="48" viewBox="0 0 48 48">${svg}</svg>
        <span class="prompt-note">Trace both ${escapeHtml(shapeKind)}s!</span>
      </div>
    `;
  } else if (record.domain === 'phonics') {
    const digraph = label.includes('CH') ? 'CH' : label.includes('TH') ? 'TH' : label.includes('ST') ? 'ST' : 'SH';
    practiceArea = `
      <div class="trace-box">
        <span class="guide-text">${digraph} &nbsp;&nbsp; ${digraph} &nbsp;&nbsp; ${digraph}</span>
      </div>
    `;
  } else if (record.domain === 'tracing') {
    const char = record.skillId.split('-').pop()?.toUpperCase() ?? 'A';
    const safeChar = escapeHtml(char === 'CIRCLE' ? 'O' : char);
    practiceArea = `
      <div class="trace-box">
        <span class="guide-text">${safeChar} &nbsp;&nbsp; ${safeChar} &nbsp;&nbsp; ${safeChar}</span>
      </div>
    `;
  }

  return `
    <div class="activity-card">
      <div class="activity-meta">
        <span class="badge">${index + 1}. ${domain}</span>
        <span class="review-note">Ease: ${record.easinessFactor.toFixed(1)} · Next review: ${Math.max(1, record.intervalDays)}d</span>
      </div>
      <h3>${label}</h3>
      ${practiceArea}
    </div>
  `;
}

/**
 * Generates a 1-page printable A4 HTML worksheet tailored to the child's actual SM-2 skills.
 */
export function buildWorksheetHtml({
  nickname,
  ageBand,
  records,
}: WorksheetOptions): string {
  const safeName = escapeHtml(nickname.trim() || 'Little Explorer');
  const safeAge = escapeHtml(ageBand);
  const selected = selectMissedSkillsForWorksheet(records, 5);
  const dateLabel = escapeHtml(
    new Date().toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
  );

  const cardsHtml =
    selected.length > 0
      ? selected.map((r, i) => buildWorksheetActivityHtml(r, i)).join('\n')
      : `
        <div class="activity-card">
          <div class="activity-meta"><span class="badge">WARM-UP</span></div>
          <h3>Starter Play Page</h3>
          <div class="shapes-row">
            <div class="shape circle"></div>
            <div class="shape square"></div>
            <svg width="42" height="42" viewBox="0 0 48 48"><polygon points="24,6 42,40 6,40" fill="none" stroke="${palette.text}" stroke-width="3" stroke-dasharray="5 4" /></svg>
            <span class="prompt-note">Trace each shape slowly with a crayon!</span>
          </div>
        </div>
        <div class="activity-card">
          <div class="activity-meta"><span class="badge">TRACING</span></div>
          <h3>Write the letters A, B and number 1</h3>
          <div class="trace-box"><span class="guide-text">A &nbsp; A &nbsp; · &nbsp; B &nbsp; B &nbsp; · &nbsp; 1 &nbsp; 1</span></div>
        </div>
      `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>JignyaKids Practice Sheet</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: ${palette.text};
      background: ${palette.canvasWarm};
      margin: 0;
      padding: 16px;
    }
    .sheet {
      background: ${palette.surface};
      border: 3px solid ${pdfPalette.paperBorder};
      border-radius: 24px;
      padding: 20px 24px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px dashed ${palette.primary};
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .brand { font-size: 24px; font-weight: 800; color: ${palette.text}; margin: 0; }
    .subtitle { font-size: 13px; color: ${palette.textMuted}; margin: 2px 0 0; }
    .pill {
      background: ${palette.primary};
      color: ${palette.primaryText};
      font-weight: 800;
      font-size: 12px;
      padding: 6px 12px;
      border-radius: 999px;
    }
    .activity-card {
      background: ${palette.canvasSky};
      border: 2px solid ${pdfPalette.paperCardSky};
      border-radius: 16px;
      padding: 12px 14px;
      margin-bottom: 12px;
      page-break-inside: avoid;
    }
    .activity-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
    }
    .badge {
      background: ${palette.magic};
      color: ${palette.magicText};
      font-size: 10px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 999px;
      letter-spacing: 0.4px;
    }
    .review-note { font-size: 10px; color: ${palette.textMuted}; }
    h3 { margin: 4px 0 8px; font-size: 16px; color: ${palette.text}; }
    .trace-box {
      border: 2px dashed ${palette.sky};
      border-radius: 12px;
      background: ${palette.surface};
      padding: 14px;
      text-align: center;
    }
    .guide-text {
      font-size: 26px;
      letter-spacing: 4px;
      color: ${palette.guideStroke};
      font-weight: 700;
    }
    .shapes-row, .dots-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      background: ${palette.surface};
      border-radius: 12px;
      padding: 12px 14px;
      border: 1.5px solid ${pdfPalette.paperBorder};
    }
    .dot-group { display: inline-flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .op { font-size: 20px; font-weight: 800; color: ${palette.text}; }
    .swatch { width: 34px; height: 34px; border-radius: 999px; border: 2px solid ${palette.text}; }
    .shape { width: 34px; height: 34px; border: 2.5px dashed ${palette.text}; }
    .circle { border-radius: 999px; }
    .square { border-radius: 6px; }
    .dot {
      width: 18px; height: 18px; border-radius: 999px;
      background: ${palette.play}; display: inline-block;
    }
    .dot-sky { background: ${palette.sky}; }
    .prompt-note { font-size: 13px; color: ${pdfPalette.paperNoteText}; font-weight: 700; margin-left: auto; }
    .footer {
      margin-top: 14px;
      padding-top: 10px;
      border-top: 2px dashed ${pdfPalette.paperBorder};
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: ${palette.textMuted};
    }
    .stars { font-size: 18px; color: ${palette.primaryTextOnLight}; letter-spacing: 6px; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <h1 class="brand">JignyaKids Practice Sheet</h1>
        <p class="subtitle">Explorer: <strong>${safeName}</strong> · Age band: ${safeAge} · ${dateLabel}</p>
      </div>
      <div class="pill">100% On-Device</div>
    </div>
    ${cardsHtml}
    <div class="footer">
      <span>Generated offline from spaced-repetition notes · Zero PII leaves this device.</span>
      <span class="stars">&#9734; &#9734; &#9734;</span>
    </div>
  </div>
</body>
</html>`;
}

export function deleteTempFileBestEffort(uri: string): void {
  if (process.env.EXPO_OS === 'web') return;
  try {
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Non-fatal temp cache cleanup.
  }
}

export async function generateWorksheetPdf(
  options: WorksheetOptions,
): Promise<{ uri: string }> {
  const html = buildWorksheetHtml(options);
  const { uri } = await Print.printToFileAsync({
    html,
    base64: false,
  });
  return { uri };
}

/**
 * Generates and shares the 1-page printable PDF worksheet, cleaning up the temp file afterwards.
 * On static web where Sharing isn't available, invokes the browser Print dialog cleanly.
 */
export async function generateAndShareWorksheetPdf(
  options: WorksheetOptions,
): Promise<{ shared: boolean; printedWeb?: boolean }> {
  if (process.env.EXPO_OS === 'web') {
    const html = buildWorksheetHtml(options);
    await Print.printAsync({ html });
    return { shared: false, printedWeb: true };
  }

  const { uri } = await generateWorksheetPdf(options);
  try {
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Share JignyaKids Practice Sheet',
        UTI: 'com.adobe.pdf',
      });
      return { shared: true };
    }
    return { shared: false };
  } finally {
    deleteTempFileBestEffort(uri);
  }
}
