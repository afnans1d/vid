import { ASSETS, MASTER_AUDIO_URL, MIRATH_COLORS, SLIDES, TOTAL_PRESENTATION_DURATION_SEC, computeSlide8Progress, computeVisionPillarProgress, toArabicDigits } from '../data/slides';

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

const WIDTH = 1280;
const HEIGHT = 720;

const FONT_DISPLAY = '"Thmanyah Serif Display", "Thmanyah Sans", serif';
const FONT_EDITORIAL = '"Thmanyah Serif Text", "Thmanyah Sans", serif';
const FONT_SANS = '"Thmanyah Sans", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_SAMPLE = 'برنامج ميراث النسائي ١٢٣٤٥٦٧٨٩٠ 0123456789 ٪،.ﷺ';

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
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  scale = 1
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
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
  const dx = x + (w - drawW) / 2;
  const dy = y + (h - drawH) / 2;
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
  ctx.shadowColor = highlighted ? 'rgba(168, 68, 82, 0.24)' : 'rgba(59, 38, 20, 0.1)';
  ctx.shadowBlur = highlighted ? 28 : 18;
  ctx.shadowOffsetY = 8;
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.fillStyle = highlighted ? 'rgba(255, 255, 255, 0.96)' : 'rgba(253, 249, 243, 0.91)';
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = highlighted ? 'rgba(168, 68, 82, 0.55)' : 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = highlighted ? 2 : 1.5;
  ctx.stroke();
  ctx.restore();
}

