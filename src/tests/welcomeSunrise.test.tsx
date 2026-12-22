import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { SunriseScene } from '../components/onboarding/SunriseScene';
import { rememberWelcome, WELCOME_MEMORY_KEY, type WelcomeMemory } from '../components/onboarding/welcomeMemory';
import { STATE_LOOKS } from '../components/home/sky/stateLooks';
import { BACKUP_KEYS } from '../core/backup/backupData';
import { ODISHA_CITIES } from '../core/panjika/odia_calendar_engine';
import { getRepresentativeLocationForState, saveUserLocation } from '../core/geo/mobileLocationService';
import { clockMinutes, tithiName } from '../core/ui/welcomeSplash';

const root = resolve(__dirname, '..', '..');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const setup = readFileSync(resolve(root, 'src/components/onboarding/FirstLaunchSetup.tsx'), 'utf8');
const css = html.slice(html.indexOf('.djw{'), html.indexOf('</style>', html.indexOf('.djw{')));

function withStorage(run: (mem: Map<string, string>) => void) {
  const mem = new Map<string, string>();
  const g = globalThis as unknown as { localStorage?: unknown };
  const prev = g.localStorage;
  g.localStorage = {
    getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
  };
  try {
    run(mem);
  } finally {
    g.localStorage = prev;
  }
}

/** Runs the welcome screen's own script against a tiny page, as at an opening of the app. */
function openApp(store: Record<string, string>, istMinutes: number) {
  const code = html.slice(html.indexOf('(function () {', html.indexOf('// Welcome screen: 3.5 s')), html.indexOf('</script>', html.indexOf('// Welcome screen: 3.5 s')));
  const make = () => {
    const attrs: Record<string, string> = {};
    return { attrs, className: '', textContent: '', style: {} as Record<string, string>, src: '', onload: null as null | (() => void), setAttribute: (k: string, v: string) => void (attrs[k] = v), addEventListener: () => {} };
  };
  const els: Record<string, ReturnType<typeof make>> = {};
  const get = (id: string) => (els[id] ??= make());
  const at = Date.UTC(2026, 11, 23) + (istMinutes - 330) * 60000;
  class FakeDate extends Date {
    constructor() {
      super(at);
    }
    static now() {
      return at;
    }
    getHours() {
      return Math.floor(istMinutes / 60);
    }
  }
  const win: Record<string, unknown> = { dispatchEvent: () => {} };
  new Function('document', 'localStorage', 'window', 'Date', 'setTimeout', 'Event', code)(
    { getElementById: get, documentElement: make() },
    { getItem: (k: string) => store[k] ?? null, setItem: () => {} },
    win,
    FakeDate,
    () => 0,
    class {}
  );
  els['dj-splash-shrine']?.onload?.();
  return { root: get('dj-splash'), scene: get('dj-splash-scene'), shrine: get('dj-splash-shrine'), greet: get('dj-splash-greet').textContent, state: win.__djSplash as { min: number; first: boolean } };
}

const SEEN = { divyajyoti_splash_seen_v1: '1', divyajyoti_lang: 'hi' };
const memory = (m: Partial<WelcomeMemory>) => JSON.stringify({ state: 'Odisha', shrine: '/textures/skyline/odisha.webp', rise: 378, set: 1033, ...m });

