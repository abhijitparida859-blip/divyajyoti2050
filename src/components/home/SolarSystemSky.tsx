// ============================================================================
//  SOLAR SYSTEM SKY — slim moving sky at the top of the Panchang page
//  Each planet stands in its real direction around the Sun for the selected date; only the
//  viewpoint circles slowly, so the arrangement stays true. Sizes and distances are not to scale.
//  Plain Canvas2D (no WebGL context): ~30 fps, stops off-screen, and stands still for
//  3D "Lite", weak phones and reduced motion.
// ============================================================================
import React, { useEffect, useMemo, useRef } from 'react';
import { ChevronRight, Orbit } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { solarSystemAt, SKY_PLANETS, type SkyPlanetId } from '../../core/astronomy/solarSystemNow';
import { getSafePixelRatio, isDecorMotionCalm, useAppearance } from '../../core/ui/appearance';
import { observeCanvasVisibility } from '../../core/perf/useFrameThrottle';

const LOOK: Record<SkyPlanetId, { orbit: number; r: number; colors: [string, string, string]; label: { or: string; hi: string; en: string } }> = {
  mercury: { orbit: 0.25, r: 0.03, colors: ['#e7ddd0', '#a59686', '#4a4038'], label: { or: 'ବୁଧ', hi: 'बुध', en: 'Mercury' } },
  venus: { orbit: 0.37, r: 0.045, colors: ['#fff3cf', '#e3bd76', '#6d4a1c'], label: { or: 'ଶୁକ୍ର', hi: 'शुक्र', en: 'Venus' } },
  earth: { orbit: 0.5, r: 0.05, colors: ['#bfe3ff', '#2f7fd0', '#0b2447'], label: { or: 'ପୃଥିବୀ', hi: 'पृथ्वी', en: 'Earth' } },
  mars: { orbit: 0.62, r: 0.038, colors: ['#ffc0a0', '#c9502b', '#4d1608'], label: { or: 'ମଙ୍ଗଳ', hi: 'मंगल', en: 'Mars' } },
  jupiter: { orbit: 0.79, r: 0.095, colors: ['#fff0da', '#d5a273', '#5b3518'], label: { or: 'ବୃହସ୍ପତି', hi: 'बृहस्पति', en: 'Jupiter' } },
  saturn: { orbit: 0.97, r: 0.078, colors: ['#fff2cc', '#dcb878', '#5d4519'], label: { or: 'ଶନି', hi: 'शनि', en: 'Saturn' } },
};

const TURN_MS = 150000; // one slow turn of the viewpoint
const TILT = 0.36;

interface Props {
  language: Language;
  /** Instant whose planet positions are shown. */
  date: Date;
  isToday: boolean;
  onOpen3D: () => void;
}

