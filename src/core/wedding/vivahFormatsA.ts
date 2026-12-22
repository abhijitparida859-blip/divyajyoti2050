// Advance wedding video formats, part 1 of 2: trailer, calendar, royal scroll, kolam, alpana,
// phulkari, haveli window, pattachitra panels, paithani silk and bandhani with garba.
// Each is drawn by the app in its own structure; colours are only one of the things that change.
import { SANS, SERIF, drawKalash, drawToran, mix, hexRgb, vGrad, roundRect, archPath, lotus, ritualIcon, type Ctx } from './vivahDecor';
import {
  FORMAT_WORDS,
  TAU,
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
  say,
  smooth,
  type Frame,
  type FormatSpec,
  type Line,
  type Palette,
  type Rect,
} from './vivahVideoKit';

const P = (bg: [string, string], ink: string, soft: string, accent: string, accent2: string, foil: string[], paper: string, shadow = ''): Palette => ({ bg, ink, soft, accent, accent2, foil, paper, shadow });
const GOLD = ['#fff6d6', '#f6d683', '#c78f2c', '#f9dd94'];

function fillBg(c: Ctx, f: Frame) {
  c.fillStyle = vGrad(c, 0, f.H, f.pal.bg);
  c.fillRect(0, 0, f.W, f.H);
}

/** Sprinkles tiny dots (grain, weave, stars) from a fixed seed. */
function grain(c: Ctx, W: number, H: number, n: number, color: string, size: number, seed = 1) {
  c.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = hash(i * 3.1 + seed) * W;
    const y = hash(i * 7.7 + seed * 2) * H;
    c.fillRect(x, y, size, size);
  }
}

/** 0 → 1 while the change into this beat runs (1 afterwards). */
const into = (f: Frame, cross = 0.6) => (f.i === 0 ? 1 : smooth(f.at / Math.min(cross, f.len * 0.3)));

const centerBox = (f: Frame, top = 0.2, bottom = 0.8, side = 10): Rect => ({ x: f.u * side, y: f.H * top, w: f.W - f.u * side * 2, h: f.H * (bottom - top) });

