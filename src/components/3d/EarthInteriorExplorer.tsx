import React, { useState, useMemo } from 'react';
import { useI18n } from '../../localization/i18n';
import {
  DETAILED_INTERIOR_LAYERS,
  DEEP_EARTH_MILESTONES,
  BULK_EARTH_ELEMENTS,
  calculateEarthInteriorProperties,
  InteriorLayerDetail
} from '../../data/earthInteriorData';
import { EarthInterior3DViewer } from './EarthInterior3DViewer';
import { SafeErrorBoundary } from '../common/SafeErrorBoundary';
import {
  Flame,
  Layers,
  Activity,
  Gauge,
  Thermometer,
  Compass,
  Info,
  Sparkles,
  Mountain,
  CheckCircle2,
  Award,
  Zap,
  Globe2,
  ArrowRight,
  Maximize2
} from 'lucide-react';

export const EarthInteriorExplorer: React.FC = () => {
  const { language, formatNumber } = useI18n();
  const tr = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;
  const [currentDepthKm, setCurrentDepthKm] = useState<number>(0);
  const [selectedLayerId, setSelectedLayerId] = useState<string>('crust');
  const [activeSubTab, setActiveSubTab] = useState<'simulator' | 'layers' | 'elements' | 'milestones'>('simulator');

  // Real-time PREM geophysical calculation
  const telemetry = useMemo(() => {
    return calculateEarthInteriorProperties(currentDepthKm);
  }, [currentDepthKm]);

  const activeLayer = useMemo(() => {
    return (
      DETAILED_INTERIOR_LAYERS.find((l) => l.id === selectedLayerId) ||
      DETAILED_INTERIOR_LAYERS[0]
    );
  }, [selectedLayerId]);

  // Jump to drill depth from layer card
  const handleDrillToLayer = (layer: InteriorLayerDetail) => {
    const midDepth = Math.round((layer.topDepthKm + layer.bottomDepthKm) / 2);
    setCurrentDepthKm(midDepth);
    setActiveSubTab('simulator');
  };

  return (
    <div className="bg-cosmic-950/95 border-2 border-rose-500/40 p-5 sm:p-7 rounded-3xl backdrop-blur-2xl shadow-2xl space-y-6 animate-in fade-in duration-300">
      {/* Header Banner with PREM Seismology & USGS Verification Seal */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-widest font-mono px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-rose-400" />
              {tr('PREM (ହାର୍ଭାର୍ଡ ଭୂକମ୍ପ ବିଜ୍ଞାନ) • USGS ସତ୍ୟାପିତ', 'PREM (हार्वर्ड भूकंप विज्ञान) • USGS सत्यापित', 'PREM (Harvard Seismology) • USGS Geodynamics Verified')}
            </span>
            <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              {tr('୧୦୦% ପ୍ରକୃତ ଭୂଭୌତିକ ଡାଟା', '100% वास्तविक भूभौतिकीय डेटा', '100% Real Geophysical Data')}
            </span>
          </div>

          <h3 className="text-xl sm:text-2xl font-bold text-white font-serif flex items-center gap-2">
            <span>🔥</span>
            <span>
              {tr(
                'ପୃଥିବୀର ଅଭ୍ୟନ୍ତରୀଣ ସ୍ତର ବିଜ୍ଞାନ ଓ ୩D ଭୂଗର୍ଭ ଲାବୋରେଟୋରୀ',
                'पृथ्वी की आंतरिक संरचना विज्ञान और 3D भूगर्भ प्रयोगशाला',
                'Earth Interior Geophysics & 3D Deep Earth Lab'
              )}
            </span>
          </h3>

          <p className="text-xs text-slate-300">
            {tr(
              'ଭୂତ୍ୱକ୍ (0 km) ରୁ ପୃଥିବୀର କେନ୍ଦ୍ର (6,371 km) ପର୍ଯ୍ୟନ୍ତ ୩୬୪ GPa ଚାପ, ୫,୪୦୦°C ତାପମାତ୍ରା, ସେସ୍ମିକ୍ P ଓ S ତରଙ୍ଗ ବେଗ ଏବଂ ଭୂ-ଚୁମ୍ବକୀୟ ଡାଇନାମୋର ପ୍ରକୃତ ବିଜ୍ଞାନ।',
              'भूपर्पटी (0 km) से पृथ्वी के केंद्र (6,371 km) तक 364 GPa दाब, 5,400°C तापमान, भूकंपीय P व S तरंग वेग और भू-चुंबकीय डायनेमो का वास्तविक विज्ञान।',
              'Real PREM seismic wave velocities (Vp, Vs), megabar hydrostatic pressures, mantle convection superplumes, and geodynamo magnetic physics.'
            )}
          </p>
        </div>

        {/* Global Planetary Core Constants */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <div className="bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <span className="text-[9px] text-slate-400 block">{tr('ପୃଥିବୀର ବ୍ୟାସାର୍ଦ୍ଧ', 'पृथ्वी की त्रिज्या', 'Earth Radius')}</span>
            <span className="text-xs font-bold text-cyan-300">{formatNumber('6,371.0')} km</span>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <span className="text-[9px] text-slate-400 block">{tr('କେନ୍ଦ୍ରୀୟ ଚାପ', 'केंद्र दाब', 'Center Pressure')}</span>
            <span className="text-xs font-bold text-rose-400">{formatNumber('364')} GPa ({formatNumber('3.6')}M atm)</span>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <span className="text-[9px] text-slate-400 block">{tr('କେନ୍ଦ୍ରୀୟ ତାପମାତ୍ରା', 'केंद्र तापमान', 'Center Temp')}</span>
            <span className="text-xs font-bold text-amber-300">{formatNumber('5,400')}°C</span>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-cosmic-900/70 border border-slate-800 p-1.5 rounded-2xl">
        <button
          type="button"
          onClick={() => setActiveSubTab('simulator')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'simulator'
              ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-cosmic-950 shadow-lg shadow-rose-500/20'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Flame className="w-4 h-4" />
          <span>{tr('🌐 3D କଟ୍‌ୱେ ଗୋଲକ ଓ ଡ୍ରିଲ୍ ସିମୁଲେଟର୍', '🌐 3D कटअवे ग्लोब और ड्रिल सिम्युलेटर', '🌐 3D Cutaway Globe & Drill Simulator')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('layers')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'layers'
              ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-cosmic-950 shadow-lg shadow-amber-500/20'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>{tr('🧱 ୫ଟି ସ୍ତରର ବିସ୍ତୃତ ଭୂବୈଜ୍ଞାନିକ ତଥ୍ୟ', '🧱 5 आंतरिक परतों का गहन विश्लेषण', '🧱 5 Interior Strata Deep Dive')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('elements')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'elements'
              ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/20'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>{tr('🧪 ରାସାୟନିକ ମୌଳିକ ଗଠନ (Whole Earth)', '🧪 समग्र रासायनिक तत्व संरचना', '🧪 Bulk Chemical Elements')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('milestones')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'milestones'
              ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-lg shadow-purple-500/20'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>{tr('⛏️ କୋଲା ବୋରହୋଲ୍ ଓ ଡିସ୍କଣ୍ଟିନ୍ୟୁଟି', '⛏️ गहराई मील के पत्थर और असंतत्य', '⛏️ Deep Milestones & Discontinuities')}</span>
        </button>
      </div>

      {/* SUBTAB 1: 3D CUTAWAY GLOBE & DRILL SIMULATOR */}
      {activeSubTab === 'simulator' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: 3D Cutaway WebGL Earth Model */}
            <div className="lg:col-span-6 space-y-4">
              <SafeErrorBoundary fallbackTitle={tr('3D ଭୂଗର୍ଭ ଗୋଲକ', '3D भूगर्भ ग्लोब', '3D Earth Interior Globe')}>
                <EarthInterior3DViewer
                  currentDepthKm={currentDepthKm}
                  selectedLayerId={telemetry.layerId}
                  onSelectLayer={(layerId) => {
                    setSelectedLayerId(layerId);
                    const layer = DETAILED_INTERIOR_LAYERS.find((l) => l.id === layerId);
                    if (layer) {
                      setCurrentDepthKm(Math.round((layer.topDepthKm + layer.bottomDepthKm) / 2));
                    }
                  }}
                />
              </SafeErrorBoundary>

              <div className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl text-xs space-y-2">
                <span className="text-cosmic-gold font-bold flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-cosmic-saffron" />
                  {tr('ଜିଓଡାଇନାମୋ ଓ ଚୁମ୍ବକୀୟ କ୍ଷେତ୍ର (Geodynamo Science):', 'भू-डायनेमो एवं चुंबकीय क्षेत्र विज्ञान:', 'Geodynamo & Geomagnetic Shield Science:')}
                </span>
                <p className="text-slate-300 leading-relaxed text-[11px]">
                  {tr(
                    'ବାହ୍ୟ କେନ୍ଦ୍ରମଣ୍ଡଳ (Outer Core 2,891-5,150 km) ରେ ଥିବା ତରଳ ଲୁହା-ନିକେଲ୍ର କୋରିଓଲିସ୍ ଘୂର୍ଣ୍ଣନ ପୃଥିବୀର ବିଶାଳ ଚୁମ୍ବକୀୟ କ୍ଷେତ୍ର ସୃଷ୍ଟି କରେ, ଯାହା ମହାକାଶର ସୌର ବିକିରଣରୁ ପୃଥିବୀର ବାୟୁମଣ୍ଡଳକୁ ସୁରକ୍ଷା ଦିଏ।',
                    'बाह्य कोर (2,891–5,150 km) में प्रवाहित तरल लोहा-निकल की कोरियोलिस गति पृथ्वी का विशाल चुंबकीय क्षेत्र उत्पन्न करती है, जो सौर विकिरण से हमारे वायुमंडल की रक्षा करती है।',
                    'Coriolis-driven convection in the liquid iron-nickel outer core (2,891–5,150 km) generates Earth’s geomagnetic shield, deflecting harmful solar wind radiation.'
                  )}
                </p>
              </div>
            </div>

            {/* Right Column: Deep Earth Drill Simulator & Telemetry */}
            <div className="lg:col-span-6 space-y-4">
              <div className="bg-gradient-to-r from-rose-950/60 via-slate-950/80 to-amber-950/60 border border-rose-500/30 p-5 rounded-2xl space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <span className="text-[10px] font-mono text-rose-400 uppercase tracking-wider block">
                      {tr('ଭୂଗର୍ଭ ଗଭୀରତା କ୍ଷେତ୍ର', 'भूगर्भ गहराई क्षेत्र', 'Subterranean Depth Zone')}
                    </span>
                    <h4 className="text-lg font-bold text-white font-serif">
                      {language === 'or' ? telemetry.layerNameOr : telemetry.layerNameEn}
                    </h4>
                  </div>

                  <span className="px-3 py-1 rounded-xl text-xs font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    {tr('ଗଭୀରତା:', 'गहराई:', 'Depth:')} {formatNumber(currentDepthKm.toLocaleString('en-US'))} km ({formatNumber((currentDepthKm * 0.621371).toFixed(0))} {tr('ମାଇଲ୍', 'मील', 'mi')})
                  </span>
                </div>

                {/* Depth Slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                    <span>{tr('୦ କି.ମି. (ଭୂପୃଷ୍ଠ)', '0 km (सतह)', '0 km (Surface)')}</span>
                    <span className="text-cosmic-gold font-bold">{tr('ଭୂଗର୍ଭ ଖନନ ଗଭୀରତା (ସ୍ଲାଇଡ୍ କରନ୍ତୁ)', 'भूगर्भ खनन गहराई (स्लाइड करें)', 'Subsurface Drill Depth (Slide)')}</span>
                    <span>{tr('୬,୩୭୧ କି.ମି. (କେନ୍ଦ୍ର)', '6,371 km (केंद्र)', '6,371 km (Center)')}</span>
                  </div>

                  <input
                    type="range"
                    min="0"
                    max="6371"
                    step="5"
                    value={currentDepthKm}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (Number.isFinite(val)) {
                        setCurrentDepthKm(Math.max(0, Math.min(6371, val)));
                      }
                    }}
                    className="w-full h-2.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
                  />

                  {/* Quick Milestone Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-2">
                    <span className="text-[10px] text-slate-400 font-mono mr-1">{tr('ତ୍ୱରିତ ପ୍ରିସେଟ୍:', 'त्वरित प्रीसेट:', 'Quick Presets:')}</span>
                    {[
                      { depth: 0, labelOr: '୦ କି.ମି. (ଭୂପୃଷ୍ଠ)', labelHi: '0 km (भूपर्पटी)', labelEn: '0 km (Crust)' },
                      { depth: 12.26, labelOr: '୧୨.୩ କି.ମି. (କୋଲା)', labelHi: '12.3 km (कोला बोरहोल)', labelEn: '12.3 km (Kola Hole)' },
                      { depth: 35, labelOr: '୩୫ କି.ମି. (ମୋହୋ)', labelHi: '35 km (मोहो)', labelEn: '35 km (Moho)' },
                      { depth: 410, labelOr: '୪୧୦ କି.ମି. (ୱାଡସ୍ଲିଆଇଟ୍)', labelHi: '410 km (संक्रमण)', labelEn: '410 km (Wadsleyite)' },
                      { depth: 660, labelOr: '୬୬୦ କି.ମି. (ନିମ୍ନ ମ୍ୟାଣ୍ଟଲ୍)', labelHi: '660 km (निम्न मैंटल)', labelEn: '660 km (Bridgmanite)' },
                      { depth: 2891, labelOr: '୨,୮୯୧ କି.ମି. (ବାହ୍ୟ କୋର୍)', labelHi: '2,891 km (CMB कोर)', labelEn: '2,891 km (CMB Core)' },
                      { depth: 5150, labelOr: '୫,୧୫୦ କି.ମି. (ଅନ୍ତଃ କୋର୍)', labelHi: '5,150 km (आंतरिक कोर)', labelEn: '5,150 km (Inner Core)' },
                      { depth: 6371, labelOr: '୬,୩୭୧ କି.ମି. (ପୃଥିବୀ କେନ୍ଦ୍ର)', labelHi: '6,371 km (पृथ्वी केंद्र)', labelEn: '6,371 km (Earth Center)' }
                    ].map((item) => (
                      <button
                        key={item.depth}
                        type="button"
                        onClick={() => setCurrentDepthKm(item.depth)}
                        className={`text-[10px] font-mono px-2 py-1 rounded-lg border transition-all cursor-pointer ${
                          Math.abs(currentDepthKm - item.depth) < 10
                            ? 'bg-rose-500 text-white border-white font-bold shadow-md'
                            : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        {tr(item.labelOr, item.labelHi, item.labelEn)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Real-time 6-Metric PREM Geophysical Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-xs font-mono">
                  {/* Pressure (GPa & atm) */}
                  <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-400 block flex items-center gap-1">
                      <Gauge className="w-3.5 h-3.5 text-cyan-400" />
                      {tr('ଚାପ', 'दाब', 'Pressure')}
                    </span>
                    <span className="font-bold text-cyan-300 block text-xs">
                      {telemetry.pressureGpa < 0.01
                        ? `${formatNumber((telemetry.pressureGpa * 1000).toFixed(0))} MPa`
                        : `${formatNumber(telemetry.pressureGpa.toFixed(1))} GPa`}
                    </span>
                    <span className="text-[9px] text-slate-400 block">
                      {formatNumber(Math.round(telemetry.pressureAtm).toLocaleString('en-US'))} atm
                    </span>
                  </div>

                  {/* Temperature */}
                  <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-400 block flex items-center gap-1">
                      <Thermometer className="w-3.5 h-3.5 text-rose-400" />
                      {tr('ତାପମାତ୍ରା', 'तापमान', 'Temperature')}
                    </span>
                    <span className="font-bold text-rose-300 block text-xs">
                      {formatNumber(Math.round(telemetry.tempC).toLocaleString('en-US'))}°C
                    </span>
                    <span className="text-[9px] text-slate-400 block">
                      {formatNumber(Math.round(telemetry.tempK).toLocaleString('en-US'))} K
                    </span>
                  </div>

                  {/* Density (g/cm³) */}
                  <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-400 block flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-amber-400" />
                      {tr('ଘନତ୍ୱ', 'घनत्व', 'Density')}
                    </span>
                    <span className="font-bold text-amber-300 block text-xs">
                      {formatNumber(telemetry.densityGcm3.toFixed(2))} g/cm³
                    </span>
                    <span className="text-[9px] text-slate-400 block">
                      {formatNumber(Math.round(telemetry.densityGcm3 * 1000).toLocaleString('en-US'))} kg/m³
                    </span>
                  </div>

                  {/* P-Wave Velocity */}
                  <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-400 block flex items-center gap-1">
                      <Activity className="w-3.5 h-3.5 text-emerald-400" />
                      {tr('P-ତରଙ୍ଗ ବେଗ (Vp)', 'P-तरंग वेग (Vp)', 'P-Wave Velocity (Vp)')}
                    </span>
                    <span className="font-bold text-emerald-300 block text-xs">
                      {formatNumber(telemetry.vpKms.toFixed(2))} km/s
                    </span>
                    <span className="text-[9px] text-slate-400 block">
                      {tr('ପ୍ରାଥମିକ ସେସ୍ମିକ୍ ତରଙ୍ଗ', 'प्राथमिक भूकंपीय तरंग', 'Primary Compressional Wave')}
                    </span>
                  </div>

                  {/* S-Wave Velocity */}
                  <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-400 block flex items-center gap-1">
                      <Activity className="w-3.5 h-3.5 text-purple-400" />
                      {tr('S-ତରଙ୍ଗ ବେଗ (Vs)', 'S-तरंग वेग (Vs)', 'S-Wave Velocity (Vs)')}
                    </span>
                    <span className={`font-bold block text-xs ${telemetry.vsKms === 0 ? 'text-rose-400' : 'text-purple-300'}`}>
                      {telemetry.vsKms === 0 ? tr('୦ km/s (ତରଳ କୋର୍!)', '0 km/s (द्रव कोर!)', '0 km/s (Liquid Core!)') : `${formatNumber(telemetry.vsKms.toFixed(2))} km/s`}
                    </span>
                    <span className="text-[9px] text-slate-400 block">
                      {telemetry.vsKms === 0
                        ? tr('ତରଳରେ ଗତି କରେ ନାହିଁ', 'द्रव में संचरण नहीं', 'Does Not Propagate in Liquid')
                        : tr('ଦ୍ୱିତୀୟକ ସେସ୍ମିକ୍ ତରଙ୍ଗ', 'द्वितीयक अपरूपण तरंग', 'Secondary Shear Wave')}
                    </span>
                  </div>

                  {/* Local Gravity */}
                  <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-400 block flex items-center gap-1">
                      <Globe2 className="w-3.5 h-3.5 text-teal-400" />
                      {tr('ମାଧ୍ୟାକର୍ଷଣ g(r)', 'गुरुत्वाकर्षण g(r)', 'Gravity g(r)')}
                    </span>
                    <span className="font-bold text-teal-300 block text-xs">
                      {formatNumber(telemetry.gravityMs2.toFixed(2))} m/s²
                    </span>
                    <span className="text-[9px] text-slate-400 block">
                      {currentDepthKm >= 6370
                        ? tr('୦g (କେନ୍ଦ୍ରୀୟ ଭାରହୀନତା)', '0g (केंद्रीय भारहीनता)', '0g (Center Weightlessness)')
                        : `${formatNumber((telemetry.gravityMs2 / 9.82).toFixed(2))} g`}
                    </span>
                  </div>
                </div>

                {/* Insight Narrative */}
                <div className="bg-rose-950/40 border border-rose-500/30 p-3.5 rounded-xl text-xs flex items-center gap-2.5">
                  <Info className="w-4 h-4 text-rose-400 shrink-0" />
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-bold text-rose-200 block">
                      {language === 'or' ? telemetry.phaseStateOr : telemetry.phaseStateEn}:
                    </span>
                    <p className="text-slate-300 leading-relaxed text-[11px]">
                      {language === 'or' ? telemetry.insightOr : telemetry.insightEn}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: 5 CONCENTRIC STRATA DEEP DIVE (WITH INTEGRATED 3D VISUALS) */}
      {activeSubTab === 'layers' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Layer Selector Chips with Authentic Color Coding */}
          <div className="flex flex-wrap items-center gap-2">
            {DETAILED_INTERIOR_LAYERS.map((layer) => {
              const isSelected = selectedLayerId === layer.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-2 ${
                    isSelected
                      ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-cosmic-950 border-white shadow-xl scale-105'
                      : 'bg-cosmic-900/80 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                  }`}
                  style={
                    isSelected
                      ? undefined
                      : { borderColor: `${layer.color}40`, boxShadow: `0 0 10px ${layer.color}15` }
                  }
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: layer.color }} />
                  <span>{(language === 'or' ? layer.nameOr : layer.nameEn).split('(')[0]}</span>
                  <span className="text-[10px] opacity-75 font-mono">({layer.depthRangeKm.split('(')[0]})</span>
                </button>
              );
            })}
          </div>

          {/* Grid Layout: 3D Viewer on Left + Deep Strata Dossier on Right */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 3D Panel */}
            <div className="lg:col-span-5 space-y-4">
              <SafeErrorBoundary fallbackTitle={tr('3D ଭୂଗର୍ଭ ଗୋଲକ', '3D भूगर्भ ग्लोब', '3D Earth Interior Globe')}>
                <EarthInterior3DViewer
                  selectedLayerId={activeLayer.id}
                  currentDepthKm={Math.round((activeLayer.topDepthKm + activeLayer.bottomDepthKm) / 2)}
                  onSelectLayer={(layerId) => setSelectedLayerId(layerId)}
                />
              </SafeErrorBoundary>

              {/* Action Button: Jump directly into 3D Drill Simulator */}
              <button
                type="button"
                onClick={() => handleDrillToLayer(activeLayer)}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-cosmic-950 font-bold text-xs font-mono shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>
                  {tr(
                    `🚀 ଏହି ସ୍ତରକୁ 3D ରେ ଡ୍ରିଲ୍ କରନ୍ତୁ`,
                    `🚀 इस परत में 3D ड्रिल करें`,
                    `🚀 Drill to ${activeLayer.nameEn.split('(')[0]}`
                  )}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Mini Stratigraphic Scale Indicator */}
              <div className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl space-y-2 text-xs">
                <span className="font-mono text-slate-400 text-[10px] uppercase tracking-wider block">
                  {tr('ସ୍ତରୀୟ ମାପକାଠି (୦ ରୁ ୬,୩୭୧ କି.ମି.)', 'स्तरीय पैमाना (0 से 6,371 km)', 'Stratigraphic Scale (0 to 6,371 km)')}
                </span>
                <div className="w-full h-3 rounded-lg overflow-hidden flex border border-slate-800 shadow-inner">
                  {DETAILED_INTERIOR_LAYERS.map((l) => (
                    <div
                      key={l.id}
                      style={{
                        width: `${Math.max(3, l.volumePercent)}%`,
                        backgroundColor: l.color,
                        opacity: l.id === activeLayer.id ? 1 : 0.4
                      }}
                      className="h-full transition-all"
                      title={`${language === 'or' ? l.nameOr : l.nameEn}: ${l.depthRangeKm}`}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>{tr('ଭୂପୃଷ୍ଠ ୦ କି.ମି.', 'सतह 0 km', 'Surface 0 km')}</span>
                  <span className="text-amber-300 font-bold">
                    {tr('ସକ୍ରିୟ:', 'सक्रिय:', 'Active:')} {(language === 'or' ? activeLayer.nameOr : activeLayer.nameEn).split('(')[0]}
                  </span>
                  <span>{tr('କେନ୍ଦ୍ର ୬,୩୭୧ କି.ମି.', 'केंद्र 6,371 km', 'Center 6,371 km')}</span>
                </div>
              </div>
            </div>

            {/* Right Detailed Dossier Panel */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-cosmic-950/90 border-2 border-rose-500/40 p-5 sm:p-6 rounded-3xl space-y-5 shadow-2xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <span className="text-[10px] font-mono text-rose-400 uppercase tracking-widest block">
                      {tr('ଭୂତାତ୍ତ୍ୱିକ ସ୍ତର ବିବରଣୀ', 'भूवैज्ञानिक परत प्रोफ़ाइल', 'Geological Strata Profile')}
                    </span>
                    <h4 className="text-xl sm:text-2xl font-bold text-white font-serif">
                      {language === 'or' ? activeLayer.nameOr : activeLayer.nameEn}
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-cyan-300 font-bold">
                      {tr('ଗଭୀରତା:', 'गहराई:', 'Depth:')} {activeLayer.depthRangeKm}
                    </span>
                    <span className="px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-amber-300 font-bold">
                      {tr('ଆୟତନ:', 'आयतन:', 'Vol:')} {formatNumber(activeLayer.volumePercent)}% • {tr('ବସ୍ତୁତ୍ୱ:', 'द्रव्यमान:', 'Mass:')} {formatNumber(activeLayer.massPercent)}%
                    </span>
                  </div>
                </div>

                {/* 4-Stat Box */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                  <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-400 block">{tr('ତାପମାତ୍ରା ପରିସର:', 'तापमान सीमा:', 'Temperature Range:')}</span>
                    <span className="font-bold text-rose-300 text-xs">{activeLayer.tempRangeC}</span>
                  </div>
                  <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-400 block">{tr('ଚାପ ପରିସର:', 'दाब सीमा:', 'Pressure Range:')}</span>
                    <span className="font-bold text-cyan-300 text-xs">{activeLayer.pressureRangeGpa}</span>
                  </div>
                  <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-400 block">{tr('ଘନତ୍ୱ ପରିସର:', 'घनत्व सीमा:', 'Density Range:')}</span>
                    <span className="font-bold text-amber-300 text-xs">{activeLayer.densityRangeGcm3}</span>
                  </div>
                  <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-400 block">{tr('ପଦାର୍ଥର ଅବସ୍ଥା:', 'पदार्थ अवस्था:', 'State of Matter:')}</span>
                    <span className="font-bold text-emerald-300 text-[11px]">{language === 'or' ? activeLayer.stateOfMatterOr : activeLayer.stateOfMatterEn}</span>
                  </div>
                </div>

                {/* Scientific In-Depth Narrative */}
                <div className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl space-y-2 text-xs">
                  <span className="text-cosmic-gold font-bold flex items-center gap-1.5 text-xs">
                    <Info className="w-4 h-4 text-cosmic-gold" />
                    {tr('ହାର୍ଭାର୍ଡ଼ ଓ PREM ଭୂଭୌତିକ ବିଶ୍ଳେଷଣ:', 'हार्वर्ड एवं PREM भूभौतिकीय विश्लेषण:', 'Harvard & PREM Geophysical Analysis:')}
                  </span>
                  <p className="text-slate-200 leading-relaxed text-xs">
                    {language === 'or' ? activeLayer.scientificNarrativeOr : activeLayer.scientificNarrativeEn}
                  </p>
                </div>

                {/* Mineralogy & Geodynamics Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl space-y-2">
                    <span className="text-cyan-300 font-bold flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-cyan-400" />
                      {tr('ମୁଖ୍ୟ ଖଣିଜ ଓ ଉପାଦାନ:', 'प्रमुख खनिज एवं तत्व:', 'Dominant Minerals:')}
                    </span>
                    <p className="text-slate-300 text-[11px] leading-relaxed bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                      {language === 'or' ? activeLayer.dominantMineralsOr : activeLayer.dominantMineralsEn}
                    </p>
                  </div>

                  <div className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl space-y-2">
                    <span className="text-amber-300 font-bold flex items-center gap-1.5">
                      <Activity className="w-4 h-4 text-amber-400" />
                      {tr('ଭୂଗତିଜ ଭୂମିକା ଓ ପ୍ଲେଟ୍ ଟେକ୍ଟୋନିକ୍ସ:', 'भूगतिकी एवं प्लेट विवर्तनिकी:', 'Geodynamic Role:')}
                    </span>
                    <p className="text-slate-300 text-[11px] leading-relaxed bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                      {language === 'or' ? activeLayer.geodynamicRoleOr : activeLayer.geodynamicRoleEn}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: BULK CHEMICAL ABUNDANCE */}
      {activeSubTab === 'elements' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="text-xs text-slate-300 border-b border-slate-800 pb-2 flex items-center justify-between">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-rose-400" />
              {tr('ସମଗ୍ର ପୃଥିବୀର ପ୍ରମୁଖ ରାସାୟନିକ ମୌଳିକ ଗଠନ', 'संपूर्ण पृथ्वी की रासायनिक संरचना', 'Whole Earth Elemental Abundance')}
            </span>
            <span className="font-mono text-cyan-300">{tr('ମୋଟ: ୯୯.୮% କୋର୍ ଓ ମ୍ୟାଣ୍ଟଲ୍ ବସ୍ତୁତ୍ୱ', 'कुल: 99.8% कोर व मैंटल द्रव्यमान', 'Total: 99.8% Core & Mantle Mass')}</span>
          </div>

          {/* Proportional Stack Bar */}
          <div className="space-y-1.5">
            <div className="w-full h-5 rounded-xl overflow-hidden flex shadow-lg border border-slate-800">
              {BULK_EARTH_ELEMENTS.map((el) => (
                <div
                  key={el.symbol}
                  style={{ width: `${el.wholeEarthPercent}%`, backgroundColor: el.color }}
                  className="h-full transition-all hover:opacity-80 cursor-pointer"
                  title={`${el.name}: ${el.wholeEarthPercent}%`}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-slate-400 pt-1">
              {BULK_EARTH_ELEMENTS.map((el) => (
                <div key={el.symbol} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: el.color }} />
                  <span>{el.symbol} ({formatNumber(el.wholeEarthPercent)}%)</span>
                </div>
              ))}
            </div>
          </div>

          {/* Elemental Comparison Table */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {BULK_EARTH_ELEMENTS.map((el) => (
              <div
                key={el.symbol}
                className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl space-y-2 hover:border-slate-700 transition-all shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-sm font-bold font-mono px-2 py-0.5 rounded-lg bg-slate-900 border" style={{ borderColor: `${el.color}60`, color: el.color }}>
                    {el.symbol}
                  </span>
                  <span className="text-xs font-mono font-bold text-white">{formatNumber(el.wholeEarthPercent)}%</span>
                </div>

                <h5 className="font-bold text-white font-serif">{el.name}</h5>

                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>{tr('ଭୂପୃଷ୍ଠ:', 'भूपर्पटी:', 'Crust:')} <strong className="text-cyan-300">{formatNumber(el.crustPercent)}%</strong></span>
                  <span>•</span>
                  <span>{tr('କେନ୍ଦ୍ର:', 'कोर:', 'Core:')} <strong className="text-rose-400">{formatNumber(el.corePercent)}%</strong></span>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                  {language === 'or' ? el.significanceOr : el.significanceEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 4: FAMOUS DEEP MILESTONES & DISCONTINUITIES */}
      {activeSubTab === 'milestones' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="text-xs text-slate-300 border-b border-slate-800 pb-2 flex items-center justify-between">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              {tr('ଭୂଗର୍ଭ ଖନନ ରେକର୍ଡ ଓ ପ୍ରମୁଖ ସେସ୍ମିକ୍ ସୀମାରେଖା', 'भूगर्भ खनन रिकॉर्ड एवं प्रमुख भूकंपीय सीमाएँ', 'Deep Milestones & Seismic Discontinuities')}
            </span>
            <span className="font-mono text-amber-300">
              {formatNumber(DEEP_EARTH_MILESTONES.length)} {tr('ପ୍ରାମାଣିକ ଲ୍ୟାଣ୍ଡମାର୍କ', 'सत्यापित सीमाएँ', 'Verified Landmarks')}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {DEEP_EARTH_MILESTONES.map((m) => (
              <div
                key={m.depthKm}
                className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl space-y-2 hover:border-rose-500/40 transition-all shadow-xl"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{m.icon}</span>
                    <span className="font-bold text-white font-serif text-sm">{language === 'or' ? m.nameOr : m.nameEn}</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-lg border border-rose-500/20">
                    {formatNumber(m.depthKm)} km
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400">
                  <span>{tr('ଚାପ:', 'दाब:', 'Pressure:')} <strong className="text-cyan-300">{formatNumber(m.pressureGpa)} GPa</strong></span>
                  <span>•</span>
                  <span>{tr('ତାପମାତ୍ରା:', 'तापमान:', 'Temp:')} <strong className="text-rose-300">{formatNumber(m.tempC)}°C</strong></span>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                  {language === 'or' ? m.descOr : m.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