describe('Welcome "Pratham Kiran": the first open', () => {
  it('needs only two small pictures and the logo, all part of the app', () => {
    const used = [...new Set([...html.slice(html.indexOf('id="dj-splash"')).matchAll(/src="(\/textures[^"]+)"/g)].map((m) => m[1]))];
    expect(used.sort()).toEqual(['/textures/welcome/cloud.webp', '/textures/welcome/ghat.webp']);
    const kb = used.reduce((n, f) => n + statSync(resolve(root, `public${f}`)).size, 0) / 1024;
    expect(kb).toBeLessThan(90);
    expect(Buffer.byteLength(html) / 1024).toBeLessThan(48);
  });
  it('moves only what the phone can move without repainting: transform and opacity (and the drawn ring)', () => {
    for (const [, body] of css.matchAll(/@keyframes [\w]+\{((?:[^{}]*\{[^{}]*\})+)\}/g)) {
      for (const [, rules] of body.matchAll(/\{([^{}]*)\}/g)) {
        for (const rule of rules.split(';').filter(Boolean)) expect(rule.split(':')[0].trim()).toMatch(/^(transform|opacity|stroke-dashoffset)$/);
      }
    }
  });
  it('stands still for reduced motion and for 3D "Lite"', () => {
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\{\.djw \*,#dj-splash \*\{animation:none!important\}/);
    expect(openApp({ divyajyoti_appearance_v1: '{"threeD":"lite"}' }, 400).root.className).toBe('dj-first dj-calm');
    expect(openApp({}, 400).root.className).toBe('dj-first');
  });
  it('does not wait for the font server on a slow connection', () => {
    const link = html.match(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/)![0];
    expect(link).toContain('media="print" onload="this.media=\'all\'"');
  });
  it('names the app as drawn letters in all three scripts, because no web font is there yet', () => {
    for (const w of ['hi', 'or', 'en']) expect(html).toMatch(new RegExp(`class="djw-word" data-w="${w}"[^>]*><path d="M`));
    expect(html).toContain('स्वागत · ସ୍ୱାଗତ · Welcome');
  });
});

describe('Welcome: every later open', () => {
  it('stays 1.5 s and works nothing out: it reads a note made beforehand', () => {
    const o = openApp({ ...SEEN, divyajyoti_welcome_v1: memory({}) }, 400);
    expect(o.state).toMatchObject({ min: 1500, first: false });
    expect(o.root.className).toBe('dj-back');
    expect(o.shrine.src).toBe('/textures/skyline/odisha.webp');
    expect(o.scene.className).toContain('djw-own');
  });
  it('the sky follows the sunrise and sunset of the saved place, the greeting follows the clock', () => {
    const part = (min: number) => openApp({ ...SEEN, divyajyoti_welcome_v1: memory({}) }, min).scene.attrs['data-part'];
    expect([120, 380, 720, 1000, 1200].map(part)).toEqual(['night', 'dawn', 'day', 'dusk', 'night']);
    const greet = (min: number) => openApp(SEEN, min).greet;
    expect([400, 800, 1100, 1350].map(greet)).toEqual(['शुभ प्रभात', 'नमस्कार', 'शुभ संध्या', 'नमस्कार']);
  });
  it('shows the river with many temples when no place was chosen, and never an address from outside', () => {
    expect(openApp(SEEN, 400).scene.className).not.toContain('djw-own');
    for (const shrine of ['', 'https://example.com/a.webp', 'javascript:alert(1)', '/textures/skyline/../x.webp']) {
      expect(openApp({ ...SEEN, divyajyoti_welcome_v1: memory({ shrine }) }, 400).shrine.src).toBe('');
    }
    expect(openApp({ ...SEEN, divyajyoti_welcome_v1: '{broken' }, 400).root.className).toBe('dj-back');
  });
  it('the note: own state, sunrise and sunset from the engine; nothing personal, not in the backup', () => {
    withStorage((mem) => {
      const now = new Date('2026-12-23T06:30:00+05:30');
      rememberWelcome(now);
      expect(mem.has(WELCOME_MEMORY_KEY)).toBe(false);
      saveUserLocation(ODISHA_CITIES.find((c) => c.id === 'bhubaneswar')!);
      rememberWelcome(now);
      expect(JSON.parse(mem.get(WELCOME_MEMORY_KEY)!)).toEqual({ state: 'Odisha', shrine: '/textures/skyline/odisha.webp', rise: 378, set: 1033 });
      saveUserLocation(getRepresentativeLocationForState('Delhi'), { guess: true });
      rememberWelcome(now);
      expect(JSON.parse(mem.get(WELCOME_MEMORY_KEY)!)).toMatchObject({ state: '', shrine: '' });
    });
    expect(BACKUP_KEYS).not.toContain(WELCOME_MEMORY_KEY);
  });
  it('each picture a state may note is a file of the app that the welcome screen accepts', () => {
    for (const { art } of Object.values(STATE_LOOKS)) {
      if (!('picture' in art)) continue;
      expect(existsSync(resolve(root, `public${art.picture}`))).toBe(true);
      expect(art.picture).toMatch(/^\/textures\/skyline\/[a-z_]+\.webp$/);
    }
  });
});

describe('First launch: language and place in the same morning', () => {
  it('uses the scene of the welcome screen, whose classes all stand in index.html', () => {
    for (const part of ['lang', 'place'] as const) {
      const out = renderToStaticMarkup(<SunriseScene part={part} />);
      expect(css).toContain(`.djw[data-part=${part}]`);
      for (const cls of new Set([...out.matchAll(/class="(djw[\w-]*)"/g)].map((m) => m[1]))) expect(css).toContain(`.${cls}`);
    }
  });
  it('keeps every way to a place: GPS, search, state list, choose later, find again', () => {
    for (const id of ['first-launch-gps-btn', 'first-launch-search-btn', 'first-launch-state-btn', 'first-launch-skip', 'first-launch-change', 'first-launch-tz-note', 'first-launch-start']) {
      expect(setup).toContain(`"${id}"`);
    }
    expect(setup).toContain('skin="dj-sunrise"');
  });
  it('sunrise, sunset and tithi of the found place come from the engine', () => {
    expect(setup).toContain('calculatePanjika(now, location.lat, location.lon)');
    expect(clockMinutes('06:18 AM')).toBe(378);
    expect(clockMinutes('12:05 AM')).toBe(5);
    expect(clockMinutes('05:13 PM')).toBe(1033);
    expect(clockMinutes('')).toBeNull();
    expect(tithiName('hi', 'Shukla Chaturdashi')).toBe('शुक्ल चतुर्दशी');
    expect(tithiName('or', 'Shukla Purnima')).not.toContain('ଶୁକ୍ଳ');
  });
});

describe('Welcome "Pratham Kiran": how it goes', () => {
  /** The welcome screen's script with a clock and timers that the test moves. */
  function clockedApp(store: Record<string, string> = {}) {
    const from = html.indexOf('// Welcome screen: 3.5 s');
    const code = html.slice(html.indexOf('(function () {', from), html.indexOf('</script>', from));
    let now = 0;
    const jobs: { at: number; fn: () => void }[] = [];
    const node = () => ({ className: '', textContent: '', style: {}, setAttribute: () => {}, addEventListener: () => {}, firstElementChild: null as unknown });
    const els: Record<string, ReturnType<typeof node>> = {};
    const get = (id: string) => (els[id] ??= node());
    const guards: ((e: unknown) => void)[] = [];
    const win: Record<string, unknown> = {
      dispatchEvent: () => {},
      addEventListener: (_: string, fn: (e: unknown) => void) => void guards.push(fn),
      removeEventListener: (_: string, fn: (e: unknown) => void) => void guards.splice(guards.indexOf(fn), 1),
    };
    class Clock extends Date {
      static now() {
        return now;
      }
    }
    new Function('document', 'localStorage', 'window', 'Date', 'performance', 'setTimeout', 'Event', code)(
      { getElementById: get, documentElement: node() },
      { getItem: (k: string) => store[k] ?? null, setItem: () => {} },
      win, Clock, { now: () => now }, (fn: () => void, ms: number) => void jobs.push({ at: now + ms, fn }), class {}
    );
    const until = (ms: number) => {
      for (;;) {
        const next = jobs.filter((j) => j.at <= ms).sort((a, b) => a.at - b.at)[0];
        if (!next) break;
        jobs.splice(jobs.indexOf(next), 1);
        now = next.at;
        next.fn();
      }
      now = ms;
    };
    const st = win.__djSplash as { ready: boolean; gone: boolean };
    return { st, until, root: get('root'), skip: get('dj-splash-skip'), guards, finish: () => { st.ready = true; (win.__djSplashCheck as () => void)(); } };
  }

  it('stays on a slow connection until the app has drawn something, so the user never sees an empty screen', () => {
    for (const store of [{}, SEEN] as Record<string, string>[]) {
      const a = clockedApp(store);
      a.until(20000);
      expect(a.st.gone).toBe(false);
      a.root.firstElementChild = {};
      a.until(20300);
      expect(a.st.gone).toBe(true);
    }
    const first = clockedApp();
    first.until(9000);
    expect(first.skip.textContent).toContain('खुल रहा है');
  });
  it('goes at 8 s when the page is drawn but never said it is ready', () => {
    const a = clockedApp();
    a.root.firstElementChild = {};
    a.until(7900);
    expect(a.st.gone).toBe(false);
    a.until(8000);
    expect(a.st.gone).toBe(true);
  });
  it('a tap on it that arrives late does not press the page below; a later tap does', () => {
    const a = clockedApp(SEEN);
    a.until(2000);
    a.finish();
    expect(a.st.gone).toBe(true);
    const tap = (timeStamp: number) => {
      let stopped = false;
      a.guards.forEach((g) => g({ timeStamp, stopPropagation: () => (stopped = true), preventDefault: () => {} }));
      return stopped;
    };
    expect(tap(900)).toBe(true);
    expect(tap(2600)).toBe(false);
    a.until(4100);
    expect(a.guards).toHaveLength(0);
  });
});
