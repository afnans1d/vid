import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import {
  ASSETS,
  MASTER_AUDIO_URL,
  MIRATH_COLORS,
  SLIDES,
  TOTAL_PRESENTATION_DURATION_SEC,
  computeSlide8Progress,
  computeVisionPillarProgress,
  toArabicDigits,
} from '../data/slides';

export interface ExportProgress {
  percent: number;
  currentTime: number;
  duration: number;
  slideTitle: string;
  slideIndex: number;
  totalSlides: number;
  phaseLabel: string;
}

export interface ExportController {
  cancel: () => void;
  finishEarly: () => void;
}

const LOGICAL_W = 1280;
const LOGICAL_H = 720;
const EXPORT_W = 1920;
const EXPORT_H = 1080;
const EXPORT_SCALE = EXPORT_W / LOGICAL_W;
const EXPORT_FPS = 30;
const SLIDE_ENTER_SEC = 0.9;
const SLIDE_EXIT_SEC = 0.5;
const BG_CROSSFADE_SEC = 2.0;

const FONT_DISPLAY = '"Thmanyah Serif Display", "Thmanyah Sans", serif';
const FONT_EDITORIAL = '"Thmanyah Serif Text", "Thmanyah Sans", serif';
const FONT_SANS = '"Thmanyah Sans", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_SAMPLE = 'برنامج ميراث النسائي ١٢٣٤٥٦٧٨٩٠ 0123456789 ٪،.ﷺ';

// Exact Framer Motion cubic-bezier(0.22, 1, 0.36, 1) curve for identical calm pacing
function createCubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  return (t: number): number => {
    const clamped = Math.min(1, Math.max(0, t));
    if (clamped === 0 || clamped === 1) return clamped;
    let u = clamped;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(u) - clamped;
      const dx = sampleDX(u);
      if (Math.abs(err) < 1e-5 || Math.abs(dx) < 1e-6) break;
      u -= err / dx;
      u = Math.min(1, Math.max(0, u));
    }
    return sampleY(u);
  };
}

const easeCalm = createCubicBezier(0.22, 1, 0.36, 1);
const easeExit = createCubicBezier(0.4, 0, 0.6, 1);

async function loadThmanyahFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const specs = [
    '300 24px "Thmanyah Sans"',
    '400 24px "Thmanyah Sans"',
    '500 24px "Thmanyah Sans"',
    '700 24px "Thmanyah Sans"',
    '900 24px "Thmanyah Sans"',
    '400 32px "Thmanyah Serif Display"',
    '500 32px "Thmanyah Serif Display"',
    '700 48px "Thmanyah Serif Display"',
    '900 48px "Thmanyah Serif Display"',
    '400 22px "Thmanyah Serif Text"',
    '500 22px "Thmanyah Serif Text"',
    '700 24px "Thmanyah Serif Text"',
  ];
  await Promise.allSettled(specs.map((spec) => document.fonts.load(spec, FONT_SAMPLE)));
  await document.fonts.ready;
}

function warmupCanvasFonts(ctx: CanvasRenderingContext2D): void {
  const specs = [
    `400 18px ${FONT_SANS}`,
    `500 18px ${FONT_SANS}`,
    `700 24px ${FONT_SANS}`,
    `500 22px ${FONT_EDITORIAL}`,
    `700 24px ${FONT_EDITORIAL}`,
    `700 48px ${FONT_DISPLAY}`,
  ];
  ctx.save();
  ctx.globalAlpha = 0.01;
  specs.forEach((spec) => {
    ctx.font = spec;
    ctx.fillText(FONT_SAMPLE, -500, -500);
  });
  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') await img.decode();
      } catch {
        // Ignore decode warning if image already loaded
      }
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Pre-render blurred painting per background ONCE for fast 30fps true frosted matte glass
function buildBlurredBackdropCache(
  images: Record<string, HTMLImageElement | null>
): Record<string, HTMLCanvasElement> {
  const cache: Record<string, HTMLCanvasElement> = {};
  const uniqueBgs = Array.from(new Set(SLIDES.map((s) => s.background)));
  for (const bgUrl of uniqueBgs) {
    const img = images[bgUrl];
    if (!img) continue;
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = 270;
    const bctx = c.getContext('2d');
    if (!bctx) continue;
    bctx.filter = 'blur(16px) saturate(145%) brightness(1.04)';
    drawCoverImage(bctx, img, -24, -24, c.width + 48, c.height + 48, 1.0);
    bctx.filter = 'none';
    cache[bgUrl] = c;
  }
  return cache;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource & { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number },
  x: number,
  y: number,
  w: number,
  h: number,
  scale = 1,
  panX = 0,
  panY = 0
) {
  const natW = img.naturalWidth || img.width || 1;
  const natH = img.naturalHeight || img.height || 1;
  const imgRatio = natW / Math.max(1, natH);
  const boxRatio = w / Math.max(1, h);
  let drawW = w;
  let drawH = h;
  if (imgRatio > boxRatio) {
    drawH = h * scale;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * scale;
    drawH = drawW / imgRatio;
  }
  const dx = x + (w - drawW) / 2 + panX;
  const dy = y + (h - drawH) / 2 + panY;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawContainImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let drawW = w;
  let drawH = h;
  if (imgRatio > boxRatio) {
    drawW = w;
    drawH = w / imgRatio;
  } else {
    drawH = h;
    drawW = h * imgRatio;
  }
  const dx = x + (w - drawW) / 2;
  const dy = y + (h - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function wrapArabicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  align: CanvasTextAlign = 'center',
  maxLines = 6
): number {
  ctx.textAlign = align;
  ctx.direction = 'rtl';
  const lines = wrapArabicText(ctx, text, maxWidth).slice(0, maxLines);
  lines.forEach((line, i) => {
    ctx.fillText(line, x, y + i * lineHeight);
  });
  return lines.length * lineHeight;
}

function drawGlassCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 24,
  highlighted = false
) {
  ctx.save();
  ctx.shadowColor = highlighted ? 'rgba(168, 68, 82, 0.24)' : 'rgba(59, 38, 20, 0.09)';
  ctx.shadowBlur = highlighted ? 28 : 18;
  ctx.shadowOffsetY = highlighted ? 10 : 8;
  drawRoundedRect(ctx, x, y, w, h, r);
  const grad = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  if (highlighted) {
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.97)');
    grad.addColorStop(1, 'rgba(255, 252, 249, 0.94)');
  } else {
    grad.addColorStop(0, 'rgba(255, 253, 249, 0.92)');
    grad.addColorStop(1, 'rgba(250, 244, 236, 0.85)');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = highlighted ? 'rgba(168, 68, 82, 0.48)' : 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = highlighted ? 1.8 : 1.3;
  ctx.stroke();
  ctx.restore();
}

// Crisp Lucide-style vector icon renderer (stroke-based, rounded caps)
type IconKind = 'compass' | 'clock' | 'trophy' | 'sparkles' | 'check-circle' | 'award' | 'users' | 'mic';

function drawIcon(
  ctx: CanvasRenderingContext2D,
  kind: IconKind,
  cx: number,
  cy: number,
  size: number,
  color: string,
  lineWidth = 2
) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.translate(-12, -12);
  ctx.strokeStyle = color;
  ctx.fillStyle = 'none';
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'compass') {
    ctx.beginPath();
    ctx.arc(12, 12, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16.24, 7.76);
    ctx.lineTo(14.12, 14.12);
    ctx.lineTo(7.76, 16.24);
    ctx.lineTo(9.88, 9.88);
    ctx.closePath();
    ctx.stroke();
  } else if (kind === 'clock') {
    ctx.beginPath();
    ctx.arc(12, 12, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, 6);
    ctx.lineTo(12, 12);
    ctx.lineTo(16, 14);
    ctx.stroke();
  } else if (kind === 'check-circle') {
    ctx.beginPath();
    ctx.arc(12, 12, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(9, 12);
    ctx.lineTo(11, 14);
    ctx.lineTo(15, 10);
    ctx.stroke();
  } else if (kind === 'award') {
    ctx.beginPath();
    ctx.arc(12, 8, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8.21, 13.89);
    ctx.lineTo(7, 22);
    ctx.lineTo(12, 19);
    ctx.lineTo(17, 22);
    ctx.lineTo(15.79, 13.88);
    ctx.stroke();
  } else if (kind === 'trophy') {
    ctx.beginPath();
    ctx.moveTo(6, 9);
    ctx.lineTo(6, 4);
    ctx.lineTo(18, 4);
    ctx.lineTo(18, 9);
    ctx.arc(12, 9, 6, 0, Math.PI, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, 15);
    ctx.lineTo(12, 20);
    ctx.moveTo(8, 20);
    ctx.lineTo(16, 20);
    ctx.stroke();
  } else if (kind === 'sparkles') {
    ctx.beginPath();
    ctx.moveTo(12, 3);
    ctx.quadraticCurveTo(13, 10, 20, 12);
    ctx.quadraticCurveTo(13, 14, 12, 21);
    ctx.quadraticCurveTo(11, 14, 4, 12);
    ctx.quadraticCurveTo(11, 10, 12, 3);
    ctx.closePath();
    ctx.stroke();
  } else if (kind === 'users') {
    ctx.beginPath();
    ctx.arc(9, 7, 3.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, 20);
    ctx.quadraticCurveTo(3, 14, 9, 14);
    ctx.quadraticCurveTo(15, 14, 15, 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(16.5, 8.5, 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(17, 14.5);
    ctx.quadraticCurveTo(21, 14.5, 21, 20);
    ctx.stroke();
  } else if (kind === 'mic') {
    drawRoundedRect(ctx, 9, 3, 6, 11, 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 11, 6, 0, Math.PI, false);
    ctx.moveTo(12, 17);
    ctx.lineTo(12, 21);
    ctx.moveTo(8.5, 21);
    ctx.lineTo(15.5, 21);
    ctx.stroke();
  }
  ctx.restore();
}

function drawIconBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  bgColor: string,
  iconKind: IconKind,
  iconColor: string
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, Math.round(size * 0.34));
  ctx.fillStyle = bgColor;
  ctx.fill();
  drawIcon(ctx, iconKind, x + size / 2, y + size / 2, size * 0.5, iconColor, 2.1);
  ctx.restore();
}

function drawCircularGaugeCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  value: number,
  max: number,
  label: string,
  sublabel: string | undefined,
  color: string,
  progress: number,
  highlighted: boolean,
  arabicDigits = true,
  ringProgress?: number
) {
  const p = easeCalm(progress);
  const rp = easeCalm(ringProgress ?? progress);
  ctx.save();
  ctx.globalAlpha = Math.min(1, p * 1.15);
  const dy = (1 - p) * 16;
  drawGlassCard(ctx, x, y + dy, w, h, 26, highlighted);

  const cx = x + w / 2;
  const cy = y + dy + h * 0.4;
  const r = Math.min(w, h) * 0.255;
  const stroke = 10.5;

  // Whisper outer hairline ring matching Charts.tsx
  ctx.beginPath();
  ctx.arc(cx, cy, r + stroke * 0.65, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.globalAlpha = Math.min(1, p * 1.15) * 0.14;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.globalAlpha = Math.min(1, p * 1.15);

  // Track ring
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(59, 38, 20, 0.1)';
  ctx.lineWidth = stroke;
  ctx.stroke();

  // Value ring
  const ratio = Math.min(1, Math.max(0, value / max)) * rp;
  if (ratio > 0.002) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = stroke;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Number
  const shown = Math.round(value * rp);
  ctx.fillStyle = MIRATH_COLORS.espresso;
  ctx.font = `700 34px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(arabicDigits ? toArabicDigits(shown) : String(shown), cx, cy - 4);

  const pct = Math.round((value / max) * 100);
  ctx.fillStyle = MIRATH_COLORS.taupe;
  ctx.font = `500 13px ${FONT_SANS}`;
  ctx.fillText(arabicDigits ? `${toArabicDigits(pct)}٪` : `${pct}%`, cx, cy + 22);

  // Label
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = MIRATH_COLORS.espresso;
  ctx.font = `700 18px ${FONT_SANS}`;
  drawWrappedText(ctx, label, cx, y + dy + h * 0.78, w - 24, 24, 'center', 2);

  if (sublabel) {
    ctx.fillStyle = MIRATH_COLORS.cocoa;
    ctx.font = `500 13px ${FONT_SANS}`;
    ctx.fillText(sublabel, cx, y + dy + h * 0.91);
  }
  ctx.restore();
}

function getSlideIndexAt(t: number): number {
  let idx = 0;
  for (let s = SLIDES.length - 1; s >= 0; s--) {
    if (t >= SLIDES[s].transitionAtSec) {
      idx = s;
      break;
    }
  }
  return idx;
}

function getCueIndexForSlide(slideIndex: number, t: number): number {
  const slide = SLIDES[slideIndex];
  let cueIndex = -1;
  for (let c = 0; c < slide.cues.length; c++) {
    if (t >= slide.cues[c].startSec - 0.08) {
      cueIndex = c;
    }
  }
  return cueIndex;
}

// Compute smooth continuous Ken Burns transform matching @keyframes kenBurnsSlow 28s
function kenBurnsParams(t: number): { scale: number; panX: number; panY: number } {
  const phase = (Math.sin((t / 28) * Math.PI * 2 - Math.PI / 2) + 1) / 2; // 0..1..0
  return {
    scale: 1.02 + 0.07 * phase,
    panX: -12 * phase,
    panY: -8 * phase,
  };
}

// Render ONLY the foreground slide content (inside px,py,pw,ph) onto ctx
function drawSlideForeground(
  ctx: CanvasRenderingContext2D,
  slideIndex: number,
  cueIndex: number,
  t: number,
  images: Record<string, HTMLImageElement | null>
) {
  const slide = SLIDES[slideIndex];
  const px = 48;
  const py = 32;
  const pw = LOGICAL_W - px * 2;
  const ph = LOGICAL_H - py * 2;
  const ix = px + 50;
  const iy = py + 38;
  const iw = pw - 100;
  const ih = ph - 76;
  const cx = LOGICAL_W / 2;

  const cueProg = (c: number, dur = 1.15) => {
    const start = slide.cues[c]?.startSec ?? slide.startSec;
    return Math.min(1, Math.max(0, (t - (start - 0.08)) / dur));
  };

  ctx.direction = 'rtl';
  ctx.textBaseline = 'alphabetic';

  if (slide.id === 1) {
    // Transparent Logos Header
    const mirathLogo = images[ASSETS.mirathLogo];
    const dawahLogo = images[ASSETS.dawahLogo];
    const pHead = easeCalm(Math.min(1, Math.max(0, t / 0.95)));
    ctx.save();
    ctx.globalAlpha = pHead;
    if (mirathLogo) drawContainImage(ctx, mirathLogo, ix + iw - 236, iy, 236, 102);
    if (dawahLogo) drawContainImage(ctx, dawahLogo, ix, iy, 236, 102);
    ctx.strokeStyle = 'rgba(59, 38, 20, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ix, iy + 116);
    ctx.lineTo(ix + iw, iy + 116);
    ctx.stroke();
    ctx.restore();

    if (cueIndex >= 0) {
      const p = easeCalm(cueProg(0, 1.15));
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 72px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('برنامج ميراث النسائي', cx, iy + 292 + (1 - p) * 12);
      ctx.restore();
    }
    if (cueIndex >= 1) {
      const p = easeCalm(cueProg(1, 1.15));
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = MIRATH_COLORS.rose;
      drawRoundedRect(ctx, cx - 64 * p, iy + 328, 128 * p, 3, 2);
      ctx.fill();
      ctx.font = `500 34px ${FONT_EDITORIAL}`;
      ctx.textAlign = 'center';
      ctx.fillText('لحفظ السنة النبوية والمتون العلمية', cx, iy + 390 + (1 - p) * 10);
      ctx.restore();
    }
  } else if (slide.id === 2) {
    // Minimal Progressive Tear-Off Hijri Calendar Leaf
    // Cues: 0 = calendar shell, 1 = day 9, 2 = month 4, 3 = semester, 4 = year 1448 AH
    ctx.textAlign = 'center';
    ctx.fillStyle = MIRATH_COLORS.espresso;
    ctx.font = `700 48px ${FONT_DISPLAY}`;
    ctx.fillText('تاريخ بداية البرنامج', cx, iy + 62);
    ctx.fillStyle = 'rgba(168, 68, 82, 0.55)';
    drawRoundedRect(ctx, cx - 42, iy + 80, 84, 2.5, 2);
    ctx.fill();

    const pLeaf = easeCalm(Math.min(1, Math.max(0, (t - slide.transitionAtSec) / 1.15)));
    const pDay = cueIndex >= 1 ? easeCalm(cueProg(1, 1.05)) : 0;
    const pDayCount = cueIndex >= 1 ? easeCalm(cueProg(1, 1.35)) : 0;
    const pMonth = cueIndex >= 2 ? easeCalm(cueProg(2, 0.95)) : 0;
    const pTerm = cueIndex >= 3 ? easeCalm(cueProg(3, 0.95)) : 0;
    const pYear = cueIndex >= 4 ? easeCalm(cueProg(4, 1.0)) : 0;
    const pYearCount = cueIndex >= 4 ? easeCalm(cueProg(4, 1.85)) : 0;

    const cw = 420;
    const ch = 410;
    const cardX = cx - cw / 2;
    const cardY = iy + 132 + (1 - pLeaf) * 16;

    ctx.save();
    ctx.globalAlpha = pLeaf;
    ctx.shadowColor = 'rgba(59, 38, 20, 0.22)';
    ctx.shadowBlur = 48;
    ctx.shadowOffsetY = 20;
    drawRoundedRect(ctx, cardX, cardY, cw, ch, 36);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = pLeaf;
    drawRoundedRect(ctx, cardX, cardY, cw, ch, 36);
    ctx.strokeStyle = 'rgba(59, 38, 20, 0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Month Header Strip
    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cw, 118, 36);
    ctx.clip();
    const hg = ctx.createLinearGradient(cardX + cw, cardY, cardX, cardY);
    hg.addColorStop(0, '#3B2614');
    hg.addColorStop(0.55, '#5A3424');
    hg.addColorStop(1, '#7E2C38');
    ctx.fillStyle = hg;
    ctx.fillRect(cardX, cardY, cw, 118);
    ctx.restore();

    // Subtle Binder Rings (separate subpaths so no line connects the two rings)
    ctx.fillStyle = '#FBF7F0';
    ctx.strokeStyle = 'rgba(59, 38, 20, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cardX + 76, cardY + 20, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cardX + cw - 76, cardY + 20, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';

    // Month — Cue 2
    if (pMonth > 0) {
      ctx.save();
      ctx.globalAlpha = pLeaf * pMonth;
      ctx.fillStyle = '#FBF7F0';
      ctx.font = `700 32px ${FONT_DISPLAY}`;
      ctx.fillText('ربيع الآخر', cx, cardY + 68 + (1 - pMonth) * 8);
      ctx.fillStyle = '#E9C8CD';
      ctx.font = `500 18px ${FONT_SANS}`;
      ctx.fillText('الشهر ٤', cx, cardY + 98 + (1 - pMonth) * 8);
      ctx.restore();
    }

    // Hero Day 9 — Cue 1
    if (pDay > 0) {
      ctx.save();
      ctx.globalAlpha = pLeaf * pDay;
      ctx.fillStyle = MIRATH_COLORS.rose;
      ctx.font = `700 132px ${FONT_DISPLAY}`;
      ctx.fillText(toArabicDigits(Math.max(1, Math.round(9 * pDayCount))), cx, cardY + 252 + (1 - pDay) * 12);
      ctx.restore();
    }

    // Hairline divider & Year 1448 AH — Cue 4
    if (pYear > 0) {
      ctx.save();
      ctx.globalAlpha = pLeaf * pYear;
      ctx.fillStyle = 'rgba(59, 38, 20, 0.15)';
      ctx.fillRect(cx - 56 * pYear, cardY + 282, 112 * pYear, 1.5);
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 38px ${FONT_DISPLAY}`;
      const yr = toArabicDigits(Math.round(1448 * Math.max(0.95, pYearCount)));
      ctx.fillText(`${yr} هـ`, cx, cardY + 334 + (1 - pYear) * 10);
      ctx.restore();
    }

    // First Semester — Cue 3
    if (pTerm > 0) {
      ctx.save();
      ctx.globalAlpha = pLeaf * pTerm;
      ctx.fillStyle = cueIndex === 3 ? MIRATH_COLORS.rose : MIRATH_COLORS.cocoa;
      ctx.font = `500 22px ${FONT_EDITORIAL}`;
      ctx.fillText('الفصل الدراسي الأول', cx, cardY + 374 + (1 - pTerm) * 8);
      ctx.restore();
    }
    ctx.restore();
  } else if (slide.id === 3) {
    ctx.fillStyle = MIRATH_COLORS.espresso;
    ctx.font = `700 46px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('أرقام البرنامج', cx, iy + 62);
    ctx.fillStyle = 'rgba(168, 68, 82, 0.5)';
    drawRoundedRect(ctx, cx - 42, iy + 80, 84, 2.5, 2);
    ctx.fill();

    const items = [
      { value: 110, max: 110, label: 'بلغ عدد الطالبات (١١٠)', color: MIRATH_COLORS.rose },
      { value: 8, max: 10, label: 'و٨ حلق', color: MIRATH_COLORS.espresso },
      { value: 8, max: 10, label: 'و٨ معلمات', color: MIRATH_COLORS.roseDeep },
      { value: 4, max: 6, label: 'و ٤ إدارات', color: MIRATH_COLORS.taupe },
    ];
    const gap = 24;
    const cw = (iw - gap * 3) / 4;
    const ch = 290;
    const y = iy + 185;
    items.forEach((m, i) => {
      if (cueIndex >= i) {
        const x = ix + iw - cw - i * (cw + gap);
        drawCircularGaugeCard(
          ctx,
          x,
          y,
          cw,
          ch,
          m.value,
          m.max,
          m.label,
          undefined,
          m.color,
          cueProg(i, 1.15),
          cueIndex === i,
          true,
          cueProg(i, 2.25)
        );
      }
    });
  } else if (slide.id === 4) {
    if (cueIndex >= 0) {
      const pTitle = easeCalm(cueProg(0, 1.1));
      ctx.save();
      ctx.globalAlpha = pTitle;
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 46px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('رؤية البرنامج', cx, iy + 54 + (1 - pTitle) * 10);
      ctx.restore();
    }
    if (cueIndex >= 1) {
      const pLead = easeCalm(cueProg(1, 1.15));
      ctx.save();
      ctx.globalAlpha = pLead;
      ctx.fillStyle = MIRATH_COLORS.cocoa;
      ctx.font = `500 22px ${FONT_EDITORIAL}`;
      drawWrappedText(
        ctx,
        'برنامج يعنى بحفظ السنة النبوية والمتون العلمية ، وشرحها في بيئة علمية تعليمية محفزة ..',
        cx,
        iy + 102 + (1 - pLead) * 10,
        iw - 140,
        34,
        'center',
        2
      );
      ctx.restore();
    }
    const pillars = [
      { num: '٠١', cue: 2, text: 'بناء طالبة علم مؤصلة علمياً ومحصنة فكرياً', color: MIRATH_COLORS.rose },
      { num: '٠٢', cue: 3, text: 'تحقيق بيئة علمية تسهم في تأهيل طالبات العلم الشرعي في محافظة البدائع وماحولها ، للقيام بالدعوة إلى الله تعالى، ونشر السنة وحماية العقيدة ، وخدمة البلاد', color: MIRATH_COLORS.espresso },
      { num: '٠٣', cue: 4, text: 'نشر ثقافة حفظ السنة النبوية والمتون العلمية في أوساط عامة الناس على اختلاف قدراتهم وأعمارهم', color: MIRATH_COLORS.roseDeep },
    ];
    const gap = 22;
    const cw = (iw - gap * 2) / 3;
    const ch = 290;
    const y = iy + 205;
    pillars.forEach((pl, i) => {
      if (cueIndex >= pl.cue) {
        const p = easeCalm(cueProg(pl.cue, 1.15));
        const barRatio =
          cueIndex > pl.cue
            ? 1
            : cueIndex === pl.cue
            ? computeVisionPillarProgress(t, pl.cue) / 100
            : 0;
        const x = ix + iw - cw - i * (cw + gap);
        const dy = (1 - p) * 12;
        ctx.save();
        ctx.globalAlpha = p;
        drawGlassCard(ctx, x, y + dy, cw, ch, 26, cueIndex === pl.cue);
        ctx.fillStyle = pl.color;
        ctx.font = `700 32px ${FONT_DISPLAY}`;
        ctx.textAlign = 'right';
        ctx.fillText(pl.num, x + cw - 28, y + dy + 54);
        drawIcon(ctx, 'compass', x + 40, y + dy + 42, 22, pl.color, 2);
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `500 17px ${FONT_SANS}`;
        drawWrappedText(ctx, pl.text, x + cw - 28, y + dy + 98, cw - 56, 30, 'right', 6);

        // Live voice-synchronized underline bar
        const bx = x + 28;
        const bw = cw - 56;
        const by = y + dy + ch - 30;
        drawRoundedRect(ctx, bx, by, bw, 5.5, 3);
        ctx.fillStyle = 'rgba(59, 38, 20, 0.1)';
        ctx.fill();
        if (barRatio > 0.005) {
          drawRoundedRect(ctx, bx + bw * (1 - barRatio), by, bw * barRatio, 5.5, 3);
          ctx.fillStyle = pl.color;
          ctx.fill();
        }
        ctx.restore();
      }
    });
  } else if (slide.id === 5) {
    if (cueIndex >= 0) {
      const pT = easeCalm(cueProg(0, 1.1));
      ctx.save();
      ctx.globalAlpha = pT;
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 46px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('مسارات البرنامج', cx, iy + 58 + (1 - pT) * 10);
      ctx.restore();
    }
    if (cueIndex >= 1) {
      const pL = easeCalm(cueProg(1, 1.15));
      ctx.save();
      ctx.globalAlpha = pL;
      ctx.fillStyle = MIRATH_COLORS.cocoa;
      ctx.font = `500 20px ${FONT_EDITORIAL}`;
      drawWrappedText(
        ctx,
        'مسار الحفظ : واعتمد فيه هذا الفصل وهي ( المرحلة التمهيدية) بحفظ متن مختصر الأذكار والآداب ومتن أصول الإسلام',
        cx,
        iy + 106 + (1 - pL) * 10,
        iw - 140,
        32,
        'center',
        2
      );
      ctx.restore();
    }
    const books = [
      { cue: 2, img: images[ASSETS.bookAdhkar], title: 'متن مختصر الأذكار والآداب', accent: MIRATH_COLORS.rose },
      { cue: 3, img: images[ASSETS.bookUsul], title: 'متن أصول الإسلام', accent: MIRATH_COLORS.espresso },
    ];
    const gap = 36;
    const cw = 460;
    const ch = 260;
    const startX = cx - cw - gap / 2;
    const y = iy + 220;
    books.forEach((b, i) => {
      if (cueIndex >= b.cue) {
        const p = easeCalm(cueProg(b.cue, 1.05));
        const x = i === 0 ? startX + cw + gap : startX;
        const dy = (1 - p) * 12;
        ctx.save();
        ctx.globalAlpha = p;
        drawGlassCard(ctx, x, y + dy, cw, ch, 28, cueIndex === b.cue);
        if (b.img) {
          ctx.save();
          ctx.shadowColor = 'rgba(59, 38, 20, 0.3)';
          ctx.shadowBlur = 22;
          ctx.shadowOffsetX = 6;
          ctx.shadowOffsetY = 12;
          drawRoundedRect(ctx, x + cw - 172, y + 26 + dy, 146, 206, 12);
          ctx.fillStyle = '#fff';
          ctx.fill();
          ctx.restore();

          ctx.save();
          drawRoundedRect(ctx, x + cw - 172, y + 26 + dy, 146, 206, 12);
          ctx.clip();
          drawCoverImage(ctx, b.img, x + cw - 172, y + 26 + dy, 146, 206);
          ctx.restore();
        }
        ctx.textAlign = 'right';
        ctx.fillStyle = b.accent;
        ctx.font = `700 14px ${FONT_SANS}`;
        ctx.fillText('المرحلة التمهيدية', x + cw - 198, y + 86 + dy);
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 26px ${FONT_DISPLAY}`;
        drawWrappedText(ctx, b.title, x + cw - 198, y + 128 + dy, 230, 38, 'right', 3);
        ctx.globalAlpha = p * 0.45;
        ctx.fillStyle = b.accent;
        drawRoundedRect(ctx, x + cw - 254, y + 206 + dy, 56, 2.5, 2);
        ctx.fill();
        ctx.restore();
      }
    });
  } else if (slide.id === 6) {
    if (cueIndex >= 0) {
      const pT = easeCalm(cueProg(0, 1.1));
      ctx.save();
      ctx.globalAlpha = pT;
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 46px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('آلية البرنامج', cx, iy + 54 + (1 - pT) * 10);
      ctx.fillStyle = 'rgba(168, 68, 82, 0.5)';
      drawRoundedRect(ctx, cx - 42, iy + 72 + (1 - pT) * 10, 84, 2.5, 2);
      ctx.fill();
      ctx.restore();
    }
    const ry = iy + 135;
    const rh = 390;
    const rightW = iw * 0.41;
    const leftW = iw - rightW - 24;
    if (cueIndex >= 1) {
      const pS = easeCalm(cueProg(1, 1.15));
      ctx.save();
      ctx.globalAlpha = pS;
      const rx0 = ix + iw - rightW;
      const dy = (1 - pS) * 10;
      drawGlassCard(ctx, rx0, ry + dy, rightW, rh, 26);
      drawIconBox(ctx, rx0 + rightW - 76, ry + dy + 34, 48, 'rgba(168, 68, 82, 0.12)', 'clock', MIRATH_COLORS.rose);
      const rx = rx0 + rightW - 92;
      ctx.textAlign = 'right';
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 24px ${FONT_SANS}`;
      ctx.fillText('حضورياً يوم السبت', rx, ry + dy + 56);
      ctx.fillStyle = MIRATH_COLORS.rose;
      ctx.font = `700 19px ${FONT_SANS}`;
      ctx.fillText('فترة العصر', rx, ry + dy + 86);
      ctx.strokeStyle = 'rgba(59, 38, 20, 0.1)';
      ctx.beginPath();
      ctx.moveTo(rx0 + 28, ry + dy + 124);
      ctx.lineTo(rx0 + rightW - 28, ry + dy + 124);
      ctx.stroke();
      ctx.fillStyle = MIRATH_COLORS.cocoa;
      ctx.font = `500 18px ${FONT_SANS}`;
      drawWrappedText(ctx, 'على مدار الفصل الدراسي.، عدا أوقات الإجازات والاختبارات الرسمية', rx0 + rightW - 28, ry + dy + 168, rightW - 56, 34, 'right', 3);
      if (cueIndex >= 2) {
        const pNote = easeCalm(cueProg(2, 1.0));
        ctx.save();
        ctx.globalAlpha = pS * pNote;
        drawRoundedRect(ctx, rx0 + 26, ry + dy + 268, rightW - 52, 92, 16);
        ctx.fillStyle = 'rgba(59, 38, 20, 0.05)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(59, 38, 20, 0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `500 15px ${FONT_SANS}`;
        drawWrappedText(ctx, 'تكلف الطالبة بحفظ المقدار الجديد ، وتربط ذلك المحفوظ ، ومراجعة المحفوظ السابق', rx0 + rightW - 44, ry + dy + 302, rightW - 88, 26, 'right', 3);
        ctx.restore();
      }
      ctx.restore();
    }
    if (cueIndex >= 2) {
      const steps = [
        { cue: 2, title: '١. حفظ المقدار الجديد', desc: 'تكلف الطالبة بحفظ المقدار الجديد', pct: 33, color: MIRATH_COLORS.rose },
        { cue: 3, title: '٢. ربط المحفوظ', desc: 'وتربط ذلك المحفوظ', pct: 66, color: MIRATH_COLORS.roseDeep },
        { cue: 4, title: '٣. مراجعة المحفوظ السابق', desc: 'ومراجعة المحفوظ السابق', pct: 100, color: MIRATH_COLORS.espresso },
      ];
      const activeIdx = cueIndex >= 4 ? 2 : cueIndex === 3 ? 1 : 0;
      const cur = steps[activeIdx];
      drawGlassCard(ctx, ix, ry, leftW, rh, 26);
      drawCircularGaugeCard(
        ctx,
        ix + 24,
        ry + 68,
        190,
        254,
        cur.pct,
        100,
        cur.title.replace(/^\d+\.\s*/, ''),
        `المرحلة ${toArabicDigits(activeIdx + 1)} من ٣`,
        cur.color,
        cueProg(cur.cue, 1.15),
        false,
        true,
        cueProg(cur.cue, 1.9)
      );
      steps.forEach((st, i) => {
        if (cueIndex >= st.cue) {
          const p = easeCalm(cueProg(st.cue, 1.1));
          const sx = ix + 234;
          const sw = leftW - 258;
          const sy = ry + 48 + i * 102;
          const dx = (1 - p) * -14;
          ctx.save();
          ctx.globalAlpha = p;
          drawGlassCard(ctx, sx + dx, sy, sw, 86, 18, cueIndex === st.cue);
          ctx.textAlign = 'right';
          ctx.fillStyle = cueIndex === st.cue ? MIRATH_COLORS.rose : MIRATH_COLORS.espresso;
          ctx.font = `700 18px ${FONT_SANS}`;
          ctx.fillText(st.title, sx + dx + sw - 20, sy + 36);
          ctx.textAlign = 'left';
          ctx.fillStyle = st.color;
          ctx.font = `700 15px ${FONT_SANS}`;
          ctx.fillText(`${toArabicDigits(st.pct)}٪`, sx + dx + 20, sy + 36);
          ctx.textAlign = 'right';
          ctx.fillStyle = MIRATH_COLORS.cocoa;
          ctx.font = `500 15px ${FONT_SANS}`;
          ctx.fillText(st.desc, sx + dx + sw - 20, sy + 64);
          ctx.restore();
        }
      });
    }
  } else if (slide.id === 7) {
    if (cueIndex >= 0) {
      const pT = easeCalm(cueProg(0, 1.1));
      ctx.save();
      ctx.globalAlpha = pT;
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 46px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('أنشطة البرنامج', cx, iy + 54 + (1 - pT) * 10);
      ctx.fillStyle = 'rgba(168, 68, 82, 0.5)';
      drawRoundedRect(ctx, cx - 42, iy + 72 + (1 - pT) * 10, 84, 2.5, 2);
      ctx.fill();
      ctx.restore();
    }
    const ry = iy + 145;
    const rw = iw * 0.5 - 12;
    const rx0 = ix + iw - rw;
    if (cueIndex >= 1) {
      const p1 = easeCalm(cueProg(1, 1.1));
      const dy = (1 - p1) * 12;
      ctx.save();
      ctx.globalAlpha = p1;
      drawGlassCard(ctx, rx0, ry + dy, rw, 175, 24, cueIndex === 1);
      drawIconBox(ctx, rx0 + rw - 72, ry + dy + 28, 48, 'rgba(59, 38, 20, 0.1)', 'trophy', MIRATH_COLORS.espresso);
      ctx.textAlign = 'right';
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 22px ${FONT_SANS}`;
      ctx.fillText('المسابقة التنافسية بين الحلق', rx0 + rw - 88, ry + dy + 54);
      ctx.fillStyle = MIRATH_COLORS.cocoa;
      ctx.font = `500 17px ${FONT_SANS}`;
      drawWrappedText(ctx, 'تقام مسابقة تنافسية بين الحلق ، ويتم جمع النقاط ، وتكريم الحلقة الفائزة بآخر الفصل', rx0 + rw - 88, ry + dy + 94, rw - 116, 30, 'right', 3);
      ctx.restore();
    }
    if (cueIndex >= 2) {
      const p2 = easeCalm(cueProg(2, 1.1));
      const dy = (1 - p2) * 12;
      ctx.save();
      ctx.globalAlpha = p2;
      drawGlassCard(ctx, rx0, ry + 195 + dy, rw, 175, 24, cueIndex === 2);
      drawIconBox(ctx, rx0 + rw - 72, ry + 195 + dy + 28, 48, 'rgba(168, 68, 82, 0.12)', 'sparkles', MIRATH_COLORS.rose);
      ctx.textAlign = 'right';
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 22px ${FONT_SANS}`;
      ctx.fillText('سؤال الأسبوع', rx0 + rw - 88, ry + 195 + dy + 54);
      ctx.fillStyle = MIRATH_COLORS.cocoa;
      ctx.font = `500 17px ${FONT_SANS}`;
      drawWrappedText(ctx, 'مسابقة اسبوعية عبر الواتساب ، يتم إرسال مقطع وسؤال ، ويتم تكريم الفائزات بيوم وقت البرنامج', rx0 + rw - 88, ry + 195 + dy + 94, rw - 116, 30, 'right', 3);
      ctx.restore();
    }
    const gw = (iw * 0.5 - 32) / 2;
    if (cueIndex >= 3) {
      drawCircularGaugeCard(ctx, ix + gw + 20, ry + 20, gw, 330, 10, 15, 'سؤال الاسبوع : 10', 'عبر الواتساب', MIRATH_COLORS.rose, cueProg(3, 1.15), cueIndex === 3, false, cueProg(3, 2.2));
    }
    if (cueIndex >= 4) {
      drawCircularGaugeCard(ctx, ix, ry + 20, gw, 330, 5, 15, 'الأنشطة الحضورية : 5', 'مسابقات الحلق', MIRATH_COLORS.espresso, cueProg(4, 1.15), cueIndex === 4, false, cueProg(4, 2.2));
    }
  } else if (slide.id === 8) {
    if (cueIndex >= 0) {
      const pT = easeCalm(cueProg(0, 1.1));
      ctx.save();
      ctx.globalAlpha = pT;
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 46px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('مسار البرنامج', cx, iy + 52 + (1 - pT) * 10);
      ctx.restore();
    }
    if (cueIndex >= 1) {
      const pL = easeCalm(cueProg(1, 1.1));
      ctx.save();
      ctx.globalAlpha = pL;
      ctx.fillStyle = MIRATH_COLORS.cocoa;
      ctx.font = `500 20px ${FONT_EDITORIAL}`;
      ctx.textAlign = 'center';
      ctx.fillText('يقسم المسار الى أوقات الحفظ وأوقات للمراجعة والربط', cx, iy + 96 + (1 - pL) * 8);
      ctx.restore();
    }
    const cards: Array<{ cue: number; title: string; desc: string; icon: IconKind; iconBg: string; iconColor: string; tags?: string }> = [
      { cue: 1, title: 'أوقات الحفظ والمراجعة والربط', desc: 'يقسم المسار الى أوقات الحفظ وأوقات للمراجعة والربط', icon: 'clock', iconBg: 'rgba(126, 44, 56, 0.12)', iconColor: MIRATH_COLORS.roseDeep, tags: 'حفظ  •  مراجعة  •  ربط' },
      { cue: 2, title: 'الاختبارات', desc: 'تكون بعد إتمام الطالبة من المقرر ، بحيث تختبر على المقرر الواحد ، وكذلك تسرد المقرر كاملاً في جلسة واحدة أو جلستين حسب تحديد المعلمة ، وتقييم مستواها', icon: 'check-circle', iconBg: 'rgba(168, 68, 82, 0.12)', iconColor: MIRATH_COLORS.rose },
      { cue: 3, title: 'شهادة الإتمام', desc: 'عند اتمام الطالبة بحفظ المقررات واجتياز الاختبار تعطئ شهادة إتمام من قبل إدارة قسم الدعوة ..', icon: 'award', iconBg: 'rgba(59, 38, 20, 0.1)', iconColor: MIRATH_COLORS.espresso },
    ];
    const gap = 20;
    const cw = (iw - gap * 2) / 3;
    const y = iy + 135;
    const ch = 278;
    cards.forEach((c, i) => {
      if (cueIndex >= c.cue) {
        const p = easeCalm(cueProg(c.cue, 1.1));
        const x = ix + iw - cw - i * (cw + gap);
        const dy = (1 - p) * 12;
        ctx.save();
        ctx.globalAlpha = p;
        drawGlassCard(ctx, x, y + dy, cw, ch, 26, cueIndex === c.cue);
        drawIconBox(ctx, x + cw - 68, y + dy + 24, 44, c.iconBg, c.icon, c.iconColor);
        ctx.textAlign = 'right';
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 19px ${FONT_SANS}`;
        drawWrappedText(ctx, c.title, x + cw - 82, y + dy + 50, cw - 108, 26, 'right', 2);
        ctx.fillStyle = MIRATH_COLORS.cocoa;
        ctx.font = `500 16px ${FONT_SANS}`;
        drawWrappedText(ctx, c.desc, x + cw - 26, y + dy + 114, cw - 52, 28, 'right', 6);
        if (c.tags) {
          ctx.strokeStyle = 'rgba(59, 38, 20, 0.1)';
          ctx.beginPath();
          ctx.moveTo(x + 26, y + dy + ch - 48);
          ctx.lineTo(x + cw - 26, y + dy + ch - 48);
          ctx.stroke();
          ctx.fillStyle = MIRATH_COLORS.roseDeep;
          ctx.font = `700 13px ${FONT_SANS}`;
          ctx.fillText(c.tags, x + cw - 26, y + dy + ch - 24);
        }
        ctx.restore();
      }
    });
    if (cueIndex >= 1) {
      const pct = computeSlide8Progress(t);
      const by = iy + ih - 94;
      drawGlassCard(ctx, ix, by, iw, 82, 22);
      const labels = [
        { text: 'أوقات الحفظ والمراجعة والربط', active: pct < 28 },
        { text: 'إتمام المقرر', active: pct >= 28 && pct < 56 },
        { text: 'الاختبار والسرد', active: pct >= 56 && pct < 78 },
        { text: 'شهادة الإتمام', active: pct >= 78 },
      ];
      const stepW = (iw - 56) / 4;
      labels.forEach((lb, i) => {
        ctx.fillStyle = lb.active ? MIRATH_COLORS.rose : MIRATH_COLORS.espresso;
        ctx.font = `700 15px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText(lb.text, ix + iw - 28 - stepW * (i + 0.5), by + 34);
      });
      drawRoundedRect(ctx, ix + 28, by + 50, iw - 56, 11, 6);
      ctx.fillStyle = 'rgba(59, 38, 20, 0.1)';
      ctx.fill();
      const fillW = Math.max(0, (iw - 56) * (pct / 100));
      if (fillW > 2) {
        drawRoundedRect(ctx, ix + iw - 28 - fillW, by + 50, fillW, 11, 6);
        const bgGrad = ctx.createLinearGradient(ix + iw - 28, 0, ix + 28, 0);
        bgGrad.addColorStop(0, MIRATH_COLORS.espresso);
        bgGrad.addColorStop(0.5, MIRATH_COLORS.roseDeep);
        bgGrad.addColorStop(1, MIRATH_COLORS.rose);
        ctx.fillStyle = bgGrad;
        ctx.fill();
      }
    }
  } else if (slide.id === 9) {
    if (cueIndex >= 0) {
      const pT = easeCalm(cueProg(0, 1.1));
      ctx.save();
      ctx.globalAlpha = pT;
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 44px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('أحصائية البرنامج', cx, iy + 48 + (1 - pT) * 10);
      ctx.restore();
    }
    if (cueIndex >= 1) {
      const pP = easeCalm(cueProg(1, 1.1));
      ctx.save();
      ctx.globalAlpha = pP;
      ctx.fillStyle = MIRATH_COLORS.rose;
      ctx.font = `500 22px ${FONT_EDITORIAL}`;
      ctx.textAlign = 'center';
      ctx.fillText('بحمد الله وفضله وتوفيقه', cx, iy + 84 + (1 - pP) * 8);
      ctx.restore();
    }
    const segs = [
      { id: 'two', value: 52, label: '٥٢ طالبة حفظن متنين', short: 'حفظن متنين', detail: 'متن مختصر الأذكار والآداب ومتن أصول الإسلام', color: MIRATH_COLORS.rose },
      { id: 'one', value: 21, label: '٢١ طالبة أتممن حفظ متن واحد', short: 'أتممن متن واحد', detail: '( متن مختصر الأذكار والآداب)', color: MIRATH_COLORS.espresso },
      { id: 'cont', value: 29, label: '٢٩ طالبة سيكملن الحفظ', short: 'سيكملن الحفظ', detail: 'سيكملن حفظ مابقي من متن( مختصر الأذكار والآداب) بالفصل الثاني إن شاء الله', color: MIRATH_COLORS.roseDeep },
      { id: 'remote', value: 8, label: '٨ طالبات عبر غرفة صوتية', short: 'عبر غرفة صوتية', detail: 'أتممن حفظ المتون عبر غرفة صوتية لمن هم خارج محافظة البدائع', color: MIRATH_COLORS.taupe },
    ];
    const total = 110;
    const dw = iw * 0.39;
    const gy = iy + 128;
    const gh = 400;
    if (cueIndex >= 1) {
      const dx = ix + iw - dw;
      drawGlassCard(ctx, dx, gy, dw, gh, 26);
      const dcx = dx + dw / 2;
      const dcy = gy + gh / 2;
      const dr = 114;
      ctx.beginPath();
      ctx.arc(dcx, dcy, dr, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(59, 38, 20, 0.08)';
      ctx.lineWidth = 22;
      ctx.stroke();

      const revealed = Math.max(0, Math.min(4, cueIndex - 1));
      const activeIdx = cueIndex >= 2 && cueIndex <= 4 ? cueIndex - 2 : null;
      let startA = -Math.PI / 2;
      segs.forEach((s, i) => {
        const frac = s.value / total;
        const fullEndA = startA + frac * Math.PI * 2;
        if (i < revealed) {
          const isNewest = i === revealed - 1;
          const pArc = isNewest ? easeCalm(cueProg(i + 2, 2.3)) : 1;
          const sweepSpan = Math.max(0.05, (fullEndA - startA - 0.04) * pArc);
          ctx.save();
          ctx.globalAlpha = activeIdx !== null && activeIdx !== i ? 0.35 : 1;
          ctx.beginPath();
          ctx.arc(dcx, dcy, dr, startA + 0.02, startA + 0.02 + sweepSpan);
          ctx.strokeStyle = s.color;
          ctx.lineWidth = activeIdx === i ? 27 : 22;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.restore();
        }
        startA = fullEndA;
      });
      ctx.textAlign = 'center';
      if (activeIdx !== null) {
        const s = segs[activeIdx];
        const pNum = easeCalm(cueProg(activeIdx + 2, 2.1));
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 44px ${FONT_SANS}`;
        ctx.fillText(toArabicDigits(Math.round(s.value * pNum)), dcx, dcy + 2);
        ctx.fillStyle = s.color;
        ctx.font = `700 16px ${FONT_SANS}`;
        ctx.fillText(s.short, dcx, dcy + 30);
        ctx.fillStyle = MIRATH_COLORS.taupe;
        ctx.font = `500 12px ${FONT_SANS}`;
        ctx.fillText(`${toArabicDigits(Math.round((s.value / total) * 100))}٪ من الطالبات`, dcx, dcy + 50);
      } else if (cueIndex >= 5) {
        const pTot = easeCalm(cueProg(5, 1.0));
        ctx.save();
        ctx.globalAlpha = pTot;
        ctx.fillStyle = MIRATH_COLORS.taupe;
        ctx.font = `500 14px ${FONT_SANS}`;
        ctx.fillText('إجمالي الطالبات', dcx, dcy - 30);
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 50px ${FONT_SANS}`;
        ctx.fillText(toArabicDigits(110), dcx, dcy + 18);
        ctx.fillStyle = MIRATH_COLORS.rose;
        ctx.font = `500 14px ${FONT_SANS}`;
        ctx.fillText('١١٠ في مسارات الإتمام', dcx, dcy + 46);
        ctx.restore();
      } else {
        ctx.fillStyle = MIRATH_COLORS.taupe;
        ctx.font = `500 16px ${FONT_SANS}`;
        ctx.fillText('إحصائيات الإتمام', dcx, dcy + 6);
      }
    }
    const gridW = iw - dw - 24;
    const cardW = (gridW - 18) / 2;
    const cardH = 190;
    segs.forEach((s, i) => {
      const targetCue = i + 2;
      if (cueIndex >= targetCue) {
        const pCard = easeCalm(cueProg(targetCue, 1.1));
        const pRing = easeCalm(cueProg(targetCue, 2.25));
        const col = i % 2;
        const row = Math.floor(i / 2);
        const sx = ix + (col === 0 ? cardW + 18 : 0);
        const sy = gy + row * (cardH + 20) + (1 - pCard) * 12;
        ctx.save();
        ctx.globalAlpha = pCard;
        drawGlassCard(ctx, sx, sy, cardW, cardH, 24, cueIndex === targetCue);

        // Mini radial progress ring on the left side (RTL end) matching SlideViews.tsx
        const rcx = sx + 48;
        const rcy = sy + 52;
        const rr = 24;
        ctx.beginPath();
        ctx.arc(rcx, rcy, rr, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(59, 38, 20, 0.08)';
        ctx.lineWidth = 5.5;
        ctx.stroke();
        const rAngle = (s.value / total) * Math.PI * 2 * pRing;
        if (rAngle > 0.02) {
          ctx.beginPath();
          ctx.arc(rcx, rcy, rr, -Math.PI / 2, -Math.PI / 2 + rAngle);
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 5.5;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 15px ${FONT_SANS}`;
        ctx.fillText(toArabicDigits(Math.round(s.value * pRing)), rcx, rcy + 1);
        ctx.textBaseline = 'alphabetic';

        // Icon + Percentage + Title
        drawIcon(ctx, s.id === 'remote' ? 'mic' : 'users', sx + cardW - 30, sy + 32, 16, s.id === 'remote' ? MIRATH_COLORS.taupe : s.color, 2);
        ctx.textAlign = 'right';
        ctx.fillStyle = s.color;
        ctx.font = `700 13px ${FONT_SANS}`;
        const pct = Math.round((s.value / total) * 100);
        ctx.fillText(`${toArabicDigits(pct)}٪`, sx + cardW - 46, sy + 37);
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 18px ${FONT_SANS}`;
        drawWrappedText(ctx, s.label, sx + cardW - 22, sy + 68, cardW - 108, 25, 'right', 2);
        ctx.fillStyle = MIRATH_COLORS.cocoa;
        ctx.font = `500 14px ${FONT_SANS}`;
        drawWrappedText(ctx, s.detail, sx + cardW - 22, sy + 124, cardW - 44, 22, 'right', 3);
        ctx.restore();
      }
    });
  } else if (slide.id === 10) {
    // Dedicated Totals Slide — Architectural Dual-Arc Dial & Floating Numerals
    const saved = 11132;
    const review = 46116;
    const grandTotal = saved + review;
    const savedPct = Math.round((saved / grandTotal) * 100);
    const reviewPct = 100 - savedPct;

    ctx.textAlign = 'center';
    ctx.fillStyle = MIRATH_COLORS.espresso;
    ctx.font = `700 48px ${FONT_DISPLAY}`;
    ctx.fillText('إجمالي الحفظ والمراجعة', cx, iy + 62);
    ctx.fillStyle = 'rgba(168, 68, 82, 0.55)';
    drawRoundedRect(ctx, cx - 42, iy + 80, 84, 2.5, 2);
    ctx.fill();

    const pSaved = easeCalm(cueProg(0, 2.35));
    const pReview = cueIndex >= 1 ? easeCalm(cueProg(1, 2.65)) : 0;
    const pLeftWing = cueIndex >= 1 ? easeCalm(cueProg(1, 1.25)) : 0;

    // Central Dual-Arc Watch Dial
    const dcy = iy + ih * 0.52;
    const dr = 114;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, dcy, 134, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(59, 38, 20, 0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, dcy, 92, 0, Math.PI * 2);
    ctx.setLineDash([4, 7]);
    ctx.strokeStyle = 'rgba(168, 68, 82, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(cx, dcy, dr, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(59, 38, 20, 0.07)';
    ctx.lineWidth = 14;
    ctx.stroke();

    const savedAngle = (saved / grandTotal) * Math.PI * 2 * pSaved;
    if (savedAngle > 0.04) {
      ctx.beginPath();
      ctx.arc(cx, dcy, dr, -Math.PI / 2 + 0.04, -Math.PI / 2 + savedAngle - 0.04);
      ctx.strokeStyle = MIRATH_COLORS.espresso;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    const reviewStart = -Math.PI / 2 + (saved / grandTotal) * Math.PI * 2;
    const reviewAngle = (review / grandTotal) * Math.PI * 2 * pReview;
    if (reviewAngle > 0.04) {
      ctx.beginPath();
      ctx.arc(cx, dcy, dr, reviewStart + 0.04, reviewStart + reviewAngle - 0.04);
      ctx.strokeStyle = MIRATH_COLORS.rose;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = MIRATH_COLORS.taupe;
    ctx.font = `500 15px ${FONT_SANS}`;
    ctx.fillText('إجمالي الصفحات', cx, dcy - 18);
    ctx.fillStyle = MIRATH_COLORS.espresso;
    ctx.font = `700 44px ${FONT_DISPLAY}`;
    ctx.fillText(toArabicDigits(Math.round(saved * pSaved + review * pReview)), cx, dcy + 28);
    ctx.restore();

    // Right Wing: Saved
    ctx.save();
    ctx.globalAlpha = Math.max(0.25, pSaved);
    ctx.textAlign = 'right';
    ctx.fillStyle = MIRATH_COLORS.espresso;
    ctx.beginPath();
    ctx.arc(ix + iw - 18, dcy - 54, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `700 20px ${FONT_SANS}`;
    ctx.fillText('الحفظ', ix + iw - 34, dcy - 47);
    ctx.font = `700 72px ${FONT_DISPLAY}`;
    ctx.fillText(toArabicDigits(Math.round(saved * pSaved)), ix + iw - 12, dcy + 22);
    ctx.fillStyle = 'rgba(59, 38, 20, 0.25)';
    ctx.fillRect(ix + iw - 92, dcy + 40, 80, 2);
    ctx.fillStyle = MIRATH_COLORS.cocoa;
    ctx.font = `500 18px ${FONT_SANS}`;
    ctx.fillText(`صفحة محفوظة • ${toArabicDigits(savedPct)}٪`, ix + iw - 12, dcy + 74);
    ctx.restore();

    // Left Wing: Review
    ctx.save();
    const lwAlpha = cueIndex >= 1 ? Math.max(0.18, pLeftWing) : 0.18;
    const lwDx = cueIndex >= 1 ? (1 - pLeftWing) * -14 : -14;
    ctx.globalAlpha = lwAlpha;
    ctx.textAlign = 'left';
    ctx.fillStyle = MIRATH_COLORS.rose;
    ctx.beginPath();
    ctx.arc(ix + 18 + lwDx, dcy - 54, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = MIRATH_COLORS.roseDeep;
    ctx.font = `700 20px ${FONT_SANS}`;
    ctx.fillText('المراجعة', ix + 34 + lwDx, dcy - 47);
    ctx.font = `700 72px ${FONT_DISPLAY}`;
    ctx.fillText(toArabicDigits(Math.round(review * pReview)), ix + 12 + lwDx, dcy + 22);
    ctx.fillStyle = 'rgba(168, 68, 82, 0.32)';
    ctx.fillRect(ix + 12 + lwDx, dcy + 40, 80, 2);
    ctx.fillStyle = MIRATH_COLORS.cocoa;
    ctx.font = `500 18px ${FONT_SANS}`;
    ctx.fillText(`${toArabicDigits(reviewPct)}٪ • صفحة مراجعة`, ix + 12 + lwDx, dcy + 74);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = MIRATH_COLORS.taupe;
    ctx.font = `500 22px ${FONT_EDITORIAL}`;
    ctx.fillText('بحمد الله وفضله وتوفيقه', cx, iy + ih - 24);
  } else if (slide.id === 11) {
    // Closing Slide (Logo first, then title, then serene blur-to-clear dua sentences)
    const mirathLogo = images[ASSETS.mirathLogo];
    const pLogo = easeCalm(Math.min(1, Math.max(0, (t - slide.transitionAtSec) / 0.95)));
    if (mirathLogo) {
      ctx.save();
      ctx.globalAlpha = pLogo;
      drawContainImage(ctx, mirathLogo, cx - 105, iy + 6 + (1 - pLogo) * -8, 210, 74);
      ctx.restore();
    }

    if (cueIndex >= 0) {
      const p = easeCalm(cueProg(0, 1.05));
      ctx.save();
      ctx.globalAlpha = p;
      const blurPx = (1 - p) * 5;
      if (blurPx > 0.25) ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
      ctx.fillStyle = MIRATH_COLORS.rose;
      ctx.font = `700 40px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('وفي الختام..', cx, iy + 128 + (1 - p) * 6);
      ctx.filter = 'none';
      ctx.restore();
    }
    const lines = [
      { cue: 1, text: 'ما أجمل أن تُعمَر الأوقات بحفظ حديث رسول الله ﷺ، وأن تتعلّق القلوب بسنّته، وتسمو الهمم في طلب العلم والعمل به.', font: `500 22px ${FONT_EDITORIAL}`, color: MIRATH_COLORS.espresso },
      { cue: 2, text: 'نسأل الله أن يجعل القرآن والسنة ربيع قلوبنا، ونور صدورنا، وأن يرزقنا العلم النافع والعمل الصالح، وأن يجعل ما حفظناه حجةً لنا لا علينا.', font: `500 20px ${FONT_EDITORIAL}`, color: MIRATH_COLORS.cocoa },
      { cue: 3, text: 'وأن يبارك في هذه الجهود، ويجعلها غرسًا طيبًا، يمتد أثره، ويعظم أجره، ويكون لنا ميراثًا من الخير لا ينقطع.', font: `500 20px ${FONT_EDITORIAL}`, color: MIRATH_COLORS.cocoa },
      { cue: 4, text: 'فاللهم اجعلنا من أهل السنة، العاملين بها، الداعين إليها، والثابتين عليها حتى نلقاك', font: `700 24px ${FONT_EDITORIAL}`, color: MIRATH_COLORS.roseDeep },
    ];
    let curY = iy + 196;
    lines.forEach((ln) => {
      if (cueIndex >= ln.cue) {
        const p = easeCalm(cueProg(ln.cue, 1.35));
        ctx.save();
        ctx.globalAlpha = cueIndex === ln.cue ? p : 0.88;
        const blurPx = (1 - p) * 6;
        if (blurPx > 0.25) ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
        ctx.fillStyle = cueIndex === ln.cue && ln.cue !== 4 ? MIRATH_COLORS.espresso : ln.color;
        ctx.font = ln.font;
        curY += drawWrappedText(ctx, ln.text, cx, curY + (1 - p) * 8, iw - 210, 36, 'center', 3) + 22;
        ctx.filter = 'none';
        ctx.restore();
      }
    });
  }
}

