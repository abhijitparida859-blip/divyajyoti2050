// "Right now" card of the Planner: the clock in words and digits, whether this moment is good, and behind
// one button the hora, Choghadiya, ghati, pala and prahar of this minute.
import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Compass, Gauge, Moon, Orbit, Sparkles, Sun } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { isPhoneOutsideIndianTime, onIndianClock } from '../../core/geo/indianClock';
import { watchSeen } from '../../core/perf/pageLife';
import { clockDigits, dayPeriodWord } from '../../core/todo/dayRing';
import { getVedicGhatiVighati, type DayWindows, type LiveAstroChronometry, type NowStatus } from '../../core/todo/todoPlanner';

export interface VedicWatchDetailsProps {
  windows: DayWindows;
  status: NowStatus;
  chronometry: LiveAstroChronometry;
  /** Second hand of the watch: true = glides, false = one step a second. */
  smoothSweep: boolean;
  onToggleSweep: () => void;
}

/** Every second while the pala and vipala are open and seen, else once a minute. */
function useCardClock(card: React.RefObject<HTMLElement | null>, seconds: boolean): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let iv = 0;
    let shown = -1;
    const look = () => {
      const d = new Date();
      const beat = Math.floor(d.getTime() / (seconds ? 1000 : 60_000));
      if (beat === shown) return;
      shown = beat;
      setNow(d);
    };
    const unwatch = watchSeen(card.current, (seen) => {
      window.clearInterval(iv);
      if (!seen) return;
      look();
      iv = window.setInterval(look, 1000);
    });
    return () => {
      unwatch();
      window.clearInterval(iv);
    };
  }, [card, seconds]);
  return now;
}