function easeOutCubic(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - c, 2.2);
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
  arabicDigits = true
) {
  const p = easeOutCubic(progress);
  ctx.save();
  ctx.globalAlpha = p;
  drawGlassCard(ctx, x, y + (1 - p) * 14, w, h, 24, highlighted);

  const cx = x + w / 2;
  const cy = y + (1 - p) * 14 + h * 0.4;
  const r = Math.min(w, h) * 0.25;
  const stroke = 10;

  // Track ring
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(59, 38, 20, 0.1)';
  ctx.lineWidth = stroke;
  ctx.stroke();

  // Value ring
  const ratio = Math.min(1, Math.max(0, value / max)) * p;
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = stroke;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Number
  const shown = Math.round(value * p);
  ctx.fillStyle = MIRATH_COLORS.espresso;
  ctx.font = `700 34px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(arabicDigits ? toArabicDigits(shown) : String(shown), cx, cy - 4);

  const pct = Math.round((value / max) * 100);
  ctx.fillStyle = MIRATH_COLORS.taupe;
  ctx.font = `500 13px ${FONT_SANS}`;
  ctx.fillText(arabicDigits ? `${toArabicDigits(pct)}٪` : `${pct}%`, cx, cy + 20);

  // Label
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = MIRATH_COLORS.espresso;
  ctx.font = `700 18px ${FONT_SANS}`;
  drawWrappedText(ctx, label, cx, y + (1 - p) * 14 + h * 0.78, w - 24, 24, 'center', 2);

  if (sublabel) {
    ctx.fillStyle = MIRATH_COLORS.cocoa;
    ctx.font = `500 13px ${FONT_SANS}`;
    ctx.fillText(sublabel, cx, y + (1 - p) * 14 + h * 0.91);
  }
  ctx.restore();
}

function computeSyncedState(t: number): { slideIndex: number; cueIndex: number } {
  let slideIndex = 0;
  for (let s = SLIDES.length - 1; s >= 0; s--) {
    if (t >= SLIDES[s].transitionAtSec) {
      slideIndex = s;
      break;
    }
  }
  const slide = SLIDES[slideIndex];
  let cueIndex = -1;
  for (let c = 0; c < slide.cues.length; c++) {
    if (t >= slide.cues[c].startSec - 0.08) {
      cueIndex = c;
    }
  }
  return { slideIndex, cueIndex };
}


interface RenderOverride {
  slideIndex: number;
  cueIndex: number;
  settled: boolean;
  barTime?: number;
}

function renderSlideToCanvas(
  ctx: CanvasRenderingContext2D,
  t: number,
  images: Record<string, HTMLImageElement | null>,
  override?: RenderOverride
) {
  const synced = override ?? computeSyncedState(t);
  const { slideIndex, cueIndex } = synced;
  const slide = SLIDES[slideIndex];
  const progressTime = override?.barTime ?? t;
  const cueProg = (c: number, dur = 0.8) => {
    if (override?.settled) return 1;
    const start = slide.cues[c]?.startSec ?? slide.startSec;
    return Math.min(1, Math.max(0, (t - (start - 0.08)) / dur));
  };
  void progressTime;

  // Clear background
  ctx.fillStyle = '#F7F1E7';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Background painting with subtle Ken Burns
  const bg = images[slide.background];
  if (bg) {
    const scale = 1.02 + 0.05 * (0.5 + 0.5 * Math.sin(t * 0.22));
    drawCoverImage(ctx, bg, 0, 0, WIDTH, HEIGHT, scale);
  }
  const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  grad.addColorStop(0, 'rgba(251, 247, 240, 0.30)');
  grad.addColorStop(0.5, 'rgba(251, 247, 240, 0.05)');
  grad.addColorStop(1, 'rgba(242, 232, 218, 0.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Main frosted matte glass frame
  const px = 48;
  const py = 32;
  const pw = WIDTH - px * 2;
  const ph = HEIGHT - py * 2;

  ctx.save();
  ctx.shadowColor = 'rgba(59, 38, 20, 0.16)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, px, py, pw, ph, 36);
  const panelGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
  panelGrad.addColorStop(0, 'rgba(254, 251, 246, 0.92)');
  panelGrad.addColorStop(0.55, 'rgba(250, 244, 236, 0.87)');
  panelGrad.addColorStop(1, 'rgba(247, 239, 230, 0.91)');
  ctx.fillStyle = panelGrad;
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, px, py, pw, ph, 36);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Inner content bounds
  const ix = px + 50;
  const iy = py + 38;
  const iw = pw - 100;
  const ih = ph - 76;
  const cx = WIDTH / 2;

  ctx.direction = 'rtl';
  ctx.textBaseline = 'alphabetic';

  // Render active slide
  if (slide.id === 1) {
    // Logos header
    const mirathLogo = images[ASSETS.mirathLogo];
    const dawahLogo = images[ASSETS.dawahLogo];
    if (mirathLogo) drawContainImage(ctx, mirathLogo, ix + iw - 230, iy, 230, 100);
    if (dawahLogo) drawContainImage(ctx, dawahLogo, ix, iy, 230, 100);

    ctx.strokeStyle = 'rgba(59, 38, 20, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ix, iy + 114);
    ctx.lineTo(ix + iw, iy + 114);
    ctx.stroke();

    if (cueIndex >= 0) {
      const p = easeOutCubic(cueProg(0, 1.05));
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 72px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('برنامج ميراث النسائي', cx, iy + 290 + (1 - p) * 10);
      ctx.restore();
    }
    if (cueIndex >= 1) {
      const p = easeOutCubic(cueProg(1, 1.15));
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = MIRATH_COLORS.rose;
      ctx.fillRect(cx - 64 * p, iy + 328, 128 * p, 3);
      ctx.font = `500 34px ${FONT_EDITORIAL}`;
      ctx.textAlign = 'center';
      ctx.fillText('لحفظ السنة النبوية والمتون العلمية', cx, iy + 388);
      ctx.restore();
    }
  } else if (slide.id === 2) {
    // Slide 2 — Minimal Tear-Off Hijri Calendar Leaf
    ctx.textAlign = 'center';
    ctx.fillStyle = MIRATH_COLORS.espresso;
    ctx.font = `700 48px ${FONT_DISPLAY}`;
    ctx.fillText('تاريخ بداية البرنامج', cx, iy + 62);
    ctx.fillStyle = 'rgba(168, 68, 82, 0.55)';
    ctx.fillRect(cx - 42, iy + 82, 84, 3);

    const slideProg = (dur = 1.15) =>
      override?.settled ? 1 : Math.min(1, Math.max(0, (t - slide.transitionAtSec) / dur));
    const pLeaf = easeOutCubic(slideProg(1.15));
    const pDay = easeOutCubic(slideProg(1.8));
    const p2 = cueIndex >= 2 ? easeOutCubic(cueProg(2, 1.85)) : 0;

    const cw = 420;
    const ch = 410;
    const cardX = cx - cw / 2;
    const cardY = iy + 132 + (1 - pLeaf) * 18;

    ctx.save();
    ctx.globalAlpha = pLeaf;
    drawGlassCard(ctx, cardX, cardY, cw, ch, 36);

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

    // Subtle Binder Rings
    ctx.fillStyle = '#FBF7F0';
    ctx.beginPath();
    ctx.arc(cardX + 76, cardY + 20, 7, 0, Math.PI * 2);
    ctx.arc(cardX + cw - 76, cardY + 20, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FBF7F0';
    ctx.font = `700 32px ${FONT_DISPLAY}`;
    ctx.fillText('ربيع الآخر', cx, cardY + 68);
    ctx.fillStyle = '#E9C8CD';
    ctx.font = `500 18px ${FONT_SANS}`;
    ctx.fillText('الشهر ٤', cx, cardY + 98);

    // Hero Day Number
    ctx.fillStyle = MIRATH_COLORS.rose;
    ctx.font = `700 132px ${FONT_DISPLAY}`;
    ctx.fillText(toArabicDigits(Math.max(1, Math.round(9 * pDay))), cx, cardY + 252);

    // Thin divider
    ctx.fillStyle = 'rgba(59, 38, 20, 0.14)';
    ctx.fillRect(cx - 56, cardY + 282, 112, 1.5);

    // Year
    ctx.fillStyle = cueIndex >= 2 ? MIRATH_COLORS.espresso : 'rgba(59, 38, 20, 0.65)';
    ctx.font = `700 38px ${FONT_DISPLAY}`;
    const yr = cueIndex >= 2 ? toArabicDigits(Math.round(1448 * Math.max(0.95, p2))) : '١٤٤٨';
    ctx.fillText(`${yr} هـ`, cx, cardY + 334);

    // Semester
    ctx.fillStyle = cueIndex === 1 ? MIRATH_COLORS.rose : MIRATH_COLORS.cocoa;
    ctx.font = `500 22px ${FONT_EDITORIAL}`;
    ctx.fillText('الفصل الدراسي الأول', cx, cardY + 374);
    ctx.restore();
  } else if (slide.id === 3) {
    ctx.fillStyle = MIRATH_COLORS.espresso;
    ctx.font = `700 46px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('أرقام البرنامج', cx, iy + 62);
    ctx.fillStyle = 'rgba(168, 68, 82, 0.5)';
    ctx.fillRect(cx - 42, iy + 82, 84, 3);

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
        drawCircularGaugeCard(ctx, x, y, cw, ch, m.value, m.max, m.label, undefined, m.color, cueProg(i, 1.9), cueIndex === i);
      }
    });
  } else if (slide.id === 4) {
    if (cueIndex >= 0) {
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 46px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('رؤية البرنامج', cx, iy + 54);
    }
    if (cueIndex >= 1) {
      ctx.fillStyle = MIRATH_COLORS.cocoa;
      ctx.font = `500 22px ${FONT_EDITORIAL}`;
      drawWrappedText(
        ctx,
        'برنامج يعنى بحفظ السنة النبوية والمتون العلمية ، وشرحها في بيئة علمية تعليمية محفزة ..',
        cx,
        iy + 102,
        iw - 140,
        34,
        'center',
        2
      );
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
        const p = easeOutCubic(cueProg(pl.cue, 1.15));
        const barRatio =
          override?.settled || cueIndex > pl.cue
            ? 1
            : cueIndex === pl.cue
            ? computeVisionPillarProgress(t, pl.cue) / 100
            : 0;
        const x = ix + iw - cw - i * (cw + gap);
        ctx.save();
        ctx.globalAlpha = p;
        drawGlassCard(ctx, x, y + (1 - p) * 10, cw, ch, 26, cueIndex === pl.cue);
        ctx.fillStyle = pl.color;
        ctx.font = `700 32px ${FONT_DISPLAY}`;
        ctx.textAlign = 'right';
        ctx.fillText(pl.num, x + cw - 28, y + (1 - p) * 10 + 54);
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `500 17px ${FONT_SANS}`;
        drawWrappedText(ctx, pl.text, x + cw - 28, y + (1 - p) * 10 + 98, cw - 56, 30, 'right', 6);
        // Progress accent bar synced live with speech duration
        ctx.fillStyle = 'rgba(59, 38, 20, 0.1)';
        ctx.fillRect(x + 28, y + (1 - p) * 10 + ch - 30, cw - 56, 5);
        ctx.fillStyle = pl.color;
        ctx.fillRect(x + cw - 28 - (cw - 56) * barRatio, y + (1 - p) * 10 + ch - 30, (cw - 56) * barRatio, 5);
        ctx.restore();
      }
    });
  } else if (slide.id === 5) {
    if (cueIndex >= 0) {
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 46px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('مسارات البرنامج', cx, iy + 58);
    }
    if (cueIndex >= 1) {
      ctx.fillStyle = MIRATH_COLORS.cocoa;
      ctx.font = `500 20px ${FONT_EDITORIAL}`;
      drawWrappedText(
        ctx,
        'مسار الحفظ : واعتمد فيه هذا الفصل وهي ( المرحلة التمهيدية) بحفظ متن مختصر الأذكار والآداب ومتن أصول الإسلام',
        cx,
        iy + 106,
        iw - 140,
        32,
        'center',
        2
      );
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
        const p = easeOutCubic(cueProg(b.cue, 1.05));
        const x = i === 0 ? startX + cw + gap : startX;
        ctx.save();
        ctx.globalAlpha = p;
        drawGlassCard(ctx, x, y + (1 - p) * 10, cw, ch, 26, cueIndex === b.cue);
        if (b.img) {
          ctx.save();
          drawRoundedRect(ctx, x + cw - 172, y + 26 + (1 - p) * 10, 146, 206, 12);
          ctx.clip();
          drawCoverImage(ctx, b.img, x + cw - 172, y + 26 + (1 - p) * 10, 146, 206);
          ctx.restore();
        }
        ctx.textAlign = 'right';
        ctx.fillStyle = b.accent;
        ctx.font = `700 15px ${FONT_SANS}`;
        ctx.fillText('المرحلة التمهيدية', x + cw - 198, y + 86 + (1 - p) * 10);
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 26px ${FONT_DISPLAY}`;
        drawWrappedText(ctx, b.title, x + cw - 198, y + 128 + (1 - p) * 10, 230, 38, 'right', 3);
        ctx.fillStyle = b.accent;
        ctx.globalAlpha = p * 0.45;
        ctx.fillRect(x + cw - 254, y + 206 + (1 - p) * 10, 56, 3);
        ctx.restore();
      }
    });
  } else if (slide.id === 6) {
    if (cueIndex >= 0) {
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 46px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('آلية البرنامج', cx, iy + 54);
      ctx.fillStyle = 'rgba(168, 68, 82, 0.5)';
      ctx.fillRect(cx - 42, iy + 72, 84, 3);
    }
    const ry = iy + 135;
    const rh = 390;
    const rightW = iw * 0.41;
    const leftW = iw - rightW - 24;
    if (cueIndex >= 1) {
      drawGlassCard(ctx, ix + iw - rightW, ry, rightW, rh, 26);
      const rx = ix + iw - 32;
      ctx.textAlign = 'right';
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 26px ${FONT_SANS}`;
      ctx.fillText('حضورياً يوم السبت', rx, ry + 78);
      ctx.fillStyle = MIRATH_COLORS.rose;
      ctx.font = `700 20px ${FONT_SANS}`;
      ctx.fillText('فترة العصر', rx, ry + 114);
      ctx.strokeStyle = 'rgba(59, 38, 20, 0.1)';
      ctx.beginPath();
      ctx.moveTo(ix + iw - rightW + 30, ry + 146);
      ctx.lineTo(rx, ry + 146);
      ctx.stroke();
      ctx.fillStyle = MIRATH_COLORS.cocoa;
      ctx.font = `500 18px ${FONT_SANS}`;
      drawWrappedText(ctx, 'على مدار الفصل الدراسي.، عدا أوقات الإجازات والاختبارات الرسمية', rx, ry + 190, rightW - 64, 34, 'right', 3);
      if (cueIndex >= 2) {
        drawRoundedRect(ctx, ix + iw - rightW + 26, ry + 275, rightW - 52, 86, 16);
        ctx.fillStyle = 'rgba(59, 38, 20, 0.05)';
        ctx.fill();
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `500 15px ${FONT_SANS}`;
        drawWrappedText(ctx, 'تكلف الطالبة بحفظ المقدار الجديد ، وتربط ذلك المحفوظ ، ومراجعة المحفوظ السابق', rx - 18, ry + 308, rightW - 88, 26, 'right', 3);
      }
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
        cueProg(cur.cue, 1.6),
        false
      );
      steps.forEach((st, i) => {
        if (cueIndex >= st.cue) {
          const p = easeOutCubic(cueProg(st.cue, 1.1));
          const sx = ix + 234;
          const sw = leftW - 258;
          const sy = ry + 48 + i * 102;
          ctx.save();
          ctx.globalAlpha = p;
          drawGlassCard(ctx, sx, sy, sw, 86, 18, cueIndex === st.cue);
          ctx.textAlign = 'right';
          ctx.fillStyle = cueIndex === st.cue ? MIRATH_COLORS.rose : MIRATH_COLORS.espresso;
          ctx.font = `700 18px ${FONT_SANS}`;
          ctx.fillText(st.title, sx + sw - 20, sy + 36);
          ctx.textAlign = 'left';
          ctx.fillStyle = st.color;
          ctx.font = `700 15px ${FONT_SANS}`;
          ctx.fillText(`${toArabicDigits(st.pct)}٪`, sx + 20, sy + 36);
          ctx.textAlign = 'right';
          ctx.fillStyle = MIRATH_COLORS.cocoa;
          ctx.font = `500 15px ${FONT_SANS}`;
          ctx.fillText(st.desc, sx + sw - 20, sy + 64);
          ctx.restore();
        }
      });
    }
  } else if (slide.id === 7) {
    if (cueIndex >= 0) {
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 46px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('أنشطة البرنامج', cx, iy + 54);
      ctx.fillStyle = 'rgba(168, 68, 82, 0.5)';
      ctx.fillRect(cx - 42, iy + 72, 84, 3);
    }
    const ry = iy + 145;
    const rw = iw * 0.5 - 12;
    if (cueIndex >= 1) {
      const p1 = easeOutCubic(cueProg(1, 1.1));
      ctx.save();
      ctx.globalAlpha = p1;
      drawGlassCard(ctx, ix + iw - rw, ry + (1 - p1) * 12, rw, 175, 24, cueIndex === 1);
      ctx.textAlign = 'right';
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 22px ${FONT_SANS}`;
      ctx.fillText('المسابقة التنافسية بين الحلق', ix + iw - 28, ry + 54 + (1 - p1) * 12);
      ctx.fillStyle = MIRATH_COLORS.cocoa;
      ctx.font = `500 17px ${FONT_SANS}`;
      drawWrappedText(ctx, 'تقام مسابقة تنافسية بين الحلق ، ويتم جمع النقاط ، وتكريم الحلقة الفائزة بآخر الفصل', ix + iw - 28, ry + 96 + (1 - p1) * 12, rw - 56, 30, 'right', 3);
      ctx.restore();
    }
    if (cueIndex >= 2) {
      const p2 = easeOutCubic(cueProg(2, 1.1));
      ctx.save();
      ctx.globalAlpha = p2;
      drawGlassCard(ctx, ix + iw - rw, ry + 195 + (1 - p2) * 12, rw, 175, 24, cueIndex === 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 22px ${FONT_SANS}`;
      ctx.fillText('سؤال الأسبوع', ix + iw - 28, ry + 249 + (1 - p2) * 12);
      ctx.fillStyle = MIRATH_COLORS.cocoa;
      ctx.font = `500 17px ${FONT_SANS}`;
      drawWrappedText(ctx, 'مسابقة اسبوعية عبر الواتساب ، يتم إرسال مقطع وسؤال ، ويتم تكريم الفائزات بيوم وقت البرنامج', ix + iw - 28, ry + 291 + (1 - p2) * 12, rw - 56, 30, 'right', 3);
      ctx.restore();
    }
    const gw = (iw * 0.5 - 32) / 2;
    if (cueIndex >= 3) {
      drawCircularGaugeCard(ctx, ix + gw + 20, ry + 20, gw, 330, 10, 15, 'سؤال الاسبوع : 10', 'عبر الواتساب', MIRATH_COLORS.rose, cueProg(3, 1.85), cueIndex === 3, false);
    }
    if (cueIndex >= 4) {
      drawCircularGaugeCard(ctx, ix, ry + 20, gw, 330, 5, 15, 'الأنشطة الحضورية : 5', 'مسابقات الحلق', MIRATH_COLORS.espresso, cueProg(4, 1.85), cueIndex === 4, false);
    }
  } else if (slide.id === 8) {
    if (cueIndex >= 0) {
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 46px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('مسار البرنامج', cx, iy + 52);
    }
    if (cueIndex >= 1) {
      ctx.fillStyle = MIRATH_COLORS.cocoa;
      ctx.font = `500 20px ${FONT_EDITORIAL}`;
      ctx.textAlign = 'center';
      ctx.fillText('يقسم المسار الى أوقات الحفظ وأوقات للمراجعة والربط', cx, iy + 96);
    }
    const cards = [
      { cue: 1, title: 'أوقات الحفظ والمراجعة والربط', desc: 'يقسم المسار الى أوقات الحفظ وأوقات للمراجعة والربط' },
      { cue: 2, title: 'الاختبارات', desc: 'تكون بعد إتمام الطالبة من المقرر ، بحيث تختبر على المقرر الواحد ، وكذلك تسرد المقرر كاملاً في جلسة واحدة أو جلستين حسب تحديد المعلمة ، وتقييم مستواها' },
      { cue: 3, title: 'شهادة الإتمام', desc: 'عند اتمام الطالبة بحفظ المقررات واجتياز الاختبار تعطئ شهادة إتمام من قبل إدارة قسم الدعوة ..' },
    ];
    const gap = 20;
    const cw = (iw - gap * 2) / 3;
    const y = iy + 135;
    const ch = 278;
    cards.forEach((c, i) => {
      if (cueIndex >= c.cue) {
        const p = easeOutCubic(cueProg(c.cue, 1.1));
        const x = ix + iw - cw - i * (cw + gap);
        ctx.save();
        ctx.globalAlpha = p;
        drawGlassCard(ctx, x, y + (1 - p) * 14, cw, ch, 24, cueIndex === c.cue);
        ctx.textAlign = 'right';
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 20px ${FONT_SANS}`;
        drawWrappedText(ctx, c.title, x + cw - 26, y + 54 + (1 - p) * 14, cw - 52, 30, 'right', 2);
        ctx.fillStyle = MIRATH_COLORS.cocoa;
        ctx.font = `500 16px ${FONT_SANS}`;
        drawWrappedText(ctx, c.desc, x + cw - 26, y + 114 + (1 - p) * 14, cw - 52, 28, 'right', 6);
        ctx.restore();
      }
    });
    if (cueIndex >= 1) {
      const pct = computeSlide8Progress(t);
      const by = iy + ih - 94;
      drawGlassCard(ctx, ix, by, iw, 82, 20);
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
      drawRoundedRect(ctx, ix + 28, by + 50, iw - 56, 12, 6);
      ctx.fillStyle = 'rgba(59, 38, 20, 0.1)';
      ctx.fill();
      const fillW = Math.max(0, (iw - 56) * (pct / 100));
      if (fillW > 2) {
        drawRoundedRect(ctx, ix + iw - 28 - fillW, by + 50, fillW, 12, 6);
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
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 44px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('أحصائية البرنامج', cx, iy + 48);
    }
    if (cueIndex >= 1) {
      ctx.fillStyle = MIRATH_COLORS.rose;
      ctx.font = `500 22px ${FONT_EDITORIAL}`;
      ctx.textAlign = 'center';
      ctx.fillText('بحمد الله وفضله وتوفيقه', cx, iy + 84);
    }
    const segs = [
      { value: 52, label: '٥٢ طالبة حفظن متنين', short: 'حفظن متنين', detail: 'متن مختصر الأذكار والآداب ومتن أصول الإسلام', color: MIRATH_COLORS.rose },
      { value: 21, label: '٢١ طالبة أتممن حفظ متن واحد', short: 'أتممن متن واحد', detail: '( متن مختصر الأذكار والآداب)', color: MIRATH_COLORS.espresso },
      { value: 29, label: '٢٩ طالبة سيكملن الحفظ', short: 'سيكملن الحفظ', detail: 'سيكملن حفظ مابقي من متن( مختصر الأذكار والآداب) بالفصل الثاني إن شاء الله', color: MIRATH_COLORS.roseDeep },
      { value: 8, label: '٨ طالبات عبر غرفة صوتية', short: 'عبر غرفة صوتية', detail: 'أتممن حفظ المتون عبر غرفة صوتية لمن هم خارج محافظة البدائع', color: MIRATH_COLORS.taupe },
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
      const dr = 116;
      ctx.beginPath();
      ctx.arc(dcx, dcy, dr, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(59, 38, 20, 0.08)';
      ctx.lineWidth = 24;
      ctx.stroke();

      const revealed = Math.max(0, Math.min(4, cueIndex - 1));
      const activeIdx = cueIndex >= 2 && cueIndex <= 4 ? cueIndex - 2 : null;
      let startA = -Math.PI / 2;
      segs.forEach((s, i) => {
        const frac = s.value / total;
        const fullEndA = startA + frac * Math.PI * 2;
        if (i < revealed) {
          const isNewest = i === revealed - 1;
          const pArc = isNewest ? easeOutCubic(cueProg(i + 2, 2.2)) : 1;
          const sweepSpan = Math.max(0.05, (fullEndA - startA - 0.04) * pArc);
          ctx.save();
          ctx.globalAlpha = activeIdx !== null && activeIdx !== i ? 0.35 : 1;
          ctx.beginPath();
          ctx.arc(dcx, dcy, dr, startA + 0.02, startA + 0.02 + sweepSpan);
          ctx.strokeStyle = s.color;
          ctx.lineWidth = activeIdx === i ? 29 : 24;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.restore();
        }
        startA = fullEndA;
      });
      ctx.textAlign = 'center';
      if (activeIdx !== null) {
        const s = segs[activeIdx];
        const pNum = easeOutCubic(cueProg(activeIdx + 2, 2.1));
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 44px ${FONT_SANS}`;
        ctx.fillText(toArabicDigits(Math.round(s.value * pNum)), dcx, dcy + 2);
        ctx.fillStyle = s.color;
        ctx.font = `700 16px ${FONT_SANS}`;
        ctx.fillText(s.short, dcx, dcy + 30);
      } else if (cueIndex >= 5) {
        const pTot = easeOutCubic(cueProg(5, 2.1));
        ctx.fillStyle = MIRATH_COLORS.taupe;
        ctx.font = `500 14px ${FONT_SANS}`;
        ctx.fillText('إجمالي الطالبات', dcx, dcy - 30);
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 50px ${FONT_SANS}`;
        ctx.fillText(toArabicDigits(Math.round(110 * pTot)), dcx, dcy + 18);
        ctx.fillStyle = MIRATH_COLORS.rose;
        ctx.font = `500 14px ${FONT_SANS}`;
        ctx.fillText('١١٠ في مسارات الإتمام', dcx, dcy + 46);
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
        const pCard = easeOutCubic(cueProg(targetCue, 1.8));
        const col = i % 2;
        const row = Math.floor(i / 2);
        const sx = ix + (col === 0 ? cardW + 18 : 0);
        const sy = gy + row * (cardH + 20) + (1 - pCard) * 14;
        ctx.save();
        ctx.globalAlpha = pCard;
        drawGlassCard(ctx, sx, sy, cardW, cardH, 24, cueIndex === targetCue);
        ctx.textAlign = 'right';
        ctx.fillStyle = s.color;
        ctx.font = `700 14px ${FONT_SANS}`;
        const pct = Math.round((s.value / total) * 100 * pCard);
        ctx.fillText(`${toArabicDigits(pct)}٪`, sx + cardW - 22, sy + 36);
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 19px ${FONT_SANS}`;
        drawWrappedText(ctx, s.label, sx + cardW - 22, sy + 68, cardW - 44, 26, 'right', 2);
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
    ctx.fillRect(cx - 42, iy + 82, 84, 3);

    const pSaved = easeOutCubic(cueProg(0, 2.3));
    const pReview = cueIndex >= 1 ? easeOutCubic(cueProg(1, 2.6)) : 0;

    // Central Dual-Arc Watch Dial
    const dcy = iy + ih * 0.52;
    const dr = 114;

    ctx.save();
    // Whisper-thin outer & inner rings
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

    // Base Track
    ctx.beginPath();
    ctx.arc(cx, dcy, dr, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(59, 38, 20, 0.07)';
    ctx.lineWidth = 14;
    ctx.stroke();

    // Saved Espresso Arc (19%)
    const savedAngle = (saved / grandTotal) * Math.PI * 2 * pSaved;
    if (savedAngle > 0.04) {
      ctx.beginPath();
      ctx.arc(cx, dcy, dr, -Math.PI / 2 + 0.04, -Math.PI / 2 + savedAngle - 0.04);
      ctx.strokeStyle = MIRATH_COLORS.espresso;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Review Rose Arc (81%)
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

    // Centered Grand Total
    ctx.textAlign = 'center';
    ctx.fillStyle = MIRATH_COLORS.taupe;
    ctx.font = `500 15px ${FONT_SANS}`;
    ctx.fillText('إجمالي الصفحات', cx, dcy - 18);
    ctx.fillStyle = MIRATH_COLORS.espresso;
    ctx.font = `700 44px ${FONT_DISPLAY}`;
    ctx.fillText(toArabicDigits(Math.round(saved * pSaved + review * pReview)), cx, dcy + 28);
    ctx.restore();

    // Right Wing: Saved (Unboxed Floating Typography)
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

    // Left Wing: Review (Unboxed Floating Typography)
    ctx.save();
    ctx.globalAlpha = cueIndex >= 1 ? Math.max(0.25, pReview) : 0.2;
    ctx.textAlign = 'left';
    ctx.fillStyle = MIRATH_COLORS.rose;
    ctx.beginPath();
    ctx.arc(ix + 18, dcy - 54, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = MIRATH_COLORS.roseDeep;
    ctx.font = `700 20px ${FONT_SANS}`;
    ctx.fillText('المراجعة', ix + 34, dcy - 47);
    ctx.font = `700 72px ${FONT_DISPLAY}`;
    ctx.fillText(toArabicDigits(Math.round(review * pReview)), ix + 12, dcy + 22);
    ctx.fillStyle = 'rgba(168, 68, 82, 0.32)';
    ctx.fillRect(ix + 12, dcy + 40, 80, 2);
    ctx.fillStyle = MIRATH_COLORS.cocoa;
    ctx.font = `500 18px ${FONT_SANS}`;
    ctx.fillText(`${toArabicDigits(reviewPct)}٪ • صفحة مراجعة`, ix + 12, dcy + 74);
    ctx.restore();

    // Quiet Editorial Footer
    ctx.textAlign = 'center';
    ctx.fillStyle = MIRATH_COLORS.taupe;
    ctx.font = `500 22px ${FONT_EDITORIAL}`;
    ctx.fillText('بحمد الله وفضله وتوفيقه', cx, iy + ih - 24);
  } else if (slide.id === 11) {
    // Closing Slide (Logo first, then title, then blur-to-clear sentences)
    const mirathLogo = images[ASSETS.mirathLogo];
    if (mirathLogo) drawContainImage(ctx, mirathLogo, cx - 105, iy + 6, 210, 74);

    if (cueIndex >= 0) {
      const p = easeOutCubic(cueProg(0, 1.0));
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = MIRATH_COLORS.rose;
      ctx.font = `700 40px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('وفي الختام..', cx, iy + 128);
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
        const p = easeOutCubic(cueProg(ln.cue, 1.35));
        ctx.save();
        ctx.globalAlpha = cueIndex === ln.cue ? p : 0.88;
        ctx.fillStyle = cueIndex === ln.cue && ln.cue !== 4 ? MIRATH_COLORS.espresso : ln.color;
        ctx.font = ln.font;
        curY += drawWrappedText(ctx, ln.text, cx, curY + (1 - p) * 8, iw - 210, 36, 'center', 3) + 22;
        ctx.restore();
      }
    });
  }
}

interface ExportSegment {
  slideIndex: number;
  slideId: number;
  cueIndex: number;
  sampleTime: number;
  barTime?: number;
  durationSec: number;
  settled: boolean;
  dedupeKey: string;
}

function pushSampledWindow(
  segments: ExportSegment[],
  slideIndex: number,
  slideId: number,
  cueIndex: number,
  winStart: number,
  winEnd: number,
  fps: number,
  keyPrefix: string,
  settledEnd = true
) {
  const totalDur = winEnd - winStart;
  if (totalDur <= 0.01) return;
  const steps = Math.max(1, Math.round(totalDur * fps));
  const stepDur = totalDur / steps;
  for (let k = 0; k < steps; k++) {
    const sampleTime = winStart + stepDur * (k + 0.5);
    const isFinalHold = settledEnd && k === steps - 1;
    segments.push({
      slideIndex,
      slideId,
      cueIndex,
      sampleTime,
      barTime: slideId === 8 ? sampleTime : undefined,
      durationSec: stepDur,
      settled: isFinalHold,
      dedupeKey: `${keyPrefix}-f${k}`,
    });
  }
}

function buildExportSegments(totalDuration: number): ExportSegment[] {
  const segments: ExportSegment[] = [];
  const dataSlides = new Set([2, 3, 6, 7, 9, 10]);

  SLIDES.forEach((slide, si) => {
    const slideStart = si === 0 ? 0 : slide.transitionAtSec;
    const slideEnd = si < SLIDES.length - 1 ? SLIDES[si + 1].transitionAtSec : totalDuration;

    // Pre-cue silent lead-in (Slide 2 animates leaf entrance, Slide 11 shows Mirath logo first)
    const firstCueStart = slide.cues[0]?.startSec ?? slideStart;
    if (firstCueStart > slideStart + 0.05) {
      if (slide.id === 2) {
        const animDur = Math.min(firstCueStart - slideStart, 0.85);
        pushSampledWindow(segments, si, slide.id, -1, slideStart, slideStart + animDur, 14, `s${slide.id}-lead`, false);
        const rem = firstCueStart - (slideStart + animDur);
        if (rem > 0.02) {
          segments.push({
            slideIndex: si,
            slideId: slide.id,
            cueIndex: -1,
            sampleTime: firstCueStart - 0.02,
            durationSec: rem,
            settled: false,
            dedupeKey: `s${slide.id}-lead-hold`,
          });
        }
      } else {
        segments.push({
          slideIndex: si,
          slideId: slide.id,
          cueIndex: -1,
          sampleTime: slideStart,
          durationSec: firstCueStart - slideStart,
          settled: false,
          dedupeKey: `s${slide.id}-c-1`,
        });
      }
    }

    slide.cues.forEach((cue, ci) => {
      const cueStart = ci === 0 ? Math.max(slideStart, cue.startSec) : cue.startSec;
      const cueEnd = ci < slide.cues.length - 1 ? slide.cues[ci + 1].startSec : slideEnd;
      const dur = cueEnd - cueStart;
      if (dur <= 0.01) return;

      if (slide.id === 4 && ci >= 2) {
        // Slide 4 (Vision): calm card reveal, then smooth live underline bar gliding across the entire spoken pillar
        const enterEnd = Math.min(cueEnd, cueStart + 1.15);
        pushSampledWindow(segments, si, slide.id, ci, cueStart, enterEnd, 12, `s${slide.id}-c${ci}-in`, false);
        if (cueEnd > enterEnd + 0.02) {
          pushSampledWindow(segments, si, slide.id, ci, enterEnd, cueEnd, 4, `s${slide.id}-c${ci}-bar`, false);
        }
        return;
      }

      if (slide.id === 8 && ci >= 1) {
        // Card entrance at 12 fps, then smooth live bottom progress bar across the rest of the cue
        const enterEnd = Math.min(cueEnd, cueStart + 1.15);
        pushSampledWindow(segments, si, slide.id, ci, cueStart, enterEnd, 12, `s${slide.id}-c${ci}-in`, false);
        if (cueEnd > enterEnd + 0.02) {
          pushSampledWindow(segments, si, slide.id, ci, enterEnd, cueEnd, 5, `s${slide.id}-c${ci}-bar`, false);
        }
        return;
      }

      const isDataCue = dataSlides.has(slide.id);
      const targetAnimDur =
        slide.id === 10
          ? 2.6
          : slide.id === 9 && ci >= 2
          ? 2.2
          : isDataCue
          ? 1.9
          : slide.id === 11
          ? 1.35
          : slide.id === 5 && ci >= 2
          ? 1.05
          : 1.15;
      const animDur = Math.min(dur, targetAnimDur);
      const fps = isDataCue ? 12 : 10;

      pushSampledWindow(segments, si, slide.id, ci, cueStart, cueStart + animDur, fps, `s${slide.id}-c${ci}-a`, false);

      // Single crisp held frame during quiet reading pause after animation completes
      const holdDur = cueEnd - (cueStart + animDur);
      if (holdDur > 0.01) {
        segments.push({
          slideIndex: si,
          slideId: slide.id,
          cueIndex: ci,
          sampleTime: Math.min(cueEnd, cueStart + animDur + 0.1),
          durationSec: holdDur,
          settled: true,
          dedupeKey: `s${slide.id}-c${ci}-hold`,
        });
      }
    });
  });

  return segments;
}

export async function exportPresentationVideo(
  onProgress: (p: ExportProgress) => void,
  onComplete: (blob: Blob, ext: string) => void,
  onError: (message: string) => void
): Promise<ExportController> {
  let cancelled = false;
  let activeJobId: string | null = null;
  let activeAbort: AbortController | null = null;

  const cancelServerJob = (jobId: string) => {
    fetch('/api/export-video/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId }),
    }).catch(() => {});
  };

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
      // Server export finishes in seconds with full presentation; no early cut needed
    },
  };

  try {
    await loadThmanyahFonts();

    // Confirm audio duration & ffmpeg availability
    const statusRes = await fetch('/api/export-video/status');
    const statusData = (await statusRes.json()) as { available?: boolean };
    if (!statusData.available) {
      throw new Error('محرّك تصدير الفيديو غير متاح حالياً.');
    }

    const totalDuration = MASTER_AUDIO_URL
      ? await new Promise<number>((resolve) => {
          const a = new Audio(MASTER_AUDIO_URL);
          a.preload = 'metadata';
          const finish = (d: number) => {
            a.src = '';
            resolve(d);
          };
          a.addEventListener('loadedmetadata', () => finish(Number.isFinite(a.duration) && a.duration > 0 ? a.duration : TOTAL_PRESENTATION_DURATION_SEC), { once: true });
          a.addEventListener('error', () => finish(TOTAL_PRESENTATION_DURATION_SEC), { once: true });
        })
      : TOTAL_PRESENTATION_DURATION_SEC;

    if (cancelled) return controller;

    // Preload and fully decode ALL visual assets before drawing a single frame
    onProgress({
      percent: 4,
      currentTime: 0,
      duration: totalDuration,
      slideTitle: SLIDES[0].shortTitle,
      slideIndex: 1,
      totalSlides: SLIDES.length,
      phaseLabel: 'تحميل الصور والخطوط بدقة Full HD...',
    });

    const urls = Array.from(new Set(Object.values(ASSETS)));
    const loaded = await Promise.all(urls.map(loadImage));
    const images: Record<string, HTMLImageElement | null> = {};
    urls.forEach((u, i) => {
      images[u] = loaded[i];
    });

    if (cancelled) return controller;

    // Start server ffmpeg export session
    const startRes = await fetch('/api/export-video/start', { method: 'POST' });
    if (!startRes.ok) throw new Error('تعذّر بدء جلسة تصدير الفيديو.');
    const { jobId } = (await startRes.json()) as { jobId: string };
    activeJobId = jobId;

    // Build exact frame-locked timeline covering ALL 11 slides (0.00s -> 279.09s)
    const segments = buildExportSegments(totalDuration);

    // Prepare crisp 1920x1080 Full HD canvas (1.5x logical supersampling)
    const EXPORT_WIDTH = 1920;
    const EXPORT_HEIGHT = 1080;
    const EXPORT_SCALE = EXPORT_WIDTH / WIDTH;

    const canvas = document.createElement('canvas');
    canvas.width = EXPORT_WIDTH;
    canvas.height = EXPORT_HEIGHT;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('تعذّر إنشاء مساحة تصدير الفيديو.');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    warmupCanvasFonts(ctx);

    const frameIndexByKey = new Map<string, number>();
    const serverSegments: Array<{ frameIndex: number; durationSec: number; ext: 'png' | 'jpg' }> = [];
    const pendingBatch: Array<{ index: number; dataUrl: string }> = [];
    let nextFrameIndex = 0;
    const BATCH_SIZE = 12;

    const flushBatch = async () => {
      if (pendingBatch.length === 0) return;
      const frames = pendingBatch.splice(0, pendingBatch.length);
      const uploadRes = await fetch('/api/export-video/frames', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, frames }),
      });
      if (!uploadRes.ok) {
        throw new Error('تعذّر إرسال إطارات الفيديو.');
      }
      // Yield to paint live progress updates smoothly
      await new Promise((resolve) => setTimeout(resolve, 0));
    };

    let elapsedTime = 0;
    for (let i = 0; i < segments.length; i++) {
      if (cancelled) return controller;

      const seg = segments[i];
      let frameIndex = frameIndexByKey.get(seg.dedupeKey);

      if (frameIndex === undefined) {
        frameIndex = nextFrameIndex++;
        frameIndexByKey.set(seg.dedupeKey, frameIndex);

        ctx.setTransform(EXPORT_SCALE, 0, 0, EXPORT_SCALE, 0, 0);
        renderSlideToCanvas(ctx, seg.sampleTime, images, {
          slideIndex: seg.slideIndex,
          cueIndex: seg.cueIndex,
          settled: seg.settled,
          barTime: seg.barTime,
        });

        // High-quality JPEG (0.94) keeps typography sharp & uniform while speeding up animated batch upload
        const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
        pendingBatch.push({ index: frameIndex, dataUrl });

        if (pendingBatch.length >= BATCH_SIZE) {
          await flushBatch();
        }
      }

      serverSegments.push({
        frameIndex,
        durationSec: seg.durationSec,
        ext: 'jpg',
      });

      elapsedTime += seg.durationSec;
      const ratio = (i + 1) / segments.length;
      if (i % 6 === 0 || i === segments.length - 1) {
        onProgress({
          percent: 6 + ratio * 70, // 6% -> 76%
          currentTime: Math.min(totalDuration, elapsedTime),
          duration: totalDuration,
          slideTitle: SLIDES[seg.slideIndex].shortTitle,
          slideIndex: seg.slideIndex + 1,
          totalSlides: SLIDES.length,
          phaseLabel: `تصيير الحركات والشريحة ${toArabicDigits(seg.slideIndex + 1)} من ${toArabicDigits(SLIDES.length)} بدقة 1080p`,
        });
      }
    }

    await flushBatch();

    if (cancelled) return controller;

    // Encode final broadcast-quality H.264/AAC MP4 with exact audio sync
    onProgress({
      percent: 82,
      currentTime: totalDuration,
      duration: totalDuration,
      slideTitle: SLIDES[SLIDES.length - 1].shortTitle,
      slideIndex: SLIDES.length,
      totalSlides: SLIDES.length,
      phaseLabel: MASTER_AUDIO_URL
        ? 'دمج الصوت وتصدير فيديو MP4 بأعلى جودة...'
        : 'تصدير فيديو MP4 بأعلى جودة...',
    });

    activeAbort = new AbortController();
    const finishRes = await fetch('/api/export-video/finish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobId,
        audioUrl: MASTER_AUDIO_URL || undefined,
        segments: serverSegments,
      }),
      signal: activeAbort.signal,
    });

    if (!finishRes.ok) {
      let msg = 'تعذّر تجميع الفيديو النهائي.';
      try {
        const errJson = (await finishRes.json()) as { error?: string };
        if (errJson.error) msg = errJson.error;
      } catch {
        // Ignore parse error
      }
      throw new Error(msg);
    }

    onProgress({
      percent: 96,
      currentTime: totalDuration,
      duration: totalDuration,
      slideTitle: SLIDES[SLIDES.length - 1].shortTitle,
      slideIndex: SLIDES.length,
      totalSlides: SLIDES.length,
      phaseLabel: 'جاري حفظ الملف النهائي...',
    });

    const blob = await finishRes.blob();
    activeJobId = null;

    if (cancelled) return controller;

    onProgress({
      percent: 100,
      currentTime: totalDuration,
      duration: totalDuration,
      slideTitle: SLIDES[SLIDES.length - 1].shortTitle,
      slideIndex: SLIDES.length,
      totalSlides: SLIDES.length,
      phaseLabel: 'اكتمل التصدير بنجاح',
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
