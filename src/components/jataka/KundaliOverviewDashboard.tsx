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
import { requestCalendarScreen } from '../../core/ui/calendarTarget';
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
  /** Which part to show: the chart card, the marriage-match door, the rest, or all (default). */
  part?: 'all' | 'hero' | 'milan' | 'rest';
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
  part = 'all',
}) => {
  const showHero = part === 'all' || part === 'hero';
  const showMilan = part === 'all' || part === 'milan';
  const showRest = part === 'all' || part === 'rest';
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
      {showHero && (
      /* Instant Chart Hero Card: Phone shows Chart First -> 1 Control Bar -> 3x2 Chips; Desktop keeps top controls + 2-col layout */
      <div className="relative rounded-3xl border-2 border-dj-accent/45 bg-gradient-to-br from-dj-surface via-dj-surface to-dj-surface p-3.5 sm:p-6 shadow-lg overflow-hidden space-y-3.5 sm:space-y-4">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            {chartData.photoDataUrl && (
              <img
                data-testid="overview-native-photo"
                src={chartData.photoDataUrl}
                alt={getLocalizedNativeName(chartData.nativeName, language) || chartData.nativeName}
                className="hidden sm:block w-12 h-12 rounded-full object-cover border-2 border-dj-accent shadow-lg shrink-0"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-dj-accent text-[0.75rem] lg:text-[0.6875rem] font-bold uppercase tracking-wider mb-0.5">
                <Orbit className="w-3.5 h-3.5 text-dj-accent shrink-0" />
                <span>{lbl.observatoryTag} • {selectedVarga}</span>
              </div>
              <h3 className="hidden lg:block text-[0.9375rem] sm:text-xl font-black text-dj-text font-serif leading-snug truncate">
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
              <p className="hidden sm:block text-xs text-dj-muted mt-0.5">
                {chartData.birthPlace} • {formatNumber(chartData.dateTime.slice(0, 10))} • {tRashi(chartData.ascendantSign)} • {tRashi(moon.sign)} • {tNakshatra(moon.nakshatra)}
              </p>
            </div>
          </div>

          {onChangeVarga && (
            <div data-testid="overview-varga-phone" className="lg:hidden inline-flex items-center bg-dj-surface border border-dj-accent/25 p-0.5 rounded-xl shrink-0">
              {(['D1', 'D9'] as const).map(vCode => (
                <button
                  key={vCode}
                  type="button"
                  aria-pressed={selectedVarga === vCode}
                  aria-label={vCode === 'D1'
                    ? (language === 'or' ? 'ଲଗ୍ନ ଚକ୍ର D1' : language === 'hi' ? 'लग्न चक्र D1' : 'Lagna chart D1')
                    : (language === 'or' ? 'ନବାଂଶ D9' : language === 'hi' ? 'नवांश D9' : 'Navamsha D9')}
                  onClick={() => onChangeVarga(vCode)}
                  className={`min-h-[2.5rem] min-w-[2.75rem] px-2 rounded-lg text-[0.75rem] font-extrabold cursor-pointer ${
                    selectedVarga === vCode ? 'bg-gradient-to-r from-dj-accent to-dj-accent-2 text-dj-on-accent shadow-sm' : 'text-dj-muted'
                  }`}
                >
                  {vCode}
                </button>
              ))}
            </div>
          )}

          {onGo3D && is3dMode && (
            <button
              type="button"
              onClick={onGo3D}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-dj-accent via-dj-accent to-dj-accent text-dj-on-accent font-extrabold text-[0.6875rem] shadow-lg shadow-amber-500/25 hover:scale-[1.03] transition-all cursor-pointer flex items-center gap-1 shrink-0"
            >
              <Sparkles className="w-3 h-3" />
              <span>{lbl.openFull3d}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(300px,390px)_1fr] gap-3 sm:gap-4 items-center w-full">
          {/* Unified Single Segmented Control Bar: Below Chart on Phone (order-2), Top Row on Desktop (lg:row-start-1) */}
          <div className="order-2 lg:order-none lg:col-span-2 lg:row-start-1 flex flex-wrap items-center justify-between gap-2 bg-dj-surface/95 border border-dj-line rounded-2xl p-1.5">
            <div data-testid="overview-style-row" className="grid grid-cols-5 lg:flex items-center gap-1 lg:overflow-x-auto mobile-touch-scroll no-scrollbar min-w-0 flex-1">
              {onChangeChartStyle &&
                ([
                  { id: 'east', label: t('chart_east'), short: language === 'or' ? 'ପୂର୍ବ' : language === 'hi' ? 'पूर्व' : 'East', icon: <Grid className="w-3 h-3" /> },
                  { id: 'north', label: t('chart_north'), short: language === 'or' ? 'ଉତ୍ତର' : language === 'hi' ? 'उत्तर' : 'North', icon: <Layers className="w-3 h-3" /> },
                  { id: 'south', label: t('chart_south'), short: language === 'or' ? 'ଦକ୍ଷିଣ' : language === 'hi' ? 'दक्षिण' : 'South', icon: <Grid className="w-3 h-3 rotate-45" /> },
                  { id: 'west', label: t('chart_west'), short: language === 'or' ? 'ପଶ୍ଚିମ' : language === 'hi' ? 'पश्चिमी' : 'West', icon: <Compass className="w-3 h-3" /> },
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
                      aria-label={opt.label}
                      className={`min-h-[2.75rem] lg:min-h-[38px] flex items-center justify-center gap-1 px-1 lg:px-2.5 py-1.5 rounded-xl text-[0.75rem] lg:text-[0.6875rem] font-bold whitespace-nowrap min-w-0 lg:shrink-0 cursor-pointer transition-colors ${
                        isStyleActive
                          ? 'bg-gradient-to-r from-dj-accent to-dj-accent-2 text-dj-on-accent font-black shadow-sm'
                          : 'text-dj-muted hover:bg-dj-surface-2 hover:text-dj-accent'
                      }`}
                    >
                      <span className="hidden lg:inline">{opt.icon}</span>
                      <span className="lg:hidden truncate">{opt.short}</span>
                      <span className="hidden lg:inline">{opt.label}</span>
                    </button>
                  );
                })}
              <button
                type="button"
                data-testid="overview-mode-3d-btn"
                onClick={() => setStageMode('3d')}
                className={`min-h-[2.75rem] lg:min-h-[38px] flex items-center justify-center gap-1 px-1 lg:px-2.5 py-1.5 rounded-xl text-[0.75rem] lg:text-[0.6875rem] font-bold whitespace-nowrap min-w-0 lg:shrink-0 cursor-pointer transition-colors ${
                  is3dMode
                    ? 'bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent font-black shadow-sm'
                    : 'text-dj-muted hover:bg-dj-surface-2 hover:text-dj-accent'
                }`}
              >
                <Orbit className="hidden lg:inline w-3 h-3" />
                <span className="lg:hidden">3D</span>
                <span className="hidden lg:inline">{lbl.mode3d}</span>
              </button>
            </div>

            {onChangeVarga && (
              <div className="hidden lg:inline-flex items-center bg-dj-surface border border-dj-accent/25 p-0.5 rounded-xl shrink-0 ml-auto">
                {(['D1', 'D9'] as const).map(vCode => {
                  const activeV = selectedVarga === vCode;
                  return (
                    <button
                      key={vCode}
                      type="button"
                      onClick={() => onChangeVarga(vCode)}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[0.6875rem] font-extrabold cursor-pointer transition-colors ${
                        activeV
                          ? 'bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent shadow-sm'
                          : 'text-dj-muted hover:text-dj-text'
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
              className="order-1 lg:order-none lg:col-start-1 lg:row-start-2 w-full flex flex-col items-center rounded-2xl p-1.5"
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
            data-testid="overview-key-facts"
            className={`order-3 lg:order-none hidden lg:grid gap-2 sm:gap-3 ${
              is3dMode
                ? 'lg:col-span-2 lg:row-start-3 grid-cols-3 sm:grid-cols-6'
                : 'lg:col-start-2 lg:row-start-2 grid-cols-3 lg:grid-cols-2'
            }`}
          >
              <button
                type="button"
                onClick={() => onGo('chart')}
                className="text-left rounded-2xl border border-dj-accent/30 border-t-dj-text/15 bg-gradient-to-b from-dj-surface/90 to-dj-surface/95 min-w-0 p-2.5 sm:p-3.5 shadow-lg hover:border-dj-accent/70 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="text-[0.6875rem] sm:text-[0.6875rem] leading-tight text-dj-muted font-bold flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-dj-accent shrink-0" />
                  <span>{lbl.lagnaCard}</span>
                </div>
                <div className="text-[0.7188rem] sm:text-sm leading-snug break-words font-black text-dj-text mt-1">
                  {tRashi(chartData.ascendantSign)} ({formatSignDMS(chartData.ascendantDegree, false, formatNumber)})
                </div>
              </button>

              <button
                type="button"
                onClick={() => onGo('panchanga')}
                className="text-left rounded-2xl border border-dj-accent/30 border-t-dj-text/15 bg-gradient-to-b from-dj-surface/90 to-dj-surface/95 min-w-0 p-2.5 sm:p-3.5 shadow-lg hover:border-dj-accent/70 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="text-[0.6875rem] sm:text-[0.6875rem] leading-tight text-dj-muted font-bold flex items-center gap-1.5">
                  <Moon className="w-3.5 h-3.5 text-dj-info shrink-0" />
                  <span>{lbl.moonCard}</span>
                </div>
                <div className="text-[0.7188rem] sm:text-sm leading-snug break-words font-black text-dj-info mt-1">
                  {tRashi(moon.sign)} • {tNakshatra(moon.nakshatra)} ({t('pada_label')} {formatNumber(moon.pada)})
                </div>
              </button>

              <button
                type="button"
                onClick={() => onGo('dashas')}
                className="text-left rounded-2xl border border-dj-accent/30 border-t-dj-text/15 bg-gradient-to-b from-dj-surface/90 to-dj-surface/95 min-w-0 p-2.5 sm:p-3.5 shadow-lg hover:border-dj-accent/70 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="text-[0.6875rem] sm:text-[0.6875rem] leading-tight text-dj-muted font-bold flex items-center justify-between gap-1">
                  <span className="flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-dj-accent shrink-0" /> {lbl.dashaCard}</span>
                  <span className="text-[0.6875rem] font-mono text-dj-accent">{formatNumber(dashaPct)}%</span>
                </div>
                <div className="text-[0.7188rem] sm:text-sm leading-snug break-words font-black text-dj-accent mt-1">
                  {tGraha(maha)} / {tGraha(antar)}
                </div>
                <div className="w-full h-1.5 bg-dj-surface-2 rounded-full overflow-hidden mt-1.5">
                  <div className="h-full bg-gradient-to-r from-dj-accent to-dj-accent rounded-full" style={{ width: `${dashaPct}%` }} />
                </div>
              </button>

              <button
                type="button"
                onClick={() => onGo('shadbala')}
                className="text-left rounded-2xl border border-dj-accent/30 border-t-dj-text/15 bg-gradient-to-b from-dj-surface/90 to-dj-surface/95 min-w-0 p-2.5 sm:p-3.5 shadow-lg hover:border-dj-accent/70 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="text-[0.6875rem] sm:text-[0.6875rem] leading-tight text-dj-muted font-bold flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-dj-good shrink-0" />
                  <span>{lbl.strongestCard}</span>
                </div>
                <div className="text-[0.7188rem] sm:text-sm leading-snug break-words font-black text-dj-good mt-1">
                  {tGraha(strongestPlanet)} ({formatNumber(strongestRupas.toFixed(2))} {lbl.rupasUnit})
                </div>
              </button>

              <button
                type="button"
                onClick={() => onGo('yogas')}
                className="text-left rounded-2xl border border-dj-accent/30 border-t-dj-text/15 bg-gradient-to-b from-dj-surface/90 to-dj-surface/95 min-w-0 p-2.5 sm:p-3.5 shadow-lg hover:border-dj-accent/70 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="text-[0.6875rem] sm:text-[0.6875rem] leading-tight text-dj-muted font-bold flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-dj-accent shrink-0" />
                  <span>{lbl.yogasCard} ({formatNumber(chartData.yogas.length)})</span>
                </div>
                <div className="text-[0.6875rem] sm:text-xs leading-snug font-semibold text-dj-text mt-1 line-clamp-2">
                  {chartData.yogas.length > 0
                    ? chartData.yogas.slice(0, 2).map(y => y.name[language]).join(' • ')
                    : lbl.noYogas}
                </div>
              </button>

              <button
                type="button"
                onClick={() => onGo('gochara')}
                className="text-left rounded-2xl border border-dj-accent/30 border-t-dj-text/15 bg-gradient-to-b from-dj-surface/90 to-dj-surface/95 min-w-0 p-2.5 sm:p-3.5 shadow-lg hover:border-dj-accent/70 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="text-[0.6875rem] sm:text-[0.6875rem] leading-tight text-dj-muted font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-dj-info shrink-0" />
                  <span>{lbl.doshaCard}</span>
                </div>
                <div className="text-[0.7188rem] sm:text-sm leading-snug break-words font-black text-dj-text mt-1">
                  <span className={chartData.manglik.isManglik ? 'text-dj-accent' : 'text-dj-good'}>
                    {chartData.manglik.isManglik ? lbl.manglikYes : lbl.manglikNo}
                  </span>
                  {' • '}
                  <span className={chartData.gochara.sadeSati.isActive ? 'text-dj-accent' : 'text-dj-good'}>
                    {chartData.gochara.sadeSati.isActive ? lbl.sadeYes : lbl.sadeNo}
                  </span>
                </div>
              </button>
            </div>
        </div>
      </div>

      )}

      {/* Marriage match: the main door to Milan (it is not in the bottom bar) */}
      {showMilan && onNavigate && (
        <button
          type="button"
          data-testid="kundali-milan-btn"
          onClick={() => onNavigate('milan')}
          className="w-full flex items-center gap-3 rounded-2xl border border-dj-bad/45 bg-gradient-to-r from-dj-surface via-dj-surface to-dj-surface px-3.5 py-3 min-h-[4.5rem] text-left shadow-lg cursor-pointer active:scale-[0.98] transition-transform"
        >
          <span className="shrink-0 rounded-xl bg-[#fff1d6] p-1.5">
            <SevaIcon id="milan" className="w-9 h-9" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold text-dj-bad leading-snug">
              {language === 'or' ? 'ବିବାହ ମିଳନ' : language === 'hi' ? 'विवाह मिलान' : 'Marriage match'}
            </span>
            <span className="block text-xs text-dj-bad/85 leading-snug mt-0.5">
              {language === 'or'
                ? `ବର-କନ୍ୟାଙ୍କ ${formatNumber(36)} ଗୁଣ ଓ ମାଙ୍ଗଳିକ ଯାଞ୍ଚ`
                : language === 'hi'
                ? `वर-वधू के ${formatNumber(36)} गुण और मांगलिक जाँच`
                : '36 Guna and Manglik check for the couple'}
            </span>
          </span>
          <ChevronRight className="w-5 h-5 text-dj-bad shrink-0" />
        </button>
      )}

      {showRest && (
      <>
      {/* Plain-Language 1-Minute Life Summary + Golden Destiny Years (1900–2150) */}
      <PlainLifeSummaryAndTimeline
        chartData={chartData}
        onGoTab={onGo}
        onUnlockViaAd={(passKey, title) => onUnlockViaAd?.(passKey, title)}
      />

      {/* 3D Action Panels: Mahadasha Insights + Today's Tarabala */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-dj-accent/35 border-t-dj-text/10 bg-gradient-to-b from-dj-surface to-dj-surface p-4 sm:p-5 shadow-lg flex flex-col justify-between">
          <div>
            <div className="font-bold text-dj-text text-sm mb-2 flex items-center gap-2">
              <span>🔮</span>
              <span>{tGraha(maha)} — {lbl.mahaPhalaSuffix}</span>
            </div>
            <div className="text-xs text-dj-muted leading-relaxed">{phala[language]}</div>
          </div>
          <button
            type="button"
            onClick={() => onGo('dashas')}
            className="self-start mt-3 text-[0.6875rem] font-bold px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent shadow-md hover:scale-[1.02] transition-all cursor-pointer"
          >
            {lbl.dashaBtn} →
          </button>
        </div>

        <div className="rounded-3xl border border-dj-accent/35 border-t-dj-text/10 bg-gradient-to-b from-dj-surface to-dj-surface p-4 sm:p-5 shadow-lg flex flex-col justify-between">
          <div>
            <div className="font-bold text-dj-text text-sm mb-2 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-dj-accent" />
              <span>{lbl.todayCard}</span>
            </div>
            <div className="text-xs text-dj-muted leading-relaxed">{chartData.dailyGuide.tarabala.guidance[language]}</div>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            <button
              type="button"
              onClick={() => onGo('yearly')}
              className="text-[0.6875rem] font-bold px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent shadow-md hover:scale-[1.02] transition-all cursor-pointer"
            >
              {lbl.forecastBtn} →
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Sacred Remedy & Lucky Stone Card */}
      <div className="rounded-3xl border border-dj-accent/30 bg-gradient-to-r from-dj-surface/90 via-dj-surface to-dj-surface/90 p-4 sm:p-5 shadow-lg">
        <div className="font-bold text-dj-text text-sm mb-1.5 flex items-center gap-2">
          <HeartHandshake className="w-4 h-4 text-dj-accent" />
          <span>{lbl.remedyCard}</span>
        </div>
        <div className="text-xs text-dj-muted leading-relaxed">
          {chartData.dailyGuide.luckyGuidelines.mantraLocalized?.[language] || chartData.dailyGuide.luckyGuidelines.mantra} • {chartData.dailyGuide.luckyGuidelines.color[language]}
          {chartData.remedies.gemstones[0]?.gemstone?.[language] ? ` • 💎 ${chartData.remedies.gemstones[0].gemstone[language]}` : ''}
        </div>
      </div>

        {/* More Services: cross-page bridges kept at the END so the chart card stays clean */}
        {onNavigate && (
          <div data-testid="jataka-ecosystem-bridges" className="grid grid-cols-2 sm:grid-cols-3 gap-2 rounded-3xl border border-dj-text/10 bg-dj-surface/80 p-3">
            <div className="col-span-2 sm:col-span-3 text-[0.6875rem] font-black uppercase tracking-wider text-dj-accent px-0.5">
              {language === 'or' ? 'ଅନ୍ୟ ସେବା' : language === 'hi' ? 'और सेवाएँ' : 'More Services'}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('mala')}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[44px] rounded-xl bg-dj-accent/15 hover:bg-dj-accent/25 border border-dj-accent/35 text-dj-accent text-[0.6875rem] font-bold transition-all active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-dj-accent shrink-0" />
              <span className="truncate">
                {language === 'or' ? '୧୦୮ ଗ୍ରହ ମନ୍ତ୍ର ଜପ' : language === 'hi' ? '१०८ ग्रह मंत्र जप' : '108 Graha Mantra Japa'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('palm')}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[44px] rounded-xl bg-dj-info/15 hover:bg-dj-info/25 border border-dj-info/35 text-dj-info text-[0.6875rem] font-bold transition-all active:scale-95 cursor-pointer"
            >
              <Hand className="w-3.5 h-3.5 text-dj-info shrink-0" />
              <span className="truncate">
                {language === 'or' ? 'ହସ୍ତରେଖା ମିଳାନ' : language === 'hi' ? 'हस्तरेखा से जाँचें' : 'Cross-Check Palm'}
              </span>
            </button>
            <button
              type="button"
              data-testid="jataka-bridge-muhurta"
              onClick={() => {
                // Personal good days live on the Calendar page (the Planner has no muhurta finder)
                requestCalendarScreen('muhurta');
                onNavigate('calendar');
              }}
              className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[44px] rounded-xl bg-dj-good/15 hover:bg-dj-good/25 border border-dj-good/35 text-dj-good text-[0.6875rem] font-bold transition-all active:scale-95 cursor-pointer"
            >
              <CalendarDays className="w-3.5 h-3.5 text-dj-good shrink-0" />
              <span className="truncate">
                {language === 'or' ? 'ବ୍ୟକ୍ତିଗତ ଶୁଭ ମୁହୂର୍ତ୍ତ' : language === 'hi' ? 'व्यक्तिगत शुभ मुहूर्त' : 'Personal Muhurta'}
              </span>
            </button>
          </div>
        )}
      </>
      )}
    </div>
  );
};