export const VedicWatchDetails: React.FC<VedicWatchDetailsProps> = ({ windows, status, chronometry, smoothSweep, onToggleSweep }) => {
  const [showDetails, setShowDetails] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const now = useCardClock(cardRef, showDetails);
  const { t, formatNumber, formatTime, language } = useI18n();
  const L = (orText: string, hiText: string, enText: string) => (language === 'or' ? orText : language === 'hi' ? hiText : enText);
  const ghatiData = getVedicGhatiVighati(onIndianClock(now), windows.sunrise);

  const activeWindowLabel =
    status.windowName === 'brahma'
      ? t('brahma_muhurta')
      : status.windowName === 'abhijit'
        ? t('abhijit')
        : status.windowName === 'vijaya'
          ? L('ବିଜୟ ମୁହୂର୍ତ୍ତ', 'विजय मुहूर्त', 'Vijaya Muhurta')
          : status.windowName === 'godhuli'
            ? L('ଗୋଧୂଳି ବେଳା', 'गोधूलि बेला', 'Godhuli Muhurta')
            : status.windowName === 'rahu'
              ? t('rahu_kaal')
              : status.windowName === 'yamaganda'
                ? t('yamaganda')
                : status.windowName === 'gulika'
                  ? t('gulika')
                  : t('ms_td_now_free');


  const curChog = chronometry.currentChoghadiya;
  const curHora = chronometry.currentHora;
  const tone = status.kind === 'auspicious' ? 'text-dj-good' : status.kind === 'inauspicious' ? 'text-dj-bad' : 'text-dj-info';

  return (
    <section ref={cardRef} data-testid="vedic-watch-now" className="dj-pl-card p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[0.9375rem] font-bold text-dj-text">{L('ଏହି ସମୟ', 'इस समय', 'Right now')}</h2>
          <p className={`text-[0.8125rem] font-semibold leading-snug ${tone}`}>
            {activeWindowLabel}
            {status.endsInMin > 0 &&
              ` · ${L(`ଆଉ ${formatNumber(status.endsInMin)} ମିନିଟ୍`, `${formatNumber(status.endsInMin)} मिनट और`, `${status.endsInMin} min more`)}`}
          </p>
        </div>
        <p className="shrink-0 text-right leading-none">
          <span className="dj-pl-num text-[1.625rem]">{formatNumber(clockDigits(now.getHours() * 60 + now.getMinutes()))}</span>
          <span className="mt-1 block text-[0.75rem] text-dj-muted">{dayPeriodWord(now.getHours(), language)}</span>
        </p>
      </div>
      {isPhoneOutsideIndianTime() && (
        <p data-testid="planner-clock-note" className="text-[0.75rem] leading-snug text-dj-muted">
          {L(
            'ଶୁଭ ଓ ଅଶୁଭ ସମୟ ଭାରତୀୟ ଘଡ଼ି ଅନୁସାରେ। କାମ ଓ ଆଲାର୍ମ ଆପଣଙ୍କ ଫୋନ୍‌ର ଘଡ଼ିରେ ଚାଲେ।',
            'शुभ और अशुभ समय भारतीय घड़ी से हैं। काम और अलार्म आपके फोन की घड़ी से चलते हैं।',
            'Good and bad times are in Indian time. Tasks and alarms go by the clock of your phone.'
          )}
        </p>
      )}
      <button
        type="button"
        data-testid="vedic-watch-details-btn"
        aria-expanded={showDetails}
        aria-controls="vedic-watch-details"
        onClick={() => setShowDetails((v) => !v)}
        className="dj-3d-press flex min-h-[2.75rem] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dj-line px-2 text-[0.8125rem] font-semibold text-dj-accent"
      >
        {showDetails
          ? L('ବିବରଣୀ ଲୁଚାନ୍ତୁ', 'विवरण छिपाएँ', 'Hide details')
          : L('ହୋରା, ଚୌଘଡ଼ିଆ, ଘଡ଼ି, ପ୍ରହର', 'होरा, चौघड़िया, घटी, प्रहर', 'Hora, Choghadiya, Ghati, Prahar')}
        <ChevronDown className={`h-4 w-4 transition-transform ${showDetails ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <div id="vedic-watch-details" hidden={!showDetails} className="space-y-2.5">
          {/* Live Planetary Hora + Live Choghadiya */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-dj-line bg-dj-bg/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.6875rem] uppercase tracking-wider text-dj-accent flex items-center gap-1 font-bold">
                  <Orbit className="w-3.5 h-3.5" />
                  {L('ବର୍ତ୍ତମାନ ଗ୍ରହ ହୋରା', 'वर्तमान ग्रह होरा', 'Active Planetary Hora')}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-bold ${
                    curHora.kind === 'auspicious'
                      ? 'bg-dj-good/15 text-dj-good'
                      : curHora.kind === 'inauspicious'
                        ? 'bg-dj-bad/15 text-dj-bad'
                        : 'bg-dj-info/15 text-dj-info'
                  }`}
                >
                  {curHora.planet[language] || curHora.planet.en}
                </span>
              </div>
              <div className="text-[0.6875rem] text-dj-text mt-1">
                {formatTime(curHora.startTime)} – {formatTime(curHora.endTime)}
              </div>
              <p className="text-[0.6875rem] text-dj-muted mt-1 leading-snug line-clamp-2">
                {curHora.guidance[language] || curHora.guidance.en}
              </p>
            </div>

            <div className="rounded-2xl border border-dj-line bg-dj-bg/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.6875rem] uppercase tracking-wider text-dj-good flex items-center gap-1 font-bold">
                  <Compass className="w-3.5 h-3.5" />
                  {L('ବର୍ତ୍ତମାନ ଚୌଘଡ଼ିଆ', 'वर्तमान चौघड़िया', 'Active Choghadiya')}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-bold ${
                    curChog.kind === 'auspicious'
                      ? 'bg-dj-good/15 text-dj-good'
                      : curChog.kind === 'inauspicious'
                        ? 'bg-dj-bad/15 text-dj-bad'
                        : 'bg-dj-accent/15 text-dj-accent'
                  }`}
                >
                  {curChog.name[language] || curChog.name.en}
                </span>
              </div>
              <div className="text-[0.6875rem] text-dj-text mt-1">
                {formatTime(curChog.startTime)} – {formatTime(curChog.endTime)}
              </div>
              <p className="text-[0.6875rem] text-dj-muted mt-1 leading-snug line-clamp-2">
                {curChog.guidance[language] || curChog.guidance.en}
              </p>
            </div>
          </div>

          {/* Authentic Surya Siddhanta Ghati (24m) / Pala-Vighati (24s) + Vipala (0.4s) / Prahara / Sunrise */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-2xl border border-dj-line bg-dj-bg/40 p-2.5">
              <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted flex items-center gap-1">
                <Sun className="w-3 h-3 text-dj-accent" />
                {L('ଘଡ଼ି (୨୪ମି)', 'घटी (२४मि)', 'Ghati (24m)')}
              </div>
              <div className="mt-0.5 text-base font-bold text-dj-accent tabular-nums">
                {formatNumber(ghatiData.ghati)} / {formatNumber(60)}
              </div>
            </div>

            <div
              data-testid="vedic-pala-vighati-card"
              className="rounded-2xl border border-dj-line bg-dj-bg/40 p-2.5"
            >
              <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted flex items-center gap-1">
                <Moon className="w-3 h-3 text-dj-info" />
                {L('ପଳ / ବିଘଟୀ (୨୪ସେ)', 'पल / विघटी (२४से)', 'Pala / Vighati (24s)')}
              </div>
              <div className="mt-0.5 flex items-baseline justify-between gap-1">
                <span className="text-base font-bold text-dj-info tabular-nums">
                  {formatNumber(ghatiData.pala)} / {formatNumber(60)}
                </span>
                <span className="text-[0.6875rem] font-semibold text-dj-muted tabular-nums">
                  {L('ବିପଳ', 'विपल', 'Vip')}: {formatNumber(ghatiData.vipala)}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-dj-line bg-dj-bg/40 p-2.5">
              <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-dj-good" />
                {L('ପ୍ରହର', 'प्रहर', 'Prahara')}
              </div>
              <div className="mt-0.5 text-base font-bold text-dj-good tabular-nums">
                {formatNumber(chronometry.prahara)} / {formatNumber(8)}
              </div>
            </div>

            <div className="rounded-2xl border border-dj-line bg-dj-bg/40 p-2.5">
              <div className="text-[0.6875rem] uppercase tracking-wider text-dj-muted flex items-center justify-between">
                <span>{L('ସୂର୍ଯ୍ୟୋଦୟ', 'सूर्योदय', 'Sunrise')}</span>
                <span className="text-dj-accent">{formatNumber(chronometry.dayProgressPct)}%</span>
              </div>
              <div className="mt-0.5 text-sm font-bold text-dj-text">
                {formatTime(windows.sunrise)}
              </div>
              <div className="mt-1 h-1 rounded-full bg-dj-line overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-yellow-300 rounded-full"
                  style={{ width: `${chronometry.dayProgressPct}%` }}
                />
              </div>
            </div>
          </div>


        <button
          type="button"
          data-testid="vedic-watch-sweep"
          aria-pressed={smoothSweep}
          onClick={onToggleSweep}
          className="flex min-h-[2.75rem] w-full cursor-pointer items-center gap-2 rounded-xl border border-dj-line px-3 text-left text-[0.8125rem] font-semibold text-dj-text"
        >
          <Gauge className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
          <span className="flex-1">{L('ସେକେଣ୍ଡ କଣ୍ଟା', 'सेकंड की सुई', 'Second hand')}</span>
          <span className="text-dj-accent">
            {smoothSweep ? L('ଏକାଧାରରେ ଚାଲେ', 'लगातार चलती है', 'Glides') : L('ଟିକ୍ ଟିକ୍ ଚାଲେ', 'टिक-टिक चलती है', 'Ticks')}
          </span>
        </button>
      </div>
    </section>
  );
};
