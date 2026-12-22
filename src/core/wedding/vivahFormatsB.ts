// Advance wedding video formats, part 2 of 2: saat phere, storybook, modern minimal, watercolour
// bloom, peacock, night of lamps, polaroid memories, short reel, baraat route map, wedding news.
import { SANS, SERIF, drawKalash, mix, hexRgb, vGrad, roundRect, lotus, rose, ritualIcon, lantern, mandap, type Ctx } from './vivahDecor';
import {
  FORMAT_WORDS,
  TAU,
  back,
  bounce,
  cached,
  clamp01,
  digitsOf,
  drawBeatWords,
  drawRows,
  ease,
  fitRows,
  hash,
  initial,
  photoOrMonogram,
  placeLines,
  say,
  smooth,
  beatLines,
  type Frame,
  type FormatSpec,
  type Line,
  type Palette,
  type Rect,
} from './vivahVideoKit';
import { flame } from './vivahFormatsA';

const P = (bg: [string, string], ink: string, soft: string, accent: string, accent2: string, foil: string[], paper: string, shadow = ''): Palette => ({ bg, ink, soft, accent, accent2, foil, paper, shadow });
const GOLD = ['#fff6d6', '#f6d683', '#c78f2c', '#f9dd94'];

function fillBg(c: Ctx, f: Frame) {
  c.fillStyle = vGrad(c, 0, f.H, f.pal.bg);
  c.fillRect(0, 0, f.W, f.H);
}
function grain(c: Ctx, W: number, H: number, n: number, color: string, size: number, seed = 1) {
  c.fillStyle = color;
  for (let i = 0; i < n; i++) c.fillRect(hash(i * 3.1 + seed) * W, hash(i * 7.7 + seed * 2) * H, size, size);
}
const into = (f: Frame, cross = 0.6) => (f.i === 0 ? 1 : smooth(f.at / Math.min(cross, f.len * 0.3)));

