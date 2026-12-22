// "Mera Aasmaan": the first page of Settings. The sky of this minute over the shrine of the user's
// state, the profile, four things changed with one touch, the state of the backup and four picture
// tiles. The pages behind the tiles are in SettingsSheet.tsx, the list of settings in settingsIndex.ts.
import React, { useState } from 'react';
import { BellRing, ChevronRight, Languages, Palette, Pencil, Search, ShieldAlert, ShieldCheck, Type, X } from 'lucide-react';
import { useI18n, type Language } from '../../localization/i18n';
import type { UserAccount } from '../../core/commerce/entitlementService';
import { getRingtoneById } from '../../core/audio/sacredRingtoneEngine';
import { TEXT_SIZES, THEMES, useAppearance } from '../../core/ui/appearance';
import { shrineOf } from '../home/sky/shrinePicture';
import { BellPicker, useBellSound } from './BellPicker';
import { ProfileFace, isUnnamed, signOf } from './ProfileFace';
import { SkyPage } from './SkyPage';
import { greetingAt, stateLabel, useSettingsSky } from './settingsSky';
import { SETTINGS_PAGES, searchSettings, type SettingId, type SettingsPageId, type Tri } from './settingsIndex';

type Quick = 'language' | 'theme' | 'text' | 'sound';

interface Props {
  account: UserAccount;
  city: string;
  languages: ReadonlyArray<{ id: Language; native: string }>;
  facts: Record<SettingsPageId, string>;
  backup: { ok: boolean; title: string; note: string };
  hidden: ReadonlySet<SettingId>;
  /** Another window or page lies over this one. */
  covered: boolean;
  onProfile: () => void;
  onOpen: (page: SettingsPageId, setting?: SettingId) => void;
  onClose: () => void;
}

