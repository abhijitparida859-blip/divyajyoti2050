import React, { useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { getLocalizedNativeName } from '../../localization/nameTransliteration';
import { BirthChartData, HouseInfo, VargaType } from '../../types/jataka';
import { getDashaPhala } from '../../core/jataka/yearly_forecast_engine';
import { formatSignDMS } from '../../core/jataka/jataka_localization';
import { KundaliCharts } from './KundaliCharts';
import { Kundali3DLazy } from './Kundali3DLazy';
import { PlainLifeSummaryAndTimeline } from './PlainLifeSummaryAndTimeline';
import type { NavTab } from '../layout/NavigationBar';
import { SevaIcon } from '../layout/SevaIcons';
import {
  Crown, Moon, Star, Zap, ShieldCheck, Layers,
  HeartHandshake, CalendarDays, ChevronRight, Compass, Orbit, Sparkles, Grid, Hand
} from 'lucide-react';

interface Props {
  chartData: BirthChartData;
  onGo: (tab: string) => void;
  onGo3D?: () => void;
  onUnlockViaAd?: (passKey: string, title: string) => void;
  activeHouses?: HouseInfo[];
  selectedVarga?: VargaType;
  chartStyle?: 'north' | 'south' | 'east' | 'west' | '3d';
  onChangeChartStyle?: (style: 'east' | 'north' | 'south' | 'west' | '3d') => void;
  onChangeVarga?: (varga: 'D1' | 'D9') => void;
  onNavigate?: (tab: NavTab) => void;
}

export const KundaliOverviewDashboard: React.FC<Props> = ({
  chartData,
  onGo,
  onGo3D,
  onUnlockViaAd,
  activeHouses,
  selectedVarga = 'D1',
  chartStyle = 'north',
  onChangeChartStyle,
  onChangeVarga,
  onNavigate,
}) => {
  const { language, tRashi, tGraha, tNakshatra, formatNumber, t } = useI18n();
  // Default to crisp battery-free 2D Birth Chart (instant above-the-fold on mobile!); mount 3D WebGL on demand
  const [stageMode, setStageMode] = useState<'2d' | '3d'>('2d');
  const effective2DStyle: 'north' | 'south' | 'east' | 'west' = chartStyle === '3d' ? 'north' : chartStyle;
  const is3dMode = stageMode === '3d' || chartStyle === '3d';
  const moon = chartData.planets.Chandra;
  const maha = chartData.currentDasha.mahadasha;
  const antar = chartData.currentDasha.antardasha;
  const phala = getDashaPhala(maha);
  const strongestPlanet = chartData.shadbala.strongestPlanet;
  const strongestRupas = chartData.shadbala.planets[strongestPlanet]?.totalRupas ?? 0;
  const dashaPct = Math.max(0, Math.min(100, Math.round(chartData.currentDasha.progressPercentage || 0)));

  const lbl = {
    summary: language === 'or' ? 'କୁଣ୍ଡଳୀ ସାରାଂଶ' : language === 'hi' ? 'कुण्डली सारांश' : 'Horoscope Summary',
    observatoryTag:
      stageMode === '3d'
        ? (language === 'or' ? '୩D ବ୍ରହ୍ମାଣ୍ଡୀୟ ପର୍ଯ୍ୟବେକ୍ଷଣ' : language === 'hi' ? '३D ब्रह्माण्डीय वेधशाला' : '3D Cosmic Observatory')
        : (language === 'or' ? 'ଜନ୍ମ ଲଗ୍ନ କୁଣ୍ଡଳୀ ଚକ୍ର' : language === 'hi' ? 'जन्म लग्न कुण्डली चक्र' : 'Janma Lagna Birth Chart'),
    mode2d: language === 'or' ? '୨D କୁଣ୍ଡଳୀ' : language === 'hi' ? '२D कुण्डली' : '2D Chart',
    mode3d: language === 'or' ? '୩D ବ୍ରହ୍ମାଣ୍ଡ' : language === 'hi' ? '३D ब्रह्माण्ड' : '3D Cosmos',
    lagnaCard: language === 'or' ? 'ଜନ୍ମ ଲଗ୍ନ' : language === 'hi' ? 'जन्म लग्न' : 'Ascendant',
    moonCard: language === 'or' ? 'ଚନ୍ଦ୍ର ଓ ନକ୍ଷତ୍ର' : language === 'hi' ? 'चन्द्र एवं नक्षत्र' : 'Moon & Nakshatra',
    dashaCard: language === 'or' ? 'ସାମ୍ପ୍ରତିକ ଦଶା' : language === 'hi' ? 'वर्तमान दशा' : 'Current Dasha',
    strongestCard: language === 'or' ? 'ସର୍ବବଳବାନ ଗ୍ରହ' : language === 'hi' ? 'सर्वाधिक बली ग्रह' : 'Strongest Planet',
    yogasCard: language === 'or' ? 'ପ୍ରମୁଖ ଯୋଗ' : language === 'hi' ? 'प्रमुख योग' : 'Major Yogas',
    doshaCard: language === 'or' ? 'ମାଙ୍ଗଳିକ ଓ ସାଢ଼େସାତୀ' : language === 'hi' ? 'मांगलिक एवं साढ़ेसाती' : 'Dosha & Sade Sati',
    manglikYes: language === 'or' ? 'ମାଙ୍ଗଳିକ' : language === 'hi' ? 'मांगलिक' : 'Manglik',
    manglikNo: language === 'or' ? 'ସ୍ୱଚ୍ଛ' : language === 'hi' ? 'निर्दोष' : 'Clear',
    sadeYes: language === 'or' ? 'ସାଢ଼େସାତୀ ସକ୍ରିୟ' : language === 'hi' ? 'साढ़ेसाती सक्रिय' : 'Sade Sati Active',
    sadeNo: language === 'or' ? 'ଶନି ଅନୁକୂଳ' : language === 'hi' ? 'शनि अनुकूल' : 'Saturn Clear',
    mahaPhalaSuffix: language === 'or' ? 'ମହାଦଶା ଫଳ' : language === 'hi' ? 'महादशा फल' : 'Mahadasha Insights',
    dashaBtn: language === 'or' ? '୫-ସ୍ତରୀୟ ଦଶା ଦେଖନ୍ତୁ' : language === 'hi' ? '५-स्तरीय दशा देखें' : '5-Tier Dasha',
    todayCard: language === 'or' ? 'ଆଜିର ବ୍ୟକ୍ତିଗତ ମାର୍ଗଦର୍ଶନ' : language === 'hi' ? 'आज का व्यक्तिगत मार्गदर्शन' : "Today's Guidance",
    forecastBtn: language === 'or' ? '୩୬୫-ଦିନ ଫଳାଫଳ' : language === 'hi' ? '३६५-दिन वार्षिक फल' : '365-Day Forecast',
    printBtn: language === 'or' ? 'କୁଣ୍ଡଳୀ ପ୍ରିଣ୍ଟ କରନ୍ତୁ' : language === 'hi' ? 'कुण्डली प्रिंट करें' : 'Print Kundali',
    remedyCard: language === 'or' ? 'ଆଧ୍ୟାତ୍ମିକ ଉପଚାର ଓ ଶୁଭ ସୂତ୍ର' : language === 'hi' ? 'आध्यात्मिक उपाय एवं शुभ सूत्र' : 'Sacred Remedy & Mantra',
    rupasUnit: language === 'or' ? 'ରୂପ ବଳ' : language === 'hi' ? 'रूप बल' : 'Rupas',
    noYogas: language === 'or' ? 'ବିସ୍ତୃତ ଯୋଗ ତାଲିକା ଦେଖନ୍ତୁ' : language === 'hi' ? 'विस्तृत योग सूची देखें' : 'View full yoga table',
    openFull3d: language === 'or' ? 'ପୂର୍ଣ୍ଣ ୩D ଦର୍ଶନ' : language === 'hi' ? 'पूर्ण ३D दर्शन' : 'Full 3D Stage'
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Instant Chart Hero Card: Phone shows Chart First -> 1 Control Bar -> 3x2 Chips; Desktop keeps top controls + 2-col layout */}
      <div className="relative rounded-3xl border-2 border-cosmic-gold/45 bg-gradient-to-br from-[#0c1428] via-[#080c18] to-[#040710] p-3.5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_2px_rgba(255,255,255,0.14)] overflow-hidden space-y-3.5 sm:space-y-4">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            {chartData.photoDataUrl && (
              <img
                data-testid="overview-native-photo"
                src={chartData.photoDataUrl}
                alt={getLocalizedNativeName(chartData.nativeName, language) || chartData.nativeName}
                className="hidden sm:block w-12 h-12 rounded-full object-cover border-2 border-amber-400 shadow-lg shrink-0"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-cosmic-gold text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider mb-0.5">
                <Orbit className="w-3.5 h-3.5 text-cosmic-saffron shrink-0" />
                <span>{lbl.observatoryTag} • {selectedVarga}</span>
              </div>
              <h3 className="text-[15px] sm:text-xl font-black text-slate-100 font-serif leading-snug truncate">
                {(() => {
                  const displayHeroName = (getLocalizedNativeName(chartData.nativeName, language) || chartData.nativeName || '').trim();
                  const isGenericPlaceholder =
                    !displayHeroName ||
                    displayHeroName === 'Your Birth Horoscope' ||
                    displayHeroName === 'आपकी जन्म कुण्डली' ||
                    displayHeroName === 'ଆପଣଙ୍କ ଜନ୍ମ କୁଣ୍ଡଳୀ';
                  return isGenericPlaceholder ? `🪔 ${lbl.summary}` : `🪔 ${displayHeroName} • ${lbl.summary}`;
                })()}
              </h3>
              <p className="hidden sm:block text-xs text-slate-400 mt-0.5">
                {chartData.birthPlace} • {formatNumber(chartData.dateTime.slice(0, 10))} • {tRashi(chartData.ascendantSign)} • {tRashi(moon.sign)} • {tNakshatra(moon.nakshatra)}
              </p>
            </div>
          </div>

          {onGo3D && is3dMode && (
            <button
              type="button"
              onClick={onGo3D}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-cosmic-950 font-extrabold text-[11px] shadow-lg shadow-amber-500/25 hover:scale-[1.03] transition-all cursor-pointer flex items-center gap-1 shrink-0"
            >
              <Sparkles className="w-3 h-3" />
              <span>{lbl.openFull3d}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(300px,390px)_1fr] gap-3 sm:gap-4 items-center w-full">
          {/* Unified Single Segmented Control Bar: Below Chart on Phone (order-2), Top Row on Desktop (lg:row-start-1) */}
          <div className="order-2 lg:order-none lg:col-span-2 lg:row-start-1 flex flex-wrap items-center justify-between gap-2 bg-[#060b18]/95 border border-slate-800 rounded-2xl p-1.5">
            <div className="flex items-center gap-1 overflow-x-auto mobile-touch-scroll no-scrollbar min-w-0 flex-1">
              {onChangeChartStyle &&
                ([
                  { id: 'east', label: t('chart_east'), icon: <Grid className="w-3 h-3" /> },
                  { id: 'north', label: t('chart_north'), icon: <Layers className="w-3 h-3" /> },
                  { id: 'south', label: t('chart_south'), icon: <Grid className="w-3 h-3 rotate-45" /> },
                  { id: 'west', label: t('chart_west'), icon: <Compass className="w-3 h-3" /> },
                ] as const).map(opt => {
                  const isStyleActive = !is3dMode && effective2DStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onChangeChartStyle(opt.id);
                        setStageMode('2d');
                      }}
                      className={`min-h-[38px] flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        isStyleActive
                          ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white font-black shadow-sm'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-amber-200'
                      }`}
                    >
                      {opt.icon}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              <button
                type="button"
                data-testid="overview-mode-3d-btn"
                onClick={() => setStageMode('3d')}
                className={`min-h-[38px] flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  is3dMode
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-black shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-amber-200'
                }`}
              >
                <Orbit className="w-3 h-3" />
                <span>{lbl.mode3d}</span>
              </button>
            </div>

            {onChangeVarga && (
              <div className="inline-flex items-center bg-[#090f20] border border-amber-400/25 p-0.5 rounded-xl shrink-0 ml-auto">
                {(['D1', 'D9'] as const).map(vCode => {
                  const activeV = selectedVarga === vCode;
                  return (
                    <button
                      key={vCode}
                      type="button"
                      onClick={() => onChangeVarga(vCode)}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${
                        activeV
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-sm'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <span className="sm:hidden">{vCode}</span>
                      <span className="hidden sm:inline">
                        {vCode === 'D1'
                          ? (language === 'or' ? 'ଲଗ୍ନ D1' : language === 'hi' ? 'लग्न D1' : 'Lagna D1')
                          : (language === 'or' ? 'ନବାଂଶ D9' : language === 'hi' ? 'नवांश D9' : 'Navamsha D9')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Crisp 2D Birth Chart (FIRST above fold on Phone via order-1!) OR On-Demand Lazy 3D Stage */}
          {!is3dMode ? (
            <div
              data-testid="overview-2d-kundali-chart"
              className="order-1 lg:order-none lg:col-start-1 lg:row-start-2 w-full flex flex-col items-center"
            >
              <KundaliCharts
                chartStyle={effective2DStyle}
                houses={activeHouses ?? chartData.houses}
                vargaCode={selectedVarga}
                planetsRecord={chartData.planets}
                ascendantDegree={chartData.ascendantDegree}
              />
            </div>
          ) : (
            <div className="order-1 lg:order-none lg:col-span-2 lg:row-start-2 w-full">
              <Kundali3DLazy
                planetsRecord={chartData.planets}
                houses={activeHouses ?? chartData.houses}
                ascendantDegree={chartData.ascendantDegree}
                vargaCode={selectedVarga}
                compact={true}
                onOpenFull3D={onGo3D}
              />
            </div>
          )}

          {/* 3x2 Compact Key-Facts Chips on Phone (order-3); 2x3 beside Chart on Desktop */}
          <div
            className={`order-3 lg:order-none grid gap-2 sm:gap-3 ${
              is3dMode
                ? 'lg:col-span-2 lg:row-start-3 grid-cols-3 sm:grid-cols-6'
                : 'lg:col-start-2 lg:row-start-2 grid-cols-3 lg:grid-cols-2'
            }`}
          >
              <button
                type="button"
                onClick={() => onGo('chart')}
                className="text-left rounded-2xl border border-cosmic-gold/30 border-t-white/15 bg-gradient-to-b from-[#0f172a]/90 to-[#060913]/95 min-w-0 p-2.5 sm:p-3.5 shadow-[0_10px_24px_rgba(0,0,0,0.55)] hover:border-cosmic-gold/70 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="text-[10px] sm:text-[10.5px] leading-tight text-slate-400 font-bold flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-cosmic-gold shrink-0" />
                  <span>{lbl.lagnaCard}</span>
                </div>
                <div className="text-[11.5px] sm:text-sm leading-snug break-words font-black text-slate-100 mt-1">
                  {tRashi(chartData.ascendantSign)} ({formatSignDMS(chartData.ascendantDegree, false, formatNumber)})
                </div>
              </button>

              <button
                type="button"
                onClick={() => onGo('panchanga')}
                className="text-left rounded-2xl border border-cosmic-gold/30 border-t-white/15 bg-gradient-to-b from-[#0f172a]/90 to-[#060913]/95 min-w-0 p-2.5 sm:p-3.5 shadow-[0_10px_24px_rgba(0,0,0,0.55)] hover:border-cosmic-gold/70 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="text-[10px] sm:text-[10.5px] leading-tight text-slate-400 font-bold flex items-center gap-1.5">
                  <Moon className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                  <span>{lbl.moonCard}</span>
                </div>
                <div className="text-[11.5px] sm:text-sm leading-snug break-words font-black text-cyan-200 mt-1">
                  {tRashi(moon.sign)} • {tNakshatra(moon.nakshatra)} ({t('pada_label')} {formatNumber(moon.pada)})
                </div>
              </button>

              <button
                type="button"
                onClick={() => onGo('dashas')}
                className="text-left rounded-2xl border border-cosmic-gold/30 border-t-white/15 bg-gradient-to-b from-[#0f172a]/90 to-[#060913]/95 min-w-0 p-2.5 sm:p-3.5 shadow-[0_10px_24px_rgba(0,0,0,0.55)] hover:border-cosmic-gold/70 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="text-[10px] sm:text-[10.5px] leading-tight text-slate-400 font-bold flex items-center justify-between gap-1">
                  <span className="flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" /> {lbl.dashaCard}</span>
                  <span className="text-[10px] font-mono text-amber-300">{formatNumber(dashaPct)}%</span>
                </div>
                <div className="text-[11.5px] sm:text-sm leading-snug break-words font-black text-amber-300 mt-1">
                  {tGraha(maha)} / {tGraha(antar)}
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1.5">
                  <div className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 rounded-full" style={{ width: `${dashaPct}%` }} />
                </div>
              </button>

              <button
                type="button"
                onClick={() => onGo('shadbala')}
                className="text-left rounded-2xl border border-cosmic-gold/30 border-t-white/15 bg-gradient-to-b from-[#0f172a]/90 to-[#060913]/95 min-w-0 p-2.5 sm:p-3.5 shadow-[0_10px_24px_rgba(0,0,0,0.55)] hover:border-cosmic-gold/70 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="text-[10px] sm:text-[10.5px] leading-tight text-slate-400 font-bold flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{lbl.strongestCard}</span>
                </div>
                <div className="text-[11.5px] sm:text-sm leading-snug break-words font-black text-emerald-300 mt-1">
                  {tGraha(strongestPlanet)} ({formatNumber(strongestRupas.toFixed(2))} {lbl.rupasUnit})
                </div>
              </button>

              <button
                type="button"
                onClick={() => onGo('yogas')}
                className="text-left rounded-2xl border border-cosmic-gold/30 border-t-white/15 bg-gradient-to-b from-[#0f172a]/90 to-[#060913]/95 min-w-0 p-2.5 sm:p-3.5 shadow-[0_10px_24px_rgba(0,0,0,0.55)] hover:border-cosmic-gold/70 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="text-[10px] sm:text-[10.5px] leading-tight text-slate-400 font-bold flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
                  <span>{lbl.yogasCard} ({formatNumber(chartData.yogas.length)})</span>
                </div>
                <div className="text-[11px] sm:text-xs leading-snug font-semibold text-slate-200 mt-1 line-clamp-2">
                  {chartData.yogas.length > 0
                    ? chartData.yogas.slice(0, 2).map(y => y.name[language]).join(' • ')
                    : lbl.noYogas}
                </div>
              </button>

              <button
                type="button"
                onClick={() => onGo('gochara')}
                className="text-left rounded-2xl border border-cosmic-gold/30 border-t-white/15 bg-gradient-to-b from-[#0f172a]/90 to-[#060913]/95 min-w-0 p-2.5 sm:p-3.5 shadow-[0_10px_24px_rgba(0,0,0,0.55)] hover:border-cosmic-gold/70 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="text-[10px] sm:text-[10.5px] leading-tight text-slate-400 font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                  <span>{lbl.doshaCard}</span>
                </div>
                <div className="text-[11.5px] sm:text-sm leading-snug break-words font-black text-slate-100 mt-1">
                  <span className={chartData.manglik.isManglik ? 'text-amber-300' : 'text-emerald-300'}>
                    {chartData.manglik.isManglik ? lbl.manglikYes : lbl.manglikNo}
                  </span>
                  {' • '}
                  <span className={chartData.gochara.sadeSati.isActive ? 'text-orange-300' : 'text-emerald-300'}>
                    {chartData.gochara.sadeSati.isActive ? lbl.sadeYes : lbl.sadeNo}
                  </span>
                </div>
              </button>
            </div>
        </div>
      </div>

      {/* Marriage match: the main door to Milan (it is not in the bottom bar) */}
      {onNavigate && (
        <button
          type="button"
          data-testid="kundali-milan-btn"
          onClick={() => onNavigate('milan')}
          className="w-full flex items-center gap-3 rounded-2xl border border-rose-400/45 bg-gradient-to-r from-[#3a0f22] via-[#1d0c1f] to-[#0c1020] px-3.5 py-3 min-h-[4.5rem] text-left shadow-[0_10px_24px_rgba(0,0,0,0.5)] cursor-pointer active:scale-[0.98] transition-transform"
        >
          <span className="shrink-0 rounded-xl bg-[#fff1d6] p-1.5">
            <SevaIcon id="milan" className="w-9 h-9" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold text-rose-50 leading-snug">
              {language === 'or' ? 'ବିବାହ ମିଳନ' : language === 'hi' ? 'विवाह मिलान' : 'Marriage match'}
            </span>
            <span className="block text-xs text-rose-100/85 leading-snug mt-0.5">
              {language === 'or'
                ? `ବର-କନ୍ୟାଙ୍କ ${formatNumber(36)} ଗୁଣ ଓ ମାଙ୍ଗଳିକ ଯାଞ୍ଚ`
                : language === 'hi'
                ? `वर-वधू के ${formatNumber(36)} गुण और मांगलिक जाँच`
                : '36 Guna and Manglik check for the couple'}
            </span>
          </span>
          <ChevronRight className="w-5 h-5 text-rose-200 shrink-0" />
        </button>
      )}

      {/* Plain-Language 1-Minute Life Summary + Golden Destiny Years (1900–2150) */}
      <PlainLifeSummaryAndTimeline
        chartData={chartData}
        onGoTab={onGo}
        onUnlockViaAd={(passKey, title) => onUnlockViaAd?.(passKey, title)}
      />

      {/* 3D Action Panels: Mahadasha Insights + Today's Tarabala */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-cosmic-gold/35 border-t-white/10 bg-gradient-to-b from-[#0d1426] to-[#060913] p-4 sm:p-5 shadow-[0_14px_34px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.08)] flex flex-col justify-between">
          <div>
            <div className="font-bold text-slate-100 text-sm mb-2 flex items-center gap-2">
              <span>🔮</span>
              <span>{tGraha(maha)} — {lbl.mahaPhalaSuffix}</span>
            </div>
            <div className="text-xs text-slate-300 leading-relaxed">{phala[language]}</div>
          </div>
          <button
            type="button"
            onClick={() => onGo('dashas')}
            className="self-start mt-3 text-[11px] font-bold px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cosmic-gold to-amber-500 text-cosmic-950 shadow-md hover:scale-[1.02] transition-all cursor-pointer"
          >
            {lbl.dashaBtn} →
          </button>
        </div>

        <div className="rounded-3xl border border-cosmic-gold/35 border-t-white/10 bg-gradient-to-b from-[#0d1426] to-[#060913] p-4 sm:p-5 shadow-[0_14px_34px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.08)] flex flex-col justify-between">
          <div>
            <div className="font-bold text-slate-100 text-sm mb-2 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-cosmic-gold" />
              <span>{lbl.todayCard}</span>
            </div>
            <div className="text-xs text-slate-300 leading-relaxed">{chartData.dailyGuide.tarabala.guidance[language]}</div>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            <button
              type="button"
              onClick={() => onGo('yearly')}
              className="text-[11px] font-bold px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cosmic-gold to-amber-500 text-cosmic-950 shadow-md hover:scale-[1.02] transition-all cursor-pointer"
            >
              {lbl.forecastBtn} →
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Sacred Remedy & Lucky Stone Card */}
      <div className="rounded-3xl border border-cosmic-gold/30 bg-gradient-to-r from-cosmic-950/90 via-[#0d1324] to-cosmic-950/90 p-4 sm:p-5 shadow-[0_12px_30px_rgba(0,0,0,0.55)]">
        <div className="font-bold text-slate-100 text-sm mb-1.5 flex items-center gap-2">
          <HeartHandshake className="w-4 h-4 text-cosmic-gold" />
          <span>{lbl.remedyCard}</span>
        </div>
        <div className="text-xs text-slate-300 leading-relaxed">
          {chartData.dailyGuide.luckyGuidelines.mantraLocalized?.[language] || chartData.dailyGuide.luckyGuidelines.mantra} • {chartData.dailyGuide.luckyGuidelines.color[language]}
          {chartData.remedies.gemstones[0]?.gemstone?.[language] ? ` • 💎 ${chartData.remedies.gemstones[0].gemstone[language]}` : ''}
        </div>
      </div>

        {/* More Services: cross-page bridges kept at the END so the chart card stays clean */}
        {onNavigate && (
          <div data-testid="jataka-ecosystem-bridges" className="grid grid-cols-2 sm:grid-cols-3 gap-2 rounded-3xl border border-white/10 bg-[#070b17]/80 p-3">
            <div className="col-span-2 sm:col-span-3 text-[11px] font-black uppercase tracking-wider text-amber-300 px-0.5">
              {language === 'or' ? 'ଅନ୍ୟ ସେବା' : language === 'hi' ? 'और सेवाएँ' : 'More Services'}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('mala')}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[44px] rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-[11px] font-bold transition-all active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">
                {language === 'or' ? '୧୦୮ ଗ୍ରହ ମନ୍ତ୍ର ଜପ' : language === 'hi' ? '१०८ ग्रह मंत्र जप' : '108 Graha Mantra Japa'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('palm')}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[44px] rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 text-[11px] font-bold transition-all active:scale-95 cursor-pointer"
            >
              <Hand className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span className="truncate">
                {language === 'or' ? 'ହସ୍ତରେଖା ମିଳାନ' : language === 'hi' ? 'हस्तरेखा से जाँचें' : 'Cross-Check Palm'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('todo')}
              className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[44px] rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-[11px] font-bold transition-all active:scale-95 cursor-pointer"
            >
              <CalendarDays className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="truncate">
                {language === 'or' ? 'ବ୍ୟକ୍ତିଗତ ଶୁଭ ମୁହୂର୍ତ୍ତ' : language === 'hi' ? 'व्यक्तिगत शुभ मुहूर्त' : 'Personal Muhurta'}
              </span>
            </button>
          </div>
        )}
    </div>
  );
};