interface RenderScratch {
  outCanvas: HTMLCanvasElement;
  outCtx: CanvasRenderingContext2D;
  inCanvas: HTMLCanvasElement;
  inCtx: CanvasRenderingContext2D;
}

function createScratch(): RenderScratch {
  const outCanvas = document.createElement('canvas');
  outCanvas.width = EXPORT_W;
  outCanvas.height = EXPORT_H;
  const outCtx = outCanvas.getContext('2d')!;

  const inCanvas = document.createElement('canvas');
  inCanvas.width = EXPORT_W;
  inCanvas.height = EXPORT_H;
  const inCtx = inCanvas.getContext('2d')!;

  return { outCanvas, outCtx, inCanvas, inCtx };
}

// Render complete 1:1 broadcast frame at exact timestamp t (with smooth Ken Burns,
// 2.0s background painting crossfade, true frosted glass panel, and 0.9s slide transitions!)
function renderFrameAtTime(
  ctx: CanvasRenderingContext2D,
  t: number,
  images: Record<string, HTMLImageElement | null>,
  blurredCache: Record<string, HTMLCanvasElement>,
  scratch: RenderScratch
) {
  const slideIndex = getSlideIndexAt(t);
  const slide = SLIDES[slideIndex];
  const prevSlideIndex = slideIndex > 0 ? slideIndex - 1 : -1;
  const prevSlide = prevSlideIndex >= 0 ? SLIDES[prevSlideIndex] : null;
  const sinceTransition = t - slide.transitionAtSec;

  ctx.setTransform(EXPORT_SCALE, 0, 0, EXPORT_SCALE, 0, 0);

  // 1. Painterly Video Backdrop with continuous Ken Burns & 2.0s crossfade
  ctx.fillStyle = '#F7F1E7';
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  const kb = kenBurnsParams(t);

  const bgImg = images[slide.background];
  const prevBgImg = prevSlide ? images[prevSlide.background] : null;
  const bgChanging = prevBgImg && prevSlide && prevSlide.background !== slide.background;

  if (bgChanging && sinceTransition < BG_CROSSFADE_SEC) {
    const pBg = Math.min(1, Math.max(0, sinceTransition / BG_CROSSFADE_SEC));
    drawCoverImage(ctx, prevBgImg, 0, 0, LOGICAL_W, LOGICAL_H, kb.scale, kb.panX, kb.panY);
    if (bgImg) {
      ctx.save();
      ctx.globalAlpha = pBg;
      drawCoverImage(ctx, bgImg, 0, 0, LOGICAL_W, LOGICAL_H, kb.scale, kb.panX, kb.panY);
      ctx.restore();
    }
  } else if (bgImg) {
    drawCoverImage(ctx, bgImg, 0, 0, LOGICAL_W, LOGICAL_H, kb.scale, kb.panX, kb.panY);
  }

  // Soft warm sky-to-sand overlay gradient matching App.tsx
  const overlayGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
  overlayGrad.addColorStop(0, 'rgba(251, 247, 240, 0.30)');
  overlayGrad.addColorStop(0.5, 'rgba(251, 247, 240, 0.05)');
  overlayGrad.addColorStop(1, 'rgba(242, 232, 218, 0.45)');
  ctx.fillStyle = overlayGrad;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  // 2. Main Frosted Matte Glass Panel (TRUE blurred painting inside panel!)
  const px = 48;
  const py = 32;
  const pw = LOGICAL_W - px * 2;
  const ph = LOGICAL_H - py * 2;

  ctx.save();
  ctx.shadowColor = 'rgba(59, 38, 20, 0.16)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, px, py, pw, ph, 36);
  ctx.fillStyle = 'rgba(251, 246, 239, 0.88)';
  ctx.fill();
  ctx.restore();

  // Clip inside rounded glass panel and composite blurred painting + warm matte gradient
  ctx.save();
  drawRoundedRect(ctx, px, py, pw, ph, 36);
  ctx.clip();

  const blurCur = blurredCache[slide.background];
  const blurPrev = prevSlide ? blurredCache[prevSlide.background] : null;
  if (bgChanging && blurPrev && sinceTransition < BG_CROSSFADE_SEC) {
    const pBg = Math.min(1, Math.max(0, sinceTransition / BG_CROSSFADE_SEC));
    drawCoverImage(ctx, blurPrev, 0, 0, LOGICAL_W, LOGICAL_H, kb.scale, kb.panX, kb.panY);
    if (blurCur) {
      ctx.save();
      ctx.globalAlpha = pBg;
      drawCoverImage(ctx, blurCur, 0, 0, LOGICAL_W, LOGICAL_H, kb.scale, kb.panX, kb.panY);
      ctx.restore();
    }
  } else if (blurCur) {
    drawCoverImage(ctx, blurCur, 0, 0, LOGICAL_W, LOGICAL_H, kb.scale, kb.panX, kb.panY);
  }

  const panelGrad = ctx.createLinearGradient(px, py, px + pw * 0.6, py + ph);
  panelGrad.addColorStop(0, 'rgba(254, 251, 246, 0.90)');
  panelGrad.addColorStop(0.55, 'rgba(250, 244, 236, 0.84)');
  panelGrad.addColorStop(1, 'rgba(247, 239, 230, 0.88)');
  ctx.fillStyle = panelGrad;
  ctx.fillRect(px, py, pw, ph);
  ctx.restore();

  // Specular outer glass border
  ctx.save();
  drawRoundedRect(ctx, px, py, pw, ph, 36);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // 3. Slide Foreground with True 0.9s Calm Crossfade & Gentle Slide Drift
  const cueIndex = getCueIndexForSlide(slideIndex, t);
  const inTransition = prevSlideIndex >= 0 && sinceTransition < SLIDE_ENTER_SEC;

  if (!inTransition) {
    drawSlideForeground(ctx, slideIndex, cueIndex, t, images);
    return;
  }

  // Outgoing slide fades out softly over SLIDE_EXIT_SEC (0.5s)
  if (sinceTransition < SLIDE_EXIT_SEC) {
    const pExit = easeExit(sinceTransition / SLIDE_EXIT_SEC);
    scratch.outCtx.setTransform(1, 0, 0, 1, 0, 0);
    scratch.outCtx.clearRect(0, 0, EXPORT_W, EXPORT_H);
    scratch.outCtx.setTransform(EXPORT_SCALE, 0, 0, EXPORT_SCALE, 0, 0);
    const prevCueIdx = SLIDES[prevSlideIndex].cues.length - 1;
    drawSlideForeground(scratch.outCtx, prevSlideIndex, prevCueIdx, slide.transitionAtSec - 0.01, images);

    ctx.save();
    ctx.globalAlpha = 1 - pExit;
    const sc = 1 + 0.01 * pExit;
    const dx = 18 * pExit;
    ctx.translate(LOGICAL_W / 2 + dx, LOGICAL_H / 2);
    ctx.scale(sc, sc);
    ctx.drawImage(scratch.outCanvas, -LOGICAL_W / 2, -LOGICAL_H / 2, LOGICAL_W, LOGICAL_H);
    ctx.restore();
  }

  // Incoming slide glides & fades in softly over SLIDE_ENTER_SEC (0.9s)
  const pEnter = easeCalm(sinceTransition / SLIDE_ENTER_SEC);
  scratch.inCtx.setTransform(1, 0, 0, 1, 0, 0);
  scratch.inCtx.clearRect(0, 0, EXPORT_W, EXPORT_H);
  scratch.inCtx.setTransform(EXPORT_SCALE, 0, 0, EXPORT_SCALE, 0, 0);
  drawSlideForeground(scratch.inCtx, slideIndex, cueIndex, t, images);

  ctx.save();
  ctx.globalAlpha = pEnter;
  const sc = 0.985 + 0.015 * pEnter;
  const dx = -18 * (1 - pEnter);
  ctx.translate(LOGICAL_W / 2 + dx, LOGICAL_H / 2);
  ctx.scale(sc, sc);
  ctx.drawImage(scratch.inCanvas, -LOGICAL_W / 2, -LOGICAL_H / 2, LOGICAL_W, LOGICAL_H);
  ctx.restore();
}

