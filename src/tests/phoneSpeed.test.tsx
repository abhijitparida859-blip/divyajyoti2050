// The app on small phones: what is not seen does not work, what the user started goes on.
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFocusTimer, FOCUS_LOG_KEY } from '../core/todo/focusTimer';
import { isSlowPace } from '../core/perf/phonePace';
import { solidity } from '../core/perf/pageLife';
import { textureLimit } from '../core/perf/webgl';
import { roundRect } from '../core/perf/oldPhones';
import { SoundPageHost } from '../components/layout/SoundPageHost';
import { dayKey } from '../core/todo/todoPlanner';

const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

describe('Focus timer: counted from the clock, on every page', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 24, 10, 0, 0));
    vi.stubGlobal('localStorage', memoryStorage());
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('counts down second by second and writes the day log every ten seconds and at a pause', () => {
    const t = createFocusTimer();
    t.start(60, 'task-1');
    vi.advanceTimersByTime(9_000);
    expect(t.get()).toMatchObject({ leftSec: 51, running: true, taskId: 'task-1' });
    expect(localStorage.getItem(FOCUS_LOG_KEY)).toBeNull();
    vi.advanceTimersByTime(1_000);
    expect(JSON.parse(localStorage.getItem(FOCUS_LOG_KEY)!)).toEqual({ '2026-12-24': 10 });
    vi.advanceTimersByTime(5_000);
    t.toggle();
    expect(t.get()).toMatchObject({ leftSec: 45, running: false });
    expect(JSON.parse(localStorage.getItem(FOCUS_LOG_KEY)!)).toEqual({ '2026-12-24': 15 });
    vi.advanceTimersByTime(60_000);
    expect(t.get().leftSec).toBe(45);
    t.toggle();
    vi.advanceTimersByTime(5_000);
    expect(t.get().leftSec).toBe(40);
  });

  it('minutes with the screen off are not lost, and the end is told once', () => {
    let now = new Date(2026, 11, 24, 10, 0, 0).getTime();
    const t = createFocusTimer(() => now);
    const done = vi.fn();
    t.onDone(done);
    t.start(24 * 60, null);
    now += 20 * 60_000; // the phone slept: no beat came
    vi.advanceTimersByTime(1_000);
    expect(t.get().leftSec).toBe(4 * 60);
    expect(t.get().secondsByDay[dayKey(new Date(now))]).toBe(20 * 60);
    now += 60 * 60_000;
    vi.advanceTimersByTime(3_000);
    expect(t.get()).toMatchObject({ leftSec: 0, running: false });
    expect(t.get().secondsByDay[dayKey(new Date(now))]).toBe(24 * 60); // never more than was set
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('a reset puts the chosen length back; the log of a former session is read', () => {
    localStorage.setItem(FOCUS_LOG_KEY, '{"2026-12-23":600}');
    const t = createFocusTimer();
    expect(t.get().secondsByDay).toEqual({ '2026-12-23': 600 });
    t.start(300, null);
    vi.advanceTimersByTime(30_000);
    t.reset();
    expect(t.get()).toMatchObject({ leftSec: 300, totalSec: 300, running: false });
    expect(JSON.parse(localStorage.getItem(FOCUS_LOG_KEY)!)).toEqual({ '2026-12-23': 600, '2026-12-24': 30 });
  });
});