// ════════════════════════════════════════════════════════════════════════════
// 1. Cinematic trailer: black screen, letterbox bars, title cards that track in, white flash cuts.
// ════════════════════════════════════════════════════════════════════════════
const cinema: FormatSpec = {
  id: 'cinema',
  name: { or: 'ଫିଲ୍ମୀ ଟ୍ରେଲର', hi: 'फ़िल्मी ट्रेलर', en: 'Film trailer' },
  tag: { or: 'ସିନେମା ଶୈଳୀ', hi: 'सिनेमा शैली', en: 'Cinema style' },
  about: { or: 'କଳା ପରଦା, ଟାଇଟଲ୍ କାର୍ଡ, ଫ୍ଲାସ୍ କଟ୍', hi: 'काला पर्दा, टाइटल कार्ड, फ़्लैश कट', en: 'Black screen, title cards, flash cuts' },
  palettes: [
    P(['#0b0b0f', '#17131b'], '#f5f1e8', '#cfc6b4', '#d8b45a', '#8a6a2a', ['#fff8e0', '#f3d27a', '#b8892e', '#f6dd94'], '#1d1a20', 'rgba(0,0,0,0.7)'),
    P(['#061a22', '#0d2c36'], '#f2f7f8', '#bcd3d8', '#f0a15a', '#2f7f8f', ['#fff1e0', '#ffc98a', '#e8843a', '#ffd9a8'], '#0b2630', 'rgba(0,0,0,0.7)'),
    P(['#1a0508', '#2d0b12'], '#fbeee6', '#e3c2b4', '#e7c27d', '#9a2a3a', ['#fff3df', '#f0cf8e', '#b9853a', '#f6dca6'], '#2a0a10', 'rgba(0,0,0,0.7)'),
  ],
  text: { box: (f) => centerBox(f, 0.2, 0.8, 9), entrance: 'track', stagger: 0.28, speed: 0.9, rows: 'timeline' },
  transition: 'flash',
  cross: 0.5,
  photoShape: 'rect',
  backdrop(c, f) {
    fillBg(c, f);
    const g = c.createRadialGradient(f.W / 2, f.H / 2, f.W * 0.2, f.W / 2, f.H / 2, f.H * 0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.75)');
    c.fillStyle = g;
    c.fillRect(0, 0, f.W, f.H);
    grain(c, f.W, f.H, 1400, 'rgba(255,255,255,0.05)', Math.max(1, f.u * 0.25));
  },
  behind(f) {
    const { ctx, W, H, t, pal } = f;
    // a warm light leak that drifts across
    const x = ((t * 0.09) % 1.6 - 0.3) * W;
    const g = ctx.createRadialGradient(x, H * 0.3, 0, x, H * 0.3, W * 0.8);
    g.addColorStop(0, `rgba(${hexRgb(pal.accent)},0.16)`);
    g.addColorStop(1, `rgba(${hexRgb(pal.accent)},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 18; i++) {
      const y = ((hash(i) * H + t * (12 + hash(i + 9) * 18) * f.u) % H);
      ctx.fillRect(hash(i * 5) * W + Math.sin(t + i) * f.u, H - y, f.u * 0.3, f.u * 0.3);
    }
  },
  custom(f) {
    if (f.beat.id === 'open') {
      const lines: Line[] = [
        { text: say(FORMAT_WORDS.presents, f.words.lang), size: 4.4, family: SANS, weight: '600', role: 'soft' },
        { text: '', size: 0, rule: true, gap: 3 },
        { text: f.words.title, size: 13, role: 'foil', gap: 3, lines: 2 },
      ];
      if (f.words.date) lines.push({ text: f.words.date.long, size: 4.4, family: SANS, weight: '600', role: 'accent', gap: 3 });
      drawBeatWords(f, cinema.text, lines);
      return true;
    }
    if (f.beat.id === 'photo') {
      const h = f.H * 0.42;
      photoOrMonogram(f, 'rect', { x: 0, y: f.H * 0.18, w: f.W, h }, 1.02 + 0.12 * f.p);
      drawBeatWords(f, cinema.text, undefined, { x: f.u * 9, y: f.H * 0.62, w: f.W - f.u * 18, h: f.H * 0.18 });
      return true;
    }
    return false;
  },
  over(f) {
    const { ctx, W, H, t } = f;
    const k = ease(t / 1.2);
    const bar = H * 0.105 * k;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, bar);
    ctx.fillRect(0, H - bar, W, bar);
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 2. Save-the-date wall calendar: every scene is a page that flips up; the date is circled by hand.
// ════════════════════════════════════════════════════════════════════════════
const WEEK_SHORT = { hi: ['र', 'सो', 'मं', 'बु', 'गु', 'शु', 'श'], or: ['ର', 'ସୋ', 'ମ', 'ବୁ', 'ଗୁ', 'ଶୁ', 'ଶ'], en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'] } as const;
const calPage = (f: Frame): Rect => ({ x: f.u * 9, y: f.H * 0.16, w: f.W - f.u * 18, h: f.H * 0.72 });

function calendarGrid(f: Frame, box: Rect) {
  const { ctx, u, pal, inv } = f;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(inv.date);
  if (!m || !f.words.date) return;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const first = new Date(y, mo, 1).getDay();
  const days = new Date(y, mo + 1, 0).getDate();
  const lang = f.words.lang;
  const cw = box.w / 7;
  const head = fitRows(ctx, `${f.words.date.month} ${f.words.date.year}`, box.w, u * 9, u * 5, '700', SERIF, 1);
  ctx.textAlign = 'center';
  ctx.font = `700 ${Math.round(head.size)}px ${SERIF}`;
  ctx.fillStyle = pal.ink;
  ctx.fillText(head.rows[0], box.x + box.w / 2, box.y + head.size);
  const gy = box.y + head.size + u * 5;
  ctx.font = `700 ${Math.round(u * 3.6)}px ${SANS}`;
  ctx.fillStyle = pal.accent;
  WEEK_SHORT[lang].forEach((w, k) => ctx.fillText(w, box.x + cw * (k + 0.5), gy));
  const rows = Math.ceil((first + days) / 7);
  const ch = Math.min(cw * 0.9, (box.h - (gy - box.y) - u * 4) / rows);
  ctx.font = `600 ${Math.round(Math.min(u * 4.6, ch * 0.45))}px ${SANS}`;
  let mark: [number, number] = [0, 0];
  for (let n = 1; n <= days; n++) {
    const cell = first + n - 1;
    const x = box.x + cw * ((cell % 7) + 0.5);
    const yy = gy + u * 3 + ch * (Math.floor(cell / 7) + 0.6);
    const k = clamp01((f.at - 0.2 - n * 0.012) / 0.3);
    ctx.globalAlpha = k;
    ctx.fillStyle = n === d ? pal.accent : pal.soft;
    ctx.fillText(digitsOf(n, lang), x, yy);
    if (n === d) mark = [x, yy - ch * 0.15];
  }
  ctx.globalAlpha = 1;
  // a hand-drawn ring round the wedding day
  const k = ease((f.at - 0.9) / 0.9);
  if (k > 0) {
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = u * 0.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let s = 0; s <= 60 * k; s++) {
      const a = -1.2 + (s / 60) * TAU * 1.08;
      const r = ch * 0.55 * (1 + 0.06 * Math.sin(s * 0.4));
      const px = mark[0] + Math.cos(a) * r * 1.1;
      const py = mark[1] + Math.sin(a) * r;
      if (s) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
    if (k >= 1) heart(ctx, mark[0] + ch * 0.62, mark[1] - ch * 0.5, u * 2.2 * back2(f.at - 1.8), pal.accent);
  }
  return gy + u * 3 + ch * rows;
}
const back2 = (x: number) => (x <= 0 ? 0 : x >= 0.5 ? 1 : 1 + 0.25 * Math.sin((x / 0.5) * Math.PI));
function heart(ctx: Ctx, x: number, y: number, s: number, color: string) {
  if (s <= 0) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
  ctx.fill();
}

const calendar: FormatSpec = {
  id: 'calendar',
  name: { or: 'ତାରିଖ କ୍ୟାଲେଣ୍ଡର', hi: 'तारीख़ कैलेंडर', en: 'Save-the-date calendar' },
  tag: { or: 'ସେଭ୍ ଦ ଡେଟ୍', hi: 'सेव द डेट', en: 'Save the date' },
  about: { or: 'ପ୍ରତି ଦୃଶ୍ୟ ଏକ ପୃଷ୍ଠା, ତାରିଖରେ ଗୋଲ', hi: 'हर दृश्य एक पन्ना, तारीख़ पर गोला', en: 'A page per scene, the date circled' },
  palettes: [
    P(['#efe4d4', '#e2d2bb'], '#3a2a24', '#7a6458', '#c0392b', '#2f6f5e', ['#c0392b', '#9b2a1f'], '#fffdf8'),
    P(['#f6dfe2', '#ecc9cf'], '#4a2430', '#86606a', '#c2185b', '#6d4c8a', ['#c2185b', '#8e1046'], '#fffafb'),
    P(['#e3eadf', '#d0dcca'], '#2e3a2c', '#5e6e5a', '#3f7d4f', '#b07a2a', ['#3f7d4f', '#295c37'], '#fbfdf8'),
  ],
  text: {
    box: (f) => {
      const p = calPage(f);
      return { x: p.x + f.u * 6, y: p.y + f.u * 16, w: p.w - f.u * 12, h: p.h - f.u * 22 };
    },
    entrance: 'fade',
    stagger: 0.14,
    rows: 'ledger',
  },
  transition: 'custom',
  cross: 0.75,
  backdrop(c, f) {
    fillBg(c, f);
    grain(c, f.W, f.H, 2200, 'rgba(0,0,0,0.035)', f.u * 0.4, 3);
    const p = calPage(f);
    const { u } = f;
    // nail and string
    c.strokeStyle = 'rgba(60,40,30,0.55)';
    c.lineWidth = u * 0.4;
    c.beginPath();
    c.moveTo(p.x + p.w * 0.25, p.y - u * 1);
    c.lineTo(f.W / 2, p.y - u * 9);
    c.lineTo(p.x + p.w * 0.75, p.y - u * 1);
    c.stroke();
    c.fillStyle = '#6b5a4a';
    c.beginPath();
    c.arc(f.W / 2, p.y - u * 9, u * 1.3, 0, TAU);
    c.fill();
    // pages below (their edges) and a soft shadow
    c.fillStyle = 'rgba(0,0,0,0.12)';
    c.fillRect(p.x + u * 1.4, p.y + u * 1.6, p.w, p.h);
    for (let k = 3; k >= 1; k--) {
      c.fillStyle = mix(f.pal.paper, '#000000', 0.04 * k);
      c.fillRect(p.x + k * u * 0.3, p.y + k * u * 0.5, p.w, p.h);
    }
  },
  decor(f) {
    const { ctx, u, pal, words } = f;
    const p = calPage(f);
    ctx.fillStyle = pal.paper;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(p.x, p.y, p.w, u * 11);
    const label = words.date ? `${words.date.month} ${words.date.year}` : words.title;
    const l = fitRows(ctx, label, p.w - u * 10, u * 6, u * 3.4, '700', SERIF, 1);
    ctx.font = `700 ${Math.round(l.size)}px ${SERIF}`;
    ctx.fillStyle = pal.paper;
    ctx.textAlign = 'center';
    ctx.fillText(l.rows[0], p.x + p.w / 2, p.y + u * 7.6);
    // the spiral rings
    for (let k = 0; k < 9; k++) {
      const x = p.x + p.w * ((k + 0.5) / 9);
      ctx.strokeStyle = '#5b5b62';
      ctx.lineWidth = u * 0.7;
      ctx.beginPath();
      ctx.ellipse(x, p.y, u * 1, u * 2.3, 0, 0, TAU);
      ctx.stroke();
    }
    // a small page number at the foot
    ctx.font = `600 ${Math.round(u * 3)}px ${SANS}`;
    ctx.fillStyle = pal.soft;
    ctx.fillText(`${digitsOf(f.i + 1, words.lang)} / ${digitsOf(f.beats.length, words.lang)}`, p.x + p.w / 2, p.y + p.h - u * 3);
  },
  custom(f) {
    if (f.beat.id !== 'date' || !f.words.date) return false;
    const box = calendar.text.box(f);
    const end = calendarGrid(f, { x: box.x, y: box.y, w: box.w, h: box.h * 0.62 }) || box.y + box.h * 0.62;
    const lines: Line[] = [{ text: f.words.date.long, size: 5.4, family: SERIF, weight: '700', role: 'ink' }];
    if (f.words.lagna) lines.push({ text: `${f.words.lagnaLabel} · ${f.words.lagna}`, size: 4.6, family: SANS, weight: '600', role: 'accent', gap: 1.6 });
    drawBeatWords({ ...f, at: f.at - 1.2 }, calendar.text, lines, { x: box.x, y: end + f.u * 2, w: box.w, h: box.y + box.h - end - f.u * 2 });
    return true;
  },
  swap(f, q, prev, cur) {
    const { ctx } = f;
    const p = calPage(f);
    cur();
    // the old page lifts up over the rings
    const k = ease(q);
    if (k >= 1) return;
    ctx.save();
    ctx.translate(0, p.y);
    ctx.scale(1, Math.max(0.001, 1 - k));
    ctx.translate(0, -p.y);
    prev();
    ctx.fillStyle = `rgba(0,0,0,${0.35 * k})`;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.restore();
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 3. Royal farman: a parchment scroll unrolls on velvet; lines are written in, a wax seal stamps.
// ════════════════════════════════════════════════════════════════════════════
const scrollOpen = (f: Frame) => ease((f.t - 0.15) / 1.4);
const scrollRect = (f: Frame): Rect => {
  const full = f.H * 0.74;
  const h = full * Math.max(0.04, scrollOpen(f));
  return { x: f.u * 11, y: f.H * 0.5 - h / 2, w: f.W - f.u * 22, h };
};
function rod(ctx: Ctx, f: Frame, y: number) {
  const { u, pal, W } = f;
  ctx.fillStyle = vGrad(ctx, y - u * 2.4, y + u * 2.4, ['#5a3416', '#9a6232', '#4a2a10']);
  roundRect(ctx, u * 7, y - u * 2.4, W - u * 14, u * 4.8, u * 2.4);
  ctx.fill();
  for (const x of [u * 6, W - u * 6]) {
    ctx.fillStyle = vGrad(ctx, y - u * 3.4, y + u * 3.4, GOLD);
    ctx.beginPath();
    ctx.arc(x, y, u * 3.4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = mix(pal.accent2, '#000000', 0.2);
    ctx.beginPath();
    ctx.arc(x, y, u * 1.2, 0, TAU);
    ctx.fill();
  }
}
const farman: FormatSpec = {
  id: 'farman',
  name: { or: 'ରାଜକୀୟ ଫରମାନ', hi: 'शाही फ़रमान', en: 'Royal scroll' },
  tag: { or: 'ରାଜକୀୟ', hi: 'राजसी', en: 'Royal' },
  about: { or: 'ମଖମଲ ଉପରେ ପୋଥି ଖୋଲେ, ମୋହର ଲାଗେ', hi: 'मखमल पर पोथी खुलती है, मोहर लगती है', en: 'A scroll unrolls, a wax seal stamps' },
  palettes: [
    P(['#5a0c18', '#22030a'], '#4a1a08', '#6b3a1a', '#8a1426', '#c79a3a', ['#7a0f1f', '#a8323e', '#5a0a14'], '#f3e2b8'),
    P(['#13235a', '#050b24'], '#1c2350', '#3c4270', '#1f3a8a', '#d4a23c', ['#1b2f6b', '#3a52a0', '#14224f'], '#f2e6c4'),
    P(['#0f4a3a', '#03201a'], '#1f3a2a', '#3f5a44', '#0c5a44', '#d4a23c', ['#0c4638', '#2a7a5e', '#08342a'], '#efe3bd'),
  ],
  text: { box: (f) => { const r = scrollRect(f); return { x: r.x + f.u * 8, y: f.H * 0.5 - f.H * 0.33, w: r.w - f.u * 16, h: f.H * 0.66 }; }, entrance: 'write', stagger: 0.3, speed: 0.75, rows: 'ledger' },
  transition: 'slideUp',
  cross: 0.6,
  clip: (f) => scrollRect(f),
  backdrop(c, f) {
    fillBg(c, f);
    const { u, W, H } = f;
    c.strokeStyle = `rgba(${hexRgb(f.pal.accent2)},0.14)`;
    c.lineWidth = Math.max(1, u * 0.3);
    for (let y = -1; y < 14; y++)
      for (let x = -1; x < 8; x++) {
        const cx = (x + (y % 2) * 0.5) * u * 15;
        const cy = y * u * 15;
        c.beginPath();
        c.moveTo(cx, cy - u * 5);
        c.quadraticCurveTo(cx + u * 4, cy, cx, cy + u * 5);
        c.quadraticCurveTo(cx - u * 4, cy, cx, cy - u * 5);
        c.stroke();
      }
    void W;
    void H;
  },
  behind(f) {
    const { ctx, u, pal } = f;
    const r = scrollRect(f);
    const img = cached(ctx, `farman-paper|${f.key}`, r.w, f.H * 0.74, (c) => {
      const w = r.w;
      const h = f.H * 0.74;
      c.fillStyle = vGrad(c, 0, h, [mix(pal.paper, '#c9a46a', 0.2), pal.paper, pal.paper, mix(pal.paper, '#c9a46a', 0.25)]);
      c.fillRect(0, 0, w, h);
      grain(c, w, h, 900, 'rgba(120,80,30,0.08)', u * 0.6, 7);
      c.strokeStyle = pal.accent;
      c.lineWidth = u * 0.5;
      c.strokeRect(u * 3, u * 4, w - u * 6, h - u * 8);
      c.lineWidth = u * 0.2;
      c.strokeRect(u * 4.2, u * 5.2, w - u * 8.4, h - u * 10.4);
    });
    if (img) ctx.drawImage(img, 0, (f.H * 0.74 - r.h) / 2, r.w, r.h, r.x, r.y, r.w, r.h);
    else {
      ctx.fillStyle = pal.paper;
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
  },
  decor(f) {
    if (f.beat.id !== 'guest' && f.beat.id !== 'close') return;
    const { ctx, u, pal, H, W } = f;
    const k = clamp01((f.at - 1.3) / 0.35);
    if (k <= 0) return;
    const s = 1 + (1 - k) * 0.8;
    const cx = W / 2;
    const cy = H * 0.79;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, k * 2);
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.fillStyle = mix(pal.accent, '#000000', 0.1);
    ctx.beginPath();
    for (let a = 0; a <= 24; a++) {
      const r = u * 9 * (1 + 0.06 * Math.sin(a * 2.3));
      const x = Math.cos((a / 24) * TAU) * r;
      const y = Math.sin((a / 24) * TAU) * r;
      if (a) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.fill();
    ctx.strokeStyle = mix(pal.accent, '#ffffff', 0.25);
    ctx.lineWidth = u * 0.5;
    ctx.beginPath();
    ctx.arc(0, 0, u * 6.4, 0, TAU);
    ctx.stroke();
    const mono = `${initial(f.words.groom)}${initial(f.words.bride)}`;
    const m = fitRows(ctx, mono, u * 10, u * 7, u * 3, '700', SERIF, 1);
    ctx.font = `700 ${Math.round(m.size)}px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = mix(pal.accent, '#ffffff', 0.45);
    ctx.fillText(m.rows[0], 0, m.size * 0.35);
    ctx.restore();
  },
  over(f) {
    const r = scrollRect(f);
    rod(f.ctx, f, r.y);
    rod(f.ctx, f, r.y + r.h);
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 4. South Indian kolam: banana leaves, a toran, brass lamps; a kolam is drawn round every scene.
// ════════════════════════════════════════════════════════════════════════════
function bananaLeaf(c: Ctx, x: number, y: number, len: number, wide: number, turn: number, green: [string, string]) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = vGrad(c, -len, 0, [green[0], green[1]]);
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(wide, -len * 0.25, wide * 0.9, -len * 0.8, 0, -len);
  c.bezierCurveTo(-wide * 0.9, -len * 0.8, -wide, -len * 0.25, 0, 0);
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.35)';
  c.lineWidth = Math.max(1, wide * 0.05);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, -len);
  c.stroke();
  c.lineWidth = Math.max(1, wide * 0.02);
  for (let k = 1; k < 14; k++) {
    const yy = -len * (k / 14);
    const w = wide * Math.sin((k / 14) * Math.PI) * 0.9;
    c.beginPath();
    c.moveTo(0, yy);
    c.lineTo(w, yy - len * 0.04);
    c.moveTo(0, yy);
    c.lineTo(-w, yy - len * 0.04);
    c.stroke();
  }
  c.restore();
}
function brassLamp(c: Ctx, x: number, base: number, s: number) {
  c.fillStyle = vGrad(c, base - s, base, ['#ffe08a', '#d4a23c', '#8a5a14']);
  c.beginPath();
  c.moveTo(x - s * 0.35, base);
  c.lineTo(x + s * 0.35, base);
  c.lineTo(x + s * 0.12, base - s * 0.15);
  c.lineTo(x + s * 0.06, base - s * 0.75);
  c.lineTo(x + s * 0.42, base - s * 0.82);
  c.quadraticCurveTo(x, base - s * 0.98, x - s * 0.42, base - s * 0.82);
  c.lineTo(x - s * 0.06, base - s * 0.75);
  c.lineTo(x - s * 0.12, base - s * 0.15);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(x - s * 0.08, base - s * 0.98);
  c.lineTo(x, base - s * 1.25);
  c.lineTo(x + s * 0.08, base - s * 0.98);
  c.fill();
}
export function flame(ctx: Ctx, x: number, y: number, s: number, t: number, seed = 0) {
  const w = 1 + Math.sin(t * 9 + seed) * 0.08;
  const g = ctx.createRadialGradient(x, y - s * 0.4, 0, x, y - s * 0.4, s * 2.4);
  g.addColorStop(0, 'rgba(255,200,90,0.45)');
  g.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - s * 2.4, y - s * 2.8, s * 4.8, s * 4.8);
  ctx.fillStyle = '#ff9a1f';
  ctx.beginPath();
  ctx.moveTo(x, y - s * 1.3 * w);
  ctx.quadraticCurveTo(x + s * 0.55, y - s * 0.3, x, y);
  ctx.quadraticCurveTo(x - s * 0.55, y - s * 0.3, x, y - s * 1.3 * w);
  ctx.fill();
  ctx.fillStyle = '#ffe9a0';
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.8 * w);
  ctx.quadraticCurveTo(x + s * 0.26, y - s * 0.2, x, y - s * 0.05);
  ctx.quadraticCurveTo(x - s * 0.26, y - s * 0.2, x, y - s * 0.8 * w);
  ctx.fill();
}
/** A kolam loop round the scene, drawn as the scene begins. */
function kolamRing(f: Frame, cx: number, cy: number, rx: number, ry: number, color: string) {
  const { ctx, u } = f;
  const k = ease((f.at - 0.05) / 1.1);
  const n = 16;
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, u * 0.7, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = u * 0.55;
  ctx.lineCap = 'round';
  for (const phase of [0, Math.PI]) {
    ctx.beginPath();
    const steps = Math.floor(320 * k);
    for (let s = 0; s <= steps; s++) {
      const a = (s / 320) * TAU;
      const wob = Math.sin(a * n + phase);
      const x = cx + Math.cos(a) * rx * (1 + 0.075 * wob);
      const y = cy + Math.sin(a) * ry * (1 + 0.075 * wob);
      if (s) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
}
const kolam: FormatSpec = {
  id: 'kolam',
  name: { or: 'କୋଲମ୍ ଓ କଦଳୀ ପତ୍ର', hi: 'कोलम और केले के पत्ते', en: 'Kolam & banana leaf' },
  tag: { or: 'ଦକ୍ଷିଣ ଭାରତ', hi: 'दक्षिण भारत', en: 'South India' },
  about: { or: 'ପ୍ରତି ଦୃଶ୍ୟରେ କୋଲମ୍ ଆଙ୍କା ହୁଏ, ଦୀପ ଜଳେ', hi: 'हर दृश्य पर कोलम बनता है, दीप जलते हैं', en: 'A kolam is drawn round each scene, lamps glow' },
  palettes: [
    P(['#6e0f1d', '#3a0710'], '#fff3d6', '#f5d9a0', '#f2c14e', '#2e7d32', GOLD, '#4a0a14', 'rgba(0,0,0,0.5)'),
    P(['#0f4a2a', '#052414'], '#fff6dc', '#e8dcaa', '#f2c14e', '#c0392b', GOLD, '#0a3a20', 'rgba(0,0,0,0.5)'),
    P(['#fff6e0', '#f6e3b8'], '#6e0f1d', '#7a4a20', '#b5121b', '#2e7d32', ['#b5121b', '#8a0e14'], '#fffaf0'),
  ],
  text: { box: (f) => ({ x: f.u * 20, y: f.H * 0.27, w: f.W - f.u * 40, h: f.H * 0.46 }), entrance: 'rise', stagger: 0.2, rows: 'cards' },
  transition: 'iris',
  cross: 0.7,
  backdrop(c, f) {
    fillBg(c, f);
    const { u, W, H } = f;
    const green: [string, string] = ['#7cc576', '#1f6b2a'];
    for (const side of [-1, 1]) {
      const x = side < 0 ? -u * 2 : W + u * 2;
      for (let k = 0; k < 3; k++) bananaLeaf(c, x, H * (0.98 - k * 0.04), H * (0.55 - k * 0.08), u * (11 - k), side * (0.18 + k * 0.16), green);
    }
    drawToran(c, 0, W, u * 3, u * 1.9, 11, 4);
    brassLamp(c, u * 14, H * 0.95, u * 16);
    brassLamp(c, W - u * 14, H * 0.95, u * 16);
  },
  behind(f) {
    const { u, W, H, t, ctx } = f;
    flame(ctx, u * 14, H * 0.95 - u * 20, u * 3.2, t, 1);
    flame(ctx, W - u * 14, H * 0.95 - u * 20, u * 3.2, t, 2);
  },
  decor(f) {
    if (f.beat.id === 'programme') return;
    kolamRing(f, f.W / 2, f.H * 0.5, f.W * 0.43, f.H * 0.3, f.pal.accent);
  },
  custom(f) {
    if (f.beat.id !== 'programme') return false;
    drawRows(f, kolam.text, { x: f.u * 12, y: f.H * 0.13, w: f.W - f.u * 24, h: f.H * 0.68 });
    return true;
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 5. Bengali alpana: a white alpana draws itself petal by petal on red, conch shells, zoom changes.
// ════════════════════════════════════════════════════════════════════════════
function shankha(c: Ctx, x: number, y: number, s: number, turn: number, color: string) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-s, 0);
  c.bezierCurveTo(-s * 0.6, -s * 0.65, s * 0.5, -s * 0.6, s, -s * 0.1);
  c.bezierCurveTo(s * 0.7, s * 0.35, -s * 0.3, s * 0.45, -s, 0);
  c.fill();
  c.strokeStyle = 'rgba(160,40,40,0.55)';
  c.lineWidth = Math.max(1, s * 0.05);
  for (let k = 1; k < 4; k++) {
    c.beginPath();
    c.moveTo(-s + k * s * 0.4, -s * 0.38);
    c.quadraticCurveTo(-s + k * s * 0.48, 0, -s + k * s * 0.4, s * 0.3);
    c.stroke();
  }
  c.restore();
}
function alpanaBloom(f: Frame, cx: number, cy: number, r: number, color: string) {
  const { ctx, u } = f;
  const grow = (f.at - 0.05) / 1.2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(f.t * 0.05);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = u * 0.5;
  // a quiet disc in the middle keeps the words clear of the pattern
  ctx.fillStyle = f.pal.bg[0];
  ctx.globalAlpha *= 0.92;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.75, 0, TAU);
  ctx.fill();
  ctx.globalAlpha /= 0.92;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.75, 0, TAU);
  ctx.stroke();
  const rings: [number, number, number][] = [
    [22, 0.78, 0.88],
    [30, 0.9, 1],
  ];
  rings.forEach(([n, a, b], ri) => {
    const shown = Math.floor(n * clamp01(grow * 1.3 - ri * 0.25));
    for (let i = 0; i < shown; i++) {
      ctx.save();
      ctx.rotate((i / n) * TAU);
      const w = (TAU / n) * r * a * 0.55;
      ctx.beginPath();
      ctx.moveTo(0, -r * a);
      ctx.bezierCurveTo(w, -r * (a + (b - a) * 0.35), w * 0.6, -r * b, 0, -r * b);
      ctx.bezierCurveTo(-w * 0.6, -r * b, -w, -r * (a + (b - a) * 0.35), 0, -r * a);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * (b + 0.03), u * 0.6, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  });
  ctx.restore();
}
const alpana: FormatSpec = {
  id: 'alpana',
  name: { or: 'ଆଲପନା ଓ ଶଙ୍ଖ', hi: 'अल्पना और शंख', en: 'Alpana & conch' },
  tag: { or: 'ବଙ୍ଗଳା', hi: 'बंगाली', en: 'Bengali' },
  about: { or: 'ଧଳା ଆଲପନା ଆପେ ଆଙ୍କା ହୁଏ, ଜୁମ୍ ବଦଳ', hi: 'सफ़ेद अल्पना अपने-आप बनती है, ज़ूम से बदलाव', en: 'White alpana draws itself, zoom changes' },
  palettes: [
    P(['#b3121f', '#740a14'], '#fff8f0', '#ffe3d3', '#ffffff', '#f4c542', ['#ffffff', '#fff1d6', '#f7d58a'], '#fff8f0', 'rgba(60,0,0,0.5)'),
    P(['#fffaf3', '#f6e7d8'], '#a3121f', '#6a2a20', '#c8323c', '#d99a00', ['#b3121f', '#7a0a14'], '#ffffff'),
    P(['#0f5132', '#062a1a'], '#fffaf0', '#e5efe0', '#ffffff', '#f4c542', ['#ffffff', '#fff5d8', '#f7d58a'], '#fffaf0', 'rgba(0,0,0,0.45)'),
  ],
  text: { box: (f) => ({ x: f.W * 0.5 - f.W * 0.31, y: f.H * 0.5 - f.W * 0.3, w: f.W * 0.62, h: f.W * 0.6 }), entrance: 'fade', stagger: 0.2, speed: 0.8, rows: 'chips' },
  transition: 'zoom',
  cross: 0.6,
  backdrop(c, f) {
    fillBg(c, f);
    const { u, W, H, pal } = f;
    c.strokeStyle = pal.accent;
    c.fillStyle = pal.accent;
    c.globalAlpha = 0.8;
    c.lineWidth = u * 0.4;
    for (const y of [u * 5, H - u * 5]) {
      for (let x = u * 4; x < W; x += u * 6) {
        c.beginPath();
        c.arc(x, y, u * 1.8, 0, Math.PI, y > H / 2);
        c.stroke();
        c.beginPath();
        c.arc(x, y, u * 0.5, 0, TAU);
        c.fill();
      }
    }
    for (const x of [u * 4, W - u * 4]) {
      for (let y = u * 10; y < H - u * 8; y += u * 5) {
        c.beginPath();
        c.ellipse(x, y, u * 0.9, u * 1.8, 0, 0, TAU);
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    shankha(c, W * 0.28, H * 0.9, u * 8, -0.3, mix(pal.paper, '#ffe0c8', 0.2));
    shankha(c, W * 0.72, H * 0.9, u * 8, Math.PI + 0.3, mix(pal.paper, '#ffe0c8', 0.2));
  },
  decor(f) {
    if (f.beat.id === 'programme') return;
    alpanaBloom(f, f.W / 2, f.H * 0.5, f.W * 0.47, f.pal.accent);
  },
  custom(f) {
    if (f.beat.id !== 'programme') return false;
    drawRows(f, alpana.text, { x: f.u * 11, y: f.H * 0.12, w: f.W - f.u * 22, h: f.H * 0.7 });
    return true;
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 6. Punjabi phulkari: embroidered bagh bands, stitched frame, words pop in, scenes slide sideways.
// ════════════════════════════════════════════════════════════════════════════
function phulkariDiamond(c: Ctx, x: number, y: number, s: number, colors: string[]) {
  colors.forEach((col, k) => {
    const r = s * (1 - k * 0.3);
    if (r <= 0) return;
    c.strokeStyle = col;
    c.lineWidth = Math.max(1, s * 0.05);
    // satin stitches: short parallel lines filling the diamond
    for (let i = -r; i <= r; i += s * 0.11) {
      const h = r - Math.abs(i);
      c.beginPath();
      c.moveTo(x + i, y - h);
      c.lineTo(x + i, y + h);
      c.stroke();
    }
  });
}
const phulkari: FormatSpec = {
  id: 'phulkari',
  name: { or: 'ଫୁଲକାରୀ', hi: 'फुलकारी', en: 'Phulkari' },
  tag: { or: 'ପଞ୍ଜାବୀ', hi: 'पंजाबी', en: 'Punjabi' },
  about: { or: 'କଢ଼େଇ ପଟି, ଶବ୍ଦ ପପ୍ ହୁଏ, ପାଖକୁ ସ୍ଲାଇଡ୍', hi: 'कढ़ाई की पट्टियाँ, शब्द पॉप होते हैं, साइड स्लाइड', en: 'Embroidered bands, words pop, side slides' },
  palettes: [
    P(['#c2185b', '#7f0b3c'], '#fff7e6', '#ffe0b2', '#ffb300', '#00a86b', ['#fff3c4', '#ffcc33', '#ff9a1f'], '#5c0a2c', 'rgba(60,0,20,0.45)'),
    P(['#e65100', '#9a3200'], '#fffaf0', '#ffe8cc', '#ffe082', '#c2185b', ['#fffbe6', '#ffe082', '#ffca28'], '#7a2800', 'rgba(60,20,0,0.45)'),
    P(['#1b5e20', '#0b3a10'], '#fffbe8', '#e8f2d8', '#ffca28', '#e91e63', ['#fffbe6', '#ffe082', '#ffb300'], '#0f3a14', 'rgba(0,0,0,0.45)'),
  ],
  text: { box: (f) => centerBox(f, 0.25, 0.75, 14), entrance: 'pop', stagger: 0.16, speed: 0.5, rows: 'chips' },
  transition: 'slideLeft',
  cross: 0.55,
  backdrop(c, f) {
    fillBg(c, f);
    const { u, W, H, pal } = f;
    grain(c, W, H, 1600, 'rgba(255,255,255,0.05)', u * 0.4, 5);
    const colors = [pal.accent, pal.accent2, '#ffffff'];
    for (const y of [u * 9, H - u * 9]) {
      c.fillStyle = 'rgba(0,0,0,0.18)';
      c.fillRect(0, y - u * 8, W, u * 16);
      for (let x = u * 6; x < W + u * 8; x += u * 14) phulkariDiamond(c, x, y, u * 6, colors);
    }
  },
  behind(f) {
    const { ctx, u, W, H, t, pal } = f;
    // dhol beat: small diamonds along the sides light up one after another
    for (let k = 0; k < 10; k++) {
      const on = Math.floor(t * 4) % 10 === k;
      const y = H * 0.2 + (H * 0.6 * k) / 9;
      for (const x of [u * 4.5, W - u * 4.5]) {
        ctx.fillStyle = on ? pal.accent : `rgba(${hexRgb(pal.accent)},0.35)`;
        const s = on ? u * 1.8 : u * 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y - s);
        ctx.lineTo(x + s, y);
        ctx.lineTo(x, y + s);
        ctx.lineTo(x - s, y);
        ctx.closePath();
        ctx.fill();
      }
    }
  },
  decor(f) {
    const { ctx, u, W, H, pal } = f;
    const k = ease((f.at - 0.05) / 1);
    const x0 = u * 9;
    const y0 = H * 0.18;
    const w = W - u * 18;
    const h = H * 0.64;
    const per = 2 * (w + h);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = u * 0.6;
    ctx.setLineDash([u * 2.2, u * 1.4]);
    ctx.beginPath();
    let left = per * k;
    const seg = (ax: number, ay: number, bx: number, by: number, len: number) => {
      if (left <= 0) return;
      const r = Math.min(1, left / len);
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + (bx - ax) * r, ay + (by - ay) * r);
      left -= len;
    };
    seg(x0, y0, x0 + w, y0, w);
    seg(x0 + w, y0, x0 + w, y0 + h, h);
    seg(x0 + w, y0 + h, x0, y0 + h, w);
    seg(x0, y0 + h, x0, y0, h);
    ctx.stroke();
    ctx.setLineDash([]);
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 7. Haveli window: a sandstone wall, one big carved window; its shutters close and open between scenes.
// ════════════════════════════════════════════════════════════════════════════
const winRect = (f: Frame): Rect => ({ x: f.u * 12, y: f.H * 0.2, w: f.W - f.u * 24, h: f.H * 0.66 });
function shutter(f: Frame): HTMLCanvasElement | null {
  const r = winRect(f);
  const w = r.w / 2;
  return cached(f.ctx, `haveli-leaf|${f.key}`, w, r.h, (c) => {
    const wood = [mix(f.pal.accent, '#3a1a08', 0.55), mix(f.pal.accent, '#1a0a04', 0.7)];
    c.fillStyle = vGrad(c, 0, r.h, [wood[0], wood[1], wood[0]]);
    c.fillRect(0, 0, w, r.h);
    c.strokeStyle = 'rgba(255,220,150,0.6)';
    c.lineWidth = f.u * 0.5;
    for (let k = 0; k < 4; k++) {
      const y = r.h * (0.04 + k * 0.24);
      c.strokeRect(f.u * 2, y, w - f.u * 4, r.h * 0.2);
      for (let j = 0; j < 4; j++) {
        c.beginPath();
        c.arc(f.u * 2 + ((w - f.u * 4) * (j + 0.5)) / 4, y + r.h * 0.1, f.u * 1.6, 0, TAU);
        c.stroke();
      }
    }
  });
}
const haveli: FormatSpec = {
  id: 'haveli',
  name: { or: 'ହାଭେଲି ଝରକା', hi: 'हवेली की खिड़की', en: 'Haveli window' },
  tag: { or: 'ରାଜସ୍ଥାନୀ', hi: 'राजस्थानी', en: 'Rajasthani' },
  about: { or: 'ବଡ଼ ଝରକାର କବାଟ ବନ୍ଦ ହୋଇ ପୁଣି ଖୋଲେ', hi: 'बड़ी खिड़की के पट बंद होकर फिर खुलते हैं', en: 'Window shutters close and open each scene' },
  palettes: [
    P(['#e9b872', '#c9874a'], '#5a1a08', '#7a3a14', '#8a1426', '#1f6f8b', ['#8a1426', '#b0303a', '#6a0f1a'], '#fff3d6'),
    P(['#eba59a', '#cf7a6e'], '#5a1420', '#7a3a3a', '#9a1a3a', '#2a6a5a', ['#8c0f43', '#b0305a', '#6a0a30'], '#fff2ea'),
    P(['#7aa6d6', '#4f7fb5'], '#1b2f6b', '#3a4a7a', '#1b3f8a', '#d4a23c', ['#1b2f6b', '#3a52a0', '#14224f'], '#f4f7ff'),
  ],
  text: { box: (f) => { const r = winRect(f); return { x: r.x + f.u * 7, y: r.y + r.w * 0.5, w: r.w - f.u * 14, h: r.h - r.w * 0.5 - f.u * 5 }; }, entrance: 'rise', stagger: 0.2, rows: 'list' },
  transition: 'custom',
  cross: 1.1,
  photoShape: 'arch',
  backdrop(c, f) {
    fillBg(c, f);
    const { u, W, H, pal } = f;
    c.strokeStyle = 'rgba(90,40,10,0.18)';
    c.lineWidth = Math.max(1, u * 0.25);
    for (let y = 0, row = 0; y < H; y += u * 6, row++) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(W, y);
      c.stroke();
      for (let x = (row % 2) * u * 7; x < W; x += u * 14) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x, y + u * 6);
        c.stroke();
      }
    }
    // two small lit windows above
    for (const x of [W * 0.27, W * 0.73]) {
      c.fillStyle = 'rgba(70,30,10,0.55)';
      archPath(c, x - u * 7, x + u * 7, H * 0.035, H * 0.15);
      c.fill();
      c.fillStyle = 'rgba(255,200,110,0.55)';
      archPath(c, x - u * 5.5, x + u * 5.5, H * 0.045, H * 0.14);
      c.fill();
    }
    const r = winRect(f);
    c.fillStyle = mix(pal.accent, '#000000', 0.25);
    archPath(c, r.x - u * 4, r.x + r.w + u * 4, r.y - u * 6, r.y + r.h + u * 3);
    c.fill();
    c.fillStyle = vGrad(c, r.y, r.y + r.h, GOLD);
    archPath(c, r.x - u * 2, r.x + r.w + u * 2, r.y - u * 4, r.y + r.h + u * 1.5);
    c.fill();
    c.fillStyle = pal.paper;
    archPath(c, r.x, r.x + r.w, r.y, r.y + r.h);
    c.fill();
    // a ledge and its brackets
    c.fillStyle = mix(pal.bg[1], '#000000', 0.25);
    c.fillRect(r.x - u * 7, r.y + r.h + u * 1.5, r.w + u * 14, u * 3.2);
    for (let k = 0; k < 5; k++) {
      const x = r.x + (r.w * k) / 4;
      c.beginPath();
      c.moveTo(x - u * 2, r.y + r.h + u * 4.7);
      c.lineTo(x + u * 2, r.y + r.h + u * 4.7);
      c.lineTo(x, r.y + r.h + u * 9);
      c.closePath();
      c.fill();
    }
  },
  clip: (f) => winRect(f),
  behind(f) {
    const { ctx, u, W, H, t } = f;
    for (const [k, x] of [W * 0.27, W * 0.73].entries()) {
      const a = 0.25 + 0.15 * Math.sin(t * 3 + k * 2);
      const g = ctx.createRadialGradient(x, H * 0.1, 0, x, H * 0.1, u * 12);
      g.addColorStop(0, `rgba(255,190,90,${a})`);
      g.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - u * 12, H * 0.1 - u * 12, u * 24, u * 24);
    }
  },
  decor(f) {
    const { ctx, u, pal } = f;
    const r = winRect(f);
    if (f.beat.id === 'programme' || f.beat.id === 'photo') return;
    const cx = r.x + r.w / 2;
    ctx.save();
    ctx.globalAlpha *= ease((f.at - 0.1) / 0.8);
    if (f.beat.id === 'ritual') {
      const row = f.words.rows[f.beat.row];
      if (row) ritualIcon(ctx, row.id, cx, r.y + r.w * 0.3, r.w * 0.17, row.tone);
    } else drawKalash(ctx, cx, r.y + r.w * 0.22, r.w * 0.36, ['#f7dc8a', '#d4a23c', '#a8761c']);
    ctx.restore();
    void pal;
    void u;
  },
  custom(f) {
    const r = winRect(f);
    if (f.beat.id === 'programme') {
      drawRows(f, haveli.text, { x: r.x + f.u * 5, y: r.y + r.w * 0.32, w: r.w - f.u * 10, h: r.h - r.w * 0.32 - f.u * 4 });
      return true;
    }
    if (f.beat.id === 'photo') {
      photoOrMonogram(f, 'arch', { x: r.x + f.u * 2, y: r.y + f.u * 2, w: r.w - f.u * 4, h: r.h * 0.68 }, 1.02 + 0.08 * f.p);
      drawBeatWords(f, haveli.text, undefined, { x: r.x + f.u * 4, y: r.y + r.h * 0.72, w: r.w - f.u * 8, h: r.h * 0.26 });
      return true;
    }
    return false;
  },
  swap(f, q, prev, cur) {
    const { ctx } = f;
    const r = winRect(f);
    const closing = q < 0.5;
    (closing ? prev : cur)();
    const shut = closing ? ease(q * 2) : 1 - ease((q - 0.5) * 2);
    const leaf = shutter(f);
    const w = (r.w / 2) * shut;
    if (w < 1) return;
    ctx.save();
    archPath(ctx, r.x, r.x + r.w, r.y, r.y + r.h);
    ctx.clip();
    for (const side of [0, 1]) {
      const x = side ? r.x + r.w - w : r.x;
      if (leaf) ctx.drawImage(leaf, x, r.y, w, r.h);
      else {
        ctx.fillStyle = '#5a2a10';
        ctx.fillRect(x, r.y, w, r.h);
      }
    }
    ctx.restore();
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 8. Odia pattachitra: painted panels on one long cloth; the camera pans from panel to panel.
// ════════════════════════════════════════════════════════════════════════════
function pattaBand(ctx: Ctx, f: Frame, y: number, h: number, shift: number) {
  const { u, W, pal } = f;
  ctx.fillStyle = pal.accent;
  ctx.fillRect(0, y, W, h);
  ctx.fillStyle = pal.paper;
  ctx.fillRect(0, y + u * 0.8, W, u * 0.6);
  ctx.fillRect(0, y + h - u * 1.4, W, u * 0.6);
  const tile = u * 10;
  const start = -(((shift % tile) + tile) % tile);
  for (let x = start - tile; x < W + tile; x += tile) {
    ctx.fillStyle = pal.paper;
    ctx.beginPath();
    ctx.moveTo(x, y + h / 2);
    ctx.quadraticCurveTo(x + tile * 0.25, y + h * 0.15, x + tile * 0.5, y + h / 2);
    ctx.quadraticCurveTo(x + tile * 0.75, y + h * 0.85, x + tile, y + h / 2);
    ctx.lineWidth = u * 0.5;
    ctx.strokeStyle = pal.paper;
    ctx.stroke();
    ctx.fillStyle = pal.accent2;
    ctx.beginPath();
    ctx.arc(x + tile * 0.25, y + h * 0.62, u * 0.9, 0, TAU);
    ctx.arc(x + tile * 0.75, y + h * 0.38, u * 0.9, 0, TAU);
    ctx.fill();
  }
}
function fish(ctx: Ctx, x: number, y: number, s: number, color: string, flip: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-s, 0);
  ctx.quadraticCurveTo(0, -s * 0.6, s * 0.7, 0);
  ctx.quadraticCurveTo(0, s * 0.6, -s, 0);
  ctx.moveTo(s * 0.6, 0);
  ctx.lineTo(s, -s * 0.4);
  ctx.lineTo(s, s * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
const pattachitra: FormatSpec = {
  id: 'pattachitra',
  name: { or: 'ପଟ୍ଟଚିତ୍ର ପଟି', hi: 'पट्टचित्र पट्टी', en: 'Pattachitra panels' },
  tag: { or: 'ଓଡ଼ିଶା', hi: 'ओड़िशा', en: 'Odisha' },
  about: { or: 'ଲମ୍ବା ପଟ ଉପରେ ଚିତ୍ର, କ୍ୟାମେରା ପାଖକୁ ଘୁଞ୍ଚେ', hi: 'लंबे पट पर चित्र, कैमरा बगल में खिसकता है', en: 'One long painted cloth, the view pans sideways' },
  palettes: [
    P(['#f2c94c', '#e5ad2e'], '#2b1408', '#5a2a10', '#b5121b', '#1d3c78', ['#b5121b', '#7d0d14'], '#fbe8b8'),
    P(['#b5121b', '#7d0d14'], '#2b1408', '#5a2a10', '#f2c94c', '#1d3c78', ['#b5121b', '#7d0d14'], '#fbe8b8'),
    P(['#1d3c78', '#10234d'], '#2b1408', '#4a3020', '#f2c94c', '#b5121b', ['#1d3c78', '#10234d'], '#f8ecd0'),
  ],
  text: { box: (f) => ({ x: f.u * 14, y: f.H * 0.33, w: f.W - f.u * 28, h: f.H * 0.46 }), entrance: 'fade', stagger: 0.16, rows: 'list' },
  transition: 'slideLeft',
  cross: 0.9,
  backdrop(c, f) {
    fillBg(c, f);
    grain(c, f.W, f.H, 1800, 'rgba(60,20,0,0.06)', f.u * 0.4, 11);
  },
  behind(f) {
    const q = into(f, 0.9);
    const shift = (f.i - 1 + q) * f.W * 0.5;
    pattaBand(f.ctx, f, f.u * 3, f.u * 9, shift);
    pattaBand(f.ctx, f, f.H - f.u * 12, f.u * 9, shift);
  },
  decor(f) {
    const { ctx, u, W, H, pal } = f;
    const x = u * 6;
    const y = u * 16;
    const w = W - u * 12;
    const h = H - u * 32;
    ctx.fillStyle = pal.paper;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#2b1408';
    ctx.lineWidth = u * 0.9;
    ctx.strokeRect(x + u * 1.5, y + u * 1.5, w - u * 3, h - u * 3);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = u * 0.5;
    ctx.strokeRect(x + u * 3, y + u * 3, w - u * 6, h - u * 6);
    // leaf border inside the panel
    ctx.fillStyle = pal.accent2;
    for (let k = 0; k < 14; k++) {
      const yy = y + u * 6 + ((h - u * 12) * k) / 13;
      for (const xx of [x + u * 5, x + w - u * 5]) {
        ctx.beginPath();
        ctx.ellipse(xx, yy, u * 0.9, u * 2, 0, 0, TAU);
        ctx.fill();
      }
    }
    // a scene picture at the top of each panel
    const cy = H * 0.22;
    ctx.save();
    ctx.globalAlpha *= ease((f.at - 0.2) / 0.8);
    if (f.beat.id === 'ritual') {
      const r = f.words.rows[f.beat.row];
      if (r) ritualIcon(ctx, r.id, W / 2, cy, u * 10, r.tone);
    } else if (f.beat.id === 'names' || f.beat.id === 'close') {
      fish(ctx, W / 2 - u * 10, cy, u * 8, pal.accent, 1);
      fish(ctx, W / 2 + u * 10, cy, u * 8, pal.accent2, -1);
    } else {
      lotus(ctx, W / 2, cy + u * 7, u * 13, mix(pal.accent, '#ffffff', 0.35), pal.accent);
    }
    ctx.restore();
  },
  custom(f) {
    if (f.beat.id !== 'programme') return false;
    drawRows(f, pattachitra.text, { x: f.u * 12, y: f.H * 0.31, w: f.W - f.u * 24, h: f.H * 0.54 });
    return true;
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 9. Paithani silk: a silk ground with a zari pallu; each scene drapes down over the last.
// ════════════════════════════════════════════════════════════════════════════
function zari(ctx: Ctx, f: Frame, y: number, h: number) {
  const { u, W, pal } = f;
  ctx.fillStyle = vGrad(ctx, y, y + h, GOLD);
  ctx.fillRect(0, y, W, h);
  ctx.fillStyle = pal.accent2;
  const tile = u * 9;
  for (let x = 0; x < W + tile; x += tile) {
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.85);
    ctx.lineTo(x + tile / 2, y + h * 0.18);
    ctx.lineTo(x + tile, y + h * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.bg[0];
    ctx.beginPath();
    ctx.arc(x + tile / 2, y + h * 0.62, u * 1, 0, TAU);
    ctx.fill();
    ctx.fillStyle = pal.accent2;
  }
}
const paithani: FormatSpec = {
  id: 'paithani',
  name: { or: 'ପୈଠଣୀ ରେଶମ', hi: 'पैठणी रेशम', en: 'Paithani silk' },
  tag: { or: 'ମହାରାଷ୍ଟ୍ର', hi: 'महाराष्ट्र', en: 'Maharashtra' },
  about: { or: 'ଜରି ପଲ୍ଲୁ, ପ୍ରତି ଦୃଶ୍ୟ ଉପରୁ ଝୁଲି ଆସେ', hi: 'ज़री पल्लू, हर दृश्य ऊपर से उतरता है', en: 'Zari pallu, each scene drapes down' },
  palettes: [
    P(['#5b1a6e', '#2a0838'], '#fff4d6', '#f1d9a8', '#e8b84a', '#2a9d6f', GOLD, '#3a0f47', 'rgba(0,0,0,0.5)'),
    P(['#0f6b5a', '#043a30'], '#fff8e0', '#e6e0b8', '#e8b84a', '#c2185b', GOLD, '#0a4a3e', 'rgba(0,0,0,0.5)'),
    P(['#a3121f', '#5a0610'], '#fff6e0', '#f3d9b0', '#e8b84a', '#1f7a4a', GOLD, '#6a0a14', 'rgba(0,0,0,0.5)'),
  ],
  text: { box: (f) => centerBox(f, 0.17, 0.74, 11), entrance: 'slide', stagger: 0.18, speed: 0.6, rows: 'timeline' },
  transition: 'custom',
  cross: 0.8,
  backdrop(c, f) {
    fillBg(c, f);
    const { u, W, H } = f;
    c.strokeStyle = 'rgba(255,255,255,0.04)';
    c.lineWidth = u * 0.3;
    for (let x = -H; x < W; x += u * 1.4) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + H, H);
      c.stroke();
    }
    zari(c, f, u * 2, u * 6);
    zari(c, f, H * 0.8, u * 14);
    c.fillStyle = vGrad(c, H * 0.8 + u * 14, H, [mix(f.pal.bg[1], '#000000', 0.1), f.pal.bg[1]]);
    c.fillRect(0, H * 0.8 + u * 14, W, H);
    // a row of lotus buttis on the pallu
    for (let k = 0; k < 5; k++) lotus(c, W * (0.1 + k * 0.2), H * 0.97, u * 7, '#f6d683', '#c78f2c');
  },
  behind(f) {
    const { ctx, W, H, t } = f;
    const x = ((t * 0.25) % 1.6 - 0.3) * W;
    const g = ctx.createLinearGradient(x - W * 0.3, 0, x + W * 0.3, H * 0.3);
    g.addColorStop(0, 'rgba(255,240,200,0)');
    g.addColorStop(0.5, 'rgba(255,240,200,0.09)');
    g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H * 0.8);
  },
  swap(f, q, prev, cur) {
    const { ctx, W, H, u } = f;
    const y = ease(q) * H * 0.8;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, W, H);
    ctx.clip();
    prev();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, y);
    ctx.clip();
    ctx.fillStyle = vGrad(ctx, 0, H * 0.8, f.pal.bg);
    ctx.fillRect(0, 0, W, y);
    cur();
    ctx.restore();
    if (q < 1) zari(ctx, f, y - u * 3, u * 3);
  },
};

// ════════════════════════════════════════════════════════════════════════════
// 10. Bandhani & garba: tie-dye dots and mirror work, a ring of garba dancers, a mirror medallion.
// ════════════════════════════════════════════════════════════════════════════
function dancer(ctx: Ctx, x: number, y: number, s: number, skirt: string, t: number, k: number) {
  const sway = Math.sin(t * 5 + k) * 0.25;
  ctx.fillStyle = '#5a2a14';
  ctx.beginPath();
  ctx.arc(x, y - s * 1.45, s * 0.22, 0, TAU);
  ctx.fill();
  ctx.fillStyle = skirt;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.18, y - s * 1.2);
  ctx.lineTo(x + s * 0.18, y - s * 1.2);
  ctx.lineTo(x + s * (0.65 + sway * 0.3), y);
  ctx.lineTo(x - s * (0.65 - sway * 0.3), y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffd54f';
  ctx.lineWidth = Math.max(1, s * 0.08);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.2, y - s * 1.05);
  ctx.lineTo(x - s * 0.7, y - s * (1.45 + sway));
  ctx.moveTo(x + s * 0.2, y - s * 1.05);
  ctx.lineTo(x + s * 0.7, y - s * (1.45 - sway));
  ctx.stroke();
}
const medal = (f: Frame) => ({ cx: f.W / 2, cy: f.H * 0.43, r: f.W * 0.42 });
const bandhani: FormatSpec = {
  id: 'bandhani',
  name: { or: 'ବାନ୍ଧନୀ ଓ ଗରବା', hi: 'बांधनी और गरबा', en: 'Bandhani & garba' },
  tag: { or: 'ଗୁଜରାଟୀ', hi: 'गुजराती', en: 'Gujarati' },
  about: { or: 'ଦର୍ପଣ ମେଡାଲିୟନ, ଗରବା ଘେର, ଘୂରି ବଦଳ', hi: 'शीशे का मेडलियन, गरबा घेरा, घूमकर बदलाव', en: 'Mirror medallion, garba ring, spin changes' },
  palettes: [
    P(['#d81b60', '#9c0f45'], '#5a0a2c', '#7a2a4a', '#b8740a', '#26a69a', ['#c2185b', '#880e4f'], '#fff6ea'),
    P(['#e53935', '#a3151a'], '#6a0f10', '#8a3020', '#b8740a', '#1e88e5', ['#c62828', '#8e0000'], '#fff8e8'),
    P(['#2e7d32', '#14501a'], '#1f4a22', '#3f6a40', '#b8740a', '#e91e63', ['#2e7d32', '#1b5e20'], '#fbfff0'),
  ],
  text: {
    box: (f) => {
      if (f.beat.id === 'programme' || f.beat.id === 'guest' || f.beat.id === 'family' || f.beat.id === 'close') return { x: f.u * 12, y: f.H * 0.13, w: f.W - f.u * 24, h: f.H * 0.6 };
      const m = medal(f);
      return { x: m.cx - m.r * 0.72, y: m.cy - m.r * 0.66, w: m.r * 1.44, h: m.r * 1.32 };
    },
    entrance: 'pop',
    stagger: 0.15,
    speed: 0.5,
    rows: 'chips',
  },
  transition: 'spin',
  cross: 0.6,
  backdrop(c, f) {
    fillBg(c, f);
    const { u, W, H, pal } = f;
    for (let y = u * 3, r = 0; y < H; y += u * 6.5, r++)
      for (let x = (r % 2) * u * 3.2; x < W; x += u * 6.5) {
        c.fillStyle = (r + Math.round(x / u)) % 3 ? 'rgba(255,255,255,0.55)' : 'rgba(255,213,79,0.75)';
        for (const [dx, dy] of [[0, 0], [u * 0.9, 0], [-u * 0.9, 0], [0, u * 0.9], [0, -u * 0.9]]) {
          c.beginPath();
          c.arc(x + dx, y + dy, u * 0.38, 0, TAU);
          c.fill();
        }
      }
    for (let k = 0; k < 16; k++) {
      for (const y of [u * 4, H - u * 9]) {
        const x = (W * (k + 0.5)) / 16;
        c.fillStyle = '#dfe6ee';
        c.beginPath();
        c.arc(x, y, u * 1.7, 0, TAU);
        c.fill();
        c.strokeStyle = '#ffd54f';
        c.lineWidth = u * 0.6;
        c.stroke();
      }
    }
  },
  behind(f) {
    const { ctx, u, W, H, t, pal } = f;
    // garba ring at the foot: dancers turn round; the near ones are bigger
    const n = 10;
    const cx = W / 2;
    const cy = H * 0.86;
    const items = Array.from({ length: n }, (_, k) => {
      const a = (k / n) * TAU + t * 0.6;
      return { a, k, depth: Math.sin(a) };
    }).sort((a, b) => a.depth - b.depth);
    ctx.fillStyle = `rgba(0,0,0,0.12)`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, W * 0.36, u * 6, 0, 0, TAU);
    ctx.fill();
    const skirts = [pal.accent, pal.accent2, '#ff7043', '#7e57c2', '#ffffff'];
    for (const d of items) {
      const s = u * (4 + 1.6 * (d.depth + 1));
      dancer(ctx, cx + Math.cos(d.a) * W * 0.36, cy + d.depth * u * 5, s, skirts[d.k % skirts.length], t, d.k);
    }
    // mirror glints
    for (let k = 0; k < 16; k++) {
      const on = (Math.floor(t * 3) + k * 5) % 16 === 0;
      if (!on) continue;
      for (const y of [u * 4, H - u * 9]) {
        const x = (W * (k + 0.5)) / 16;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = u * 0.4;
        ctx.beginPath();
        ctx.moveTo(x - u * 2.5, y);
        ctx.lineTo(x + u * 2.5, y);
        ctx.moveTo(x, y - u * 2.5);
        ctx.lineTo(x, y + u * 2.5);
        ctx.stroke();
      }
    }
  },
  decor(f) {
    const { ctx, u, pal } = f;
    const wide = f.beat.id === 'programme' || f.beat.id === 'guest' || f.beat.id === 'family' || f.beat.id === 'close';
    if (wide) {
      roundRect(ctx, f.u * 7, f.H * 0.09, f.W - f.u * 14, f.H * 0.68, f.u * 6);
      ctx.fillStyle = pal.paper;
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = u * 1.2;
      ctx.stroke();
      return;
    }
    const m = medal(f);
    ctx.fillStyle = pal.paper;
    ctx.beginPath();
    ctx.arc(m.cx, m.cy, m.r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = u * 1.4;
    ctx.stroke();
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * TAU;
      const x = m.cx + Math.cos(a) * (m.r - u * 3.2);
      const y = m.cy + Math.sin(a) * (m.r - u * 3.2);
      ctx.fillStyle = '#dfe6ee';
      ctx.beginPath();
      ctx.arc(x, y, u * 1.3, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = pal.accent2;
      ctx.lineWidth = u * 0.35;
      ctx.stroke();
    }
  },
};

void bounce;
export const FORMATS_A: readonly FormatSpec[] = [cinema, calendar, farman, kolam, alpana, phulkari, haveli, pattachitra, paithani, bandhani];