export const SettingsHome: React.FC<Props> = ({ account, city, languages, facts, backup, hidden, covered, onProfile, onOpen, onClose }) => {
  const { language, setLanguage, formatTime } = useI18n();
  const [appearance, setAppearance] = useAppearance();
  const sky = useSettingsSky();
  const sound = useBellSound();
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [quick, setQuick] = useState<Quick | null>(null);
  const pick = (t: Tri) => t[language];

  const unnamed = isUnnamed(account);
  const theme = THEMES.find((t) => t.id === appearance.theme) || THEMES[0];
  const size = TEXT_SIZES.find((t) => t.id === appearance.textSize) || TEXT_SIZES[1];
  const state = sky.stateEn ? pick(stateLabel(sky.stateEn)) : '';
  const hits = searchSettings(query).filter((h) => !hidden.has(h.id));
  const shrine = sky.stateEn ? shrineOf(sky.stateEn) : null;

  const chips: { id: Quick; icon: React.ReactNode; now: string; label: string }[] = [
    { id: 'language', icon: <Languages className="h-5 w-5" />, now: languages.find((l) => l.id === language)?.native ?? '', label: pick({ or: 'ଭାଷା', hi: 'भाषा', en: 'Language' }) },
    { id: 'theme', icon: <Palette className="h-5 w-5" />, now: pick(theme.label), label: pick({ or: 'ରଙ୍ଗ', hi: 'रंग', en: 'Colour' }) },
    { id: 'text', icon: <Type className="h-5 w-5" />, now: pick(size.label), label: pick({ or: 'ଅକ୍ଷର', hi: 'अक्षर', en: 'Letters' }) },
    { id: 'sound', icon: <BellRing className="h-5 w-5" />, now: getRingtoneById(sound).name[language], label: pick({ or: 'ଧ୍ୱନି', hi: 'ध्वनि', en: 'Sound' }) },
  ];
  const small = (on: boolean) => `min-h-[2.75rem] cursor-pointer rounded-xl border px-1.5 text-sm leading-tight ${on ? 'border-dj-accent bg-dj-accent/15 font-bold' : 'border-dj-line bg-dj-bg'}`;

  const TILE_PICTURE: Record<Exclude<SettingsPageId, 'data'>, React.ReactNode> = {
    place: shrine ? <img src={shrine.href} alt="" className="h-full w-auto max-w-full object-contain object-bottom" /> : <span className="h-full" />,
    look: (
      <span className="flex h-full w-full items-end justify-between pb-3.5 pl-3.5 pr-1.5">
        {THEMES.map((t) => (
          <span key={t.id} className="h-10 w-[8%] max-w-[0.75rem] rounded-full border border-white/45" style={{ background: `linear-gradient(${t.swatch.bg} 58%, ${t.swatch.accent} 58%)` }} />
        ))}
      </span>
    ),
    notify: <img src="/textures/graha/surya.webp" alt="" className="h-[150%] w-auto max-w-none translate-x-3 translate-y-[34%] self-end" />,
    help: <img src="/textures/mala/diya.webp" alt="" style={{ maskImage: 'linear-gradient(transparent 18%, #000 52%)', WebkitMaskImage: 'linear-gradient(transparent 18%, #000 52%)' }} className="h-[215%] w-auto max-w-none translate-x-8 translate-y-[29%] self-end" />,
  };

  return (
    <SkyPage
      language={language}
      title={pick({ or: 'ସେଟିଂସ୍', hi: 'सेटिंग्स', en: 'Settings' })}
      sky={sky}
      testId="dj-settings-sheet"
      height="min(17.5rem, 38vh)"
      greeting={pick(greetingAt(sky.now))}
      paused={covered}
      onClose={onClose}
      action={{
        label: pick({ or: 'ସେଟିଂ ଖୋଜନ୍ତୁ', hi: 'सेटिंग खोजें', en: 'Find a setting' }),
        icon: searching ? <X className="h-5 w-5" aria-hidden="true" /> : <Search className="h-5 w-5" aria-hidden="true" />,
        testId: 'settings-search-open',
        pressed: searching,
        onClick: () => {
          setSearching(!searching);
          setQuery('');
        },
      }}
    >
      <button type="button" data-testid="settings-profile" onClick={onProfile} className="flex w-full cursor-pointer items-start gap-3.5 px-1 text-left">
        <span className="-mt-7">
          <ProfileFace language={language} name={unnamed ? '' : account.displayName} photo={account.photoDataUrl} sign={signOf(account.avatarPresetId)} stateEn={sky.stateEn} size="5.5rem" />
        </span>
        <span className="min-w-0 flex-1 pt-3">
          <span className="block break-words text-xl font-bold leading-tight">{unnamed ? pick({ or: 'ନିଜ ନାମ ଲେଖନ୍ତୁ', hi: 'अपना नाम लिखें', en: 'Add your name' }) : account.displayName}</span>
          <span className="mt-0.5 block text-sm leading-snug text-dj-muted">
            {sky.place ? (
              <>
                {[city, state].filter((x, i, all) => x && all.indexOf(x) === i).join(', ')}
                <span className="block">{pick({ or: 'ସୂର୍ଯ୍ୟୋଦୟ', hi: 'सूर्योदय', en: 'Sunrise' })} {formatTime(sky.sunrise)}</span>
              </>
            ) : (
              pick({ or: 'ସହର ଏପର୍ଯ୍ୟନ୍ତ ବଛାଯାଇନାହିଁ', hi: 'शहर अभी चुना नहीं गया', en: 'No city chosen yet' })
            )}
          </span>
        </span>
        <span aria-hidden="true" className="mt-3.5 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-dj-accent text-dj-on-accent shadow">
          <Pencil className="h-5 w-5" />
        </span>
      </button>

      {searching && (
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-dj-muted" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            data-testid="settings-search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder={pick({ or: 'ସେଟିଂ ଖୋଜନ୍ତୁ', hi: 'सेटिंग खोजें', en: 'Find a setting' })}
            aria-label={pick({ or: 'ସେଟିଂ ଖୋଜନ୍ତୁ', hi: 'सेटिंग खोजें', en: 'Find a setting' })}
            className="min-h-[3rem] w-full rounded-2xl border border-dj-line bg-dj-surface pl-11 pr-4 text-base text-dj-text outline-none placeholder:text-dj-muted focus:border-dj-accent"
          />
        </div>
      )}

      {query.trim() ? (
        <div data-testid="settings-hits" className="mt-3 space-y-2">
          {hits.map((h) => (
            <button
              key={h.id}
              type="button"
              data-testid={`settings-hit-${h.id}`}
              onClick={() => onOpen(h.page, h.id)}
              className="dj-3d-press flex min-h-[3.5rem] w-full cursor-pointer items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-4 py-2.5 text-left"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-base font-medium leading-snug">{pick(h.label)}</span>
                <span className="block text-sm text-dj-muted">{pick(SETTINGS_PAGES.find((p) => p.id === h.page)!.title)}</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />
            </button>
          ))}
          {!hits.length && (
            <p className="rounded-2xl bg-dj-surface-2 p-4 text-center text-sm text-dj-muted">
              {pick({ or: 'ଏପରି ସେଟିଂ ମିଳିଲା ନାହିଁ।', hi: 'ऐसी कोई सेटिंग नहीं मिली।', en: 'No such setting found.' })}
            </p>
          )}
        </div>
      ) : (
        <div data-testid="settings-cards" className="mt-4 space-y-3">
          {/* One touch: the choices open right below */}
          <div className="rounded-2xl border border-dj-line bg-dj-surface p-1.5">
            <div className="grid grid-cols-4 gap-1">
              {chips.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  data-testid={`settings-quick-${c.id}`}
                  aria-expanded={quick === c.id}
                  onClick={() => setQuick(quick === c.id ? null : c.id)}
                  className={`flex min-h-[5.25rem] min-w-0 cursor-pointer flex-col items-center rounded-xl px-0.5 py-2 text-center ${quick === c.id ? 'bg-dj-accent/15' : ''}`}
                >
                  <span className="text-dj-accent" aria-hidden="true">{c.icon}</span>
                  <span className="mt-1 line-clamp-2 w-full text-xs font-bold leading-tight">{c.now}</span>
                  <span className="mt-auto pt-0.5 text-[0.6875rem] leading-tight text-dj-muted">{c.label}</span>
                </button>
              ))}
            </div>
            {quick && (
              <div data-testid="settings-quick-tray" className="px-1.5 pb-1.5 pt-2.5">
                {quick === 'language' && (
                  <div className="grid grid-cols-3 gap-2">
                    {languages.map((l) => (
                      <button key={l.id} type="button" data-no-translit="true" data-testid={`settings-quick-language-${l.id}`} aria-pressed={language === l.id} onClick={() => setLanguage(l.id)} className={small(language === l.id)}>
                        {l.native}
                      </button>
                    ))}
                  </div>
                )}
                {quick === 'theme' && (
                  <div className="flex flex-wrap justify-center gap-2">
                    {THEMES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        data-testid={`settings-quick-theme-${t.id}`}
                        aria-pressed={appearance.theme === t.id}
                        aria-label={pick(t.label)}
                        onClick={() => setAppearance({ theme: t.id })}
                        className={`h-11 w-11 cursor-pointer rounded-full border-2 p-0.5 ${appearance.theme === t.id ? 'border-dj-accent' : 'border-dj-line'}`}
                      >
                        <span className="block h-full w-full rounded-full" style={{ background: `linear-gradient(135deg, ${t.swatch.bg} 0 52%, ${t.swatch.accent} 52% 100%)` }} />
                      </button>
                    ))}
                  </div>
                )}
                {quick === 'text' && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {TEXT_SIZES.map((t) => (
                      <button key={t.id} type="button" data-testid={`settings-quick-text-${t.id}`} aria-pressed={appearance.textSize === t.id} onClick={() => setAppearance({ textSize: t.id })} className={small(appearance.textSize === t.id)}>
                        {pick(t.label)}
                      </button>
                    ))}
                  </div>
                )}
                {quick === 'sound' && <BellPicker language={language} idPrefix="settings-quick-bell" />}
              </div>
            )}
          </div>

          {/* The state of the backup leads to the account page */}
          <button
            type="button"
            data-testid="settings-card-data"
            onClick={() => onOpen('data')}
            className={`flex min-h-[4rem] w-full cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left ${backup.ok ? 'border-dj-good/40 bg-dj-good/10' : 'border-dj-line bg-dj-surface'}`}
          >
            {backup.ok ? <ShieldCheck className="h-7 w-7 shrink-0 text-dj-good" aria-hidden="true" /> : <ShieldAlert className="h-7 w-7 shrink-0 text-dj-accent" aria-hidden="true" />}
            <span className="min-w-0 flex-1">
              <span className="block text-base font-semibold leading-snug">{backup.title}</span>
              <span data-testid="settings-fact-data" className="block text-sm leading-snug text-dj-muted">{backup.note}</span>
              <span className="block text-sm font-semibold leading-snug text-dj-accent">{pick(SETTINGS_PAGES.find((p) => p.id === 'data')!.title)}</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />
          </button>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SETTINGS_PAGES.filter((p) => p.id !== 'data').map((p) => (
              <button
                key={p.id}
                type="button"
                data-testid={`settings-card-${p.id}`}
                onClick={() => onOpen(p.id)}
                className={`dj-set-tile dj-set-tile-${p.id} flex min-h-[10rem] min-w-0 cursor-pointer flex-col overflow-hidden rounded-3xl text-left active:scale-[0.98]`}
              >
                <span className="block px-3.5 pt-3">
                  <span className="block text-base font-bold leading-tight">{pick(p.title)}</span>
                  <span data-testid={`settings-fact-${p.id}`} className="mt-1 block text-sm leading-snug text-white/92">{facts[p.id]}</span>
                </span>
                {/* The picture has a strip of its own, so words never lie on it */}
                <span aria-hidden="true" className="mt-auto flex h-[4.5rem] w-full shrink-0 items-end justify-end overflow-hidden pr-2">
                  {TILE_PICTURE[p.id as Exclude<SettingsPageId, 'data'>]}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </SkyPage>
  );
};