describe('Only what is seen works', () => {
  it('knows which colours cover the page below', () => {
    expect(solidity('rgb(11, 16, 38)')).toBe(1);
    expect(solidity('rgba(0, 0, 0, 0.6)')).toBeCloseTo(0.6);
    expect(solidity('rgba(0, 0, 0, 0)')).toBe(0);
    expect(solidity('rgb(11 16 38 / 50%)')).toBeCloseTo(0.5);
    expect(solidity('transparent')).toBe(0);
  });

  it('no picture, 3D scene or clock asks for frames by itself any more', () => {
    const moving = [
      'components/common/StarfieldCanvas.tsx', 'components/home/LiveSky.tsx', 'components/home/SolarSystemSky.tsx', 'components/home/MoonOrb3D.tsx',
      'components/home/SacredHeroEmblem3D.tsx', 'components/home/GrahaTransitStrip.tsx', 'components/jataka/Kundali3DView.tsx', 'components/milan/MilanSynastry3D.tsx',
      'components/meditation/BreathOrb3D.tsx', 'components/meditation/look/breathLoop.ts', 'components/palm/PalmHero3D.tsx', 'components/palm/look/stage.ts',
      'components/layout/nagari/city.ts', 'components/todo/VedicWatch3D.tsx', 'components/todo/VedicWatchLogoModal.tsx',
    ];
    for (const f of moving) {
      const src = read(`src/${f}`);
      expect(src, f).not.toMatch(/requestAnimationFrame\(/);
      expect(src, f).toMatch(/loopWhileSeen\(|frameLoop\(/);
      expect(src, f).not.toMatch(/forceContextLoss\(/);
    }
  });

  it('the 3D library and the greeting studio are not part of the first file', () => {
    for (const f of ['home/MoonOrb3D', 'home/SacredHeroEmblem3D', 'home/GrahaTransitStrip']) {
      expect(read(`src/components/${f}.tsx`), f).toMatch(/import type \* as Three from 'three';/);
    }
    expect(read('src/core/perf/webgl.ts')).toMatch(/import type \* as THREE from 'three';/);
    const first = [read('src/App.tsx'), read('src/components/panjika/PanjikaView.tsx')].join('\n');
    expect(first).not.toMatch(/^import .*(OdiaCalendarView|SettingsSheet|ViralPanchangCardModal)'/m);
  });

  it('pictures of the planets are no larger than the ball that wears them, on a weak phone smaller still', () => {
    expect(textureLimit(360, 'graha', false)).toBe(1024);
    expect(textureLimit(360, 'centre', false)).toBe(2048);
    expect(textureLimit(360, 'graha', true)).toBe(512);
  });
});

describe('Mala and Dhyan go on unseen', () => {
  const show = (activeTab: string) =>
    renderToStaticMarkup(
      <SoundPageHost page="mala" activeTab={activeTab}>
        <p>mala</p>
      </SoundPageHost>
    );
  it('the open page is drawn, a page where nothing runs is taken away', () => {
    expect(show('mala')).toBe('<div class="contents"><p>mala</p></div>');
    expect(show('calendar')).toBe('');
    expect(show('meditation')).toBe('');
  });
  it('both pages say what runs, and the bar has a way to go there and a way to stop it', () => {
    expect(read('src/components/mala/DigitalMala108.tsx')).toMatch(/useKeepsRunning\(\s*'mala'/);
    expect(read('src/components/meditation/CalmStudio.tsx')).toMatch(/useKeepsRunning\(\s*'meditation'/);
    const bar = read('src/components/layout/RunningBar.tsx');
    expect(bar).toContain('running-open-');
    expect(bar).toContain('running-stop-');
    expect(read('src/App.tsx')).toContain('<RunningBar activeTab={activeTab} onOpen={handleTabChange} />');
  });
});

describe('Weak and old phones', () => {
  it('finds a phone slow by the gaps between its pictures', () => {
    expect(isSlowPace(Array(200).fill(16.7))).toBe(false);
    expect(isSlowPace(Array(110).fill(33.3))).toBe(false);
    expect(isSlowPace(Array(80).fill(50))).toBe(true);
    expect(isSlowPace([...Array(100).fill(16.7), ...Array(40).fill(90)])).toBe(true);
    expect(isSlowPace([400, 500, 450])).toBe(true); // hardly any picture in four seconds
  });

  it('Settings say what Auto chose, in three languages', () => {
    const s = read('src/components/settings/SettingsSheet.tsx');
    expect(s).toContain('data-testid="settings-3d-auto"');
    for (const w of ['ଏହି ଫୋନ୍ ପାଇଁ ଏବେ "ହାଲୁକା" ଚାଲୁଛି।', 'इस फ़ोन पर अभी "लाइट" चल रहा है।', 'On this phone it now runs as "Lite".']) expect(s).toContain(w);
  });

  it('gives an old WebView the last item of a list (jsPDF asks for it)', async () => {
    const own = Object.getOwnPropertyDescriptor(Array.prototype, 'at')!;
    delete (Array.prototype as { at?: unknown }).at;
    try {
      vi.resetModules();
      await import('../core/perf/oldPhones');
      const list = [1, 2, 3] as number[] & { at(n: number): number | undefined };
      expect([list.at(-1), list.at(0), list.at(3), list.at(-4)]).toEqual([3, 1, undefined, undefined]);
      expect(Object.keys(list)).toEqual(['0', '1', '2']);
    } finally {
      Object.defineProperty(Array.prototype, 'at', own);
    }
  });

  it('draws round boxes where the WebView has no roundRect', () => {
    const steps: string[] = [];
    const pen = { moveTo: (x: number, y: number) => steps.push(`M${x},${y}`), lineTo: (x: number, y: number) => steps.push(`L${x},${y}`), arcTo: (a: number, b: number, c: number, d: number, r: number) => steps.push(`A${a},${b},${c},${d},${r}`), closePath: () => steps.push('Z') };
    roundRect.call(pen as unknown as CanvasPath, 10, 20, 100, 50, [8, 8, 0, 0]);
    expect(steps).toEqual(['M18,20', 'L102,20', 'A110,20,110,28,8', 'L110,70', 'A110,70,110,70,0', 'L10,70', 'A10,70,10,70,0', 'L10,28', 'A10,20,18,20,8', 'Z', 'M10,20']);
    steps.length = 0;
    roundRect.call(pen as unknown as CanvasPath, 0, 0, 20, 20, 40); // too large corners become a circle
    expect(steps[2]).toBe('A20,0,20,10,10');
  });

  it('is there before anything else, and the style sheet has its own part', () => {
    expect(read('src/main.tsx').trimStart().startsWith("import './core/perf/oldPhones';")).toBe(true);
    const css = read('postcss.config.js');
    expect(css).toContain("s.includes(':has(')");
    expect(css).toContain('dvh');
    const html = read('index.html');
    expect(html).toContain("CSS.supports('inset', '0px')");
    for (const w of ['ବହୁତ ପୁରୁଣା', 'बहुत पुराना है', 'is too old']) expect(html).toContain(w);
  });
});