/** A small picture for a beat (storybook pages, polaroids, map card). */
function beatPicture(f: Frame, cx: number, cy: number, s: number) {
  const { ctx, pal } = f;
  switch (f.beat.id) {
    case 'ritual': {
      const r = f.words.rows[f.beat.row];
      if (r) ritualIcon(ctx, r.id, cx, cy, s * 0.42, r.tone);
      return;
    }
    case 'names':
    case 'close':
      ctx.lineWidth = s * 0.07;
      ctx.strokeStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(cx - s * 0.16, cy, s * 0.26, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = pal.accent2;
      ctx.beginPath();
      ctx.arc(cx + s * 0.16, cy, s * 0.26, 0, TAU);
      ctx.stroke();
      return;
    case 'venue':
      mandap(ctx, cx, cy + s * 0.4, s * 0.9, pal.accent, GOLD, f.t);
      return;
    case 'date': {
      roundRect(ctx, cx - s * 0.32, cy - s * 0.32, s * 0.64, s * 0.62, s * 0.06);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.fillStyle = pal.accent;
      ctx.fillRect(cx - s * 0.32, cy - s * 0.32, s * 0.64, s * 0.16);
      const d = f.words.date?.day || '';
      const m = fitRows(ctx, d, s * 0.5, s * 0.36, s * 0.12, '700', SERIF, 1);
      ctx.font = `700 ${Math.round(m.size)}px ${SERIF}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.ink;
      ctx.fillText(m.rows[0], cx, cy + s * 0.22);
      return;
    }
    case 'guest':
      lantern(ctx, cx - s * 0.2, cy - s * 0.45, s * 0.2, s * 0.26, GOLD, f.t);
      lantern(ctx, cx + s * 0.2, cy - s * 0.45, s * 0.28, s * 0.26, GOLD, f.t + 1);
      return;
    case 'family':
      lotus(ctx, cx - s * 0.18, cy + s * 0.3, s * 0.42, mix(pal.accent, '#ffffff', 0.4), pal.accent);
      lotus(ctx, cx + s * 0.18, cy + s * 0.3, s * 0.42, mix(pal.accent2, '#ffffff', 0.4), pal.accent2);
      return;
    default:
      drawKalash(ctx, cx, cy - s * 0.05, s * 0.62, GOLD);
  }
}

// ════════════════════════════════════════════════════════════════════════════
// 11. Saat phere: a sacred fire below, seven lamps on the round path light one by one.
// ════════════════════════════════════════════════════════════════════════════
const ring = (f: Frame) => ({ cx: f.W / 2, cy: f.H * 0.83, rx: f.W * 0.4, ry: f.H * 0.06 });
const saatPhere: FormatSpec = {
  id: 'saat_phere',
  name: { or: 'ସାତ ପାକ', hi: 'सात फेरे', en: 'Seven pheras' },
  tag: { or: 'ପାରମ୍ପରିକ', hi: 'पारंपरिक', en: 'Traditional' },
  about: { or: 'ଅଗ୍ନି ଚାରିପଟେ ସାତ ଦୀପ ଗୋଟି ଗୋଟି ଜଳେ', hi: 'अग्नि के चारों ओर सात दीप एक-एक कर जलते हैं', en: 'Seven lamps round the fire light one by one' },
  palettes: [
    P(['#2a0f08', '#0e0503'], '#fff1d6', '#f0c89a', '#ff9f1c', '#c1121f', ['#fff3c4', '#ffc94d', '#ff8a00'], '#3a1a10', 'rgba(0,0,0,0.6)'),
    P(['#3a0612', '#140206'], '#fff0e6', '#f0c0b0', '#ffb347', '#e0475a', ['#fff3d6', '#ffcf73', '#ff9b3d'], '#2a0510', 'rgba(0,0,0,0.6)'),
    P(['#0f1238', '#05061a'], '#f4f1ff', '#c9c6e8', '#ffb347', '#7b61ff', ['#fff3d6', '#ffd27a', '#ffa53d'], '#14173f', 'rgba(0,0,0,0.6)'),
  ],
  text: { box: (f) => ({ x: f.u * 10, y: f.H * 0.12, w: f.W - f.u * 20, h: f.H * 0.58 }), entrance: 'rise', stagger: 0.22, rows: 'timeline' },
  transition: 'fade',
  cross: 0.7,
  backdrop(c, f) {
    fillBg(c, f);
    const r = ring(f);
    c.strokeStyle = `rgba(${hexRgb(f.pal.accent)},0.35)`;
    c.lineWidth = f.u * 0.4;
    for (const k of [1, 1.18, 1.36]) {
      c.beginPath();
      c.ellipse(r.cx, r.cy, r.rx * k, r.ry * k, 0, 0, TAU);
      c.stroke();
    }
    // havan kund
    c.fillStyle = vGrad(c, r.cy - f.u * 4, r.cy + f.u * 6, ['#a0522d', '#5a2a10']);
    c.beginPath();
    c.moveTo(r.cx - f.u * 11, r.cy - f.u * 3);
    c.lineTo(r.cx + f.u * 11, r.cy - f.u * 3);
    c.lineTo(r.cx + f.u * 7, r.cy + f.u * 6);
    c.lineTo(r.cx - f.u * 7, r.cy + f.u * 6);
    c.closePath();
    c.fill();
  },
  behind(f) {
    const { ctx, u, t, dur, pal, words } = f;
    const r = ring(f);
    const lit = Math.min(7, Math.floor((t / dur) * 7) + 1);
    const lamps = Array.from({ length: 7 }, (_, k) => {
      const a = Math.PI / 2 + ((k + 0.5) / 7) * TAU;
      return { k, x: r.cx + Math.cos(a) * r.rx, y: r.cy + Math.sin(a) * r.ry };
    });
    for (const l of lamps.filter((l) => l.y < r.cy)) lamp(l.x, l.y, l.k);
    // the fire
    for (let k = 0; k < 5; k++) flame(ctx, r.cx + (k - 2) * u * 3.4, r.cy - u * 2.5, u * (8.5 - Math.abs(k - 2) * 2.2), t, k * 1.7);
    for (const l of lamps.filter((l) => l.y >= r.cy)) lamp(l.x, l.y, l.k);
    function lamp(x: number, y: number, k: number) {
      ctx.fillStyle = '#c0703a';
      ctx.beginPath();
      ctx.ellipse(x, y, u * 2.4, u * 1.1, 0, 0, Math.PI);
      ctx.fill();
      if (k < lit) flame(ctx, x, y - u * 0.3, u * 1.5, t, k);
    }
    // which step
    const label = `${say(FORMAT_WORDS.step, words.lang)} ${digitsOf(lit, words.lang)} / ${digitsOf(7, words.lang)}`;
    ctx.font = `700 ${Math.round(u * 3.6)}px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.accent;
    ctx.fillText(label, f.W / 2, f.H * 0.7);
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 12. Storybook: one page of a book on a table; a picture, a chapter, words typed in, pages turn.
// ════════════════════════════════════════════════════════════════════════════
const page = (f: Frame): Rect => ({ x: f.u * 12, y: f.H * 0.08, w: f.W - f.u * 19, h: f.H * 0.84 });
const storybook: FormatSpec = {
  id: 'storybook',
  name: { or: 'କାହାଣୀ ବହି', hi: 'कहानी की किताब', en: 'Storybook' },
  tag: { or: 'ଚିତ୍ର କାହାଣୀ', hi: 'चित्र कथा', en: 'Illustrated' },
  about: { or: 'ପ୍ରତି ଦୃଶ୍ୟ ଏକ ଅଧ୍ୟାୟ, ପୃଷ୍ଠା ଓଲଟେ', hi: 'हर दृश्य एक अध्याय, पन्ना पलटता है', en: 'Each scene a chapter, the page turns' },
  palettes: [
    P(['#4a3020', '#24160c'], '#3a2414', '#6a4a30', '#9a3412', '#2f5d50', ['#9a3412', '#7c2d12'], '#fbf3e0'),
    P(['#1f3a5f', '#0e1d33'], '#1f2a44', '#4a5670', '#b0413e', '#2f6f8f', ['#1f3a5f', '#16283f'], '#f7f2e6'),
    P(['#2f4a2a', '#16260f'], '#28361f', '#55654a', '#a0522d', '#4f7a3a', ['#3a5a2a', '#24391a'], '#f8f4e4'),
  ],
  text: { box: (f) => { const p = page(f); return { x: p.x + f.u * 9, y: p.y + p.h * 0.42, w: p.w - f.u * 16, h: p.h * 0.5 }; }, entrance: 'type', stagger: 0.32, speed: 0.75, rows: 'ledger' },
  transition: 'custom',
  cross: 0.9,
  backdrop(c, f) {
    fillBg(c, f);
    const { u, W, H } = f;
    c.strokeStyle = 'rgba(0,0,0,0.18)';
    c.lineWidth = u * 0.3;
    for (let y = u * 4; y < H; y += u * 9) {
      c.beginPath();
      for (let x = 0; x <= W; x += u * 4) c.lineTo(x, y + Math.sin(x * 0.02 + y) * u * 0.6);
      c.stroke();
    }
    const p = page(f);
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(p.x + u * 1.5, p.y + u * 2, p.w + u * 1.5, p.h);
    // edges of the pages under this one
    for (let k = 5; k >= 1; k--) {
      c.fillStyle = mix(f.pal.paper, '#8a7a5a', 0.06 * k);
      c.fillRect(p.x, p.y + k * u * 0.25, p.w + k * u * 0.45, p.h);
    }
    // the spine
    c.fillStyle = mix(f.pal.accent, '#000000', 0.35);
    c.fillRect(p.x - u * 4, p.y - u * 1, u * 4.5, p.h + u * 2);
  },
  decor(f) {
    const { ctx, u, pal, words } = f;
    const p = page(f);
    ctx.fillStyle = pal.paper;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    const sh = ctx.createLinearGradient(p.x, 0, p.x + u * 7, 0);
    sh.addColorStop(0, 'rgba(0,0,0,0.18)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.fillRect(p.x, p.y, u * 7, p.h);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = u * 0.3;
    ctx.strokeRect(p.x + u * 4, p.y + u * 4, p.w - u * 8, p.h - u * 8);
    const chapter = `${say(FORMAT_WORDS.chapter, words.lang)} ${digitsOf(f.i + 1, words.lang)}`;
    ctx.font = `600 ${Math.round(u * 3.8)}px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.accent;
    ctx.fillText(chapter, p.x + p.w / 2, p.y + u * 11);
    if (f.beat.id !== 'programme') {
      ctx.save();
      ctx.globalAlpha *= ease((f.at - 0.15) / 0.8);
      beatPicture(f, p.x + p.w / 2, p.y + p.h * 0.25, p.w * 0.42);
      ctx.restore();
    }
    ctx.font = `500 ${Math.round(u * 3.2)}px ${SERIF}`;
    ctx.fillStyle = pal.soft;
    ctx.fillText(`— ${digitsOf(f.i + 1, words.lang)} —`, p.x + p.w / 2, p.y + p.h - u * 6);
  },
  custom(f) {
    if (f.beat.id !== 'programme') return false;
    const p = page(f);
    drawRows(f, storybook.text, { x: p.x + f.u * 8, y: p.y + p.h * 0.1, w: p.w - f.u * 16, h: p.h * 0.8 });
    return true;
  },
  swap(f, q, prev, cur) {
    const { ctx, u } = f;
    const p = page(f);
    cur();
    const k = ease(q);
    if (k >= 1) return;
    // the old page turns over towards the spine
    const w = p.w * Math.cos(k * Math.PI * 0.5);
    ctx.save();
    ctx.translate(p.x, 0);
    ctx.scale(Math.max(0.001, w / p.w), 1);
    ctx.translate(-p.x, 0);
    prev();
    ctx.fillStyle = `rgba(0,0,0,${0.3 * k})`;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.restore();
    const g = ctx.createLinearGradient(p.x + w - u * 5, 0, p.x + w + u * 3, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${0.25 * (1 - k)})`);
    ctx.fillStyle = g;
    ctx.fillRect(p.x + w - u * 5, p.y, u * 8, p.h);
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 13. Modern minimal: plain paper, words to the left that rise out of a mask, a fine timeline.
// ════════════════════════════════════════════════════════════════════════════
const minimal: FormatSpec = {
  id: 'minimal',
  name: { or: 'ମଡର୍ନ ମିନିମାଲ', hi: 'मॉडर्न मिनिमल', en: 'Modern minimal' },
  tag: { or: 'ସରଳ ଆଧୁନିକ', hi: 'सादा आधुनिक', en: 'Clean modern' },
  about: { or: 'ସାଦା କାଗଜ, ବାମରେ ବଡ଼ ଅକ୍ଷର, ପତଳା ରେଖା', hi: 'सादा कागज़, बाईं ओर बड़े अक्षर, पतली रेखा', en: 'Plain paper, big words on the left, fine lines' },
  palettes: [
    P(['#faf7f2', '#f1ece3'], '#1f1f1f', '#6b6b6b', '#b08d57', '#1f1f1f', ['#1f1f1f', '#1f1f1f'], '#ffffff'),
    P(['#141414', '#1d1d1d'], '#f2f2f2', '#a8a8a8', '#c9a96e', '#f2f2f2', ['#f2f2f2', '#f2f2f2'], '#262626'),
    P(['#eef1ea', '#e2e8dc'], '#2f3a2f', '#66705f', '#7d8f69', '#2f3a2f', ['#2f3a2f', '#2f3a2f'], '#fbfcf9'),
  ],
  text: { box: (f) => ({ x: f.u * 14, y: f.H * 0.18, w: f.W - f.u * 26, h: f.H * 0.64 }), align: 'left', entrance: 'mask', stagger: 0.12, speed: 0.65, rows: 'ledger', head: SERIF, body: SANS },
  transition: 'slideUp',
  cross: 0.55,
  backdrop(c, f) {
    fillBg(c, f);
    const { u, W, H, pal } = f;
    c.strokeStyle = pal.soft;
    c.globalAlpha = 0.45;
    c.lineWidth = Math.max(1, u * 0.2);
    c.strokeRect(u * 5, u * 5, W - u * 10, H - u * 10);
    c.globalAlpha = 1;
  },
  behind(f) {
    const { ctx, u, W, H, t, dur, pal, words } = f;
    ctx.fillStyle = pal.accent;
    ctx.fillRect(u * 5, H - u * 5 - u * 0.3, (W - u * 10) * (t / dur), u * 0.6);
    ctx.font = `600 ${Math.round(u * 3)}px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.soft;
    const n = (x: number) => digitsOf(String(x).padStart(2, '0'), words.lang);
    ctx.fillText(`${n(f.i + 1)} / ${n(f.beats.length)}`, u * 9, u * 13);
  },
  decor(f) {
    const { ctx, u, pal, H } = f;
    const k = ease((f.at - 0.05) / 0.7);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(u * 9, H * 0.5 - H * 0.18 * k, u * 0.8, H * 0.36 * k);
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 14. Watercolour bloom: soft paint on paper; a wreath of flowers grows round each scene.
// ════════════════════════════════════════════════════════════════════════════
function wreath(f: Frame, cx: number, cy: number, r: number) {
  const { ctx, u, pal } = f;
  const k = ease((f.at - 0.05) / 1.3);
  const n = 26;
  const shown = Math.floor(n * k);
  for (let i = 0; i < shown; i++) {
    const a = -Math.PI / 2 + (i / n) * TAU;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r * 1.18;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI / 2 + Math.sin(f.t + i) * 0.05);
    ctx.fillStyle = i % 2 ? pal.accent2 : mix(pal.accent2, '#ffffff', 0.3);
    ctx.beginPath();
    ctx.ellipse(u * 2.4, 0, u * 3, u * 1.2, 0.5, 0, TAU);
    ctx.ellipse(-u * 2.4, 0, u * 3, u * 1.2, -0.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  for (const [j, a] of [-0.95, -0.3, 0.6, 1.4, 2.2, 2.9].entries()) {
    const at = (j / 6) * 0.9 + 0.3;
    const g = back((f.at - at) / 0.6);
    if (g <= 0) continue;
    const ang = -Math.PI / 2 + a;
    rose(ctx, cx + Math.cos(ang) * r, cy + Math.sin(ang) * r * 1.18, u * 4.6 * g, mix(pal.accent, '#ffffff', 0.45), pal.accent, f.t * 0.2 + j);
  }
}
const bloom: FormatSpec = {
  id: 'bloom',
  name: { or: 'ଜଳରଙ୍ଗ ଫୁଲ', hi: 'वॉटरकलर फूल', en: 'Watercolour bloom' },
  tag: { or: 'ହାଲୁକା ଫୁଲ', hi: 'हल्के फूल', en: 'Floral pastel' },
  about: { or: 'ପ୍ରତି ଦୃଶ୍ୟ ଚାରିପଟେ ଫୁଲର ମାଳ ଫୁଟେ', hi: 'हर दृश्य के चारों ओर फूलों की माला खिलती है', en: 'A wreath of flowers grows round each scene' },
  palettes: [
    P(['#fff8f4', '#fde9e3'], '#6d2c3c', '#8a5a62', '#d8708a', '#7fa37a', ['#a8435a', '#7a2a3e'], '#ffffff'),
    P(['#f7f4ff', '#e9e3fb'], '#3d2f6b', '#6a5f8a', '#9a7fd6', '#6aa38a', ['#5a43a0', '#3d2c75'], '#ffffff'),
    P(['#fffaf0', '#fdecd2'], '#7a3d12', '#8a6040', '#f0a04b', '#6f9a5a', ['#c0622a', '#8a4416'], '#ffffff'),
  ],
  text: { box: (f) => ({ x: f.u * 22, y: f.H * 0.3, w: f.W - f.u * 44, h: f.H * 0.38 }), entrance: 'fade', stagger: 0.25, speed: 1, rows: 'cards' },
  transition: 'fade',
  cross: 0.8,
  backdrop(c, f) {
    fillBg(c, f);
    const { W, H, pal } = f;
    for (let k = 0; k < 14; k++) {
      const x = hash(k * 2.3) * W;
      const y = hash(k * 5.1) * H;
      const r = W * (0.18 + hash(k * 9.7) * 0.3);
      const col = k % 3 === 0 ? pal.accent2 : pal.accent;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${hexRgb(col)},0.16)`);
      g.addColorStop(0.7, `rgba(${hexRgb(col)},0.08)`);
      g.addColorStop(1, `rgba(${hexRgb(col)},0)`);
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    grain(c, W, H, 1500, 'rgba(120,80,60,0.035)', f.u * 0.4, 21);
  },
  decor(f) {
    if (f.beat.id === 'programme') {
      const { ctx, u, W, H, pal } = f;
      for (const [x, y, k] of [[u * 8, u * 10, 0], [W - u * 8, H - u * 10, 1]] as const) {
        const g = back((f.at - 0.1 - k * 0.2) / 0.7);
        if (g > 0) rose(ctx, x, y, u * 8 * g, mix(pal.accent, '#ffffff', 0.45), pal.accent, k);
      }
      return;
    }
    wreath(f, f.W / 2, f.H * 0.49, f.W * 0.4);
  },
  custom(f) {
    if (f.beat.id !== 'programme') return false;
    drawRows(f, bloom.text, { x: f.u * 10, y: f.H * 0.12, w: f.W - f.u * 20, h: f.H * 0.74 });
    return true;
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 15. Peacock garden: a peacock's tail fans open behind the words; scenes open in a feather eye.
// ════════════════════════════════════════════════════════════════════════════
function feather(f: Frame): HTMLCanvasElement | null {
  const { u, pal } = f;
  const L = f.H * 0.5;
  return cached(f.ctx, `feather|${f.key}`, u * 14, L, (c) => {
    const cx = u * 7;
    c.strokeStyle = 'rgba(200,230,200,0.6)';
    c.lineWidth = u * 0.3;
    c.beginPath();
    c.moveTo(cx, L);
    c.lineTo(cx, u * 4);
    c.stroke();
    for (let y = L * 0.2; y < L; y += u * 1.2) {
      c.beginPath();
      c.moveTo(cx, y);
      c.lineTo(cx - u * 4 * (1 - y / L) - u, y - u * 2);
      c.moveTo(cx, y);
      c.lineTo(cx + u * 4 * (1 - y / L) + u, y - u * 2);
      c.stroke();
    }
    const ey = u * 7;
    c.fillStyle = mix(pal.accent2, '#1a6a3a', 0.4);
    c.beginPath();
    c.ellipse(cx, ey, u * 5.6, u * 6.8, 0, 0, TAU);
    c.fill();
    c.fillStyle = pal.accent;
    c.beginPath();
    c.ellipse(cx, ey + u * 0.6, u * 3.8, u * 4.8, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#1e5bb8';
    c.beginPath();
    c.ellipse(cx, ey + u * 1.1, u * 2.5, u * 3.2, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#0a1f4a';
    c.beginPath();
    c.ellipse(cx, ey + u * 1.4, u * 1.3, u * 1.8, 0, 0, TAU);
    c.fill();
  });
}
const peacock: FormatSpec = {
  id: 'peacock',
  name: { or: 'ମୟୂର ବଗିଚା', hi: 'मोर बाग़', en: 'Peacock garden' },
  tag: { or: 'ରାଜକୀୟ ପ୍ରକୃତି', hi: 'शाही प्रकृति', en: 'Royal nature' },
  about: { or: 'ପଛରେ ମୟୂର ପୁଚ୍ଛ ଖୋଲେ, ପର ଆଖିରେ ବଦଳ', hi: 'पीछे मोर पंख खुलते हैं, पंख की आँख से बदलाव', en: 'A peacock tail fans open, feather-eye changes' },
  palettes: [
    P(['#063b4a', '#021820'], '#f2fbff', '#bfe3ea', '#e6c35c', '#2bb5a0', GOLD, '#0a4a5a', 'rgba(0,0,0,0.55)'),
    P(['#1c1a5a', '#0a0926'], '#f4f2ff', '#cbc6ee', '#e6c35c', '#2bb5a0', GOLD, '#24206a', 'rgba(0,0,0,0.55)'),
    P(['#0b4a2a', '#032010'], '#f2fff6', '#c2e6cc', '#e6c35c', '#4fc3f7', GOLD, '#0c5a32', 'rgba(0,0,0,0.55)'),
  ],
  text: { box: (f) => ({ x: f.u * 11, y: f.H * 0.07, w: f.W - f.u * 22, h: f.H * 0.46 }), entrance: 'glow', stagger: 0.22, speed: 0.8, rows: 'timeline' },
  transition: 'custom',
  cross: 0.75,
  backdrop(c, f) {
    fillBg(c, f);
    grain(c, f.W, f.H, 300, 'rgba(255,255,255,0.12)', f.u * 0.35, 31);
  },
  behind(f) {
    const { ctx, u, W, H, t } = f;
    const img = feather(f);
    const open = ease(t / 1.6) * (0.94 + 0.06 * Math.sin(t * 1.3));
    const px = W / 2;
    const py = H * 1.02;
    const n = 19;
    ctx.save();
    ctx.globalAlpha *= 0.62;
    for (let k = 0; k < n; k++) {
      const a = (k / (n - 1) - 0.5) * Math.PI * 0.92 * open;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a);
      if (img) ctx.drawImage(img, -u * 7, -H * 0.47, u * 14, H * 0.4);
      ctx.restore();
    }
    ctx.restore();
    const sh = ctx.createRadialGradient(W / 2, H * 0.3, 0, W / 2, H * 0.3, W * 0.62);
    sh.addColorStop(0, `rgba(${hexRgb(f.pal.bg[1])},0.75)`);
    sh.addColorStop(1, `rgba(${hexRgb(f.pal.bg[1])},0)`);
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, W, H * 0.7);
    // the bird
    ctx.fillStyle = '#1e5bb8';
    ctx.beginPath();
    ctx.ellipse(px, H * 0.94, u * 4.6, u * 7.5, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px - u * 1.6, H * 0.9);
    ctx.quadraticCurveTo(px - u * 3, H * 0.84, px, H * 0.8);
    ctx.lineTo(px + u * 1.6, H * 0.9);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, H * 0.8, u * 1.8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#e6c35c';
    ctx.beginPath();
    ctx.moveTo(px + u * 1.6, H * 0.8);
    ctx.lineTo(px + u * 3.6, H * 0.805);
    ctx.lineTo(px + u * 1.6, H * 0.81);
    ctx.fill();
    for (let k = -1; k <= 1; k++) {
      ctx.strokeStyle = '#1e5bb8';
      ctx.lineWidth = u * 0.25;
      ctx.beginPath();
      ctx.moveTo(px, H * 0.78);
      ctx.lineTo(px + k * u * 1.2, H * 0.765);
      ctx.stroke();
      ctx.fillStyle = '#2bb5a0';
      ctx.beginPath();
      ctx.arc(px + k * u * 1.2, H * 0.765, u * 0.5, 0, TAU);
      ctx.fill();
    }
  },
  swap(f, q, prev, cur) {
    const { ctx, W, H } = f;
    prev();
    const k = ease(q);
    if (k <= 0) return;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(W / 2, H * 0.32, W * 0.75 * k, H * 0.62 * k, 0, 0, TAU);
    ctx.clip();
    ctx.fillStyle = vGrad(ctx, 0, H, f.pal.bg);
    ctx.fillRect(0, 0, W, H);
    peacock.behind?.(f);
    cur();
    ctx.restore();
    ctx.strokeStyle = f.pal.accent;
    ctx.lineWidth = f.u * 0.8;
    ctx.beginPath();
    ctx.ellipse(W / 2, H * 0.32, W * 0.75 * k, H * 0.62 * k, 0, 0, TAU);
    ctx.stroke();
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 16. Night of lamps: a starry night over a town, sky lanterns rise, a row of diyas lights up.
// ════════════════════════════════════════════════════════════════════════════
function skyLantern(ctx: Ctx, x: number, y: number, s: number, t: number, k: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, s * 2.2);
  g.addColorStop(0, 'rgba(255,180,80,0.35)');
  g.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - s * 2.2, y - s * 2.2, s * 4.4, s * 4.4);
  ctx.fillStyle = vGrad(ctx, y - s, y + s, ['#ffe7a8', '#ff9f43', '#e0702a']);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.7, y - s);
  ctx.lineTo(x + s * 0.7, y - s);
  ctx.lineTo(x + s * 0.5, y + s);
  ctx.lineTo(x - s * 0.5, y + s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(255,255,220,${0.6 + 0.3 * Math.sin(t * 6 + k)})`;
  ctx.fillRect(x - s * 0.2, y + s * 0.55, s * 0.4, s * 0.3);
}
const diyaNight: FormatSpec = {
  id: 'diya_night',
  name: { or: 'ଦୀପର ରାତି', hi: 'दीयों की रात', en: 'Night of lamps' },
  tag: { or: 'ରାତି ଉତ୍ସବ', hi: 'रात का उत्सव', en: 'Night celebration' },
  about: { or: 'ତାରା ଆକାଶ, ଆକାଶ ଦୀପ ଉଠେ, ଦୀପ ଧାଡ଼ି ଜଳେ', hi: 'तारों भरा आकाश, आकाश दीप उठते हैं, दीयों की कतार', en: 'Starry sky, rising lanterns, a row of diyas' },
  palettes: [
    P(['#0a0f2c', '#1d1236'], '#fff4da', '#d9c9a8', '#ffb347', '#ff6f3c', ['#fff6d5', '#ffd27a', '#ff9f43'], '#141a3a', 'rgba(0,0,0,0.6)'),
    P(['#1d0a33', '#341046'], '#fff0f6', '#e0c4d8', '#ffc163', '#ff5f8f', ['#fff1dc', '#ffd27a', '#ffa25a'], '#26103a', 'rgba(0,0,0,0.6)'),
    P(['#04232e', '#0b3a3f'], '#effcf8', '#bfe0d8', '#ffc163', '#4fd1c5', ['#fff6d5', '#ffd27a', '#ff9f43'], '#062c33', 'rgba(0,0,0,0.6)'),
  ],
  text: { box: (f) => ({ x: f.u * 11, y: f.H * 0.17, w: f.W - f.u * 22, h: f.H * 0.54 }), entrance: 'glow', stagger: 0.25, speed: 0.9, rows: 'list' },
  transition: 'fade',
  cross: 0.8,
  backdrop(c, f) {
    fillBg(c, f);
    const { u, W, H } = f;
    grain(c, W, H * 0.7, 160, 'rgba(255,255,240,0.65)', u * 0.35, 41);
    c.fillStyle = '#fff3c8';
    c.beginPath();
    c.arc(W * 0.8, H * 0.09, u * 5, 0, TAU);
    c.fill();
    c.fillStyle = f.pal.bg[0];
    c.beginPath();
    c.arc(W * 0.8 + u * 2.2, H * 0.085, u * 4.6, 0, TAU);
    c.fill();
    // the town and a temple top
    c.fillStyle = 'rgba(0,0,0,0.55)';
    c.beginPath();
    c.moveTo(0, H);
    let x = 0;
    for (let k = 0; x < W; k++) {
      const w = u * (7 + hash(k) * 9);
      const h = H * (0.06 + hash(k + 3) * 0.06);
      c.lineTo(x, H * 0.9 - h);
      c.lineTo(x + w, H * 0.9 - h);
      x += w;
    }
    c.lineTo(W, H);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(W * 0.42, H * 0.84);
    c.lineTo(W / 2, H * 0.72);
    c.lineTo(W * 0.58, H * 0.84);
    c.fill();
  },
  behind(f) {
    const { ctx, u, W, H, t } = f;
    for (let k = 0; k < 24; k++) {
      const a = 0.5 + 0.5 * Math.sin(t * 2.5 + k * 1.7);
      ctx.fillStyle = `rgba(255,255,240,${a})`;
      const x = hash(k * 4.4) * W;
      const y = hash(k * 6.6) * H * 0.6;
      ctx.fillRect(x - u * 0.3, y - u * 0.3, u * 0.6, u * 0.6);
    }
    for (let k = 0; k < 7; k++) {
      const speed = 0.025 + hash(k * 3) * 0.02;
      const y = H * 1.05 - ((t * speed + hash(k)) % 1) * H * 1.1;
      const x = W * (0.08 + hash(k * 7) * 0.84) + Math.sin(t * 0.8 + k) * u * 2;
      skyLantern(ctx, x, y, u * (1.6 + hash(k * 9) * 1.4), t, k);
    }
    // the diyas light one after another at the start, then flicker
    for (let k = 0; k < 9; k++) {
      const x = W * (0.1 + (k * 0.8) / 8);
      const y = H * 0.955;
      ctx.fillStyle = '#b5602a';
      ctx.beginPath();
      ctx.ellipse(x, y, u * 3, u * 1.3, 0, 0, Math.PI);
      ctx.fill();
      if (t > 0.3 + k * 0.18) flame(ctx, x, y - u * 0.3, u * 1.8, t, k);
    }
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 17. Polaroid memories: every scene is a photo card that drops onto a board; the old ones stay pinned.
// ════════════════════════════════════════════════════════════════════════════
const card = (f: Frame, k = f.i) => {
  const w = f.W * 0.8;
  const h = f.H * 0.7;
  return { x: (f.W - w) / 2, y: f.H * 0.15, w, h, rot: (hash(k * 3.3) - 0.5) * 0.09 };
};
const polaroid: FormatSpec = {
  id: 'polaroid',
  name: { or: 'ପୋଲାରଏଡ୍ ସ୍ମୃତି', hi: 'पोलरॉइड यादें', en: 'Polaroid memories' },
  tag: { or: 'ଫଟୋ ଶୈଳୀ', hi: 'फ़ोटो शैली', en: 'Photo style' },
  about: { or: 'ପ୍ରତି ଦୃଶ୍ୟ ଏକ ଫଟୋ କାର୍ଡ ପରି ଖସିପଡ଼େ', hi: 'हर दृश्य एक फ़ोटो कार्ड बनकर गिरता है', en: 'Each scene drops in as a photo card' },
  palettes: [
    P(['#c8a27a', '#a77d56'], '#2b2b2b', '#5a5a5a', '#c0392b', '#2980b9', ['#2b2b2b', '#2b2b2b'], '#fdfdfb'),
    P(['#e8dfe6', '#d6c8d2'], '#3a2a36', '#6a5a66', '#c2185b', '#00897b', ['#3a2a36', '#3a2a36'], '#ffffff'),
    P(['#4a3426', '#2e1f16'], '#2b2420', '#5a4e46', '#e67e22', '#16a085', ['#2b2420', '#2b2420'], '#fffdf7'),
  ],
  text: { box: (f) => { const c = card(f); return { x: c.x + f.u * 6, y: c.y + c.w * 0.68, w: c.w - f.u * 12, h: c.h - c.w * 0.68 - f.u * 4 }; }, entrance: 'fade', stagger: 0.12, speed: 0.5, rows: 'list', scale: 0.72 },
  transition: 'cut',
  backdrop(c, f) {
    fillBg(c, f);
    const { u, W, H } = f;
    grain(c, W, H, 2600, 'rgba(60,30,10,0.12)', u * 0.6, 51);
    c.strokeStyle = 'rgba(40,30,20,0.6)';
    c.lineWidth = u * 0.3;
    c.beginPath();
    c.moveTo(0, u * 8);
    c.quadraticCurveTo(W / 2, u * 15, W, u * 8);
    c.stroke();
  },
  behind(f) {
    const { ctx, u, W, t, pal } = f;
    for (let k = 0; k < 10; k++) {
      const x = (W * (k + 0.5)) / 10;
      const y = u * 8 + Math.sin((x / W) * Math.PI) * u * 6.4;
      const on = 0.55 + 0.45 * Math.sin(t * 3 + k * 1.3);
      ctx.fillStyle = `rgba(255,220,130,${on})`;
      ctx.beginPath();
      ctx.arc(x, y + u * 1.4, u * 1.2, 0, TAU);
      ctx.fill();
    }
    // earlier cards, pinned around the edges
    for (let k = 0; k < f.i; k++) {
      const x = f.W * (k % 2 ? 0.78 : 0.22) + (hash(k) - 0.5) * u * 8;
      const y = f.H * (0.3 + ((k * 0.17) % 0.55));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((hash(k * 5) - 0.5) * 0.6);
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(-u * 11 + u * 0.8, -u * 13 + u * 1.2, u * 22, u * 26);
      ctx.fillStyle = pal.paper;
      ctx.fillRect(-u * 11, -u * 13, u * 22, u * 26);
      ctx.fillStyle = mix(pal.accent, pal.paper, 0.6 + hash(k) * 0.25);
      ctx.fillRect(-u * 9.5, -u * 11.5, u * 19, u * 18);
      ctx.restore();
    }
  },
  decor(f) {
    const { ctx, u, pal } = f;
    const c = card(f);
    const drop = f.i === 0 ? 1 : bounce((f.at - 0.02) / 0.75);
    ctx.translate(0, -(1 - drop) * f.H * 0.9);
    ctx.translate(c.x + c.w / 2, c.y + c.h / 2);
    ctx.rotate(c.rot);
    ctx.translate(-(c.x + c.w / 2), -(c.y + c.h / 2));
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(c.x + u * 1.2, c.y + u * 1.8, c.w, c.h);
    ctx.fillStyle = pal.paper;
    ctx.fillRect(c.x, c.y, c.w, c.h);
    // tape
    ctx.fillStyle = 'rgba(255,245,200,0.7)';
    ctx.save();
    ctx.translate(c.x + c.w / 2, c.y);
    ctx.rotate(-0.05);
    ctx.fillRect(-u * 9, -u * 2.4, u * 18, u * 5);
    ctx.restore();
    const ph: Rect = { x: c.x + u * 4.5, y: c.y + u * 4.5, w: c.w - u * 9, h: c.w * 0.6 };
    if (f.beat.id === 'names' || f.beat.id === 'photo' || f.beat.id === 'close') photoOrMonogram(f, 'rect', ph, 1.02 + 0.05 * f.p);
    else if (f.beat.id === 'programme') return;
    else {
      ctx.fillStyle = mix(pal.accent, pal.paper, 0.72 + hash(f.i) * 0.15);
      ctx.fillRect(ph.x, ph.y, ph.w, ph.h);
      beatPicture(f, ph.x + ph.w / 2, ph.y + ph.h / 2, ph.w * 0.62);
    }
  },
  custom(f) {
    if (f.beat.id !== 'programme') {
      // the words are the caption under the picture
      drawBeatWords({ ...f, at: f.at - 0.5 }, polaroid.text);
      return true;
    }
    // the programme fills the whole card
    const c = card(f);
    drawRows({ ...f, at: f.at - 0.4 }, polaroid.text, { x: c.x + f.u * 5, y: c.y + f.u * 5, w: c.w - f.u * 10, h: c.h - f.u * 10 }, 'list');
    return true;
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 18. Short reel: bold colour blocks, story bars on top, words punch in, scenes swipe up.
// ════════════════════════════════════════════════════════════════════════════
const reelColour = (pal: Palette, k: number) => [pal.bg[0], pal.paper, pal.bg[1]][k % 3];
const reel: FormatSpec = {
  id: 'reel',
  name: { or: 'ଇନ୍ସ୍ଟା ରିଲ୍', hi: 'इंस्टा रील', en: 'Insta reel' },
  tag: { or: 'ଦ୍ରୁତ ଆଧୁନିକ', hi: 'तेज़ आधुनिक', en: 'Fast modern' },
  about: { or: 'ଗାଢ଼ ରଙ୍ଗ, ଉପରେ ଷ୍ଟୋରି ବାର, ଉପରକୁ ସ୍ୱାଇପ୍', hi: 'गाढ़े रंग, ऊपर स्टोरी बार, ऊपर स्वाइप', en: 'Bold colours, story bars, swipe-up cuts' },
  palettes: [
    P(['#ff3d6e', '#ff7a45'], '#ffffff', '#ffe9ef', '#ffe14d', '#1a1a2e', ['#ffffff', '#fff2c2'], '#1a1a2e', 'rgba(0,0,0,0.25)'),
    P(['#5b2bff', '#00b3ff'], '#ffffff', '#e8ecff', '#ffe14d', '#ff4fa3', ['#ffffff', '#fff6c8'], '#151133', 'rgba(0,0,0,0.25)'),
    P(['#00b894', '#0984e3'], '#ffffff', '#e6fff8', '#ffeaa7', '#2d3436', ['#ffffff', '#fffbe0'], '#2d3436', 'rgba(0,0,0,0.25)'),
  ],
  text: { box: (f) => ({ x: f.u * 9, y: f.H * 0.2, w: f.W - f.u * 18, h: f.H * 0.6 }), entrance: 'punch', stagger: 0.12, speed: 0.35, rows: 'chips', head: SANS, scale: 1.12 },
  transition: 'custom',
  cross: 0.45,
  backdrop(c, f) {
    fillBg(c, f);
  },
  decor(f) {
    const { ctx, u, W, H, pal, t } = f;
    const col = reelColour(pal, f.i);
    ctx.fillStyle = col;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalAlpha *= 0.22;
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.moveTo(0, H * (0.75 - 0.05 * Math.sin(t)));
    ctx.lineTo(W, H * 0.6);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = u * 2;
    ctx.beginPath();
    ctx.arc(W * 0.85, H * 0.15, u * (14 + 3 * Math.sin(t * 2)), 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W * 0.12, H * 0.82, u * 9, 0, TAU);
    ctx.stroke();
    ctx.restore();
  },
  over(f) {
    const { ctx, u, W, beats, t } = f;
    const n = beats.length;
    const gap = u * 1;
    const w = (W - u * 8 - gap * (n - 1)) / n;
    beats.forEach((b, k) => {
      const x = u * 4 + k * (w + gap);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      roundRect(ctx, x, u * 4, w, u * 0.8, u * 0.4);
      ctx.fill();
      const fill = clamp01((t - b.from) / (b.to - b.from));
      if (fill > 0) {
        ctx.fillStyle = '#ffffff';
        roundRect(ctx, x, u * 4, w * fill, u * 0.8, u * 0.4);
        ctx.fill();
      }
    });
  },
  swap(f, q, prev, cur) {
    const { ctx, H } = f;
    ctx.save();
    ctx.translate(0, -q * H);
    prev();
    ctx.restore();
    ctx.save();
    ctx.translate(0, (1 - q) * H);
    cur();
    ctx.restore();
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 19. Baraat route map: a drawn map; the baraat car follows a dotted road from home to the mandap.
// ════════════════════════════════════════════════════════════════════════════
const route = (f: Frame): [number, number][] => {
  const { W, H } = f;
  return [
    [W * 0.14, H * 0.9],
    [W * 0.32, H * 0.8],
    [W * 0.2, H * 0.7],
    [W * 0.5, H * 0.66],
    [W * 0.78, H * 0.74],
    [W * 0.66, H * 0.86],
    [W * 0.86, H * 0.9],
  ];
};
function along(pts: [number, number][], k: number): [number, number, number] {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let d = clamp01(k) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const r = lens[i] ? Math.min(1, d / lens[i]) : 0;
      const a = pts[i];
      const b = pts[i + 1];
      return [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r, Math.atan2(b[1] - a[1], b[0] - a[0])];
    }
    d -= lens[i];
  }
  const l = pts[pts.length - 1];
  return [l[0], l[1], 0];
}
function pin(ctx: Ctx, x: number, y: number, s: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y - s * 1.2, s * 0.75, Math.PI * 0.85, Math.PI * 0.15);
  ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y - s * 1.25, s * 0.3, 0, TAU);
  ctx.fill();
}
function label(ctx: Ctx, text: string, x: number, y: number, maxW: number, size: number, ink: string, paper: string) {
  const r = fitRows(ctx, text, maxW, size, size * 0.6, '700', SANS, 2);
  ctx.font = `700 ${Math.round(r.size)}px ${SANS}`;
  ctx.textAlign = 'center';
  const w = Math.max(...r.rows.map((s) => ctx.measureText(s).width)) + r.size;
  const h = r.rows.length * r.size * 1.4 + r.size * 0.4;
  ctx.fillStyle = paper;
  roundRect(ctx, x - w / 2, y - h, w, h, r.size * 0.4);
  ctx.fill();
  ctx.fillStyle = ink;
  r.rows.forEach((row, k) => ctx.fillText(row, x, y - h + r.size * 1.15 + k * r.size * 1.4));
}
const mapCard = (f: Frame): Rect => ({ x: f.u * 7, y: f.H * 0.06, w: f.W - f.u * 14, h: f.beat.id === 'programme' ? f.H * 0.54 : f.H * 0.48 });
const baraatMap: FormatSpec = {
  id: 'baraat_map',
  name: { or: 'ବରଯାତ୍ରୀର ରାସ୍ତା', hi: 'बारात का सफ़र', en: 'Baraat route map' },
  tag: { or: 'ମାନଚିତ୍ର ଶୈଳୀ', hi: 'नक्शा शैली', en: 'Map style' },
  about: { or: 'ଘରୁ ମଣ୍ଡପ ପର୍ଯ୍ୟନ୍ତ ଗାଡ଼ି ରାସ୍ତାରେ ଚାଲେ', hi: 'घर से मंडप तक गाड़ी रास्ते पर चलती है', en: 'The baraat car travels from home to the mandap' },
  palettes: [
    P(['#f3e4c3', '#e6cfa0'], '#3b2412', '#6b4a2a', '#b5121b', '#2f6f5e', ['#b5121b', '#7d0d14'], '#fff8e7'),
    P(['#0f2a44', '#081a2c'], '#f2f6ff', '#b9c6da', '#ffcc4d', '#4fc3f7', ['#ffe9a8', '#ffcc4d'], '#163a5c', 'rgba(0,0,0,0.4)'),
    P(['#e4efd8', '#cfe0bd'], '#26391c', '#4f6440', '#c2410c', '#1e6f8a', ['#c2410c', '#8a2e08'], '#fbfff4'),
  ],
  text: { box: (f) => { const c = mapCard(f); return { x: c.x + f.u * 6, y: c.y + f.u * 5, w: c.w - f.u * 12, h: c.h - f.u * 10 }; }, entrance: 'drop', stagger: 0.14, speed: 0.6, rows: 'list', scale: 0.85 },
  transition: 'fade',
  cross: 0.5,
  backdrop(c, f) {
    fillBg(c, f);
    const { u, W, H, pal } = f;
    c.strokeStyle = `rgba(${hexRgb(pal.soft)},0.15)`;
    c.lineWidth = Math.max(1, u * 0.2);
    for (let x = 0; x < W; x += u * 8) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, H);
      c.stroke();
    }
    for (let y = 0; y < H; y += u * 8) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(W, y);
      c.stroke();
    }
    // a river and some trees
    c.strokeStyle = `rgba(${hexRgb(pal.accent2)},0.45)`;
    c.lineWidth = u * 2.6;
    c.beginPath();
    c.moveTo(0, H * 0.58);
    c.bezierCurveTo(W * 0.3, H * 0.54, W * 0.6, H * 0.64, W, H * 0.6);
    c.stroke();
    for (let k = 0; k < 18; k++) {
      const x = hash(k * 3.7) * W;
      const y = H * (0.6 + hash(k * 1.9) * 0.38);
      c.fillStyle = `rgba(${hexRgb(pal.accent2)},0.55)`;
      c.beginPath();
      c.arc(x, y, u * 1.6, 0, TAU);
      c.fill();
    }
    // compass
    const cx = W * 0.88;
    const cy = H * 0.62;
    c.strokeStyle = pal.soft;
    c.lineWidth = u * 0.3;
    c.beginPath();
    c.arc(cx, cy, u * 4.5, 0, TAU);
    c.stroke();
    c.fillStyle = pal.accent;
    c.beginPath();
    c.moveTo(cx, cy - u * 4.2);
    c.lineTo(cx + u * 1.2, cy);
    c.lineTo(cx - u * 1.2, cy);
    c.closePath();
    c.fill();
  },
  behind(f) {
    const { ctx, u, t, dur, pal, words } = f;
    const pts = route(f);
    // the road, drawn as far as the car has come
    const k = clamp01(t / (dur * 0.92));
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = u * 0.9;
    ctx.setLineDash([u * 2, u * 1.6]);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let s = 1; s <= 80 * k; s++) {
      const [x, y] = along(pts, s / 80);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    // homes and the mandap
    const start = pts[0];
    const mid = pts[3];
    const end = pts[pts.length - 1];
    house(ctx, start[0], start[1], u * 4, pal.accent2);
    house(ctx, mid[0], mid[1], u * 4, pal.accent);
    pin(ctx, end[0], end[1], u * 4, pal.accent);
    label(ctx, say(FORMAT_WORDS.groomHome, words.lang), start[0] + u * 6, start[1] + u * 7.5, u * 26, u * 3.2, pal.ink, pal.paper);
    label(ctx, say(FORMAT_WORDS.brideHome, words.lang), mid[0], mid[1] - u * 5, u * 26, u * 3.2, pal.ink, pal.paper);
    label(ctx, words.venue || words.venueTitle, Math.min(end[0], f.W - u * 15), end[1] - u * 6.5, u * 28, u * 3.2, pal.ink, pal.paper);
    // the decorated car
    const [x, y, a] = along(pts, k);
    ctx.save();
    ctx.translate(x, y - u * 1.5);
    ctx.scale(Math.cos(a) < 0 ? -1 : 1, 1);
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -u * 4, -u * 2.4, u * 8, u * 3, u * 1);
    ctx.fill();
    ctx.fillStyle = pal.accent;
    roundRect(ctx, -u * 2.4, -u * 4.2, u * 4.6, u * 2.2, u * 0.8);
    ctx.fill();
    for (let j = -2; j <= 2; j++) {
      ctx.fillStyle = j % 2 ? '#f39c12' : '#e2591b';
      ctx.beginPath();
      ctx.arc(j * u * 1.4, -u * 2.5, u * 0.55, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#222';
    for (const wx of [-u * 2.4, u * 2.4]) {
      ctx.beginPath();
      ctx.arc(wx, u * 0.6, u * 1, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    function house(c: Ctx, hx: number, hy: number, s: number, col: string) {
      c.fillStyle = col;
      c.fillRect(hx - s, hy - s * 1.2, s * 2, s * 1.2);
      c.beginPath();
      c.moveTo(hx - s * 1.3, hy - s * 1.15);
      c.lineTo(hx, hy - s * 2.2);
      c.lineTo(hx + s * 1.3, hy - s * 1.15);
      c.closePath();
      c.fill();
    }
  },
  decor(f) {
    const { ctx, u, pal } = f;
    const c = mapCard(f);
    const k = f.i === 0 ? ease(f.at / 0.6) : 1;
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    roundRect(ctx, c.x + u, c.y + u * 1.4, c.w, c.h, u * 3);
    ctx.fill();
    ctx.fillStyle = pal.paper;
    roundRect(ctx, c.x, c.y, c.w, c.h, u * 3);
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = u * 0.5;
    ctx.stroke();
    ctx.restore();
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 20. Wedding news: the paper spins in like in old films; each scene is a headline story.
// ════════════════════════════════════════════════════════════════════════════
const sheet = (f: Frame): Rect => ({ x: f.u * 6, y: f.H * 0.05, w: f.W - f.u * 12, h: f.H * 0.9 });
const akhbar: FormatSpec = {
  id: 'akhbar',
  name: { or: 'ବିବାହ ସମାଚାର', hi: 'शादी का अख़बार', en: 'Wedding news' },
  tag: { or: 'ଖବରକାଗଜ ଶୈଳୀ', hi: 'अख़बार शैली', en: 'Newspaper style' },
  about: { or: 'ଖବରକାଗଜ ଘୂରି ଆସେ, ପ୍ରତି ଦୃଶ୍ୟ ଏକ ମୁଖ୍ୟ ଖବର', hi: 'अख़बार घूमकर आता है, हर दृश्य एक मुख्य ख़बर', en: 'The paper spins in, each scene a headline' },
  palettes: [
    P(['#2a2a2a', '#0f0f0f'], '#1a1a1a', '#444444', '#b3121f', '#1a1a1a', ['#1a1a1a', '#1a1a1a'], '#f4efe3'),
    P(['#3a2a1a', '#1a120a'], '#2a1a0a', '#5a4630', '#8a3a10', '#2a1a0a', ['#2a1a0a', '#2a1a0a'], '#efe0c2'),
    P(['#2a1820', '#120a0e'], '#2a1520', '#5a3a48', '#c2185b', '#2a1520', ['#2a1520', '#2a1520'], '#f9e3e8'),
  ],
  text: { box: (f) => { const s = sheet(f); return { x: s.x + f.u * 6, y: s.y + f.H * 0.2, w: s.w - f.u * 12, h: s.h * 0.62 }; }, entrance: 'stamp', stagger: 0.2, speed: 0.45, rows: 'ledger', scale: 0.92 },
  transition: 'zoom',
  cross: 0.5,
  backdrop(c, f) {
    fillBg(c, f);
  },
  behind(f) {
    const { ctx, u, W, H, t, pal, words } = f;
    const k = ease(t / 1.3);
    const s = sheet(f);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate((1 - k) * Math.PI * 5);
    ctx.scale(0.05 + 0.95 * k, 0.05 + 0.95 * k);
    ctx.translate(-W / 2, -H / 2);
    const img = cached(ctx, `news|${f.key}|${words.lang}|${f.inv.date}`, s.w, s.h, (c) => {
      c.fillStyle = pal.paper;
      c.fillRect(0, 0, s.w, s.h);
      grain(c, s.w, s.h, 900, 'rgba(0,0,0,0.05)', u * 0.4, 61);
      const mast = say(FORMAT_WORDS.shubhSamachar, words.lang);
      const m = fitRows(c, mast, s.w - u * 10, u * 12, u * 6, '800', SERIF, 1);
      c.font = `800 ${Math.round(m.size)}px ${SERIF}`;
      c.textAlign = 'center';
      c.fillStyle = pal.ink;
      c.fillText(m.rows[0], s.w / 2, u * 4 + m.size);
      const y1 = u * 6 + m.size * 1.15;
      c.fillRect(u * 4, y1, s.w - u * 8, u * 0.6);
      c.fillRect(u * 4, y1 + u * 6.4, s.w - u * 8, u * 0.25);
      c.font = `600 ${Math.round(u * 3)}px ${SANS}`;
      c.fillStyle = pal.soft;
      c.textAlign = 'left';
      c.fillText(say(FORMAT_WORDS.specialEdition, words.lang), u * 5, y1 + u * 4.4);
      c.textAlign = 'right';
      if (words.date) c.fillText(words.date.long, s.w - u * 5, y1 + u * 4.4);
      // grey lines of "other news" at the foot, as a paper shows them
      c.fillStyle = 'rgba(0,0,0,0.12)';
      const top = s.h * 0.84;
      for (let col = 0; col < 3; col++) {
        const x = u * 4 + col * ((s.w - u * 8) / 3);
        for (let r = 0; r < 7; r++) c.fillRect(x + u, top + r * u * 2.2, (s.w - u * 8) / 3 - u * (2 + (r === 6 ? 8 : hash(r + col) * 3)), u * 1);
      }
      c.fillRect(u * 4, top - u * 3, s.w - u * 8, u * 0.25);
    });
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(s.x + u * 1.5, s.y + u * 2, s.w, s.h);
    if (img) ctx.drawImage(img, s.x, s.y, s.w, s.h);
    else {
      ctx.fillStyle = pal.paper;
      ctx.fillRect(s.x, s.y, s.w, s.h);
    }
    ctx.restore();
  },
  custom(f) {
    if (f.t < 1.1) return true;
    const s = sheet(f);
    if (f.beat.id === 'photo' || f.beat.id === 'names') {
      const ph: Rect = { x: s.x + f.u * 8, y: s.y + f.H * 0.2, w: s.w - f.u * 16, h: s.h * 0.36 };
      photoOrMonogram(f, 'rect', ph, 1.02);
      const lines = beatLines(f, akhbar.text).filter((l) => !l.rule);
      const head = f.beat.id === 'names' ? [{ text: f.words.couple || `${f.words.groom} ${f.words.and} ${f.words.bride}`, size: 11, name: true, role: 'ink' as const, lines: 2 }] : lines;
      drawBeatWords(f, akhbar.text, head, { x: s.x + f.u * 6, y: ph.y + ph.h + f.u * 2, w: s.w - f.u * 12, h: s.h * 0.2 });
      return true;
    }
    return false;
  },
};

void placeLines;
void initial;
export const FORMATS_B: readonly FormatSpec[] = [saatPhere, storybook, minimal, bloom, peacock, diyaNight, polaroid, reel, baraatMap, akhbar];
