import { ASSETS, MASTER_AUDIO_URL, MIRATH_COLORS, SLIDES, toArabicDigits } from '../data/slides';

export interface ExportProgress {
  percent: number;
  currentTime: number;
  duration: number;
  slideTitle: string;
  slideIndex: number;
  totalSlides: number;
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

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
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
  return 1 - Math.pow(1 - c, 3);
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
  ctx.font = `600 13px ${FONT_SANS}`;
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

function computeSlide7Progress(t: number): number {
  const lerp = (a: number, b: number, t0: number, t1: number) =>
    a + (b - a) * Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
  if (t <= 132.7) return 0;
  if (t < 137.49) return lerp(0, 28, 132.7, 137.49);
  if (t < 145.04) return lerp(28, 56, 137.49, 145.04);
  if (t < 154.58) return lerp(56, 78, 145.04, 154.58);
  if (t < 162.4) return lerp(78, 100, 154.58, 162.4);
  return 100;
}

function renderSlideToCanvas(
  ctx: CanvasRenderingContext2D,
  t: number,
  images: Record<string, HTMLImageElement | null>
) {
  const { slideIndex, cueIndex } = computeSyncedState(t);
  const slide = SLIDES[slideIndex];
  const cueProg = (c: number, dur = 0.8) => {
    const start = slide.cues[c]?.startSec ?? slide.startSec;
    return Math.min(1, Math.max(0, (t - (start - 0.08)) / dur));
  };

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
      const p = easeOutCubic(cueProg(0, 0.65));
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 72px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('برنامج ميراث النسائي', cx, iy + 290 + (1 - p) * 14);
      ctx.restore();
    }
    if (cueIndex >= 1) {
      const p = easeOutCubic(cueProg(1, 0.6));
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = MIRATH_COLORS.rose;
      ctx.fillRect(cx - 64 * p, iy + 328, 128 * p, 3);
      ctx.font = `600 34px ${FONT_EDITORIAL}`;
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

    const p0 = easeOutCubic(cueProg(0, 0.7));
    const p2 = cueIndex >= 2 ? easeOutCubic(cueProg(2, 0.9)) : 0;

    const cw = 420;
    const ch = 410;
    const cardX = cx - cw / 2;
    const cardY = iy + 132 + (1 - p0) * 14;

    ctx.save();
    ctx.globalAlpha = p0;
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
    ctx.fillText(toArabicDigits(Math.max(1, Math.round(9 * p0))), cx, cardY + 252);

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
        drawCircularGaugeCard(ctx, x, y, cw, ch, m.value, m.max, m.label, undefined, m.color, cueProg(i, 1.2), cueIndex === i);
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
      ctx.font = `600 22px ${FONT_EDITORIAL}`;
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
        const p = easeOutCubic(cueProg(pl.cue, 0.75));
        const x = ix + iw - cw - i * (cw + gap);
        ctx.save();
        ctx.globalAlpha = p;
        drawGlassCard(ctx, x, y + (1 - p) * 14, cw, ch, 26, cueIndex === pl.cue);
        ctx.fillStyle = pl.color;
        ctx.font = `700 32px ${FONT_DISPLAY}`;
        ctx.textAlign = 'right';
        ctx.fillText(pl.num, x + cw - 28, y + (1 - p) * 14 + 54);
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `500 17px ${FONT_SANS}`;
        drawWrappedText(ctx, pl.text, x + cw - 28, y + (1 - p) * 14 + 98, cw - 56, 30, 'right', 6);
        // Progress accent bar
        ctx.fillStyle = 'rgba(59, 38, 20, 0.1)';
        ctx.fillRect(x + 28, y + (1 - p) * 14 + ch - 30, cw - 56, 4);
        ctx.fillStyle = pl.color;
        ctx.fillRect(x + cw - 28 - (cw - 56) * p, y + (1 - p) * 14 + ch - 30, (cw - 56) * p, 4);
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
      ctx.font = `600 20px ${FONT_EDITORIAL}`;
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
        const p = easeOutCubic(cueProg(b.cue, 0.3));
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
        ctx.font = `600 15px ${FONT_SANS}`;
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
      ctx.font = `600 20px ${FONT_SANS}`;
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
        ctx.font = `600 15px ${FONT_SANS}`;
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
        1,
        false
      );
      steps.forEach((st, i) => {
        if (cueIndex >= st.cue) {
          const p = easeOutCubic(cueProg(st.cue, 0.6));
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
      drawGlassCard(ctx, ix + iw - rw, ry, rw, 175, 24, cueIndex === 1);
      ctx.textAlign = 'right';
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 22px ${FONT_SANS}`;
      ctx.fillText('المسابقة التنافسية بين الحلق', ix + iw - 28, ry + 54);
      ctx.fillStyle = MIRATH_COLORS.cocoa;
      ctx.font = `500 17px ${FONT_SANS}`;
      drawWrappedText(ctx, 'تقام مسابقة تنافسية بين الحلق ، ويتم جمع النقاط ، وتكريم الحلقة الفائزة بآخر الفصل', ix + iw - 28, ry + 96, rw - 56, 30, 'right', 3);
    }
    if (cueIndex >= 2) {
      drawGlassCard(ctx, ix + iw - rw, ry + 195, rw, 175, 24, cueIndex === 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = MIRATH_COLORS.espresso;
      ctx.font = `700 22px ${FONT_SANS}`;
      ctx.fillText('سؤال الأسبوع', ix + iw - 28, ry + 249);
      ctx.fillStyle = MIRATH_COLORS.cocoa;
      ctx.font = `500 17px ${FONT_SANS}`;
      drawWrappedText(ctx, 'مسابقة اسبوعية عبر الواتساب ، يتم إرسال مقطع وسؤال ، ويتم تكريم الفائزات بيوم وقت البرنامج', ix + iw - 28, ry + 291, rw - 56, 30, 'right', 3);
    }
    const gw = (iw * 0.5 - 32) / 2;
    if (cueIndex >= 3) {
      drawCircularGaugeCard(ctx, ix + gw + 20, ry + 20, gw, 330, 10, 15, 'سؤال الاسبوع : 10', 'عبر الواتساب', MIRATH_COLORS.rose, cueProg(3, 1.0), cueIndex === 3, false);
    }
    if (cueIndex >= 4) {
      drawCircularGaugeCard(ctx, ix, ry + 20, gw, 330, 5, 15, 'الأنشطة الحضورية : 5', 'مسابقات الحلق', MIRATH_COLORS.espresso, cueProg(4, 1.0), cueIndex === 4, false);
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
      ctx.font = `600 20px ${FONT_EDITORIAL}`;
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
        const x = ix + iw - cw - i * (cw + gap);
        drawGlassCard(ctx, x, y, cw, ch, 24, cueIndex === c.cue);
        ctx.textAlign = 'right';
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 20px ${FONT_SANS}`;
        drawWrappedText(ctx, c.title, x + cw - 26, y + 54, cw - 52, 30, 'right', 2);
        ctx.fillStyle = MIRATH_COLORS.cocoa;
        ctx.font = `500 16px ${FONT_SANS}`;
        drawWrappedText(ctx, c.desc, x + cw - 26, y + 114, cw - 52, 28, 'right', 6);
      }
    });
    if (cueIndex >= 1) {
      const pct = computeSlide7Progress(t);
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
      ctx.font = `600 22px ${FONT_EDITORIAL}`;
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
        const endA = startA + frac * Math.PI * 2;
        if (i < revealed) {
          ctx.save();
          ctx.globalAlpha = activeIdx !== null && activeIdx !== i ? 0.35 : 1;
          ctx.beginPath();
          ctx.arc(dcx, dcy, dr, startA + 0.02, endA - 0.02);
          ctx.strokeStyle = s.color;
          ctx.lineWidth = activeIdx === i ? 29 : 24;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.restore();
        }
        startA = endA;
      });
      ctx.textAlign = 'center';
      if (activeIdx !== null) {
        const s = segs[activeIdx];
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 44px ${FONT_SANS}`;
        ctx.fillText(toArabicDigits(s.value), dcx, dcy + 2);
        ctx.fillStyle = s.color;
        ctx.font = `700 16px ${FONT_SANS}`;
        ctx.fillText(s.short, dcx, dcy + 30);
      } else if (cueIndex >= 5) {
        ctx.fillStyle = MIRATH_COLORS.taupe;
        ctx.font = `600 14px ${FONT_SANS}`;
        ctx.fillText('إجمالي الطالبات', dcx, dcy - 30);
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 50px ${FONT_SANS}`;
        ctx.fillText('١١٠', dcx, dcy + 18);
        ctx.fillStyle = MIRATH_COLORS.rose;
        ctx.font = `600 14px ${FONT_SANS}`;
        ctx.fillText('١١٠ في مسارات الإتمام', dcx, dcy + 46);
      } else {
        ctx.fillStyle = MIRATH_COLORS.taupe;
        ctx.font = `600 16px ${FONT_SANS}`;
        ctx.fillText('إحصائيات الإتمام', dcx, dcy + 6);
      }
    }
    const gridW = iw - dw - 24;
    const cardW = (gridW - 18) / 2;
    const cardH = 190;
    segs.forEach((s, i) => {
      const targetCue = i + 2;
      if (cueIndex >= targetCue) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const sx = ix + (col === 0 ? cardW + 18 : 0);
        const sy = gy + row * (cardH + 20);
        drawGlassCard(ctx, sx, sy, cardW, cardH, 24, cueIndex === targetCue);
        ctx.textAlign = 'right';
        ctx.fillStyle = s.color;
        ctx.font = `700 14px ${FONT_SANS}`;
        ctx.fillText(`${toArabicDigits(Math.round((s.value / total) * 100))}٪`, sx + cardW - 22, sy + 36);
        ctx.fillStyle = MIRATH_COLORS.espresso;
        ctx.font = `700 19px ${FONT_SANS}`;
        drawWrappedText(ctx, s.label, sx + cardW - 22, sy + 68, cardW - 44, 26, 'right', 2);
        ctx.fillStyle = MIRATH_COLORS.cocoa;
        ctx.font = `500 14px ${FONT_SANS}`;
        drawWrappedText(ctx, s.detail, sx + cardW - 22, sy + 124, cardW - 44, 22, 'right', 3);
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

    const pSaved = easeOutCubic(cueProg(0, 1.4));
    const pReview = cueIndex >= 1 ? easeOutCubic(cueProg(1, 1.6)) : 0;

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
      const p = easeOutCubic(cueProg(0, 0.45));
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = MIRATH_COLORS.rose;
      ctx.font = `700 40px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('وفي الختام..', cx, iy + 128);
      ctx.restore();
    }
    const lines = [
      { cue: 1, text: 'ما أجمل أن تُعمَر الأوقات بحفظ حديث رسول الله ﷺ، وأن تتعلّق القلوب بسنّته، وتسمو الهمم في طلب العلم والعمل به.', font: `600 22px ${FONT_EDITORIAL}`, color: MIRATH_COLORS.espresso },
      { cue: 2, text: 'نسأل الله أن يجعل القرآن والسنة ربيع قلوبنا، ونور صدورنا، وأن يرزقنا العلم النافع والعمل الصالح، وأن يجعل ما حفظناه حجةً لنا لا علينا.', font: `500 20px ${FONT_EDITORIAL}`, color: MIRATH_COLORS.cocoa },
      { cue: 3, text: 'وأن يبارك في هذه الجهود، ويجعلها غرسًا طيبًا، يمتد أثره، ويعظم أجره، ويكون لنا ميراثًا من الخير لا ينقطع.', font: `500 20px ${FONT_EDITORIAL}`, color: MIRATH_COLORS.cocoa },
      { cue: 4, text: 'فاللهم اجعلنا من أهل السنة، العاملين بها، الداعين إليها، والثابتين عليها حتى نلقاك', font: `700 24px ${FONT_EDITORIAL}`, color: MIRATH_COLORS.roseDeep },
    ];
    let curY = iy + 196;
    lines.forEach((ln) => {
      if (cueIndex >= ln.cue) {
        const p = easeOutCubic(cueProg(ln.cue, 0.55));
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

export async function exportPresentationVideo(
  onProgress: (p: ExportProgress) => void,
  onComplete: (blob: Blob, ext: string) => void,
  onError: (message: string) => void
): Promise<ExportController> {
  let cancelled = false;
  let finishingEarly = false;
  let rafId = 0;
  let audioEl: HTMLAudioElement | null = null;
  let audioCtx: AudioContext | null = null;
  let recorder: MediaRecorder | null = null;
  let combinedStream: MediaStream | null = null;

  const cleanup = () => {
    if (rafId) cancelAnimationFrame(rafId);
    if (audioEl) {
      audioEl.pause();
      audioEl.src = '';
    }
    if (combinedStream) {
      combinedStream.getTracks().forEach((t) => t.stop());
    }
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
    }
  };

  const controller: ExportController = {
    cancel: () => {
      cancelled = true;
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop();
      }
      cleanup();
    },
    finishEarly: () => {
      finishingEarly = true;
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop();
      }
    },
  };

  try {
    await document.fonts.ready;

    // Preload all unique visual assets
    const urls = Array.from(new Set(Object.values(ASSETS)));
    const loaded = await Promise.all(urls.map(loadImage));
    const images: Record<string, HTMLImageElement | null> = {};
    urls.forEach((u, i) => {
      images[u] = loaded[i];
    });

    if (cancelled) return controller;

    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onError('تعذّر إنشاء مساحة تسجيل الفيديو في هذا المتصفح.');
      return controller;
    }

    audioEl = new Audio(MASTER_AUDIO_URL);
    audioEl.crossOrigin = 'anonymous';
    audioEl.preload = 'auto';

    await new Promise<void>((resolve, reject) => {
      if (!audioEl) return reject(new Error('No audio'));
      const onReady = () => resolve();
      const onFail = () => reject(new Error('تعذّر تحميل ملف الصوت'));
      if (audioEl.readyState >= 2) return resolve();
      audioEl.addEventListener('canplay', onReady, { once: true });
      audioEl.addEventListener('error', onFail, { once: true });
    });

    if (cancelled) {
      cleanup();
      return controller;
    }

    const duration = audioEl.duration || 279.09;

    audioCtx = new AudioContext();
    const source = audioCtx.createMediaElementSource(audioEl);
    const dest = audioCtx.createMediaStreamDestination();
    const silentGain = audioCtx.createGain();
    silentGain.gain.value = 0;
    source.connect(dest);
    source.connect(silentGain);
    silentGain.connect(audioCtx.destination);

    const canvasStream = canvas.captureStream(30);
    combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...dest.stream.getAudioTracks(),
    ]);

    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';

    const chunks: BlobPart[] = [];
    recorder = new MediaRecorder(combinedStream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: 4_500_000,
    });

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      cleanup();
      if (cancelled && !finishingEarly) return;
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      onComplete(blob, ext);
    };

    renderSlideToCanvas(ctx, 0, images);
    recorder.start(250);
    await audioCtx.resume();
    await audioEl.play();

    const tick = () => {
      if (cancelled || finishingEarly || !audioEl) return;
      const t = audioEl.currentTime;
      renderSlideToCanvas(ctx, t, images);
      const { slideIndex } = computeSyncedState(t);
      onProgress({
        percent: Math.min(100, (t / duration) * 100),
        currentTime: t,
        duration,
        slideTitle: SLIDES[slideIndex].shortTitle,
        slideIndex: slideIndex + 1,
        totalSlides: SLIDES.length,
      });

      if (audioEl.ended) {
        if (recorder && recorder.state !== 'inactive') {
          recorder.stop();
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  } catch (err) {
    cleanup();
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