async function getAudioDuration(url: string): Promise<number> {
  if (!url) return TOTAL_PRESENTATION_DURATION_SEC;
  return new Promise((resolve) => {
    const a = new Audio();
    a.preload = 'metadata';
    a.onloadedmetadata = () => {
      if (Number.isFinite(a.duration) && a.duration > 0) {
        resolve(a.duration);
      } else {
        resolve(TOTAL_PRESENTATION_DURATION_SEC);
      }
    };
    a.onerror = () => resolve(TOTAL_PRESENTATION_DURATION_SEC);
    a.src = url;
  });
}

async function pickSupportedVideoConfig(): Promise<VideoEncoderConfig | null> {
  if (typeof window === 'undefined' || typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return null;
  }
  const candidates: VideoEncoderConfig[] = [
    {
      codec: 'avc1.640028', // H.264 High Profile Level 4.0 (1080p30)
      width: EXPORT_W,
      height: EXPORT_H,
      bitrate: 4_800_000,
      bitrateMode: 'variable',
      framerate: EXPORT_FPS,
      latencyMode: 'quality',
    },
    {
      codec: 'avc1.4d002a', // H.264 Main Profile Level 4.2
      width: EXPORT_W,
      height: EXPORT_H,
      bitrate: 4_500_000,
      framerate: EXPORT_FPS,
    },
    {
      codec: 'avc1.42002a', // H.264 Baseline Profile Level 4.2
      width: EXPORT_W,
      height: EXPORT_H,
      bitrate: 4_200_000,
      framerate: EXPORT_FPS,
    },
  ];
  for (const cfg of candidates) {
    try {
      const support = await VideoEncoder.isConfigSupported(cfg);
      if (support.supported) return support.config ?? cfg;
    } catch {
      // Try next codec profile
    }
  }
  return null;
}