export const SolarSystemSky: React.FC<Props> = ({ language, date, isToday, onOpen3D }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [appearance] = useAppearance();
  // Recompute once an hour at most: planets do not move visibly faster than that.
  const hour = Math.floor(date.getTime() / 3600000);
  const snapshot = useMemo(() => solarSystemAt(new Date(hour * 3600000)), [hour]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still =
      isDecorMotionCalm(appearance.threeD) ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    let W = 0;
    let H = 0;
    let raf = 0;
    let active = true;
    let lastDraw = 0;
    let stars: { x: number; y: number; r: number; p: number }[] = [];

    const ball = (x: number, y: number, r: number, colors: readonly string[], sx: number, sy: number) => {
      const d = Math.hypot(sx - x, sy - y) || 1;
      const lx = x + ((sx - x) / d) * r * 0.5;
      const ly = y + ((sy - y) / d) * r * 0.5;
      const g = ctx.createRadialGradient(lx, ly, r * 0.1, x, y, r * 1.05);
      g.addColorStop(0, colors[0]);
      g.addColorStop(0.45, colors[1]);
      g.addColorStop(1, colors[2]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    const draw = (t: number) => {
      const cx = W / 2;
      const cy = H * 0.52;
      const span = Math.min(W * 0.47, H * 1.25);
      const unit = Math.min(H * 1.05, W * 0.5);
      const yaw = still ? 0.6 : 0.6 + (t / TURN_MS) * Math.PI * 2;
      const sky = ctx.createRadialGradient(cx, cy, 4, cx, cy, W * 0.62);
      sky.addColorStop(0, '#3a2413');
      sky.addColorStop(0.28, '#141b3d');
      sky.addColorStop(1, '#060a1c');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      for (const s of stars) {
        ctx.globalAlpha = still ? 0.6 : 0.4 + 0.35 * Math.sin(t / 1400 + s.p);
        ctx.fillStyle = '#f6ecd2';
        ctx.fillRect(s.x, s.y, s.r, s.r);
      }
      ctx.globalAlpha = 1;

      ctx.lineWidth = 1;
      for (const id of SKY_PLANETS) {
        ctx.strokeStyle = 'rgba(245, 205, 130, 0.22)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, span * LOOK[id].orbit, span * LOOK[id].orbit * TILT, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const at = (deg: number) => {
        const a = (deg * Math.PI) / 180 + yaw;
        return { c: Math.cos(a), s: Math.sin(a) };
      };
      const bodies = SKY_PLANETS.map((id) => {
        const { c, s } = at(snapshot.planets[id]);
        // Counter-clockwise seen from the north: depth (towards the viewer) is −sin.
        const depth = -s;
        return { id, depth, x: cx + span * LOOK[id].orbit * c, y: cy + span * LOOK[id].orbit * TILT * depth, r: unit * LOOK[id].r * (1 + 0.16 * depth) };
      }).sort((a, b) => a.depth - b.depth);

      const sunR = unit * 0.13;
      const drawSun = () => {
        const pulse = still ? 1 : 1 + 0.04 * Math.sin(t / 900);
        const glow = ctx.createRadialGradient(cx, cy, sunR * 0.6, cx, cy, sunR * 3 * pulse);
        glow.addColorStop(0, 'rgba(255, 196, 80, 0.75)');
        glow.addColorStop(0.4, 'rgba(255, 140, 40, 0.24)');
        glow.addColorStop(1, 'rgba(255, 120, 20, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(cx - sunR * 3.2, cy - sunR * 3.2, sunR * 6.4, sunR * 6.4);
        const g = ctx.createRadialGradient(cx - sunR * 0.3, cy - sunR * 0.3, sunR * 0.1, cx, cy, sunR);
        g.addColorStop(0, '#fff7d6');
        g.addColorStop(0.55, '#ffc24a');
        g.addColorStop(1, '#f08a1c');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, sunR, 0, Math.PI * 2);
        ctx.fill();
      };

      let sunDone = false;
      for (const b of bodies) {
        if (!sunDone && b.depth > 0) {
          drawSun();
          sunDone = true;
        }
        const ringHalf = (from: number, to: number) => {
          ctx.lineWidth = Math.max(1.5, b.r * 0.34);
          ctx.strokeStyle = 'rgba(232, 208, 158, 0.85)';
          ctx.beginPath();
          ctx.ellipse(b.x, b.y, b.r * 1.85, b.r * 0.62, -0.28, from, to);
          ctx.stroke();
        };
        if (b.id === 'saturn') ringHalf(Math.PI, Math.PI * 2);
        ball(b.x, b.y, b.r, LOOK[b.id].colors, cx, cy);
        if (b.id === 'saturn') ringHalf(0, Math.PI);
        if (b.id === 'jupiter') {
          ctx.save();
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.clip();
          ctx.fillStyle = 'rgba(120, 66, 30, 0.32)';
          for (const o of [-0.55, -0.12, 0.34]) ctx.fillRect(b.x - b.r, b.y + o * b.r, b.r * 2, b.r * 0.2);
          ctx.restore();
        }
        if (b.id === 'earth') {
          const m = at(snapshot.moonFromEarth);
          ball(b.x + b.r * 2.1 * m.c, b.y - b.r * 2.1 * TILT * 1.6 * m.s, b.r * 0.34, ['#ffffff', '#c9ccd4', '#4b4f5c'], cx, cy);
        }
      }
      if (!sunDone) drawSun();

      // Names, nearest first: under the planet, else above or beside it. A name never covers another
      // name, the Sun or a planet; when no place is free it is left out for that moment.
      const size = 0.6875 * rem;
      ctx.font = `600 ${size}px system-ui, "Noto Sans Oriya", "Noto Sans Devanagari", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      type Box = [number, number, number, number];
      const placed: Box[] = [[cx - sunR, cy - sunR, cx + sunR, cy + sunR]];
      const halfW = (b: (typeof bodies)[number]) => b.r * (b.id === 'saturn' ? 1.85 : 1);
      for (const b of bodies) placed.push([b.x - halfW(b), b.y - b.r, b.x + halfW(b), b.y + b.r]);
      for (const b of [...bodies].reverse()) {
        const text = LOOK[b.id].label[language];
        const w = ctx.measureText(text).width / 2 + 2;
        const side = halfW(b) + w + 3;
        const spots: [number, number][] = [
          [b.x, b.y + b.r + 3],
          [b.x, b.y - b.r - 3 - size],
          [b.x + side, b.y - size / 2],
          [b.x - side, b.y - size / 2],
        ];
        const spot = spots.find(([x, y]) => {
          if (x - w < 2 || x + w > W - 2 || y < 2 || y + size > H - 2) return false;
          return !placed.some((q) => x - w < q[2] && x + w > q[0] && y < q[3] && y + size > q[1]);
        });
        if (!spot) continue;
        const [x, y] = spot;
        const box: Box = [x - w, y, x + w, y + size];
        placed.push(box);
        ctx.fillStyle = 'rgba(6, 10, 28, 0.55)';
        ctx.fillText(text, x + 1, y + 1);
        ctx.fillStyle = '#f5e6c4';
        ctx.fillText(text, x, y);
      }
    };

    const loop = (t: number) => {
      raf = 0;
      if (!active || still) return;
      if (t - lastDraw >= 32) {
        lastDraw = t;
        draw(t);
      }
      raf = window.requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!raf && active && !still) raf = window.requestAnimationFrame(loop);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const ratio = getSafePixelRatio(2);
      W = rect.width;
      H = rect.height;
      canvas.width = Math.round(W * ratio);
      canvas.height = Math.round(H * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      stars = Array.from({ length: Math.min(90, Math.round(W / 7)) }, () => ({ x: rnd() * W, y: rnd() * H, r: 0.8 + rnd(), p: rnd() * 6.28 }));
      draw(window.performance.now());
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    const stopWatch = observeCanvasVisibility(canvas, (on) => {
      active = on;
      kick();
    });
    kick();
    return () => {
      active = false;
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
      stopWatch();
    };
  }, [snapshot, language, appearance.threeD, appearance.textSize]);

  return (
    <section
      data-testid="panjika-solar-sky"
      className="relative overflow-hidden rounded-3xl border border-dj-line bg-[#060a1c] text-[#f5e6c4]"
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={L(
          'ସୂର୍ଯ୍ୟଙ୍କ ଚାରିପାଖରେ ଗ୍ରହମାନଙ୍କର ପ୍ରକୃତ ଦିଗ',
          'सूर्य के चारों ओर ग्रहों की असली दिशा',
          'Real directions of the planets around the Sun'
        )}
        className="block w-full h-[9.5rem] sm:h-[14rem]"
      />
      <div className="flex items-center justify-between gap-2 pl-4 pr-2 pb-1">
        <p className="min-w-0 py-1 text-xs leading-snug">
          <span className="font-semibold">
            {isToday
              ? L('ଆଜି ଗ୍ରହମାନଙ୍କର ପ୍ରକୃତ ଦିଗ', 'आज ग्रहों की असली दिशा', "Today's real planet directions")
              : L('ଏହି ଦିନ ଗ୍ରହମାନଙ୍କର ପ୍ରକୃତ ଦିଗ', 'इस दिन ग्रहों की असली दिशा', 'Real planet directions on this day')}
          </span>
          <span className="block text-[0.6875rem] opacity-80">
            {L('ଆକାର ଓ ଦୂରତା ମାପ ଅନୁସାରେ ନୁହେଁ', 'आकार व दूरी नाप के अनुसार नहीं', 'Sizes and distances are not to scale')}
          </span>
        </p>
        <button
          type="button"
          data-testid="solar-sky-open-3d"
          onClick={onOpen3D}
          className="shrink-0 inline-flex items-center gap-1 rounded-full px-3 min-h-[2.75rem] text-sm font-semibold text-[#f5c262] cursor-pointer active:scale-95"
        >
          <Orbit className="w-4 h-4" aria-hidden="true" />
          {L('3D ନବଗ୍ରହ', '3D नवग्रह', '3D planets')}
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
