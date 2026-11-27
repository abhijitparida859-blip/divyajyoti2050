import React, { useState, useMemo, useRef } from 'react';
import { useI18n } from '../../localization/i18n';
import {
  Sparkles,
  Flame,
  Globe2,
  Rocket,
  BookOpen,
  Award,
  Atom,
  Clock,
  Compass,
  ChevronRight,
  ChevronLeft,
  Info,
  Calculator,
  Gauge,
  Activity,
  Microscope,
  Scale,
  Orbit,
  Layers,
  Copy,
  Check,
  ShieldAlert,
  Zap,
  RotateCw,
  Radio
} from 'lucide-react';
import { PlanetName } from '../../types/jataka';
import { NASA_SOLAR_PHYSICS } from './nasaPhysicsData';
import { LiveBigBangSimulator } from './LiveBigBangSimulator';
import { PLANETARY_SCIENCE_DATA, PlanetaryDossier } from '../../data/planetaryScienceData';
import { Planet3DViewer } from './Planet3DViewer';
import { SPACE_MISSIONS_DATA, SpaceMission } from '../../data/spaceMissionsData';
import { Mission3DViewer } from './Mission3DViewer';
import { SafeErrorBoundary } from '../common/SafeErrorBoundary';

export const CosmicEncyclopedia: React.FC = () => {
  const { language, formatNumber } = useI18n();
  const tr = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;
  const cleanField = (value: string) => {
    if (language === 'or') return value;
    const odiaDigitsNormalized = value.replace(/[୦-୯]/g, (d) => String(d.charCodeAt(0) - 0x0b66));
    const noOdiaParens = odiaDigitsNormalized.replace(/\([^)]*[\u0B00-\u0B7F][^)]*\)/g, '');
    if (!/[\u0B00-\u0B7F]/.test(noOdiaParens)) {
      return noOdiaParens.replace(/\s{2,}/g, ' ').trim();
    }
    const latinMatches = Array.from(noOdiaParens.matchAll(/\(([^()]*[A-Za-z0-9][^()]*)\)/g))
      .map((m) => m[1].trim())
      .filter((s) => !/[\u0B00-\u0B7F]/.test(s));
    if (latinMatches.length > 0) return latinMatches.join(' • ');
    return (
      noOdiaParens
        .replace(/[\u0B00-\u0B7F]+/g, '')
        .replace(/[()]/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim() || '—'
    );
  };
  const [activeSection, setActiveSection] = useState<'bigbang' | 'solarsystem' | 'missions' | 'astrophysics'>('missions');
  const [selectedPlanetKey, setSelectedPlanetKey] = useState<string>('Guru');

  // Interactive Planetary Science Explorer states
  const [planetSubTab, setPlanetSubTab] = useState<'physics' | 'vedic' | 'missions' | 'moons'>('physics');
  const [userWeight, setUserWeight] = useState<number>(70);
  const [copiedMantra, setCopiedMantra] = useState<boolean>(false);
  const [planetFilter, setPlanetFilter] = useState<'all' | 'navagraha' | 'giants' | 'rocky'>('all');
  const planetChipsRef = useRef<HTMLDivElement>(null);

  // Interactive Space Missions Explorer states
  const [selectedMissionId, setSelectedMissionId] = useState<string>('Chandrayaan3');
  const [missionFilter, setMissionFilter] = useState<'all' | 'isro' | 'nasa' | 'moon' | 'mars' | 'deepspace'>('all');
  const [missionSubTab, setMissionSubTab] = useState<'overview' | 'payloads' | 'timeline' | 'specs'>('overview');
  const missionChipsRef = useRef<HTMLDivElement>(null);

  // Interactive Kepler's 3rd Law state
  const [keplerAU, setKeplerAU] = useState<number>(1.0);

  // Interactive Gravity & Escape Velocity state
  const [calcMass, setCalcMass] = useState<number>(1.0); // in Earth masses
  const [calcRadius, setCalcRadius] = useState<number>(1.0); // in Earth radii

  const activeDossier = PLANETARY_SCIENCE_DATA[selectedPlanetKey] || PLANETARY_SCIENCE_DATA['Guru'];
  const activeMission = SPACE_MISSIONS_DATA[selectedMissionId] || SPACE_MISSIONS_DATA['Chandrayaan3'];

  // Filtered mission list
  const filteredMissions = useMemo(() => {
    return Object.values(SPACE_MISSIONS_DATA).filter((m) => {
      if (missionFilter === 'all') return true;
      if (missionFilter === 'isro') return m.agency === 'ISRO' || m.agency === 'ISRO-NASA';
      if (missionFilter === 'nasa') return m.agency === 'NASA' || m.agency === 'NASA-ESA' || m.agency === 'ISRO-NASA';
      if (missionFilter === 'moon') return m.target === 'Moon';
      if (missionFilter === 'mars') return m.target === 'Mars';
      if (missionFilter === 'deepspace') return m.target === 'Deep Space' || m.target === 'Sun' || m.target === 'Jupiter' || m.target === 'Saturn';
      return true;
    });
  }, [missionFilter]);

  const scrollMissionChips = (direction: 'left' | 'right') => {
    if (missionChipsRef.current) {
      const offset = direction === 'left' ? -260 : 260;
      missionChipsRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };


  // Filtered planet list
  const filteredPlanetKeys = useMemo(() => {
    return Object.keys(PLANETARY_SCIENCE_DATA).filter((key) => {
      const d = PLANETARY_SCIENCE_DATA[key];
      if (planetFilter === 'all') return true;
      if (planetFilter === 'navagraha') {
        return ['Surya', 'Chandra', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu', 'PrithviChandra'].includes(key);
      }
      if (planetFilter === 'giants') {
        return d.category === 'gas_giant' || d.category === 'ice_giant';
      }
      if (planetFilter === 'rocky') {
        return d.category === 'rocky' || d.category === 'star' || d.category === 'lunar_node';
      }
      return true;
    });
  }, [planetFilter]);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyMantra = async (mantraText: string) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(mantraText);
        setCopiedMantra(true);
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => setCopiedMantra(false), 2000);
      }
    } catch (err) {
      console.warn('Clipboard write failed:', err);
    }
  };

  const scrollPlanetChips = (direction: 'left' | 'right') => {
    if (planetChipsRef.current) {
      const offset = direction === 'left' ? -260 : 260;
      planetChipsRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };


  return (
    <div className="bg-gradient-to-b from-cosmic-950 via-cosmic-900 to-cosmic-950 border-2 border-cosmic-gold/30 rounded-3xl p-5 sm:p-7 shadow-2xl backdrop-blur-2xl space-y-6 text-slate-100">
      {/* Header: Cosmic Encyclopedia Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cosmic-gold/20 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Atom className="w-6 h-6 text-cosmic-saffron animate-spin-slow" />
            <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-cosmic-gold via-yellow-200 to-amber-400 bg-clip-text text-transparent font-serif">
              {tr('ବ୍ରହ୍ମାଣ୍ଡ ବିଜ୍ଞାନ ଓ ବୈଦିକ ସୃଷ୍ଟି ଜ୍ଞାନକୋଷ', 'ब्रह्माण्ड विज्ञान एवं वैदिक सृष्टि ज्ञानकोश', 'Cosmic Science & Vedic Universe Encyclopedia')}
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {tr(
              'NASA ମହାକାଶ ପଦାର୍ଥ ବିଜ୍ଞାନ, ବିଗ୍ ବ୍ୟାଙ୍ଗ୍ ଥିଓରୀ, ଋଗ୍‌ବେଦ ହିରଣ୍ୟଗର୍ଭ ଏବଂ ISRO/NASA ମହାକାଶ ଗବେଷଣା',
              'NASA खगोल भौतिकी, बिग बैंग सिद्धांत, ऋग्वेद हिरण्यगर्भ एवं ISRO/NASA अंतरिक्ष अन्वेषण',
              'NASA Astrophysics, Big Bang Theory, Rigvedic Hiranyagarbha Cosmology, & ISRO Space Exploration'
            )}
          </p>
        </div>

        {/* 4 Main Section Navigation Pills */}
        <div className="flex flex-wrap items-center gap-1.5 bg-cosmic-950/90 border border-slate-800 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveSection('bigbang')}
            className={`px-3 py-1.5 text-xs rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSection === 'bigbang'
                ? 'bg-gradient-to-r from-cosmic-saffron to-amber-500 text-white shadow-lg'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{tr('💥 ବିଗ୍ ବ୍ୟାଙ୍ଗ୍ ଓ ବ୍ରହ୍ମାଣ୍ଡ', '💥 बिग बैंग और ब्रह्माण्ड', '💥 Big Bang Theory')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('solarsystem')}
            className={`px-3 py-1.5 text-xs rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSection === 'solarsystem'
                ? 'bg-gradient-to-r from-cosmic-gold to-yellow-400 text-cosmic-950 shadow-lg'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            <span>{tr('🪐 ଗ୍ରହମଣ୍ଡଳ ବିଜ୍ଞାନ', '🪐 सौर मंडल विज्ञान', '🪐 Solar Planets')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('missions')}
            className={`px-3 py-1.5 text-xs rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSection === 'missions'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-cosmic-950 shadow-lg'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>{tr('🚀 ISRO / NASA ମିଶନ୍', '🚀 ISRO / NASA मिशन', '🚀 Space Missions')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('astrophysics')}
            className={`px-3 py-1.5 text-xs rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSection === 'astrophysics'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/25'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Microscope className="w-3.5 h-3.5" />
            <span>{tr('🔬 ମହାକାଶ ପଦାର୍ଥ ବିଜ୍ଞାନ ଲାବୋରେଟୋରୀ', '🔬 खगोल भौतिकी प्रयोगशाला', '🔬 Astrophysics Lab')}</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: BIG BANG THEORY & VEDIC COSMOLOGY */}
      {activeSection === 'bigbang' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Live Interactive Big Bang Simulator */}
          <SafeErrorBoundary fallbackTitle={tr('ବିଗ୍ ବ୍ୟାଙ୍ଗ୍ ସିମୁଲେଟର', 'बिग बैंग सिम्युलेटर', 'Big Bang Simulator')}>
            <LiveBigBangSimulator />
          </SafeErrorBoundary>

          {/* Hero Banner: Science meets Sanskrit Shastra */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-cosmic-950/70 border border-cosmic-gold/25 rounded-2xl p-5 shadow-xl">
            <div className="space-y-3">
              <span className="text-[11px] font-bold text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-cosmic-saffron" />
                {tr('ଆଧୁନିକ ମହାକାଶ ପଦାର୍ଥ ବିଜ୍ଞାନ (Modern Astrophysics)', 'आधुनिक खगोल भौतिकी (Modern Astrophysics)', 'Modern Astrophysics')}
              </span>
              <h3 className="text-lg font-bold text-white font-serif">
                {tr('୧୩.୮ ବିଲିୟନ ବର୍ଷ ପୂର୍ବେ: ମହା ବିସ୍ଫୋରଣ (The Big Bang)', '13.8 अरब वर्ष पूर्व: महाविस्फोट (The Big Bang)', '13.8 Billion Years Ago: The Big Bang')}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {tr(
                  'ଆଧୁନିକ ପଦାର୍ଥ ବିଜ୍ଞାନ ଅନୁସାରେ, ସମୟ ଏବଂ ସ୍ଥାନ (Space-Time) ର ଆରମ୍ଭ ଏକ ଅସୀମ ଘନତ୍ୱ ଓ ଶକ୍ତି ବିଶିଷ୍ଟ ବିନ୍ଦୁ (Singularity) ରୁ ହୋଇଥିଲା। ୧୦⁻³² ସେକେଣ୍ଡରେ ପ୍ରଚଣ୍ଡ କସ୍ମିକ୍ ଇନଫ୍ଲେସନ୍ (Cosmic Inflation) ହୋଇ ବ୍ରହ୍ମାଣ୍ଡ ସୃଷ୍ଟି ହେଲା। ପରେ ହାଇଡ୍ରୋଜେନ୍ ଓ ହିଲିୟମ୍ ମିଶି ପ୍ରଥମ ତାରକା, ଗାଲାକ୍ସି ଏବଂ ୪.୬ ବିଲିୟନ ବର୍ଷ ପୂର୍ବେ ଆମ ସୌରମଣ୍ଡଳ ଗଠନ କଲେ।',
                  'आधुनिक भौतिकी के अनुसार, समय और स्थान (Space-Time) की शुरुआत एक अनंत घनत्व व ऊर्जा वाले बिंदु (Singularity) से हुई। 10⁻³² सेकंड में तीव्र कॉस्मिक इन्फ्लेशन से ब्रह्माण्ड बना। बाद में हाइड्रोजन व हीलियम से प्रथम तारे, आकाशगंगाएँ तथा 4.6 अरब वर्ष पूर्व हमारा सौरमण्डल निर्मित हुआ।',
                  'According to modern astrophysics, the universe emerged 13.8 billion years ago from an infinitely dense singularity. Rapid cosmic inflation forged fundamental particles, leading to stars, galaxies, and the formation of our solar system 4.6 billion years ago.'
                )}
              </p>
            </div>

            <div className="space-y-3 bg-cosmic-900/60 p-4 rounded-xl border border-cosmic-gold/20">
              <span className="text-[11px] font-bold text-cosmic-gold uppercase tracking-widest flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-cosmic-gold" />
                {tr('ଋଗ୍‌ବେଦ ନାସଦୀୟ ସୂକ୍ତ ଓ ହିରଣ୍ୟଗର୍ଭ (Ancient Vedic Insight)', 'ऋग्वेद नासदीय सूक्त एवं हिरण्यगर्भ (वैदिक दृष्टिकोण)', 'Rigvedic Nasadiya Sukta & Hiranyagarbha')}
              </span>
              <div className="text-xs font-serif italic text-yellow-200/90 border-l-2 border-cosmic-gold pl-3 py-1">
                {tr(
                  '"ନାସଦାସୀନ୍ନୋ ସଦାସୀତ୍ ତଦାନୀମ୍ ନାସୀଦ୍ରଜୋ ନୋ ବ୍ୟୋମା ପରୋ ୟତ୍..."',
                  '"नासदासीन्नो सदासीत्तदानीं नासीद्रजो नो व्योमा परो यत्..."',
                  '"Nasad asin no sad asit tadanim, nasid rajo no vyoma paro yat..."'
                )}<br />
                — {tr('ଋଗ୍‌ବେଦ ମଣ୍ଡଳ ୧୦, ସୂକ୍ତ ୧୨୯ (ନାସଦୀୟ ସୂକ୍ତ)', 'ऋग्वेद मण्डल 10, सूक्त 129 (नासदीय सूक्त)', 'Rigveda Mandala 10, Hymn 129 (Nasadiya Sukta)')}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {tr(
                  'ଋଗ୍‌ବେଦର ଋଷିମାନେ ଲେଖିଥିଲେ ଯେ ସୃଷ୍ଟି ପୂର୍ବରୁ ନା ଥିଲା ସତ୍ ନା ଥିଲା ଅସତ୍, ନା ଥିଲା ମୃତ୍ୟୁ ନା ଥିଲା ଅମରତ୍ୱ! ଏକମାତ୍ର ସୁପ୍ରିମ୍ କସ୍ମିକ୍ ଏନର୍ଜି (ହିରଣ୍ୟଗର୍ଭ - Golden Seed) ବିନ୍ଦୁ ନାଦରୁ ସ୍ଫୋରଣ ହୋଇ ବ୍ରହ୍ମାଣ୍ଡର ଉତ୍ପତ୍ତି ଘଟିଲା। ବୈଦିକ କାଳଗଣନାରେ ୧ କଳ୍ପ = ୪.୩୨ ବିଲିୟନ ବର୍ଷ, ଯାହା ପୃଥିବୀର ବୈଜ୍ଞାନିକ ଆୟୁଷ ସହିତ ଆଶ୍ଚର୍ଯ୍ୟଜନକ ଭାବେ ନିକଟତମ!',
                  'ऋग्वेद के ऋषियों ने लिखा था कि सृष्टि से पहले न सत् था न असत्, न मृत्यु थी न अमरत्व! एकमात्र परम ऊर्जा (हिरण्यगर्भ) बिंदु से विस्फोट होकर ब्रह्माण्ड की उत्पत्ति हुई। वैदिक कालगणना में 1 कल्प = 4.32 अरब वर्ष, जो पृथ्वी की वैज्ञानिक आयु के आश्चर्यजनक रूप से निकटतम है!',
                  'Thousands of years before modern telescopes, Vedic sages discovered that existence arose from a primordial cosmic golden egg (Hiranyagarbha). The Vedic cosmic day (Kalpa = 4.32 billion years) astonishingly aligns with modern geological estimates!'
                )}
              </p>
            </div>
          </div>

          {/* Timeline of the Cosmos (4 Epochs) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl space-y-2">
              <span className="text-[10px] font-mono text-cosmic-gold">{tr('t = ୦ ସେକେଣ୍ଡ', 't = 0 सेकंड', 't = 0 sec')}</span>
              <h4 className="text-sm font-bold text-white">{tr('୧. ସିଙ୍ଗୁଲାରିଟି (Singularity)', '1. सिंगुलैरिटी (Singularity)', '1. Cosmic Singularity')}</h4>
              <p className="text-[11px] text-slate-400">
                {tr(
                  'ଅସୀମ ଶକ୍ତିର ଏକକ ବିନ୍ଦୁରୁ ସମୟ, ସ୍ଥାନ ଓ ପଦାର୍ଥର ଜନ୍ମ। ବୈଦିକ ଦର୍ଶନରେ ଏହାକୁ ମହା ବିନ୍ଦୁ ନାଦ କୁହାଯାଏ।',
                  'अनंत ऊर्जा के एकल बिंदु से समय, आकाश और पदार्थ का जन्म। वैदिक दर्शन में इसे महाबिंदु नाद कहा जाता है।',
                  'Birth of space-time and matter from a point of infinite energy density, echoed in Vedic Bindu-Nada philosophy.'
                )}
              </p>
            </div>

            <div className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl space-y-2">
              <span className="text-[10px] font-mono text-cosmic-gold">{tr('t = ୩୮୦,୦୦୦ ବର୍ଷ', 't = 380,000 वर्ष', 't = 380,000 Years')}</span>
              <h4 className="text-sm font-bold text-white">{tr('୨. ପ୍ରଥମ ଆଲୋକ (CMBR)', '2. प्रथम प्रकाश (CMBR)', '2. First Light (CMBR)')}</h4>
              <p className="text-[11px] text-slate-400">
                {tr(
                  'ବ୍ରହ୍ମାଣ୍ଡ ଶୀତଳ ହୋଇ ପ୍ରଥମ ଥର ଫୋଟୋନ୍ ମୁକ୍ତ ହେଲେ। ଏହି ପ୍ରାଚୀନ ଆଲୋକ ଆଜି ମାଇକ୍ରୋୱେଭ୍ ବ୍ୟାକଗ୍ରାଉଣ୍ଡ୍ ଭାବେ ବିଦ୍ୟମାନ।',
                  'ब्रह्माण्ड के शीतल होने पर पहली बार फोटॉन मुक्त हुए। यह प्राचीन प्रकाश आज माइक्रोवेव बैकग्राउंड (CMB) के रूप में विद्यमान है।',
                  'As atoms formed and the cosmos cooled, photons streamed freely for the first time, persisting today as the 2.725 K CMB.'
                )}
              </p>
            </div>

            <div className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl space-y-2">
              <span className="text-[10px] font-mono text-cosmic-gold">{tr('t = ୪୦ କୋଟି - ୧ ବିଲିୟନ ବର୍ଷ', 't = 40 करोड़ - 1 अरब वर्ष', 't = 400M - 1B Years')}</span>
              <h4 className="text-sm font-bold text-white">{tr('୩. ପ୍ରଥମ ଗାଲାକ୍ସି ଓ ତାରକା', '3. प्रथम आकाशगंगा और तारे', '3. First Stars & Galaxies')}</h4>
              <p className="text-[11px] text-slate-400">
                {tr(
                  'ମାଧ୍ୟାକର୍ଷଣ ଶକ୍ତି ଦ୍ୱାରା ନକ୍ଷତ୍ରମଣ୍ଡଳ, ଆକାଶଗଙ୍ଗା (Milky Way) ଓ ବ୍ରହ୍ମାଣ୍ଡୀୟ କସ୍ମିକ୍ ୱେବ୍ ଗଠିତ ହେଲା।',
                  'गुरुत्वाकर्षण बल द्वारा नक्षत्रमण्डल, आकाशगंगा (Milky Way) और ब्रह्माण्ड का कॉस्मिक वेब निर्मित हुआ।',
                  'Gravity pulled hydrogen clouds into the earliest Pop III stars, assembling protogalaxies and the cosmic web.'
                )}
              </p>
            </div>

            <div className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl space-y-2">
              <span className="text-[10px] font-mono text-cosmic-gold">{tr('t = ୪.୬ ବିଲିୟନ ବର୍ଷ ପୂର୍ବେ', 't = 4.6 अरब वर्ष पूर्व', 't = 4.6 Billion Years Ago')}</span>
              <h4 className="text-sm font-bold text-white">{tr('୪. ଆମ ସୌରମଣ୍ଡଳ ସୃଷ୍ଟି', '4. हमारे सौरमण्डल की उत्पत्ति', '4. Formation of Solar System')}</h4>
              <p className="text-[11px] text-slate-400">
                {tr(
                  'ସୌର ନେବୁଲା (Solar Nebula) ର ଧୂଳି ଓ ଗ୍ୟାସ୍ ଘନୀଭୂତ ହୋଇ ସୂର୍ଯ୍ୟ, ପୃଥିବୀ ଏବଂ ସମସ୍ତ ଗ୍ରହମଣ୍ଡଳ ଜନ୍ମ ନେଲେ।',
                  'सौर नीहारिका (Solar Nebula) की धूल व गैस के संघनन से सूर्य, पृथ्वी और सभी ग्रहों का जन्म हुआ।',
                  'Collapse of our primordial Solar Nebula ignited the Sun and accreted Earth and the planetary system.'
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: GOOGLE SOLAR SYSTEM & VEDIC PLANETARY SCIENCE DOSSIER */}
      {activeSection === 'solarsystem' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Planet Category Filter Bar & Scrolling Chips */}
          <div className="space-y-3 bg-cosmic-950/80 border border-slate-800/80 p-3.5 rounded-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Globe2 className="w-4 h-4 text-cosmic-gold animate-spin-slow" />
                <span className="text-xs font-bold text-slate-200">
                  {language === 'or'
                    ? 'ସୌରମଣ୍ଡଳ ଗ୍ରହ ଓ ନବଗ୍ରହ ଚୟନ କରନ୍ତୁ:'
                    : language === 'hi'
                    ? 'सौरमंडल ग्रह एवं नवग्रह चुनें:'
                    : 'Select Celestial World & Planetary Dossier:'}
                </span>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] font-medium">
                {[
                  { id: 'all', labelOr: 'ସମସ୍ତ (୧୨)', labelHi: 'सभी (12)', labelEn: 'All Worlds (12)' },
                  { id: 'navagraha', labelOr: 'ନବଗ୍ରହ (୯)', labelHi: 'नवग्रह (9)', labelEn: 'Navagraha (9)' },
                  { id: 'giants', labelOr: 'ଜାଏଣ୍ଟ ଗ୍ରହ', labelHi: 'विशाल ग्रह', labelEn: 'Gas & Ice Giants' },
                  { id: 'rocky', labelOr: 'ଶିଳା ଗ୍ରହ', labelHi: 'चट्टानी ग्रह', labelEn: 'Rocky Planets' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPlanetFilter(f.id as any)}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      planetFilter === f.id
                        ? 'bg-cosmic-gold text-cosmic-950 font-bold shadow-md'
                        : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {language === 'or' ? f.labelOr : language === 'hi' ? f.labelHi : f.labelEn}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrolling Planet Selector Row with Navigation Arrows */}
            <div className="relative flex items-center group">
              <button
                type="button"
                onClick={() => scrollPlanetChips('left')}
                className="absolute -left-2 z-10 w-7 h-7 rounded-full bg-cosmic-900/90 border border-cosmic-gold/40 text-cosmic-gold hover:bg-cosmic-gold hover:text-cosmic-950 flex items-center justify-center shadow-lg transition-all cursor-pointer opacity-80 hover:opacity-100"
                title="Scroll Left"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div
                ref={planetChipsRef}
                className="flex items-center gap-2 overflow-x-auto scroll-smooth no-scrollbar py-1 px-4 w-full"
              >
                {filteredPlanetKeys.map((key) => {
                  const data = PLANETARY_SCIENCE_DATA[key];
                  const isSelected = selectedPlanetKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedPlanetKey(key)}
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer border flex-shrink-0 shadow-md ${
                        isSelected
                          ? 'bg-gradient-to-r from-cosmic-gold to-yellow-400 text-cosmic-950 border-white shadow-xl shadow-cosmic-gold/25 scale-[1.02]'
                          : 'bg-cosmic-950/80 text-slate-300 border-slate-800 hover:border-cosmic-gold/50 hover:text-cosmic-gold'
                      }`}
                    >
                      <span className="text-base">{data.symbol.split(' ')[0]}</span>
                      <span>{language === 'or' ? data.nameOr : data.nameEn}</span>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                          isSelected ? 'bg-cosmic-950/20 text-cosmic-950' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {data.category === 'gas_giant'
                          ? tr('ଗ୍ୟାସ୍', 'गैस', 'Gas')
                          : data.category === 'ice_giant'
                          ? tr('ବରଫ', 'बर्फ', 'Ice')
                          : data.category === 'star'
                          ? tr('ତାରା', 'तारा', 'Star')
                          : data.category === 'lunar_node'
                          ? tr('ବିନ୍ଦୁ', 'बिंदु', 'Node')
                          : tr('ଶିଳା', 'चट्टान', 'Rocky')}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => scrollPlanetChips('right')}
                className="absolute -right-2 z-10 w-7 h-7 rounded-full bg-cosmic-900/90 border border-cosmic-gold/40 text-cosmic-gold hover:bg-cosmic-gold hover:text-cosmic-950 flex items-center justify-center shadow-lg transition-all cursor-pointer opacity-80 hover:opacity-100"
                title={tr('ଡାହାଣକୁ ସ୍କ୍ରୋଲ୍ କରନ୍ତୁ', 'दाएँ स्क्रॉल करें', 'Scroll Right')}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Planet Grand Dossier */}
          <div
            className={`bg-gradient-to-b ${activeDossier.gradientBg} border-2 ${activeDossier.borderColor} rounded-3xl p-5 sm:p-7 shadow-2xl backdrop-blur-2xl space-y-6 transition-all duration-300`}
          >
            {/* Header: Title, Sanskrit Name, Category Badge & Quick Key Stats */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-[10px] font-bold uppercase tracking-widest font-mono px-2.5 py-1 rounded-full border ${activeDossier.badgeBg}`}>
                    {activeDossier.category === 'gas_giant'
                      ? tr('NASA ଓ ESA ଗ୍ୟାସ୍ ଦାନବ ଗ୍ରହ', 'NASA एवं ESA गैस दानव ग्रह', 'NASA & ESA Gas Giant')
                      : activeDossier.category === 'ice_giant'
                      ? tr('NASA ଓ ESA ବରଫ ଦାନବ ଗ୍ରହ', 'NASA एवं ESA हिम दानव ग्रह', 'NASA & ESA Ice Giant')
                      : activeDossier.category === 'star'
                      ? tr('ହଳଦିଆ ବାମନ କେନ୍ଦ୍ରୀୟ ନକ୍ଷତ୍ର', 'पीला वामन केंद्रीय तारा', 'Yellow Dwarf Central Star')
                      : activeDossier.category === 'lunar_node'
                      ? tr('ଚନ୍ଦ୍ରପଥ ଓ କ୍ରାନ୍ତିବୃତ୍ତ ସଂଯୋଗ ବିନ୍ଦୁ', 'चंद्र कक्षा एवं क्रांतिवृत्त पात बिंदु', 'Astronomical Lunar Intersection Node')
                      : tr('ଶିଳାମୟ ପାର୍ଥିବ ଗ୍ରହ / ପିଣ୍ଡ', 'स्थलीय चट्टानी ग्रह / पिंड', 'Terrestrial Habitable / Rocky Body')}
                  </span>
                  {language === 'hi' ? (
                    <span className="text-xs text-cosmic-gold font-serif italic">
                      {activeDossier.sanskritName}
                    </span>
                  ) : language === 'en' ? (
                    <span className="text-xs text-cosmic-gold font-serif italic">
                      {/\(([^)]+)\)/.exec(activeDossier.sanskritName)?.[1] || activeDossier.id}
                    </span>
                  ) : null}
                </div>

                <h3 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-3 font-serif">
                  <span className="text-3xl sm:text-4xl" style={{ color: activeDossier.themeColor }}>
                    {activeDossier.symbol}
                  </span>
                  <span>{language === 'or' ? activeDossier.nameOr : activeDossier.nameEn}</span>
                </h3>

                <p className="text-xs text-slate-300 font-mono">
                  {language === 'or' ? activeDossier.nameEn : activeDossier.id}
                </p>
              </div>

              {/* Quick Key Metric Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="bg-cosmic-950/80 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-mono">{tr('ବସ୍ତୁତ୍ୱ', 'द्रव्यमान', 'Mass')}</span>
                  <span className="text-xs font-bold text-amber-300 font-mono">{activeDossier.massEarthRel}</span>
                </div>
                <div className="bg-cosmic-950/80 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-mono">{tr('ମାଧ୍ୟାକର୍ଷଣ (g)', 'गुरुत्वाकर्षण (g)', 'Gravity (g)')}</span>
                  <span className="text-xs font-bold text-emerald-400 font-mono">{formatNumber(activeDossier.gravityG)} g</span>
                </div>
                <div className="bg-cosmic-950/80 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-mono">{tr('ଦୂରତା', 'दूरी', 'Distance')}</span>
                  <span className="text-xs font-bold text-cyan-300 font-mono">{activeDossier.semiMajorAxisAU}</span>
                </div>
                <div className="bg-cosmic-950/80 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-mono">{tr('ଉପଗ୍ରହ', 'उपग्रह', 'Moons')}</span>
                  <span className="text-xs font-bold text-violet-300 font-mono">{formatNumber(activeDossier.knownMoonsCount)} {tr('ଉପଗ୍ରହ', 'उपग्रह', 'Moons')}</span>
                </div>
              </div>
            </div>

            {/* 4 Interactive Sub-Tabs */}
            <div className="flex flex-wrap items-center gap-2 bg-cosmic-950/90 border border-slate-800 p-1.5 rounded-2xl">
              <button
                type="button"
                onClick={() => setPlanetSubTab('physics')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  planetSubTab === 'physics'
                    ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Microscope className="w-4 h-4" />
                <span>{tr('🔬 ନାସା ମହାକାଶ ପଦାର୍ଥ ବିଜ୍ଞାନ', '🔬 NASA खगोल भौतिकी प्रोफ़ाइल', '🔬 NASA Astrophysics Profile')}</span>
              </button>

              <button
                type="button"
                onClick={() => setPlanetSubTab('vedic')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  planetSubTab === 'vedic'
                    ? 'bg-gradient-to-r from-cosmic-gold to-amber-500 text-cosmic-950 shadow-lg shadow-cosmic-gold/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>{tr('📜 ବୈଦିକ ଜ୍ୟୋତିଷ ଓ ଋଷି ସିଦ୍ଧାନ୍ତ', '📜 वैदिक ज्योतिष एवं ऋषि सिद्धांत', '📜 Vedic Astrological Heritage')}</span>
              </button>

              <button
                type="button"
                onClick={() => setPlanetSubTab('missions')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  planetSubTab === 'missions'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-cosmic-950 shadow-lg shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Rocket className="w-4 h-4" />
                <span>
                  {tr('🚀 ମହାକାଶ ଅଭିଯାନ', '🚀 अंतरिक्ष अभियान', '🚀 Space Missions')} ({formatNumber(activeDossier.spaceMissions.length)})
                </span>
              </button>

              {activeDossier.majorMoons && activeDossier.majorMoons.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPlanetSubTab('moons')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    planetSubTab === 'moons'
                      ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-lg shadow-purple-500/20'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Orbit className="w-4 h-4" />
                  <span>
                    {tr('🪐 ଉପଗ୍ରହ ଓ ସାଗର ମଣ୍ଡଳ', '🪐 उपग्रह एवं महासागर जगत', '🪐 Ocean Worlds')} ({formatNumber(activeDossier.majorMoons.length)})
                  </span>
                </button>
              )}
            </div>

            {/* TAB 1: NASA ASTROPHYSICAL PROFILE & 3D VIEWER */}
            {planetSubTab === 'physics' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left Column: 3D WebGL Model & Weight Calculator */}
                  <div className="lg:col-span-5 space-y-4">
                    {/* 3D WebGL Viewer */}
                    <SafeErrorBoundary fallbackTitle={tr('3D ଗ୍ରହ ଦର୍ଶକ', '3D ग्रह दर्शक', '3D Planet Viewer')}>
                      <Planet3DViewer
                        planetKey={selectedPlanetKey}
                        name={language === 'or' ? activeDossier.nameOr : activeDossier.nameEn}
                        axialTilt={activeDossier.axialTiltDeg}
                        rotationPeriod={activeDossier.dayLength}
                        themeColor={activeDossier.themeColor}
                      />
                    </SafeErrorBoundary>

                    {/* Interactive Weight on this Planet Calculator */}
                    <div className="bg-cosmic-950/90 border border-slate-800 p-4 rounded-2xl space-y-3 shadow-xl">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                          <Scale className="w-4 h-4 text-cosmic-gold" />
                          {tr('ଏହି ଗ୍ରହରେ ଆପଣଙ୍କ ଓଜନ କେତେ ହେବ?', 'इस ग्रह पर आपका भार कितना होगा?', 'Your Weight on this Celestial World:')}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-400">
                          g = {activeDossier.surfaceGravityMs2}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <label className="text-slate-400">{tr('ପୃଥିବୀରେ ଆପଣଙ୍କ ଓଜନ (Earth Weight):', 'पृथ्वी पर आपका भार (Earth Weight):', 'Your Earth Weight:')}</label>
                          <span className="font-mono font-bold text-white">{formatNumber(userWeight)} kg</span>
                        </div>

                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min="20"
                            max="150"
                            step="1"
                            value={userWeight}
                            onChange={(e) => setUserWeight(parseFloat(e.target.value))}
                            className="flex-1 accent-cosmic-gold cursor-pointer"
                          />
                          <input
                            type="number"
                            min="5"
                            max="300"
                            value={userWeight}
                            onChange={(e) => setUserWeight(parseFloat(e.target.value) || 1)}
                            className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-center font-mono text-xs text-white outline-none"
                          />
                        </div>
                      </div>

                      {/* Weight Result Banner */}
                      {(() => {
                        const planetWeight = (userWeight * activeDossier.gravityG).toFixed(1);
                        const diffRatio = activeDossier.gravityG;
                        const planetLabel = language === 'or' ? activeDossier.nameOr : activeDossier.nameEn;
                        return (
                          <div className="bg-gradient-to-r from-slate-900 via-cosmic-900 to-slate-900 border border-cosmic-gold/30 p-3 rounded-xl flex items-center justify-between">
                            <div>
                              <span className="text-[10px] text-slate-400 block">
                                {tr(`${planetLabel} ରେ ଆପଣଙ୍କ ଓଜନ:`, `${planetLabel} पर आपका भार:`, `Your Weight on ${planetLabel}:`)}
                              </span>
                              <span className="text-xl font-extrabold font-mono text-cosmic-gold">
                                {formatNumber(planetWeight)} kg
                              </span>
                            </div>
                            <div className="text-right">
                              <span
                                className={`text-[11px] font-bold px-2 py-1 rounded-md ${
                                  diffRatio > 1.2
                                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                    : diffRatio < 0.8
                                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                }`}
                              >
                                {diffRatio === 0
                                  ? tr('ଭାରହୀନ (0g Zero Gravity)', 'भारहीन (0g शून्य गुरुत्व)', 'Weightless (0g Zero Gravity)')
                                  : diffRatio > 1
                                  ? `${formatNumber(diffRatio.toFixed(2))}x ${tr('ଅଧିକ ଭାରୀ', 'अधिक भारी', 'Heavier')}`
                                  : `${formatNumber((1 / (diffRatio || 0.001)).toFixed(2))}x ${tr('ହାଲୁକା', 'हल्का', 'Lighter')}`}
                              </span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Right Column: 8-Metric Scientific Grid & Atmospheric Stack Bar */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* 100% Real NASA JPL & Surya Siddhanta Verification Badge */}
                    <div className="bg-gradient-to-r from-cyan-950/40 via-cosmic-950/80 to-blue-950/40 border border-cyan-500/30 px-3.5 py-2 rounded-xl flex items-center justify-between text-[11px] font-mono">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                        <span className="text-emerald-300 font-bold">{tr('୧୦୦% ପ୍ରମାଣିତ ପ୍ରକୃତ ତଥ୍ୟ (NASA JPL)', '100% प्रमाणित वास्तविक डेटा (NASA JPL)', '100% Verified Real Data')}</span>
                      </div>
                      <span className="text-slate-400 hidden sm:inline text-[10px]">
                        NASA JPL Planetary Factsheet • IAU 2015 Standards
                      </span>
                    </div>

                    {/* 8-Grid Scientific NASA Values (No Ellipsis, Full Precision) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800/80 space-y-1 hover:border-cyan-500/30 transition-all">
                        <span className="text-slate-400 block text-[10px]">{tr('ସୂର୍ଯ୍ୟଙ୍କ ଠାରୁ ଦୂରତା:', 'सूर्य से दूरी:', 'Distance from Sun:')}</span>
                        <span className="font-bold text-white font-mono block text-xs leading-snug">{activeDossier.semiMajorAxisKm}</span>
                        <span className="text-[10px] text-amber-300 font-mono block">{activeDossier.semiMajorAxisAU}</span>
                      </div>

                      <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800/80 space-y-1 hover:border-cyan-500/30 transition-all">
                        <span className="text-slate-400 block text-[10px]">{tr('ବ୍ୟାସ (Diameter):', 'व्यास (Diameter):', 'Equatorial Diameter:')}</span>
                        <span className="font-bold text-white font-mono block text-xs leading-snug">{activeDossier.equatorialDiameterKm}</span>
                        <span className="text-[10px] text-slate-400 font-mono block">{tr('ମେରୁ', 'ध्रुवीय', 'Polar')}: {activeDossier.polarDiameterKm || 'N/A'}</span>
                      </div>

                      <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800/80 space-y-1 hover:border-cyan-500/30 transition-all">
                        <span className="text-slate-400 block text-[10px]">{tr('ପ୍ରକୃତ ବସ୍ତୁତ୍ୱ (Mass):', 'वास्तविक द्रव्यमान:', 'Mass (kg):')}</span>
                        <span className="font-bold text-cyan-300 font-mono block text-xs leading-snug">{activeDossier.massKg}</span>
                        <span className="text-[10px] text-slate-400 font-mono block">{activeDossier.massEarthRel}</span>
                      </div>

                      <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800/80 space-y-1 hover:border-cyan-500/30 transition-all">
                        <span className="text-slate-400 block text-[10px]">{tr('ପଳାୟନ ବେଗ (v_esc):', 'पलायन वेग (v_esc):', 'Escape Velocity:')}</span>
                        <span className="font-bold text-emerald-400 font-mono block text-xs leading-snug">{activeDossier.escapeVelocityKms}</span>
                        <span className="text-[10px] text-slate-400 font-mono block">{tr('ମାଧ୍ୟାକର୍ଷଣ', 'गुरुत्व', 'Gravity')}: {activeDossier.surfaceGravityMs2}</span>
                      </div>

                      <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800/80 space-y-1 hover:border-cyan-500/30 transition-all">
                        <span className="text-slate-400 block text-[10px]">{tr('କକ୍ଷୀୟ ସମୟ (Year):', 'कक्षीय अवधि (वर्ष):', 'Orbital Period (Year):')}</span>
                        <span className="font-bold text-cosmic-gold font-mono block text-xs leading-snug">{activeDossier.orbitalPeriodYears}</span>
                        <span className="text-[10px] text-slate-400 font-mono block">{activeDossier.orbitalPeriodDays}</span>
                      </div>

                      <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800/80 space-y-1 hover:border-cyan-500/30 transition-all">
                        <span className="text-slate-400 block text-[10px]">{tr('ଦିନର ଅବଧି (Day):', 'दिन की अवधि:', 'Day Length:')}</span>
                        <span className="font-bold text-yellow-300 font-mono block text-xs leading-snug">{activeDossier.dayLength}</span>
                        <span className="text-[10px] text-slate-400 font-mono block">{tr('ବେଗ', 'गति', 'Speed')}: {activeDossier.meanOrbitalSpeedKms}</span>
                      </div>

                      <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800/80 space-y-1 hover:border-cyan-500/30 transition-all">
                        <span className="text-slate-400 block text-[10px]">{tr('ହାରାହାରି ତାପମାତ୍ରା:', 'औसत तापमान:', 'Mean Temperature:')}</span>
                        <span className="font-bold text-rose-400 font-mono block text-xs leading-snug">{activeDossier.surfaceTempC}</span>
                        <span className="text-[10px] text-slate-400 font-mono block">{tr('ଘନତ୍ୱ', 'घनत्व', 'Density')}: {activeDossier.meanDensityGcm3}</span>
                      </div>

                      <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800/80 space-y-1 hover:border-cyan-500/30 transition-all">
                        <span className="text-slate-400 block text-[10px]">{tr('ଅକ୍ଷୀୟ ଢଳାଣ (Tilt):', 'अक्षीय झुकाव (Tilt):', 'Axial Tilt:')}</span>
                        <span className="font-bold text-violet-300 font-mono block text-xs leading-snug">{activeDossier.axialTiltDeg}</span>
                        <span className="text-[10px] text-slate-400 font-mono block">e = {activeDossier.eccentricity}</span>
                      </div>
                    </div>

                    {/* Atmospheric Composition Stack Bar */}
                    <div className="bg-cosmic-950/85 border border-slate-800 p-4 rounded-2xl space-y-3 shadow-xl">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                          <Layers className="w-4 h-4 text-cyan-400" />
                          {tr('ବାୟୁମଣ୍ଡଳୀୟ ରାସାୟନିକ ଅନୁପାତ:', 'वायुमंडलीय रासायनिक संरचना:', 'Atmospheric Composition Breakdown:')}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {activeDossier.surfacePressureBar || '1 bar level'}
                        </span>
                      </div>

                      {/* Visual Stacked Bar */}
                      <div className="h-4 w-full bg-slate-900 rounded-full overflow-hidden flex border border-slate-700/60 shadow-inner">
                        {activeDossier.atmosphereBreakdown.map((gas, idx) => {
                          const colors = [
                            'bg-sky-500',
                            'bg-amber-400',
                            'bg-emerald-400',
                            'bg-rose-400',
                            'bg-purple-400',
                            'bg-teal-400'
                          ];
                          return (
                            <div
                              key={gas.gas}
                              style={{ width: `${Math.max(gas.percentage, 2)}%` }}
                              className={`${colors[idx % colors.length]} h-full transition-all`}
                              title={`${gas.gas} (${gas.formula}): ${formatNumber(gas.percentage)}%`}
                            />
                          );
                        })}
                      </div>

                      {/* Gas Badges */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {activeDossier.atmosphereBreakdown.map((gas, idx) => {
                          const dotColors = [
                            'bg-sky-500',
                            'bg-amber-400',
                            'bg-emerald-400',
                            'bg-rose-400',
                            'bg-purple-400',
                            'bg-teal-400'
                          ];
                          return (
                            <div
                              key={gas.gas}
                              className="flex items-center gap-1.5 bg-slate-900/90 border border-slate-800 px-2.5 py-1 rounded-lg text-[11px] font-mono"
                            >
                              <span className={`w-2 h-2 rounded-full ${dotColors[idx % dotColors.length]}`} />
                              <span className="text-slate-300">{gas.gas} ({gas.formula}):</span>
                              <span className="font-bold text-white">{formatNumber(gas.percentage)}%</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Astrophysical Deep Narrative */}
                    <div className="bg-sky-950/30 border border-sky-500/30 p-4 rounded-2xl text-xs space-y-2">
                      <span className="text-sky-300 font-bold flex items-center gap-1.5 text-xs">
                        <Globe2 className="w-4 h-4 text-sky-400" />
                        {tr('ନାସା ମହାକାଶ ପଦାର୍ଥ ବିଜ୍ଞାନ ଗବେଷଣା ବିବରଣୀ (NASA Scientific Insight):', 'NASA खगोल भौतिकी वैज्ञानिक विवरण (Scientific Insight):', 'NASA Astrophysical Scientific Insight:')}
                      </span>
                      <p className="text-slate-200 leading-relaxed text-[11px]">
                        {language === 'or' ? activeDossier.astrophysicalNarrativeOr : activeDossier.astrophysicalNarrativeEn}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: VEDIC ASTROLOGICAL HERITAGE & SURYA SIDDHANTA */}
            {planetSubTab === 'vedic' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left Column: Sacred Mantra & Remedial Upayas */}
                  <div className="lg:col-span-6 space-y-4">
                    {/* Sacred Beeja Mantra Card */}
                    <div className="bg-gradient-to-br from-amber-950/60 via-cosmic-950 to-amber-950/40 border-2 border-cosmic-gold/40 p-5 rounded-2xl shadow-xl space-y-3">
                      <div className="flex items-center justify-between border-b border-cosmic-gold/20 pb-2">
                        <span className="text-[11px] font-bold text-cosmic-gold uppercase tracking-widest flex items-center gap-1.5 font-mono">
                          <Sparkles className="w-4 h-4 text-cosmic-saffron" />
                          {tr('ପବିତ୍ର ବୀଜ ମନ୍ତ୍ର (Sacred Beeja Mantra)', 'पवित्र बीज मंत्र एवं गायत्री स्तुति', 'Sacred Vedic Significance & Tradition')}
                        </span>

                        {language === 'or' && (
                          <button
                            type="button"
                            onClick={() => handleCopyMantra(activeDossier.vedic.beejaMantra)}
                            className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-cosmic-900 border border-cosmic-gold/40 text-cosmic-gold hover:bg-cosmic-gold hover:text-cosmic-950 flex items-center gap-1 cursor-pointer transition-all"
                          >
                            {copiedMantra ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedMantra ? 'କପି ହେଲା!' : 'କପି କରନ୍ତୁ'}</span>
                          </button>
                        )}
                      </div>

                      {language === 'or' ? (
                        <div className="bg-cosmic-950/90 border border-cosmic-gold/30 p-4 rounded-xl text-center space-y-1.5">
                          <span className="text-base sm:text-lg font-extrabold text-cosmic-gold font-serif block tracking-wider">
                            {activeDossier.vedic.beejaMantra}
                          </span>
                          <span className="text-[11px] text-yellow-200/80 font-serif italic block">
                            {activeDossier.vedic.gayatriMantra}
                          </span>
                        </div>
                      ) : (
                        <div className="bg-cosmic-950/90 border border-cosmic-gold/30 p-4 rounded-xl text-center space-y-1.5">
                          <span className="text-sm font-extrabold text-cosmic-gold font-serif block tracking-wide">
                            {cleanField(activeDossier.vedic.rulingDeity)}
                          </span>
                          <span className="text-[11px] text-yellow-200/80 font-serif italic block">
                            {tr('', 'मूल ओड़िया लिपि के बीज एवं गायत्री मंत्र ओड़िया भाषा मोड में उपलब्ध हैं।', 'Original traditional Beeja and Gayatri mantra recitation text is available in the Odia edition.')}
                          </span>
                        </div>
                      )}

                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        <strong className="text-cosmic-gold">{tr('ଫଳାଫଳ (Significance): ', 'ज्योतिषीय फल (Significance): ', 'Astrological Significance: ')}</strong>
                        {language === 'or' ? activeDossier.vedic.karakatwaOr : activeDossier.vedic.karakatwaEn}
                      </p>
                    </div>

                    {/* Remedial Upayas & Charity */}
                    <div className="bg-cosmic-950/80 border border-slate-800 p-5 rounded-2xl space-y-2.5">
                      <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-amber-400" />
                        {tr('ବୈଦିକ ଶୁଭ ଉପାୟ, ଦାନ ଓ ପ୍ରତିକାର (Remedial Measures):', 'वैदिक शुभ उपाय एवं दान परंपरा:', 'Traditional Vedic Remedies & Upayas:')}
                      </span>
                      <p className="text-xs text-slate-200 leading-relaxed bg-cosmic-900/70 p-3 rounded-xl border border-slate-800">
                        {language === 'or'
                          ? activeDossier.vedic.charitableUpayasOr
                          : tr(
                              activeDossier.vedic.charitableUpayasOr,
                              `शास्त्रीय परंपरा के अनुसार ${cleanField(activeDossier.vedic.rulingDeity)} की आराधना, ${cleanField(activeDossier.vedic.gemstone)} रत्न तथा ${cleanField(activeDossier.vedic.metal)} का दान ${cleanField(activeDossier.vedic.direction)} दिशा के साथ शुभ फलदायी माना जाता है।`,
                              `Classical Jyotisha texts associate ${cleanField(activeDossier.vedic.rulingDeity)} devotion, ${cleanField(activeDossier.vedic.gemstone)}, and charitable offerings of ${cleanField(activeDossier.vedic.metal)} aligned with ${cleanField(activeDossier.vedic.direction)}.`
                            )}
                      </p>
                    </div>
                  </div>

                  {/* Right Column: Astrological Dignities & Surya Siddhanta */}
                  <div className="lg:col-span-6 space-y-4">
                    {/* Astrological Attributes Grid */}
                    <div className="bg-cosmic-900/60 p-5 rounded-2xl border border-cosmic-gold/25 space-y-3 text-xs">
                      <div className="flex items-center justify-between border-b border-cosmic-gold/20 pb-2">
                        <h4 className="text-sm font-bold text-cosmic-gold font-serif">
                          {tr('ଜ୍ୟୋତିଷୀୟ ସ୍ଥିତି ଓ ଶକ୍ତି ମାତୃକା (Astrological Dignities)', 'ज्योतिषीय स्थिति एवं शक्ति मातृका', 'Astrological Dignities & Parameters')}
                        </h4>
                        <span className="text-[10px] font-mono text-slate-400">
                          {tr('ମହାଦଶା', 'महादशा', 'Mahadasha')}: {formatNumber(activeDossier.vedic.vimshottariYears)} {tr('ବର୍ଷ', 'वर्ष', 'Yrs')}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="bg-cosmic-950/70 p-2.5 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 block">{tr('ଉପାସ୍ୟ ଦେବତା:', 'अधिष्ठाता देवता:', 'Ruling Deity:')}</span>
                          <span className="font-bold text-slate-100">{cleanField(activeDossier.vedic.rulingDeity)}</span>
                        </div>

                        <div className="bg-cosmic-950/70 p-2.5 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 block">{tr('ଶୁଭ ରତ୍ନ (Gemstone):', 'शुभ रत्न:', 'Lucky Gemstone:')}</span>
                          <span className="font-bold text-emerald-400">{cleanField(activeDossier.vedic.gemstone)}</span>
                        </div>

                        <div className="bg-cosmic-950/70 p-2.5 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 block">{tr('ପବିତ୍ର ଧାତୁ (Metal):', 'पवित्र धातु:', 'Sacred Metal:')}</span>
                          <span className="font-bold text-amber-300">{cleanField(activeDossier.vedic.metal)}</span>
                        </div>

                        <div className="bg-cosmic-950/70 p-2.5 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 block">{tr('ପଞ୍ଚ ମହାଭୂତ ତତ୍ତ୍ୱ:', 'पञ्च महाभूत तत्व:', 'Element (Tattva):')}</span>
                          <span className="font-bold text-cyan-300">{cleanField(activeDossier.vedic.element)}</span>
                        </div>

                        <div className="bg-cosmic-950/70 p-2.5 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 block">{tr('ସ୍ୱ-କ୍ଷେତ୍ର (Own Signs):', 'स्व-राशि (Own Signs):', 'Own Signs:')}</span>
                          <span className="font-bold text-slate-100">{cleanField(activeDossier.vedic.ownSigns)}</span>
                        </div>

                        <div className="bg-cosmic-950/70 p-2.5 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 block">{tr('ବିଶେଷ ଦୃଷ୍ଟି (Aspects):', 'विशेष दृष्टि (Aspects):', 'Special Aspects:')}</span>
                          <span className="font-bold text-rose-300">{cleanField(activeDossier.vedic.specialAspects)}</span>
                        </div>

                        <div className="bg-cosmic-950/70 p-2.5 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 block">{tr('ପରମ ଉଚ୍ଚ (Exaltation):', 'परम उच्च राशि:', 'Exaltation Sign:')}</span>
                          <span className="font-bold text-emerald-400">{cleanField(activeDossier.vedic.exaltationSign)}</span>
                        </div>

                        <div className="bg-cosmic-950/70 p-2.5 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 block">{tr('ପରମ ନୀଚ (Debilitation):', 'परम नीच राशि:', 'Debilitation Sign:')}</span>
                          <span className="font-bold text-rose-400">{cleanField(activeDossier.vedic.debilitationSign)}</span>
                        </div>
                      </div>

                      {/* Planetary Friendship Matrix */}
                      <div className="bg-cosmic-950/80 p-3 rounded-xl border border-slate-800 text-[11px] space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-emerald-400 font-bold">{tr('ମିତ୍ର ଗ୍ରହ:', 'मित्र ग्रह:', 'Friend Planets:')}</span>
                          <span className="text-slate-200">{cleanField(activeDossier.vedic.friendPlanets)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-rose-400 font-bold">{tr('ଶତ୍ରୁ ଗ୍ରହ:', 'शत्रु ग्रह:', 'Enemy Planets:')}</span>
                          <span className="text-slate-200">{cleanField(activeDossier.vedic.enemyPlanets)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-bold">{tr('ସମ ଗ୍ରହ:', 'सम ग्रह:', 'Neutral Planets:')}</span>
                          <span className="text-slate-200">{cleanField(activeDossier.vedic.neutralPlanets)}</span>
                        </div>
                      </div>

                      {/* Surya Siddhanta Astronomical Constants */}
                      <div className="bg-amber-950/30 border border-amber-500/30 p-3.5 rounded-xl space-y-1">
                        <span className="text-amber-300 font-bold block text-[11px] font-mono">
                          {tr('ସୂର୍ଯ୍ୟ ସିଦ୍ଧାନ୍ତ ପ୍ରାଚୀନ ଖଗୋଳ ଗଣନା:', 'सूर्य सिद्धांत प्राचीन खगोलीय गणना:', 'Surya Siddhanta Astronomical Constants:')}
                        </span>
                        <div className="flex items-center justify-between text-[11px] text-slate-300">
                          <span>{tr('ମହାଯୁଗ ପରିଭ୍ରମଣ:', 'महायुग परिक्रमण:', 'Mahayuga Revolutions:')}</span>
                          <span className="font-mono text-cosmic-gold">{cleanField(activeDossier.vedic.suryaSiddhantaMotion)}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-300">
                          <span>{tr('ଗ୍ରହ ବ୍ୟାସ (ଯୋଜନ):', 'ग्रह व्यास (योजन):', 'Diameter (Yojanas):')}</span>
                          <span className="font-mono text-cyan-300">{cleanField(activeDossier.vedic.suryaSiddhantaDiameterYojanas)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SPACE EXPLORATION MISSIONS TIMELINE */}
            {planetSubTab === 'missions' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="text-xs text-slate-300 flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Rocket className="w-4 h-4 text-emerald-400" />
                    {language === 'or'
                      ? `${activeDossier.nameOr} ଅନ୍ୱେଷଣରେ ଐତିହାସିକ ମହାକାଶ ଅଭିଯାନ`
                      : tr('', `${activeDossier.nameEn} अन्वेषण के ऐतिहासिक अंतरिक्ष अभियान`, `Historic Space Exploration Missions to ${activeDossier.nameEn}`)}
                  </span>
                  <span className="font-mono text-slate-400">{tr('ମୋଟ', 'कुल', 'Total')}: {formatNumber(activeDossier.spaceMissions.length)} {tr('ଐତିହାସିକ ମିଶନ୍', 'ऐतिहासिक मिशन', 'Historic Missions')}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {activeDossier.spaceMissions.map((m) => (
                    <div
                      key={m.name}
                      className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl space-y-2 hover:border-cosmic-gold/40 transition-all shadow-lg"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          {m.agency}
                        </span>
                        <span className="text-[10px] font-mono text-amber-300 font-bold">{m.year}</span>
                      </div>

                      <h4 className="text-sm font-bold text-white">{m.name}</h4>
                      <span className="text-[10px] font-mono text-slate-400 block">{m.type}</span>

                      <p className="text-[11px] text-slate-300 leading-relaxed border-t border-slate-800/80 pt-2">
                        {language === 'or' ? m.discoveryOr : m.discoveryEn}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: MAJOR MOONS & OCEAN WORLDS */}
            {planetSubTab === 'moons' && activeDossier.majorMoons && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="text-xs text-slate-300 flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Orbit className="w-4 h-4 text-purple-400" />
                    {language === 'or'
                      ? `${activeDossier.nameOr} ର ପ୍ରମୁଖ ଉପଗ୍ରହ ଓ ମହାସାଗର ମଣ୍ଡଳ`
                      : tr('', `${activeDossier.nameEn} के प्रमुख उपग्रह और महासागर जगत`, `Major Natural Satellites & Ocean Worlds of ${activeDossier.nameEn}`)}
                  </span>
                  <span className="font-mono text-purple-300">{formatNumber(activeDossier.knownMoonsCount)} {tr('ମୋଟ ଜଣାଶୁଣା ଉପଗ୍ରହ', 'कुल ज्ञात उपग्रह', 'Total Known Moons')}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeDossier.majorMoons.map((moon) => (
                    <div
                      key={moon.name}
                      className="bg-cosmic-950/80 border border-purple-500/30 p-4 rounded-2xl space-y-2.5 shadow-xl hover:border-purple-500/60 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-purple-400" />
                          <span>{cleanField(moon.name)}</span>
                        </h4>
                        <span className="text-[10px] font-mono text-cyan-300 font-bold">Ø {moon.diameterKm}</span>
                      </div>

                      <div className="text-[10px] font-mono text-slate-400">
                        {tr('କକ୍ଷପଥ ଦୂରତା (Orbital Radius):', 'कक्षीय दूरी (Orbital Radius):', 'Orbital Radius:')} <span className="text-white font-bold">{moon.distKm}</span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                        {language === 'or' ? moon.featureOr : moon.featureEn}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}


      {/* SECTION 3: ISRO & NASA SPACE MISSIONS EXPLORATION HUB */}
      {activeSection === 'missions' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Mission Category Filter Bar & Scrolling Mission Selector */}
          <div className="space-y-3 bg-cosmic-950/80 border border-slate-800/80 p-3.5 rounded-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Rocket className="w-4 h-4 text-emerald-400 animate-pulse" />
                <span className="text-xs font-bold text-slate-200">
                  {tr(
                    'ମହାକାଶ ଅଭିଯାନ ଚୟନ କରନ୍ତୁ (ISRO & NASA Missions):',
                    'ऐतिहासिक अंतरिक्ष अभियान चुनें (ISRO & NASA):',
                    'Select Historic Space Exploration Mission:'
                  )}
                </span>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] font-medium">
                {[
                  { id: 'all', labelOr: 'ସମସ୍ତ (୬)', labelHi: 'सभी (6)', labelEn: 'All Missions (6)' },
                  { id: 'isro', labelOr: '🇮🇳 ISRO ଭାରତ', labelHi: '🇮🇳 ISRO भारत', labelEn: 'ISRO India' },
                  { id: 'nasa', labelOr: '🇺🇸 NASA / ବିଶ୍ୱ', labelHi: '🇺🇸 NASA / वैश्विक', labelEn: 'NASA / Global' },
                  { id: 'moon', labelOr: '🌙 ଚନ୍ଦ୍ର', labelHi: '🌙 चंद्रमा', labelEn: 'Lunar' },
                  { id: 'mars', labelOr: '♂ ମଙ୍ଗଳ', labelHi: '♂ मंगल', labelEn: 'Mars' },
                  { id: 'deepspace', labelOr: '🔭 ଗଭୀର ମହାକାଶ', labelHi: '🔭 गहन अंतरिक्ष', labelEn: 'Deep Space' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setMissionFilter(f.id as any)}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      missionFilter === f.id
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-cosmic-950 font-bold shadow-md'
                        : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {language === 'or' ? f.labelOr : language === 'hi' ? f.labelHi : f.labelEn}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrolling Missions Chips with Navigation Arrows */}
            <div className="relative flex items-center group">
              <button
                type="button"
                onClick={() => scrollMissionChips('left')}
                className="absolute -left-2 z-10 w-7 h-7 rounded-full bg-cosmic-900/90 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500 hover:text-cosmic-950 flex items-center justify-center shadow-lg transition-all cursor-pointer opacity-80 hover:opacity-100"
                title={tr('ବାମକୁ ସ୍କ୍ରୋଲ୍ କରନ୍ତୁ', 'बाएँ स्क्रॉल करें', 'Scroll Left')}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div
                ref={missionChipsRef}
                className="flex items-center gap-2.5 overflow-x-auto scroll-smooth no-scrollbar py-1 px-4 w-full"
              >
                {filteredMissions.map((m) => {
                  const isSelected = selectedMissionId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMissionId(m.id)}
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer border flex-shrink-0 shadow-md ${
                        isSelected
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-cosmic-950 border-white shadow-xl shadow-emerald-500/25 scale-[1.02]'
                          : 'bg-cosmic-950/80 text-slate-300 border-slate-800 hover:border-emerald-500/50 hover:text-emerald-300'
                      }`}
                    >
                      <span className="text-base">{m.icon}</span>
                      <span>{language === 'or' ? m.nameOr : m.nameEn}</span>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${
                          isSelected ? 'bg-cosmic-950/20 text-cosmic-950' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {m.agency}
                      </span>
                      <span
                        className={`text-[8px] px-1.5 py-0.5 rounded-full font-mono ${
                          m.status === 'Operational / Active'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : m.status === 'Upcoming'
                            ? 'bg-amber-500/20 text-amber-300'
                            : m.status === 'En Route'
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-slate-700/50 text-slate-300'
                        }`}
                      >
                        {m.status.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => scrollMissionChips('right')}
                className="absolute -right-2 z-10 w-7 h-7 rounded-full bg-cosmic-900/90 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500 hover:text-cosmic-950 flex items-center justify-center shadow-lg transition-all cursor-pointer opacity-80 hover:opacity-100"
                title={tr('ଡାହାଣକୁ ସ୍କ୍ରୋଲ୍ କରନ୍ତୁ', 'दाएँ स्क्रॉल करें', 'Scroll Right')}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Mission Grand Dashboard */}
          <div
            className={`bg-gradient-to-b ${activeMission.gradientBg} border-2 border-emerald-500/40 rounded-3xl p-5 sm:p-7 shadow-2xl backdrop-blur-2xl space-y-6 transition-all duration-300`}
          >
            {/* Mission Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-[10px] font-bold uppercase tracking-widest font-mono px-2.5 py-1 rounded-full border ${activeMission.badgeBg}`}>
                    {activeMission.agency} {tr('ପ୍ରମୁଖ ଅଭିଯାନ', 'प्रमुख अभियान', 'Flagship Exploration')}
                  </span>

                  <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-slate-900/90 border border-slate-700 text-slate-300">
                    {tr('ଲକ୍ଷ୍ୟ:', 'लक्ष्य:', 'Target:')} <strong className="text-white">{cleanField(activeMission.target)}</strong>
                  </span>

                  <span
                    className={`text-[10px] font-mono px-2.5 py-1 rounded-full flex items-center gap-1.5 ${
                      activeMission.status === 'Operational / Active'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : activeMission.status === 'En Route'
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                        : activeMission.status === 'Upcoming'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-slate-800 text-slate-300 border border-slate-700'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
                    <span>{activeMission.status}</span>
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-3 font-serif">
                  <span className="text-3xl sm:text-4xl">{activeMission.icon}</span>
                  <span>{language === 'or' ? activeMission.nameOr : activeMission.nameEn}</span>
                </h3>

                <p className="text-xs text-slate-300 font-mono">
                  {language === 'or' ? activeMission.nameEn : `${activeMission.agency} • ${cleanField(activeMission.target)}`}
                </p>
              </div>

              {/* Quick Key Mission Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="bg-cosmic-950/80 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-mono">{tr('ରକେଟ୍', 'रॉकेट', 'Launch Vehicle')}</span>
                  <span className="text-xs font-bold text-amber-300 font-mono">{cleanField(activeMission.launchVehicle.split(' ')[0])}</span>
                </div>
                <div className="bg-cosmic-950/80 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-mono">{tr('ପୃଥିବୀରୁ ଦୂରତା', 'पृथ्वी से दूरी', 'Earth Distance')}</span>
                  <span className="text-xs font-bold text-cyan-300 font-mono">{cleanField(activeMission.distanceFromEarth.split(' ')[0])}</span>
                </div>
                <div className="bg-cosmic-950/80 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-mono">{tr('ସିଗ୍ନାଲ୍ ବିଳମ୍ବ', 'सिग्नल विलंब', 'Signal Delay')}</span>
                  <span className="text-xs font-bold text-emerald-400 font-mono">{cleanField(activeMission.signalDelay)}</span>
                </div>
                <div className="bg-cosmic-950/80 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 block font-mono">{tr('ବଜେଟ୍', 'बजट', 'Budget')}</span>
                  <span className="text-xs font-bold text-violet-300 font-mono">{cleanField(activeMission.costINR || activeMission.costUSD || '')}</span>
                </div>
              </div>
            </div>

            {/* Sub-Navigation Tabs within Active Mission */}
            <div className="flex flex-wrap items-center gap-2 bg-cosmic-950/90 border border-slate-800 p-1.5 rounded-2xl">
              <button
                type="button"
                onClick={() => setMissionSubTab('overview')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  missionSubTab === 'overview'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-cosmic-950 shadow-lg shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Radio className="w-4 h-4" />
                <span>{tr('🛰️ 3D କକ୍ଷପଥ ଓ ଫ୍ଲାଇଟ୍ ସିମୁଲେସନ୍', '🛰️ 3D कक्षा एवं उड़ान सिमुलेशन', '🛰️ 3D Orbit Flight Simulation')}</span>
              </button>

              <button
                type="button"
                onClick={() => setMissionSubTab('payloads')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  missionSubTab === 'payloads'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Microscope className="w-4 h-4" />
                <span>
                  {tr('🔬 ବୈଜ୍ଞାନିକ ପେଲୋଡ୍ସ', '🔬 वैज्ञानिक उपकरण (Payloads)', '🔬 Scientific Payloads')} ({formatNumber(activeMission.payloads.length)})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMissionSubTab('timeline')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  missionSubTab === 'timeline'
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-cosmic-950 shadow-lg shadow-amber-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>
                  {tr('📅 ଉଡ଼ାଣ ଟାଇମଲାଇନ୍', '📅 उड़ान समयरेखा', '📅 Flight Milestones')} ({formatNumber(activeMission.timeline.length)})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMissionSubTab('specs')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  missionSubTab === 'specs'
                    ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-lg shadow-purple-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Gauge className="w-4 h-4" />
                <span>{tr('📋 ଟେକ୍ନିକାଲ୍ ସ୍ପେକ୍ସ ଓ ଆବିଷ୍କାର', '📋 तकनीकी विनिर्देश एवं खोज', '📋 Technical Specs & Science')}</span>
              </button>
            </div>

            {/* SUBTAB 1: 3D FLIGHT SIMULATION & OVERVIEW */}
            {missionSubTab === 'overview' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left Column: 3D Mission Orbit Viewer */}
                  <div className="lg:col-span-6 space-y-4">
                    <SafeErrorBoundary fallbackTitle={tr('ମିଶନ ଫ୍ଲାଇଟ ସିମୁଲେଟର', 'मिशन फ्लाइट सिम्युलेटर', 'Mission Flight Simulator')}>
                      <Mission3DViewer
                        missionId={activeMission.id}
                        missionName={language === 'or' ? activeMission.nameOr : activeMission.nameEn}
                        target={activeMission.target}
                        distanceFromEarth={cleanField(activeMission.distanceFromEarth)}
                        signalDelay={cleanField(activeMission.signalDelay)}
                        themeColor={activeMission.themeColor}
                      />
                    </SafeErrorBoundary>

                    {/* Launch Vehicle & Spacecraft Hardware Specs */}
                    <div className="grid grid-cols-2 gap-3 bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl text-xs">
                      <div className="space-y-0.5">
                        <span className="text-[10px] text-slate-400 block">{tr('ଉତକ୍ଷେପଣ ରକେଟ୍ (Launch Vehicle):', 'प्रक्षेपण यान (Launch Vehicle):', 'Launch Vehicle:')}</span>
                        <span className="font-bold text-amber-300 font-mono text-sm">{cleanField(activeMission.launchVehicle)}</span>
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-[10px] text-slate-400 block">{tr('ଉତକ୍ଷେପଣ ସ୍ଥାନ (Launch Site):', 'प्रक्षेपण स्थल (Launch Site):', 'Launch Site:')}</span>
                        <span className="font-bold text-slate-100 text-xs">{cleanField(activeMission.launchSite)}</span>
                      </div>
                      <div className="space-y-0.5 pt-2 border-t border-slate-800">
                        <span className="text-[10px] text-slate-400 block">{tr('ମହାକାଶଯାନ ଓଜନ (Mass):', 'अंतरिक्ष यान द्रव्यमान (Mass):', 'Spacecraft Mass:')}</span>
                        <span className="font-bold text-cyan-300 font-mono">{cleanField(activeMission.specs.spacecraftMassKg)}</span>
                      </div>
                      <div className="space-y-0.5 pt-2 border-t border-slate-800">
                        <span className="text-[10px] text-slate-400 block">{tr('ଶକ୍ତି ଉତ୍ପାଦନ (Power Output):', 'विद्युत क्षमता (Power Output):', 'Power Output:')}</span>
                        <span className="font-bold text-emerald-400 font-mono">{cleanField(activeMission.specs.powerOutputWatts)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Mission Headline & Scientific Narrative */}
                  <div className="lg:col-span-6 space-y-4">
                    {/* Headline Banner */}
                    <div className="bg-gradient-to-r from-emerald-950/40 via-cosmic-950/80 to-teal-950/40 border border-emerald-500/30 p-4 rounded-2xl space-y-1.5 shadow-xl">
                      <span className="text-[11px] font-bold text-emerald-300 font-mono uppercase tracking-wider flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-emerald-400" />
                        {tr('ମୁଖ୍ୟ ଐତିହାସିକ ସଫଳତା (Key Historic Milestone):', 'प्रमुख ऐतिहासिक उपलब्धि (Milestone):', 'Key Historic Milestone:')}
                      </span>
                      <h4 className="text-base font-bold text-white font-serif leading-snug">
                        {language === 'or' ? activeMission.headlineOr : activeMission.headlineEn}
                      </h4>
                    </div>

                    {/* Detailed Summary Narrative */}
                    <div className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl space-y-3 shadow-xl text-xs">
                      <span className="text-cosmic-gold font-bold flex items-center gap-1.5 text-xs">
                        <BookOpen className="w-4 h-4" />
                        {tr('ଅଭିଯାନ ସମ୍ପୂର୍ଣ୍ଣ ବିବରଣୀ (Mission Comprehensive Narrative):', 'अभियान का विस्तृत वैज्ञानिक विवरण:', 'Mission Comprehensive Narrative:')}
                      </span>
                      <p className="text-slate-200 leading-relaxed text-xs">
                        {language === 'or' ? activeMission.summaryOr : activeMission.summaryEn}
                      </p>
                    </div>

                    {/* Orbit and Trajectory Highlights */}
                    <div className="bg-sky-950/30 border border-sky-500/30 p-4 rounded-2xl space-y-2 text-xs">
                      <span className="text-sky-300 font-bold flex items-center gap-1.5 text-xs">
                        <Orbit className="w-4 h-4" />
                        {tr('କକ୍ଷପଥ ଜ୍ୟାମିତି (Orbit & Trajectory Profile):', 'कक्षा ज्यामिति एवं प्रक्षेप पथ:', 'Orbit & Trajectory Profile:')}
                      </span>
                      <p className="text-slate-300 font-mono text-[11px] leading-relaxed">
                        {cleanField(activeMission.orbitType)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB 2: SCIENTIFIC PAYLOADS */}
            {missionSubTab === 'payloads' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="text-xs text-slate-300 flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Microscope className="w-4 h-4 text-cyan-400" />
                    {language === 'or'
                      ? `${activeMission.nameOr} ରେ ଥିବା ବୈଜ୍ଞାନିକ ଯନ୍ତ୍ରପାତି`
                      : tr('', `${activeMission.nameEn} में स्थापित वैज्ञानिक उपकरण`, `Scientific Instruments aboard ${activeMission.nameEn}`)}
                  </span>
                  <span className="font-mono text-cyan-300">{tr('ମୋଟ', 'कुल', 'Total')}: {formatNumber(activeMission.payloads.length)} {tr('ଉନ୍ନତ ଯନ୍ତ୍ରପାତି', 'उन्नत उपकरण', 'Advanced Instruments')}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeMission.payloads.map((p) => (
                    <div
                      key={p.name}
                      className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-2xl space-y-2 hover:border-cyan-500/40 transition-all shadow-xl"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-cyan-300 font-mono px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
                          {p.name}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">{tr('କ୍ୟାଲିବ୍ରେଟେଡ୍ ପେଲୋଡ୍', 'कैलिब्रेटेड पेलोड', 'Calibrated Payload')}</span>
                      </div>

                      <h4 className="text-xs font-bold text-white font-serif">{p.fullName}</h4>

                      <p className="text-[11px] text-slate-300 leading-relaxed bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                        {language === 'or' ? p.objectiveOr : p.objectiveEn}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SUBTAB 3: FLIGHT MILESTONES TIMELINE */}
            {missionSubTab === 'timeline' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="text-xs text-slate-300 flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-400" />
                    {tr('ମହାକାଶ ଅଭିଯାନର ଐତିହାସିକ ଉଡ଼ାଣ ଟାଇମଲାଇନ୍', 'अंतरिक्ष अभियान की ऐतिहासिक उड़ान समयरेखा', 'Historic Mission Flight Timeline')}
                  </span>
                  <span className="font-mono text-amber-300">{formatNumber(activeMission.timeline.length)} {tr('ପ୍ରମୁଖ ପର୍ଯ୍ୟାୟ', 'प्रमुख चरण', 'Key Flight Steps')}</span>
                </div>

                <div className="relative border-l-2 border-amber-500/40 ml-4 space-y-6 py-2">
                  {activeMission.timeline.map((item) => (
                    <div key={item.date} className="relative pl-6 space-y-1 group">
                      {/* Timeline Dot */}
                      <span className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-cosmic-950 border-2 border-amber-400 flex items-center justify-center group-hover:scale-125 transition-all">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      </span>

                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                          {item.date}
                        </span>
                      </div>

                      <p className="text-xs text-slate-200 leading-relaxed font-medium">
                        {language === 'or' ? item.eventOr : item.eventEn}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SUBTAB 4: TECHNICAL SPECS & SCIENCE */}
            {missionSubTab === 'specs' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-cosmic-950/80 border border-slate-800 p-5 rounded-2xl space-y-3 shadow-xl">
                    <span className="text-xs font-bold text-purple-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <Gauge className="w-4 h-4 text-purple-400" />
                      {tr('ମହାକାଶଯାନ ଇଞ୍ଜିନିୟରିଂ ସ୍ପେସିଫିକେସନ୍ (Spacecraft Hardware)', 'अंतरिक्ष यान अभियांत्रिकी विनिर्देश (Hardware)', 'Spacecraft Engineering Specifications')}
                    </span>

                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-800">
                        <span className="text-slate-400">{tr('ମୋଟ ବସ୍ତୁତ୍ୱ (Total Mass):', 'कुल द्रव्यमान (Total Mass):', 'Total Mass:')}</span>
                        <span className="font-bold text-white font-mono">{cleanField(activeMission.specs.spacecraftMassKg)}</span>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-800">
                        <span className="text-slate-400">{tr('ବିଦ୍ୟୁତ୍ ଶକ୍ତି (Power System):', 'विद्युत प्रणाली (Power):', 'Power System:')}</span>
                        <span className="font-bold text-emerald-400 font-mono">{cleanField(activeMission.specs.powerOutputWatts)}</span>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-800">
                        <span className="text-slate-400">{tr('ମିଶନ୍ ଅବଧି (Mission Lifetime):', 'मिशन अवधि (Lifetime):', 'Mission Lifetime:')}</span>
                        <span className="font-bold text-amber-300 font-mono">{cleanField(activeMission.specs.missionDuration)}</span>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-800">
                        <span className="text-slate-400">{tr('ରେଡିଓ ସିଗ୍ନାଲ୍ ସମୟ (Light Travel):', 'रेडियो सिग्नल समय:', 'Radio Light-Travel Time:')}</span>
                        <span className="font-bold text-cyan-300 font-mono">{cleanField(activeMission.signalDelay)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-cosmic-950/80 border border-slate-800 p-5 rounded-2xl space-y-3 shadow-xl">
                    <span className="text-xs font-bold text-cosmic-gold uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-cosmic-saffron" />
                      {tr('ପ୍ରମୁଖ ବୈଜ୍ଞାନିକ ଆବିଷ୍କାର (Key Scientific Discoveries)', 'प्रमुख वैज्ञानिक खोज (Discoveries)', 'Key Scientific Discoveries')}
                    </span>

                    <div className="bg-cosmic-900/80 border border-cosmic-gold/30 p-4 rounded-xl text-xs text-slate-200 leading-relaxed">
                      {language === 'or' ? activeMission.specs.primaryDiscoveryOr : activeMission.specs.primaryDiscoveryEn}
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2">
                      <span>{tr('ସଂସ୍ଥା', 'एजेंसी', 'Agency')}: <strong className="text-white">{activeMission.agency}</strong></span>
                      <span>{tr('ଲକ୍ଷ୍ୟ', 'लक्ष्य', 'Target')}: <strong className="text-white">{cleanField(activeMission.target)}</strong></span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}


      {/* SECTION 4: ASTROPHYSICS LABORATORY & SCIENTIFIC RESEARCH HUB */}
      {activeSection === 'astrophysics' && (
        <div className="space-y-8 animate-in fade-in duration-300">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-cyan-950/60 via-cosmic-950/80 to-blue-950/60 border border-cyan-500/30 p-5 rounded-2xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-400 flex items-center gap-1.5">
                <Microscope className="w-4 h-4 text-cyan-400" />
                {tr('NASA JPL ଓ ବୈଦିକ ବିଜ୍ଞାନ ଗବେଷଣା ଇଞ୍ଜିନ୍', 'NASA JPL एवं वैदिक विज्ञान अनुसंधान इंजन', 'NASA JPL & Vedic Science Research Engine')}
              </span>
              <h3 className="text-xl font-bold text-white font-serif">
                {tr('ମହାକାଶ ପଦାର୍ଥ ବିଜ୍ଞାନ ଲାବୋରେଟୋରୀ (Astrophysics Lab)', 'खगोल भौतिकी प्रयोगशाला (Astrophysics Lab)', 'Astrophysics & Orbital Mechanics Laboratory')}
              </h3>
              <p className="text-xs text-slate-300">
                {tr(
                  'କେପଲରଙ୍କ ନିୟମ, ନ୍ୟୁଟନୀୟ ମାଧ୍ୟାକର୍ଷଣ, ପଳାୟନ ବେଗ (Escape Velocity) ଏବଂ ପ୍ରାଚୀନ ଭାରତୀୟ ଖଗୋଳ ବିଜ୍ଞାନର ତୁଳନାତ୍ମକ ବିଶ୍ଳେଷଣ।',
                  'केप्लर के नियम, न्यूटोनियन गुरुत्वाकर्षण, पलायन वेग (Escape Velocity) और प्राचीन भारतीय खगोल विज्ञान का तुलनात्मक विश्लेषण।',
                  'Comparative analysis of Keplerian orbital laws, Newtonian gravity, escape velocity mechanics, and ancient Indian astronomy.'
                )}
              </p>
            </div>
            <div className="flex items-center gap-2 bg-cosmic-900/80 border border-slate-700 px-3 py-2 rounded-xl text-xs font-mono text-cyan-300">
              <Activity className="w-4 h-4 text-cyan-400 animate-pulse" />
              <span>G = 6.67430 × 10⁻¹¹ m³ kg⁻¹ s⁻²</span>
            </div>
          </div>

          {/* Interactive Calculator 1: Kepler's 3rd Law */}
          <div className="bg-cosmic-950/80 border border-slate-800 p-6 rounded-2xl space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h4 className="text-base font-bold text-white flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-cosmic-gold" />
                  <span>{tr('କେପଲରଙ୍କ ତୃତୀୟ ନିୟମ ଗଣକ (Kepler’s 3rd Law)', 'केप्लर का तृतीय नियम कैलकुलेटर (Harmonic Law)', 'Kepler’s 3rd Law Harmonic Calculator')}</span>
                </h4>
                <p className="text-xs text-slate-400">
                  {tr('ସୂର୍ଯ୍ୟଙ୍କ ଚାରିପାଖରେ କକ୍ଷୀୟ ପରିଭ୍ରମଣ କାଳ:', 'सूर्य के चारों ओर कक्षीय परिक्रमण काल:', 'Heliocentric orbital period relation:')}{' '}
                  <span className="font-mono text-cosmic-gold">T² = a³</span>
                </p>
              </div>
              <div className="text-xs font-mono text-slate-400 bg-cosmic-900 px-3 py-1 rounded-lg border border-slate-800">
                {tr('ସୂତ୍ର', 'सूत्र', 'Formula')}: T ({tr('ବର୍ଷ', 'वर्ष', 'years')}) = a^(1.5)
              </div>
            </div>

            {/* Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 font-bold">{tr('ତ୍ୱରିତ ପରୀକ୍ଷଣ:', 'त्वरित परीक्षण:', 'Quick Presets:')}</span>
              {[
                { key: 'Mercury', name: tr('ବୁଧ (Mercury)', 'बुध (Mercury)', 'Mercury'), au: 0.387 },
                { key: 'Venus', name: tr('ଶୁକ୍ର (Venus)', 'शुक्र (Venus)', 'Venus'), au: 0.723 },
                { key: 'Earth', name: tr('ପୃଥିବୀ (Earth)', 'पृथ्वी (Earth)', 'Earth'), au: 1.000 },
                { key: 'Mars', name: tr('ମଙ୍ଗଳ (Mars)', 'मंगल (Mars)', 'Mars'), au: 1.524 },
                { key: 'Jupiter', name: tr('ବୃହସ୍ପତି (Jupiter)', 'बृहस्पति (Jupiter)', 'Jupiter'), au: 5.204 },
                { key: 'Saturn', name: tr('ଶନି (Saturn)', 'शनि (Saturn)', 'Saturn'), au: 9.582 },
                { key: 'Uranus', name: tr('ଅରୁଣ (Uranus)', 'अरुण (Uranus)', 'Uranus'), au: 19.20 },
                { key: 'Neptune', name: tr('ବରୁଣ (Neptune)', 'वरुण (Neptune)', 'Neptune'), au: 30.05 },
                { key: 'Halley Comet', name: tr('ହ୍ୟାଲି ଧୂମକେତୁ', 'हैली धूमकेतु', 'Halley Comet'), au: 17.8 }
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setKeplerAU(item.au)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer border ${
                    keplerAU === item.au
                      ? 'bg-cosmic-gold text-cosmic-950 font-bold border-white'
                      : 'bg-cosmic-900 text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {item.name} ({formatNumber(item.au)} AU)
                </button>
              ))}
            </div>

            {/* Input Slider & Direct Field */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center pt-2">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300 block">
                  {tr('କକ୍ଷପଥର ଅର୍ଦ୍ଧ-ଦୀର୍ଘ ଅକ୍ଷ (Semi-Major Axis, a in AU):', 'कक्षा का अर्ध-प्रमुख अक्ष (Semi-Major Axis, a in AU):', 'Semi-Major Axis (a in AU):')}
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="0.1"
                    max="35"
                    step="0.05"
                    value={keplerAU}
                    onChange={(e) => setKeplerAU(parseFloat(e.target.value))}
                    className="flex-1 accent-cosmic-gold cursor-pointer"
                  />
                  <input
                    type="number"
                    min="0.01"
                    max="100"
                    step="0.01"
                    value={keplerAU}
                    onChange={(e) => setKeplerAU(parseFloat(e.target.value) || 0.1)}
                    className="w-24 bg-cosmic-900 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-100 font-mono text-sm outline-none"
                  />
                </div>
              </div>

              {/* Dynamic Kepler Output Display */}
              {(() => {
                const rawA = Number(keplerAU);
                const a = Number.isFinite(rawA) && rawA > 0.0001 ? rawA : 1.0;
                const periodYears = Math.pow(a, 1.5);
                const periodDays = periodYears * 365.256363;
                const orbVelocity = 29.78 / Math.sqrt(a);
                return (
                  <div className="grid grid-cols-3 gap-3 bg-cosmic-900/80 p-4 rounded-xl border border-slate-800 text-center font-mono">
                    <div>
                      <span className="text-[10px] text-slate-400 block">{tr('କକ୍ଷୀୟ ବର୍ଷ:', 'कक्षीय वर्ष:', 'Orbital Period:')}</span>
                      <span className="text-base font-bold text-cosmic-gold">
                        {formatNumber(periodYears < 0.1 ? periodYears.toFixed(3) : periodYears.toFixed(2))} {tr('ବର୍ଷ', 'वर्ष', 'Yrs')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">{tr('ପୃଥିବୀ ଦିନ:', 'पृथ्वी दिवस:', 'Earth Days:')}</span>
                      <span className="text-base font-bold text-cyan-300">{formatNumber(periodDays.toFixed(1))} {tr('ଦିନ', 'दिन', 'Days')}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">{tr('କକ୍ଷୀୟ ବେଗ:', 'कक्षीय वेग:', 'Orbital Speed:')}</span>
                      <span className="text-base font-bold text-emerald-400">{formatNumber(orbVelocity.toFixed(2))} km/s</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Interactive Calculator 2: Surface Gravity (g) & Escape Velocity (v_esc) */}
          <div className="bg-cosmic-950/80 border border-slate-800 p-6 rounded-2xl space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h4 className="text-base font-bold text-white flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-emerald-400" />
                  <span>{tr('ମାଧ୍ୟାକର୍ଷଣ ଓ ପଳାୟନ ବେଗ ଗଣକ (Gravity & Escape Velocity)', 'गुरुत्वाकर्षण एवं पलायन वेग कैलकुलेटर', 'Surface Gravity & Escape Velocity Calculator')}</span>
                </h4>
                <p className="text-xs text-slate-400">
                  {tr('ନ୍ୟୁଟନ୍ ମାଧ୍ୟାକର୍ଷଣ ସୂତ୍ର:', 'न्यूटन गुरुत्वाकर्षण सूत्र:', 'Newtonian gravity formula:')}{' '}
                  <span className="font-mono text-emerald-400">g = GM/R²</span>, <span className="font-mono text-cyan-400">v_esc = √(2GM/R)</span>
                </p>
              </div>
              <div className="text-xs font-mono text-slate-400 bg-cosmic-900 px-3 py-1 rounded-lg border border-slate-800">
                {tr('ପୃଥିବୀ ମାନକ', 'पृथ्वी मानक', 'Earth Normalized')}: M⊕ = 1, R⊕ = 1
              </div>
            </div>

            {/* Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 font-bold">{tr('ଜଣାଶୁଣା ଗ୍ରହ ପ୍ରିସେଟ୍:', 'प्रमुख ग्रह प्रीसेट:', 'Planet Presets:')}</span>
              {[
                { key: 'Mercury', name: tr('ବୁଧ (Mercury)', 'बुध (Mercury)', 'Mercury'), m: 0.055, r: 0.383 },
                { key: 'Venus', name: tr('ଶୁକ୍ର (Venus)', 'शुक्र (Venus)', 'Venus'), m: 0.815, r: 0.949 },
                { key: 'Earth', name: tr('ପୃଥିବୀ (Earth)', 'पृथ्वी (Earth)', 'Earth'), m: 1.000, r: 1.000 },
                { key: 'Moon', name: tr('ଚନ୍ଦ୍ର (Moon)', 'चंद्रमा (Moon)', 'Moon'), m: 0.0123, r: 0.2724 },
                { key: 'Mars', name: tr('ମଙ୍ଗଳ (Mars)', 'मंगल (Mars)', 'Mars'), m: 0.107, r: 0.532 },
                { key: 'Jupiter', name: tr('ବୃହସ୍ପତି (Jupiter)', 'बृहस्पति (Jupiter)', 'Jupiter'), m: 317.8, r: 11.21 },
                { key: 'Saturn', name: tr('ଶନି (Saturn)', 'शनि (Saturn)', 'Saturn'), m: 95.2, r: 9.45 },
                { key: 'Sun', name: tr('ସୂର୍ଯ୍ୟ (Sun)', 'सूर्य (Sun)', 'Sun'), m: 333000, r: 109.2 }
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setCalcMass(item.m);
                    setCalcRadius(item.r);
                  }}
                  className="px-2.5 py-1 rounded-lg text-xs font-mono bg-cosmic-900 text-slate-300 border border-slate-800 hover:border-slate-600 cursor-pointer"
                >
                  {item.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center pt-2">
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-bold">{tr('ଗ୍ରହର ବସ୍ତୁତ୍ୱ (Mass, M/M⊕):', 'ग्रह द्रव्यमान (Mass, M/M⊕):', 'Mass (M/M⊕):')}</span>
                    <span className="font-mono text-cosmic-gold font-bold">{formatNumber(calcMass)} {tr('ପୃଥିବୀ ବସ୍ତୁତ୍ୱ', 'पृथ्वी द्रव्यमान', 'Earth Masses')}</span>
                  </div>
                  <input
                    type="number"
                    min="0.001"
                    max="1000000"
                    step="0.01"
                    value={calcMass}
                    onChange={(e) => setCalcMass(parseFloat(e.target.value) || 0.01)}
                    className="w-full bg-cosmic-900 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-100 font-mono text-sm outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-bold">{tr('ଗ୍ରହର ବ୍ୟାସାର୍ଦ୍ଧ (Radius, R/R⊕):', 'ग्रह त्रिज्या (Radius, R/R⊕):', 'Radius (R/R⊕):')}</span>
                    <span className="font-mono text-cyan-400 font-bold">{formatNumber(calcRadius)} {tr('ପୃଥିବୀ ବ୍ୟାସାର୍ଦ୍ଧ', 'पृथ्वी त्रिज्या', 'Earth Radii')}</span>
                  </div>
                  <input
                    type="number"
                    min="0.01"
                    max="500"
                    step="0.01"
                    value={calcRadius}
                    onChange={(e) => setCalcRadius(parseFloat(e.target.value) || 0.01)}
                    className="w-full bg-cosmic-900 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-100 font-mono text-sm outline-none"
                  />
                </div>
              </div>

              {/* Dynamic Results Display */}
              {(() => {
                const safeM = Number.isFinite(calcMass) && calcMass > 0 ? calcMass : 1.0;
                const safeR = Number.isFinite(calcRadius) && calcRadius > 0 ? calcRadius : 1.0;
                const gEarth = safeM / (safeR * safeR);
                const gMs2 = gEarth * 9.80665;
                const vEscKmS = 11.186 * Math.sqrt(safeM / safeR);
                const weight70kg = (70 * gEarth).toFixed(1);

                return (
                  <div className="grid grid-cols-2 gap-3 bg-cosmic-900/80 p-4 rounded-xl border border-slate-800 font-mono text-xs">
                    <div className="p-3 bg-cosmic-950/60 rounded-lg border border-slate-800">
                      <span className="text-slate-400 block text-[10px]">{tr('ପୃଷ୍ଠ ମାଧ୍ୟାକର୍ଷଣ (g):', 'सतही गुरुत्व (g):', 'Surface Gravity (g):')}</span>
                      <span className="text-lg font-bold text-amber-300">{formatNumber(gMs2.toFixed(2))} m/s²</span>
                      <span className="text-[10px] text-slate-500 block">({formatNumber(gEarth.toFixed(2))}g {tr('ପୃଥିବୀ', 'पृथ्वी', 'Earth')})</span>
                    </div>

                    <div className="p-3 bg-cosmic-950/60 rounded-lg border border-slate-800">
                      <span className="text-slate-400 block text-[10px]">{tr('ପଳାୟନ ବେଗ (v_esc):', 'पलायन वेग (v_esc):', 'Escape Velocity:')}</span>
                      <span className="text-lg font-bold text-cyan-300">{formatNumber(vEscKmS.toFixed(2))} km/s</span>
                      <span className="text-[10px] text-slate-500 block">{formatNumber(Math.round(vEscKmS * 3600))} km/h</span>
                    </div>

                    <div className="col-span-2 p-2.5 bg-emerald-950/30 rounded-lg border border-emerald-500/30 text-slate-300 text-[11px]">
                      💡 {language === 'or' ? (
                        <>
                          <span className="font-bold text-emerald-400">୭୦ କେଜି ଓଜନର ମଣିଷ</span> ଏହି ଗ୍ରହରେ ଓଜନ ଅନୁଭବ କରିବ: <span className="font-bold text-white">{formatNumber(weight70kg)} kg</span>!
                        </>
                      ) : language === 'hi' ? (
                        <>
                          <span className="font-bold text-emerald-400">70 किग्रा भार वाले व्यक्ति</span> का इस ग्रह पर भार होगा: <span className="font-bold text-white">{formatNumber(weight70kg)} kg</span>!
                        </>
                      ) : (
                        <>
                          A <span className="font-bold text-emerald-400">70 kg person</span> would weigh <span className="font-bold text-white">{formatNumber(weight70kg)} kg</span> here!
                        </>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Table: Ancient Vedic Indian Astronomy vs Modern NASA Observations */}
          <div className="bg-cosmic-950/80 border border-slate-800 p-6 rounded-2xl space-y-4 shadow-xl">
            <div>
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-cosmic-saffron" />
                <span>{tr('ପ୍ରାଚୀନ ଭାରତୀୟ ସିଦ୍ଧାନ୍ତ ଓ ନାସା (Surya Siddhanta & Aryabhata vs NASA)', 'प्राचीन भारतीय सिद्धांत बनाम NASA (Surya Siddhanta & Aryabhata)', 'Ancient Indian Astronomy (Surya Siddhanta & Aryabhata) vs NASA')}</span>
              </h4>
              <p className="text-xs text-slate-400">
                {tr(
                  '୧,୫୦୦ ବର୍ଷ ପୂର୍ବେ ଆର୍ଯ୍ୟଭଟ୍ଟ (୪୯୯ ଖ୍ରୀଷ୍ଟାବ୍ଦ) ଏବଂ ସୂର୍ଯ୍ୟ ସିଦ୍ଧାନ୍ତର ଗଣନା ଆଧୁନିକ ନାସା ସହ ୯୯.୯% ସଠିକ୍!',
                  '1,500 वर्ष पूर्व आर्यभट्ट (499 ई.) एवं सूर्य सिद्धांत की गणनाएँ आधुनिक NASA मानों के 99.9% अनुरूप हैं!',
                  'Aryabhata (499 CE) and Surya Siddhanta orbital constants align within 99.9% of modern NASA telemetry!'
                )}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300 border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-mono text-[11px] bg-cosmic-900/60">
                    <th className="p-3">{tr('ପରିମାପ (Parameter)', 'मापदंड (Parameter)', 'Parameter')}</th>
                    <th className="p-3 text-amber-400">{tr('ସୂର୍ଯ୍ୟ ସିଦ୍ଧାନ୍ତ / ଆର୍ଯ୍ୟଭଟ୍ଟ (Vedic)', 'सूर्य सिद्धांत / आर्यभट्ट (वैदिक)', 'Surya Siddhanta / Aryabhata')}</th>
                    <th className="p-3 text-cyan-400">{tr('ଆଧୁନିକ ନାସା (Modern NASA)', 'आधुनिक NASA मान', 'Modern NASA Value')}</th>
                    <th className="p-3 text-emerald-400">{tr('ନିର୍ଭୁଲତା (Accuracy)', 'सटीकता (Accuracy)', 'Precision / Concordance')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono text-[11px]">
                  <tr>
                    <td className="p-3 font-bold text-slate-200">{tr('ନକ୍ଷତ୍ର ବର୍ଷ (Sidereal Year Length)', 'नाक्षत्र वर्ष अवधि (Sidereal Year)', 'Sidereal Year Length')}</td>
                    <td className="p-3 text-amber-300">365.258756 {tr('ଦିନ', 'दिन', 'Days')}</td>
                    <td className="p-3 text-cyan-300">365.256363 {tr('ଦିନ', 'दिन', 'Days')}</td>
                    <td className="p-3 text-emerald-400 font-bold">99.999% (+3.4 min/yr)</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-200">{tr('ପୃଥିବୀର ପରିଧି (Earth Circumference)', 'पृथ्वी की परिधि (Circumference)', 'Earth Circumference')}</td>
                    <td className="p-3 text-amber-300">39,968 km (4,967 Yojanas)</td>
                    <td className="p-3 text-cyan-300">40,075 km (Equatorial)</td>
                    <td className="p-3 text-emerald-400 font-bold">{tr('99.73% ସଠିକ୍!', '99.73% सटीक!', '99.73% Accurate!')}</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-200">{tr('ପୃଥିବୀର ବ୍ୟାସ (Earth Diameter)', 'पृथ्वी का व्यास (Diameter)', 'Earth Diameter')}</td>
                    <td className="p-3 text-amber-300">12,725 km (1,050 Yojanas)</td>
                    <td className="p-3 text-cyan-300">12,742 km (Mean)</td>
                    <td className="p-3 text-emerald-400 font-bold">{tr('99.87% ସଠିକ୍!', '99.87% सटीक!', '99.87% Accurate!')}</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-200">{tr('ଚନ୍ଦ୍ରମାସ (Moon Synodic Month)', 'चंद्र मास अवधि (Synodic Month)', 'Moon Synodic Month')}</td>
                    <td className="p-3 text-amber-300">29.530582 {tr('ଦିନ', 'दिन', 'Days')}</td>
                    <td className="p-3 text-cyan-300">29.530588 {tr('ଦିନ', 'दिन', 'Days')}</td>
                    <td className="p-3 text-emerald-400 font-bold">99.99998% (0.5 sec error)</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-200">{tr('ତତ୍କାଳିକୀ ଗତି କଲନ (Instantaneous Velocity)', 'तात्कालिक वेग कलन (Calculus)', 'Calculus of Instantaneous Velocity')}</td>
                    <td className="p-3 text-amber-300">{tr('ଭାସ୍କରାଚାର୍ଯ୍ୟ (୧୧୫୦ ଖ୍ରୀଷ୍ଟାବ୍ଦ - ତତ୍କାଳିକୀ ଗତି)', 'भास्कराचार्य द्वितीय (1150 ई. - तात्कालिक गति)', 'Bhaskaracharya II (1150 CE - Tatkalika Gati)')}</td>
                    <td className="p-3 text-cyan-300">Newton & Leibniz (1687 CE)</td>
                    <td className="p-3 text-emerald-400 font-bold">{tr('୫୦୦ ବର୍ଷ ଆଗରୁ!', '500 वर्ष पूर्व!', '500 Years Earlier!')}</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-200">{tr('ପୃଥିବୀ ଆହ୍ନିକ ଘୂର୍ଣ୍ଣନ (Axial Rotation)', 'पृथ्वी का अक्षीय घूर्णन एवं सौर-केंद्रित गति', 'Axial Rotation & Planetary Kinematics')}</td>
                    <td className="p-3 text-amber-300">{tr('ଆର୍ଯ୍ୟଭଟ୍ଟ ୧ମ (ପୃଥିବୀ ସ୍ୱୟଂ ଘୂର୍ଣ୍ଣନଶୀଳା)', 'आर्यभट्ट प्रथम (499 ई. - पृथ्वी घूर्णन सिद्धांत)', 'Aryabhata I (499 CE - Earth Axial Spin)')}</td>
                    <td className="p-3 text-cyan-300">Copernicus (1543 CE)</td>
                    <td className="p-3 text-emerald-400 font-bold">{tr('୧,୦୦୦ ବର୍ଷ ଆଗରୁ!', '1,000 वर्ष पूर्व!', '1,000 Years Earlier!')}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* NASA JPL Master Planetary Constants Table */}
          <div className="bg-cosmic-950/80 border border-slate-800 p-6 rounded-2xl space-y-4 shadow-xl">
            <div>
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                <Atom className="w-4 h-4 text-cyan-400" />
                <span>{tr('ସୌରମଣ୍ଡଳୀୟ ଭୌତିକ ତଥ୍ୟ କୋଷ (NASA Planetary Physical Constants Matrix)', 'सौरमण्डलीय भौतिक स्थिरांक तालिका (NASA JPL Matrix)', 'NASA Planetary Physical Constants Matrix')}</span>
              </h4>
              <p className="text-xs text-slate-400">
                {tr(
                  'ଛାତ୍ରଛାତ୍ରୀ ଏବଂ ବୈଜ୍ଞାନିକମାନଙ୍କ ପାଇଁ ସୌରମଣ୍ଡଳର ସମସ୍ତ ଗ୍ରହ, ସୂର୍ଯ୍ୟ, ଚନ୍ଦ୍ର ଓ ଜ୍ୟୋତିଷୀୟ ପିଣ୍ଡମାନଙ୍କର ପ୍ରାମାଣିକ ନାସା ଡାଟାସେଟ୍।',
                  'विद्यार्थियों और शोधकर्ताओं के लिए सूर्य, सभी ग्रहों, चंद्रमा एवं खगोलीय पिंडों का प्रामाणिक NASA JPL डेटासेट।',
                  'NASA JPL authoritative reference dataset for students and researchers across the Sun, major planets, Moon, Pluto, and lunar nodes.'
                )}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300 border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-mono text-[10px] bg-cosmic-900/80">
                    <th className="p-2.5">{tr('ପିଣ୍ଡ', 'पिंड', 'Body')}</th>
                    <th className="p-2.5">{tr('ଅର୍ଦ୍ଧ-ଦୀର୍ଘ ଅକ୍ଷ (AU)', 'अर्ध-प्रमुख अक्ष (AU)', 'Semi-Major Axis (AU)')}</th>
                    <th className="p-2.5">{tr('ବସ୍ତୁତ୍ୱ (kg)', 'द्रव्यमान (kg)', 'Mass (kg)')}</th>
                    <th className="p-2.5">{tr('ବ୍ୟାସାର୍ଦ୍ଧ (km)', 'त्रिज्या (km)', 'Radius (km)')}</th>
                    <th className="p-2.5">{tr('ମାଧ୍ୟାକର୍ଷଣ (m/s²)', 'गुरुत्व (m/s²)', 'Gravity (m/s²)')}</th>
                    <th className="p-2.5">{tr('ପଳାୟନ ବେଗ (km/s)', 'पलायन वेग (km/s)', 'v_esc (km/s)')}</th>
                    <th className="p-2.5">{tr('ଆନତି (°)', 'झुकाव (°)', 'Inclination (°)')}</th>
                    <th className="p-2.5">{tr('ତାପମାତ୍ରା (°C)', 'तापमान (°C)', 'Temp (°C)')}</th>
                    <th className="p-2.5">{tr('ଉପଗ୍ରହ', 'उपग्रह', 'Moons')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono text-[10px]">
                  {Object.entries(NASA_SOLAR_PHYSICS).map(([key, data]) => (
                    <tr key={key} className="hover:bg-cosmic-900/40 transition-colors">
                      <td className="p-2.5 font-bold text-cosmic-gold flex items-center gap-1">
                        <span>{data.name}</span>
                      </td>
                      <td className="p-2.5">{formatNumber(data.semiMajorAxisAU)}</td>
                      <td className="p-2.5 text-slate-400">{data.massKg}</td>
                      <td className="p-2.5">{formatNumber(data.equatorialRadiusKm)}</td>
                      <td className="p-2.5 text-amber-300">{formatNumber(data.surfaceGravityMs2)}</td>
                      <td className="p-2.5 text-cyan-300">{formatNumber(data.escapeVelocityKmS)}</td>
                      <td className="p-2.5">{formatNumber(data.inclinationDeg)}°</td>
                      <td className="p-2.5">{formatNumber(data.meanTempC)}°C</td>
                      <td className="p-2.5 font-bold text-emerald-400">{formatNumber(data.moonsCount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};