// Primary Engine: True Constant 30.000fps GPU WebCodecs H.264 + Lossless Server AAC 48kHz Remux
async function exportWithWebCodecs(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  totalDuration: number,
  images: Record<string, HTMLImageElement | null>,
  blurredCache: Record<string, HTMLCanvasElement>,
  scratch: RenderScratch,
  videoConfig: VideoEncoderConfig,
  isCancelled: () => boolean,
  onActiveAbort: (ctrl: AbortController) => void,
  onProgress: (p: ExportProgress) => void
): Promise<Blob | null> {
  const totalFrames = Math.ceil(totalDuration * EXPORT_FPS);

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: {
      codec: 'avc',
      width: EXPORT_W,
      height: EXPORT_H,
    },
    fastStart: 'in-memory',
  });

  let encodeError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      muxer.addVideoChunk(chunk, meta);
    },
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  encoder.configure(videoConfig);

  try {
    for (let f = 0; f < totalFrames; f++) {
      if (isCancelled()) {
        try {
          encoder.close();
        } catch {
          // Ignore close errors on cancel
        }
        return null;
      }
      if (encodeError) throw encodeError;

      const t = f / EXPORT_FPS;
      renderFrameAtTime(ctx, t, images, blurredCache, scratch);

      // Apply encoder backpressure smoothly so memory stays cool & UI never freezes
      while (encoder.encodeQueueSize > 8) {
        await new Promise((r) => setTimeout(r, 4));
        if (isCancelled()) {
          encoder.close();
          return null;
        }
        if (encodeError) throw encodeError;
      }

      const timestampUs = Math.round((f * 1_000_000) / EXPORT_FPS);
      const nextTimestampUs = Math.round(((f + 1) * 1_000_000) / EXPORT_FPS);
      const frame = new VideoFrame(canvas, {
        timestamp: timestampUs,
        duration: nextTimestampUs - timestampUs,
      });
      const isKeyFrame = f % (EXPORT_FPS * 2) === 0;
      encoder.encode(frame, { keyFrame: isKeyFrame });
      frame.close();

      if (f % 4 === 0 || f === totalFrames - 1) {
        const si = getSlideIndexAt(t);
        const pct = 5 + ((f + 1) / totalFrames) * 78; // 5% -> 83%
        onProgress({
          percent: pct,
          currentTime: Math.min(totalDuration, t),
          duration: totalDuration,
          slideTitle: SLIDES[si].shortTitle,
          slideIndex: si + 1,
          totalSlides: SLIDES.length,
          phaseLabel: `تسجيل الشريحة ${toArabicDigits(si + 1)} من ${toArabicDigits(SLIDES.length)} • 1080p 30fps`,
        });
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    await encoder.flush();
    encoder.close();
    if (encodeError) throw encodeError;
    if (isCancelled()) return null;

    muxer.finalize();
    const rawVideoBuffer = muxer.target.buffer;

    onProgress({
      percent: 88,
      currentTime: totalDuration,
      duration: totalDuration,
      slideTitle: SLIDES[SLIDES.length - 1].shortTitle,
      slideIndex: SLIDES.length,
      totalSlides: SLIDES.length,
      phaseLabel: MASTER_AUDIO_URL
        ? 'دمج الصوت النقي مع الفيديو بدون أي ضغط إضافي...'
        : 'تجهيز ملف MP4 النهائي...',
    });

    const abort = new AbortController();
    onActiveAbort(abort);
    const qs = MASTER_AUDIO_URL
      ? `?audioUrl=${encodeURIComponent(MASTER_AUDIO_URL)}`
      : '';
    const muxRes = await fetch(`/api/export-video/mux-audio${qs}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: rawVideoBuffer,
      signal: abort.signal,
    });

    if (!muxRes.ok) {
      let msg = 'تعذّر دمج الصوت مع الفيديو.';
      try {
        const j = (await muxRes.json()) as { error?: string };
        if (j.error) msg = j.error;
      } catch {
        // Ignore parse failure
      }
      throw new Error(msg);
    }

    return await muxRes.blob();
  } catch (err) {
    try {
      if (encoder.state !== 'closed') encoder.close();
    } catch {
      // Ignore cleanup errors
    }
    throw err;
  }
}

// Fallback Engine for browsers without WebCodecs: uses the exact same 1:1 visual renderer
// with smooth slide crossfades & frosted glass, sent in batches to ffmpeg on the server.
async function exportWithServerFallback(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  totalDuration: number,
  images: Record<string, HTMLImageElement | null>,
  blurredCache: Record<string, HTMLCanvasElement>,
  scratch: RenderScratch,
  isCancelled: () => boolean,
  onJobId: (id: string | null) => void,
  onActiveAbort: (ctrl: AbortController) => void,
  onProgress: (p: ExportProgress) => void
): Promise<Blob | null> {
  const startRes = await fetch('/api/export-video/start', { method: 'POST' });
  if (!startRes.ok) throw new Error('تعذّر بدء تجهيز الفيديو.');
  const { jobId } = (await startRes.json()) as { jobId: string };
  onJobId(jobId);

  const serverSegments: Array<{ frameIndex: number; durationSec: number; ext: 'jpg' }> = [];
  const pendingBatch: Array<{ index: number; dataUrl: string }> = [];
  let frameIndex = 0;

  const flushBatch = async () => {
    if (pendingBatch.length === 0) return;
    const frames = pendingBatch.splice(0, pendingBatch.length);
    const res = await fetch('/api/export-video/frames', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId, frames }),
    });
    if (!res.ok) throw new Error('تعذّر إرسال إطارات الفيديو.');
    await new Promise((r) => setTimeout(r, 0));
  };

  // Sample 12fps during transitions/active animations and hold clean frames during pauses
  let cursor = 0;
  while (cursor < totalDuration - 0.01 && frameIndex < 2900) {
    if (isCancelled()) return null;
    const si = getSlideIndexAt(cursor);
    const s = SLIDES[si];
    const ci = getCueIndexForSlide(si, cursor);
    const sinceTr = cursor - s.transitionAtSec;
    const cueStart = ci >= 0 ? s.cues[ci].startSec : s.transitionAtSec;
    const sinceCue = cursor - cueStart;
    const isTransitioning = si > 0 && sinceTr < SLIDE_ENTER_SEC + 0.1;
    const isBarSlide = (s.id === 4 && ci >= 2) || (s.id === 8 && ci >= 1);
    const isAnimating = isTransitioning || sinceCue < 2.2 || isBarSlide;
    const step = isTransitioning ? 1 / 18 : isAnimating ? 1 / 10 : 0.6;
    const dur = Math.min(step, totalDuration - cursor);

    renderFrameAtTime(ctx, cursor + dur * 0.5, images, blurredCache, scratch);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    pendingBatch.push({ index: frameIndex, dataUrl });
    serverSegments.push({ frameIndex, durationSec: dur, ext: 'jpg' });
    frameIndex++;
    cursor += dur;

    if (pendingBatch.length >= 12) await flushBatch();
    if (frameIndex % 6 === 0) {
      onProgress({
        percent: 5 + (cursor / totalDuration) * 74,
        currentTime: cursor,
        duration: totalDuration,
        slideTitle: s.shortTitle,
        slideIndex: si + 1,
        totalSlides: SLIDES.length,
        phaseLabel: `تصيير الشريحة ${toArabicDigits(si + 1)} من ${toArabicDigits(SLIDES.length)} بدقة 1080p`,
      });
    }
  }

  await flushBatch();
  if (isCancelled()) return null;

  onProgress({
    percent: 85,
    currentTime: totalDuration,
    duration: totalDuration,
    slideTitle: SLIDES[SLIDES.length - 1].shortTitle,
    slideIndex: SLIDES.length,
    totalSlides: SLIDES.length,
    phaseLabel: 'دمج الصوت وتصدير فيديو MP4 بأعلى جودة...',
  });

  const abort = new AbortController();
  onActiveAbort(abort);
  const finishRes = await fetch('/api/export-video/finish', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jobId,
      audioUrl: MASTER_AUDIO_URL || undefined,
      segments: serverSegments,
    }),
    signal: abort.signal,
  });

  if (!finishRes.ok) {
    throw new Error('تعذّر تجميع الفيديو النهائي.');
  }

  const blob = await finishRes.blob();
  onJobId(null);
  return blob;
}

function cancelServerJob(jobId: string) {
  fetch('/api/export-video/cancel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jobId }),
  }).catch(() => {});
}

export async function exportPresentationVideo(
  onProgress: (p: ExportProgress) => void,
  onComplete: (blob: Blob, ext: 'mp4') => void,
  onError: (msg: string) => void
): Promise<ExportController> {
  let cancelled = false;
  let activeJobId: string | null = null;
  let activeAbort: AbortController | null = null;

  const controller: ExportController = {
    cancel: () => {
      cancelled = true;
      activeAbort?.abort();
      if (activeJobId) {
        cancelServerJob(activeJobId);
        activeJobId = null;
      }
    },
    finishEarly: () => {
      cancelled = true;
      activeAbort?.abort();
      if (activeJobId) {
        cancelServerJob(activeJobId);
        activeJobId = null;
      }
    },
  };

  try {
    onProgress({
      percent: 1,
      currentTime: 0,
      duration: TOTAL_PRESENTATION_DURATION_SEC,
      slideTitle: SLIDES[0].shortTitle,
      slideIndex: 1,
      totalSlides: SLIDES.length,
      phaseLabel: 'تحميل الخطوط والصور بأعلى دقة...',
    });

    await loadThmanyahFonts();

    const uniqueSrcs = Array.from(new Set(Object.values(ASSETS)));
    const loadedPairs = await Promise.all(
      uniqueSrcs.map(async (src) => [src, await loadImage(src)] as const)
    );
    const images: Record<string, HTMLImageElement | null> = {};
    loadedPairs.forEach(([src, img]) => {
      images[src] = img;
    });

    if (cancelled) return controller;

    const totalDuration = await getAudioDuration(MASTER_AUDIO_URL);
    const blurredCache = buildBlurredBackdropCache(images);
    const scratch = createScratch();

    const canvas = document.createElement('canvas');
    canvas.width = EXPORT_W;
    canvas.height = EXPORT_H;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('تعذّر إنشاء مساحة تصدير الفيديو.');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    warmupCanvasFonts(ctx);

    let blob: Blob | null = null;
    const webCodecsCfg = await pickSupportedVideoConfig();

    if (webCodecsCfg) {
      try {
        blob = await exportWithWebCodecs(
          canvas,
          ctx,
          totalDuration,
          images,
          blurredCache,
          scratch,
          webCodecsCfg,
          () => cancelled,
          (a) => {
            activeAbort = a;
          },
          onProgress
        );
      } catch (wcErr) {
        if (cancelled) return controller;
        console.warn('[WebCodecs fallback to server ffmpeg]', wcErr);
        blob = await exportWithServerFallback(
          canvas,
          ctx,
          totalDuration,
          images,
          blurredCache,
          scratch,
          () => cancelled,
          (id) => {
            activeJobId = id;
          },
          (a) => {
            activeAbort = a;
          },
          onProgress
        );
      }
    } else {
      blob = await exportWithServerFallback(
        canvas,
        ctx,
        totalDuration,
        images,
        blurredCache,
        scratch,
        () => cancelled,
        (id) => {
          activeJobId = id;
        },
        (a) => {
          activeAbort = a;
        },
        onProgress
      );
    }

    if (cancelled || !blob) return controller;

    onProgress({
      percent: 100,
      currentTime: totalDuration,
      duration: totalDuration,
      slideTitle: SLIDES[SLIDES.length - 1].shortTitle,
      slideIndex: SLIDES.length,
      totalSlides: SLIDES.length,
      phaseLabel: 'اكتمل التصدير بأعلى جودة بنجاح',
    });

    onComplete(blob, 'mp4');
  } catch (err) {
    if (activeJobId) {
      cancelServerJob(activeJobId);
      activeJobId = null;
    }
    if (cancelled) return controller;
    onError(err instanceof Error ? err.message : 'حدث خطأ أثناء تصدير الفيديو.');
  }

  return controller;
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
