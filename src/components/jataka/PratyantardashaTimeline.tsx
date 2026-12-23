import { dateText } from '../../core/jataka/jataka_localization';
import React, { useEffect, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { DashaPeriod, PlanetName } from '../../types/jataka';
import { getDashaPhala } from '../../core/jataka/yearly_forecast_engine';
import { Clock, ChevronDown, ChevronRight, Sparkles, BookOpen } from 'lucide-react';
import { LockCard, useToolOpen } from '../commerce/ToolLock';

interface Props {
  dashas: DashaPeriod[];
  currentDasha: {
    mahadasha: PlanetName;
    antardasha: PlanetName;
    pratyantardasha?: PlanetName;
    sookshmasha?: PlanetName;
    pranadasha?: PlanetName;
    startDate: string;
    endDate: string;
    progressPercentage: number;
  };
}

export const PratyantardashaTimeline: React.FC<Props> = ({ dashas, currentDasha }) => {
  const { formatNumber, tGraha, language } = useI18n();
  // Free: Mahadasha and Antardasha; Pratyantar and below are behind the lock
  const deepOpen = useToolOpen('kundali:dasha');
  const [expandedMaha, setExpandedMaha] = useState<string | null>(currentDasha.mahadasha);
  const [expandedAntar, setExpandedAntar] = useState<string | null>(
    `${currentDasha.mahadasha}_${currentDasha.antardasha}`
  );
  // The running chain is already spelled out at the top, so the deepest level starts folded
  const [expandedPrat, setExpandedPrat] = useState<string | null>(null);
  const [expandedSookshma, setExpandedSookshma] = useState<string | null>(null);

  useEffect(() => {
    setExpandedMaha(currentDasha.mahadasha);
    setExpandedAntar(`${currentDasha.mahadasha}_${currentDasha.antardasha}`);
    setExpandedPrat(null);
    setExpandedSookshma(null);
  }, [currentDasha.mahadasha, currentDasha.antardasha, currentDasha.pratyantardasha]);

  const now = Date.now();
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const parseDashDateMs = (isoStr: string): number =>
    isoStr.includes('T') ? new Date(isoStr).getTime() : new Date(`${isoStr}T00:00:00+05:30`).getTime();

  const isPeriodActiveNow = (period: DashaPeriod): boolean => {
    const s = period.startMs ?? parseDashDateMs(period.startDate);
    const e = period.endMs ?? parseDashDateMs(period.endDate);
    return now >= s && now < e;
  };

  const tierLabels = {
    maha: pick({ en: 'Mahadasha', hi: 'महादशा', or: 'ମହାଦଶା' }),
    antar: pick({ en: 'Antardasha', hi: 'अन्तर्दशा', or: 'ଅନ୍ତର୍ଦଶା' }),
    pratyantar: pick({ en: 'Pratyantardasha', hi: 'प्रत्यन्तर्दशा', or: 'ପ୍ରତ୍ୟନ୍ତର୍ଦଶା' }),
    sookshma: pick({ en: 'Sookshmasha', hi: 'सूक्ष्मदशा', or: 'ସୂକ୍ଷ୍ମଦଶା' }),
    prana: pick({ en: 'Pranadasha', hi: 'प्राणदशा', or: 'ପ୍ରାଣଦଶା' }),
    yrs: pick({ en: 'yrs', hi: 'वर्ष', or: 'ବର୍ଷ' }),
    to: pick({ en: 'to', hi: 'से', or: 'ଠାରୁ' }),
    active: pick({ en: 'ACTIVE', hi: 'सक्रिय', or: 'ସକ୍ରିୟ' }),
    today: pick({ en: 'TODAY', hi: 'वर्तमान', or: 'ଆଜି' }),
    live: pick({ en: 'LIVE CURRENT', hi: 'वर्तमान दशा', or: 'ବର୍ତ୍ତମାନ ଚଳିତ' }),
    phala: pick({ en: 'Phala', hi: 'फल', or: 'ଫଳ' })
  };

  return (
    <div className="bg-dj-surface-2/85 border border-dj-accent/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-6">
      <div className="border-b border-dj-line pb-4">
        <h3 className="text-base font-bold text-dj-text flex items-center gap-2 font-serif">
          <Clock className="w-5 h-5 text-dj-accent" />
          <span>{pick({
            en: '5-Tier Vimshottari Dasha Explorer',
            hi: 'पंचस्तरीय विंशोत्तरी दशा चक्र',
            or: 'ପଞ୍ଚସ୍ତରୀୟ ବିଂଶୋତ୍ତରୀ ଦଶା କ୍ରମ'
          })}</span>
        </h3>
        <p className="text-xs text-dj-muted mt-1">
          {pick({
            en: 'Complete 120-Year Natural Lifecycle: Mahadasha ➔ Antardasha ➔ Pratyantardasha ➔ Sookshmasha ➔ Pranadasha.',
            hi: 'संपूर्ण १२० वर्षीय चक्र: महादशा ➔ अन्तर्दशा ➔ प्रत्यन्तर्दशा ➔ सूक्ष्मदशा ➔ प्राणदशा।',
            or: 'ସମ୍ପୂର୍ଣ୍ଣ ୧୨୦ ବର୍ଷୀୟ ଦଶା ଚକ୍ର: ମହାଦଶା ➔ ଅନ୍ତର୍ଦଶା ➔ ପ୍ରତ୍ୟନ୍ତର୍ଦଶା ➔ ସୂକ୍ଷ୍ମଦଶା ➔ ପ୍ରାଣଦଶା।'
          })}
        </p>
      </div>

      {/* Active Current Dasha Live Card */}
      <div className="bg-gradient-to-r from-dj-accent/20 via-dj-surface to-dj-surface border border-dj-accent/40 rounded-2xl p-4 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-[0.6875rem] font-bold text-dj-accent uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-dj-accent" />
            <span>{pick({
              en: 'Active Planetary Period Right Now',
              hi: 'वर्तमान सक्रिय ग्रह दशा',
              or: 'ବର୍ତ୍ତମାନ ଚଳିତ ଗ୍ରହ ଦଶା'
            })}</span>
          </span>
          <span className="text-[0.6875rem] bg-dj-info/20 text-dj-info border border-dj-info/30 px-2.5 py-0.5 rounded-full font-black">
            {tierLabels.live}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-sm sm:text-lg font-black text-dj-text mb-2">
          <span className="text-dj-accent">{tGraha(currentDasha.mahadasha)} ({tierLabels.maha})</span>
          <span className="text-dj-muted">➔</span>
          <span className="text-dj-info">{tGraha(currentDasha.antardasha)} ({tierLabels.antar})</span>
          {deepOpen && currentDasha.pratyantardasha && (
            <>
              <span className="text-dj-muted">➔</span>
              <span className="text-dj-good">{tGraha(currentDasha.pratyantardasha)} ({tierLabels.pratyantar})</span>
            </>
          )}
          {deepOpen && currentDasha.sookshmasha && (
            <>
              <span className="text-dj-muted">➔</span>
              <span className="text-dj-info">{tGraha(currentDasha.sookshmasha)} ({tierLabels.sookshma})</span>
            </>
          )}
          {deepOpen && currentDasha.pranadasha && (
            <>
              <span className="text-dj-muted">➔</span>
              <span className="text-dj-bad">{tGraha(currentDasha.pranadasha)} ({tierLabels.prana})</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-dj-muted font-mono">
          <span>{formatNumber(dateText(currentDasha.startDate, language))} — {formatNumber(dateText(currentDasha.endDate, language))}</span>
          <span className="text-dj-accent font-bold">{formatNumber(currentDasha.progressPercentage)}%</span>
        </div>
      </div>

      {/* Dasha Phala: Maha + Antar lord predictions (tri-lingual) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-dj-accent/30 bg-dj-accent/10 p-3.5">
          <div className="text-xs font-black text-dj-accent flex items-center gap-1.5 mb-1">
            <BookOpen className="w-3.5 h-3.5" /> {tGraha(currentDasha.mahadasha)} {tierLabels.maha} {tierLabels.phala}
          </div>
          <div className="text-xs text-dj-text leading-relaxed">{getDashaPhala(currentDasha.mahadasha)[language]}</div>
        </div>
        <div className="rounded-2xl border border-dj-info/30 bg-dj-info/10 p-3.5">
          <div className="text-xs font-black text-dj-info flex items-center gap-1.5 mb-1">
            <BookOpen className="w-3.5 h-3.5" /> {tGraha(currentDasha.antardasha)} {tierLabels.antar} {tierLabels.phala}
          </div>
          <div className="text-xs text-dj-text leading-relaxed">{getDashaPhala(currentDasha.antardasha)[language]}</div>
        </div>
      </div>

      {/* 5-Level Expandable Dasha Tree */}
      <div className="space-y-2">
        {dashas.map(maha => {
          const isMahaActive = maha.planet === currentDasha.mahadasha;
          const isMahaOpen = expandedMaha === maha.planet;

          return (
            <div
              key={maha.planet}
              className={`rounded-2xl border transition-colors overflow-hidden ${
                isMahaActive
                  ? 'border-dj-accent/60 bg-dj-surface/95 shadow-md ring-1 ring-dj-accent/30'
                  : 'border-dj-line/80 bg-dj-surface/70'
              }`}
            >
              {/* Mahadasha Header Row */}
              <button
                type="button"
                onClick={() => setExpandedMaha(isMahaOpen ? null : maha.planet)}
                className="w-full p-3.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-dj-text/5 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  {isMahaOpen ? (
                    <ChevronDown className="w-4 h-4 text-dj-accent shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-dj-muted shrink-0" />
                  )}
                  <span className={`text-sm font-black ${isMahaActive ? 'text-dj-accent' : 'text-dj-text'}`}>
                    {tGraha(maha.planet)} {tierLabels.maha}
                  </span>
                  {isMahaActive && (
                    <span className="text-[0.6875rem] bg-dj-accent text-dj-on-accent px-2 py-0.5 rounded font-black uppercase">
                      {tierLabels.active}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs font-mono text-dj-muted">
                  <span>{formatNumber(maha.durationYears)} {tierLabels.yrs}</span>
                  <span className="text-dj-muted">{formatNumber(dateText(maha.startDate, language))} ~ {formatNumber(dateText(maha.endDate, language))}</span>
                </div>
              </button>

              {/* Antardashas List (Level 2) */}
              {isMahaOpen && maha.subDashas && (
                <div className="border-t border-dj-line/80 bg-dj-surface-2/50 p-2 sm:p-3 space-y-2">
                  {maha.subDashas.map(antar => {
                    const antarKey = `${maha.planet}_${antar.planet}`;
                    const isAntarActive = isMahaActive && antar.planet === currentDasha.antardasha;
                    const isAntarOpen = expandedAntar === antarKey;

                    return (
                      <div
                        key={antar.planet}
                        className={`rounded-xl border transition-colors ${
                          isAntarActive
                            ? 'border-dj-info/60 bg-dj-info/10'
                            : 'border-dj-line/60 bg-dj-surface/50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedAntar(isAntarOpen ? null : antarKey)}
                          className="w-full p-2.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-dj-text/5 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2 pl-1 sm:pl-2">
                            {isAntarOpen ? (
                              <ChevronDown className="w-3.5 h-3.5 text-dj-info shrink-0" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-dj-muted shrink-0" />
                            )}
                            <span className={`text-xs font-bold ${isAntarActive ? 'text-dj-info' : 'text-dj-text'}`}>
                              {tGraha(antar.planet)} {tierLabels.antar}
                            </span>
                            {isAntarActive && (
                              <span className="text-[0.6875rem] bg-dj-info text-dj-on-accent px-1.5 py-0.5 rounded font-black uppercase">
                                {tierLabels.active}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-[0.6875rem] font-mono text-dj-muted">
                            <span>{formatNumber(antar.durationYears)} {tierLabels.yrs}</span>
                            <span className="text-dj-muted">{formatNumber(dateText(antar.startDate, language))} — {formatNumber(dateText(antar.endDate, language))}</span>
                          </div>
                        </button>

                        {/* Pratyantardashas (Level 3) + Interactive Sookshma/Prana (Tiers 4-5) */}
                        {isAntarOpen && !deepOpen && <LockCard id="kundali:dasha" className="m-2" />}
                        {isAntarOpen && deepOpen && antar.subDashas && (
                          <div className="border-t border-dj-line/60 bg-dj-surface/80 p-2 space-y-2">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 font-mono text-xs">
                              {antar.subDashas.map(prat => {
                                const pratKey = `${antarKey}_${prat.planet}`;
                                const isPratActive = isAntarActive && isPeriodActiveNow(prat);
                                const isPratOpen = expandedPrat === pratKey;

                                return (
                                  <button
                                    key={prat.planet}
                                    type="button"
                                    onClick={() => {
                                      setExpandedPrat(isPratOpen ? null : pratKey);
                                      setExpandedSookshma(null);
                                    }}
                                    className={`p-2.5 rounded-lg border flex items-center justify-between text-left transition-colors cursor-pointer ${
                                      isPratActive
                                        ? 'border-dj-good/70 bg-dj-good/10 text-dj-good ring-1 ring-dj-good/40'
                                        : isPratOpen
                                        ? 'border-dj-info/60 bg-dj-info/10 text-dj-info'
                                        : 'border-dj-line/70 bg-dj-surface-2/50 text-dj-muted hover:border-dj-line'
                                    }`}
                                  >
                                    <div>
                                      <span className="font-bold font-sans flex items-center gap-1">
                                        {isPratOpen ? <ChevronDown className="w-3 h-3 text-dj-info" /> : <ChevronRight className="w-3 h-3 text-dj-muted" />}
                                        {tGraha(prat.planet)}
                                      </span>
                                      <span className="text-[0.6875rem] text-dj-muted block mt-0.5">{formatNumber(dateText(prat.startDate, language))}</span>
                                      <span className="text-[0.6875rem] text-dj-info/90 block font-sans mt-0.5">
                                        {pick({ en: 'Tap for 9 Sookshma / 81 Prana', hi: '९ सूक्ष्म / ८१ प्राण देखें', or: '୯ ସୂକ୍ଷ୍ମ / ୮୧ ପ୍ରାଣ ଦେଖନ୍ତୁ' })}
                                      </span>
                                    </div>
                                    <div className="text-right">
                                      <span className="text-[0.6875rem] text-dj-muted block">{formatNumber(dateText(prat.endDate, language))}</span>
                                      {isPratActive && (
                                        <span className="inline-block mt-1 text-[0.6875rem] bg-dj-good text-dj-on-accent px-1.5 py-0.5 rounded font-black">
                                          {tierLabels.today}
                                        </span>
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>

                            {/* Expanded Level 4 (Sookshmasha) & Level 5 (Pranadasha) Drawer */}
                            {antar.subDashas.map(prat => {
                              const pratKey = `${antarKey}_${prat.planet}`;
                              if (expandedPrat !== pratKey || !prat.subDashas) return null;
                              return (
                                <div key={`${pratKey}_drawer`} className="rounded-xl border border-dj-info/35 bg-dj-surface p-3 space-y-2">
                                  <div className="text-[0.6875rem] font-bold text-dj-info flex flex-wrap items-center justify-between gap-1.5">
                                    <span className="leading-snug">
                                      {tGraha(maha.planet)} ➔ {tGraha(antar.planet)} ➔ {tGraha(prat.planet)} • {tierLabels.sookshma} ({formatNumber(prat.subDashas.length)})
                                    </span>
                                    <span className="text-[0.6875rem] text-dj-muted font-mono">
                                      {formatNumber(dateText(prat.startDate, language))} — {formatNumber(dateText(prat.endDate, language))}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                                    {prat.subDashas.map(sookshma => {
                                      const sKey = `${pratKey}_${sookshma.planet}`;
                                      const isSActive = isAntarActive && isPeriodActiveNow(sookshma);
                                      const isSOpen = expandedSookshma === sKey;
                                      return (
                                        <div key={sookshma.planet} className="space-y-1">
                                          <button
                                            type="button"
                                            onClick={() => setExpandedSookshma(isSOpen ? null : sKey)}
                                            className={`w-full p-2 rounded-lg border text-left text-[0.6875rem] transition-colors cursor-pointer flex items-center justify-between ${
                                              isSActive
                                                ? 'border-dj-info bg-dj-info/10 text-dj-info font-bold'
                                                : 'border-dj-line bg-dj-surface/70 text-dj-muted hover:border-dj-info/40'
                                            }`}
                                          >
                                            <span className="flex items-center gap-1">
                                              {isSOpen ? <ChevronDown className="w-3 h-3 text-dj-bad" /> : <ChevronRight className="w-3 h-3 text-dj-muted" />}
                                              {tGraha(sookshma.planet)}
                                            </span>
                                            <span className="font-mono text-[0.6875rem] text-dj-muted">{formatNumber(dateText(sookshma.startDate, language))}</span>
                                          </button>
                                          {isSOpen && sookshma.subDashas && (
                                            <div className="rounded-lg border border-dj-bad/30 bg-dj-bad/10 p-2 space-y-1">
                                              <div className="text-[0.6875rem] font-bold text-dj-bad">{tierLabels.prana}</div>
                                              {sookshma.subDashas.map(prana => {
                                                const isPActive = isSActive && isPeriodActiveNow(prana);
                                                return (
                                                  <div
                                                    key={prana.planet}
                                                    className={`flex items-center justify-between text-[0.6875rem] px-1.5 py-0.5 rounded ${
                                                      isPActive ? 'bg-dj-bad/25 text-dj-bad font-bold' : 'text-dj-muted'
                                                    }`}
                                                  >
                                                    <span>{tGraha(prana.planet)}</span>
                                                    <span className="font-mono text-dj-muted">
                                                      {formatNumber(dateText(prana.startDate, language))} – {formatNumber(dateText(prana.endDate, language))}
                                                    </span>
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
