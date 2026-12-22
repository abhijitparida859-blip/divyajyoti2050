// "Darpan": every colour theme as a small picture of the app itself, with the sky of this minute, the
// shrine of the user's state, today's Tithi and sunrise; and the size of the letters on a real line.
import React, { useId } from 'react';
import { Check } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { TEXT_SIZES, THEMES, useAppearance, type ThemeId } from '../../core/ui/appearance';
import { limbUntilLabel } from '../home/LimbProgressTile';
import { shrineOf } from '../home/sky/shrinePicture';
import { skyMood } from '../home/sky/skyPaint';
import { MIRROR_COLOURS } from './themeMirrorColours';
import { useSettingsSky, type SettingsSky } from './settingsSky';

const c = (triple: string) => `rgb(${triple})`;

/** One theme as the first page of the app would look in it. */
const Mirror: React.FC<{ theme: ThemeId; sky: SettingsSky; tithi: string; sunrise: string }> = ({ theme, sky, tithi, sunrise }) => {
  const id = useId().replace(/:/g, '');
  const k = MIRROR_COLOURS[theme];
  const mood = skyMood({ now: sky.now, sunrise: sky.rise, sunset: sky.set });
  const shrine = sky.stateEn ? shrineOf(sky.stateEn) : null;
  const h = 46;
  const w = shrine ? h * shrine.ratio : 0;
  return (
    <svg viewBox="0 0 100 148" className="block h-auto w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          {mood.colours.map((x, i) => (
            <stop key={i} offset={i / 2} stopColor={x} />
          ))}
        </linearGradient>
      </defs>
      <rect width="100" height="148" fill={c(k.bg)} />
      <rect width="100" height="74" fill={`url(#${id}s)`} />
      {shrine && <image href={shrine.href} x={50 - w / 2} y={64 - h} width={w} height={h} preserveAspectRatio="xMidYMax meet" />}
      <text x="50" y="16" textAnchor="middle" fontSize={11 * Math.min(1, 17 / tithi.length)} fontWeight="700" fill="#fff" stroke="#0a1040" strokeWidth="2" strokeOpacity="0.45" paintOrder="stroke">
        {tithi}
      </text>
      <path d="M0 72q0-10 10-10h80q10 0 10 10v76H0z" fill={c(k.bg)} />
      <rect x="6" y="69" width="88" height="22" rx="6" fill={c(k.surface)} stroke={c(k.line)} strokeWidth="0.8" />
      <circle cx="14" cy="80" r="3" fill={c(k.accent)} />
      <text x="21" y="83.4" fontSize="9.4" fontWeight="600" fill={c(k.text)}>{sunrise}</text>
      <rect x="6" y="97" width="88" height="5" rx="2.5" fill={c(k.surface2)} />
      <rect x="6" y="97" width="52" height="5" rx="2.5" fill={c(k.accent)} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${6 + i * 23} 108)`}>
          <rect width="19" height="19" rx="5" fill={c(k.surface)} stroke={c(k.line)} strokeWidth="0.8" />
          <circle cx="9.5" cy="9.5" r="4" fill={c(i === 1 ? k.muted : k.accent)} />
        </g>
      ))}
      <path d="M0 134h100v14H0z" fill={c(k.surface)} />
      <path d="M0 134h100" stroke={c(k.line)} strokeWidth="0.8" />
      {[14, 32, 50, 68, 86].map((x) => (
        <circle key={x} cx={x} cy="141" r={x === 50 ? 3.4 : 2.2} fill={c(x === 50 ? k.accent : k.muted)} />
      ))}
    </svg>
  );
};

export const ThemeMirrors: React.FC = () => {
  const { language, tTithiFromKey, formatNumber } = useI18n();
  const [appearance, setAppearance] = useAppearance();
  const sky = useSettingsSky();
  const pick = (t: { or: string; hi: string; en: string }) => t[language];
  const clock = formatNumber(sky.sunrise.replace(/^0/, '').replace(/\s*[AP]M$/i, ''));
  const sunrise = pick({ or: `ସୂର୍ଯ୍ୟୋଦୟ ${clock}`, hi: `सूर्योदय ${clock}`, en: `Sunrise ${clock}` });
  return (
    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
      {THEMES.map((th) => {
        const active = appearance.theme === th.id;
        return (
          <button
            key={th.id}
            type="button"
            data-testid={`settings-theme-${th.id}`}
            aria-pressed={active}
            aria-label={pick(th.label)}
            onClick={() => setAppearance({ theme: th.id })}
            className="min-w-0 cursor-pointer text-center active:scale-[0.97]"
          >
            <span className={`relative block overflow-hidden rounded-2xl border-2 shadow-md ${active ? 'border-dj-accent ring-2 ring-dj-accent/40' : 'border-dj-line'}`}>
              <Mirror theme={th.id} sky={sky} tithi={tTithiFromKey(sky.tithiKey)} sunrise={sunrise} />
              {active && (
                <span className="absolute bottom-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-full bg-dj-accent text-dj-on-accent shadow">
                  <Check className="h-4 w-4" aria-hidden="true" />
                </span>
              )}
            </span>
            <span className={`mt-1.5 block text-sm leading-tight ${active ? 'font-bold text-dj-accent' : 'font-medium'}`}>{pick(th.label)}</span>
          </button>
        );
      })}
    </div>
  );
};

/** The four sizes on a slider, over a line of today's real Panchang that changes with it. */
export const TextSizer: React.FC = () => {
  const { language, tTithiFromKey, formatTime } = useI18n();
  const [appearance, setAppearance] = useAppearance();
  const sky = useSettingsSky();
  const pick = (t: { or: string; hi: string; en: string }) => t[language];
  const at = Math.max(0, TEXT_SIZES.findIndex((t) => t.id === appearance.textSize));
  const tithi = tTithiFromKey(sky.tithiKey);
  const until = limbUntilLabel(language, formatTime, sky.tithiUntil, sky.at.getTime());
  const letter = language === 'or' ? 'ଅ' : language === 'hi' ? 'अ' : 'A';
  return (
    <>
      <p data-testid="settings-text-sample" className="rounded-xl bg-dj-surface-2 px-3.5 py-3 text-base leading-relaxed">
        <b>{pick({ or: `ଏବେ ${tithi}`, hi: `अभी ${tithi}`, en: `Now ${tithi}` })}</b>
        {until && <span>, {until}</span>}
      </p>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="text-[1rem] font-semibold">{letter}</span>
        <input
          type="range"
          data-no-lens=""
          data-testid="settings-text-slider"
          min={0}
          max={TEXT_SIZES.length - 1}
          step={1}
          value={at}
          aria-label={pick({ or: 'ଅକ୍ଷର ଆକାର', hi: 'अक्षर का आकार', en: 'Text size' })}
          aria-valuetext={pick(TEXT_SIZES[at].label)}
          onChange={(e) => setAppearance({ textSize: TEXT_SIZES[Number(e.target.value)].id })}
          className="h-11 min-w-0 flex-1 cursor-pointer accent-[rgb(var(--dj-accent))]"
        />
        <span aria-hidden="true" className="text-[1.75rem] font-semibold leading-none">{letter}</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {TEXT_SIZES.map((ts, i) => (
          <button
            key={ts.id}
            type="button"
            data-testid={`settings-text-${ts.id}`}
            aria-pressed={i === at}
            onClick={() => setAppearance({ textSize: ts.id })}
            className={`min-h-[2.75rem] cursor-pointer rounded-xl px-1 text-sm leading-tight ${i === at ? 'bg-dj-accent/15 font-bold text-dj-accent' : 'text-dj-muted'}`}
          >
            {pick(ts.label)}
          </button>
        ))}
      </div>
    </>
  );
};
