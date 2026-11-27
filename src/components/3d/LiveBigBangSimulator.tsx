import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useI18n } from '../../localization/i18n';
import { COSMOLOGY_TEXTBOOK, BookChapter } from '../../data/cosmologyBookData';
import { CosmicEvolution3DViewer } from './CosmicEvolution3DViewer';
import { SafeErrorBoundary } from '../common/SafeErrorBoundary';

export interface LambdaCdmDistanceResult {
  comovingMpc: number;
  comovingMly: number;
  lookbackGyr: number;
  luminosityMpc: number;
  angularDiameterMpc: number;
  omegaK: number;
}

/**
 * Integrates the flat/curved FLRW Lambda-CDM Friedmann equation using 64-step
 * Simpson quadrature in x = ln(1 + z) with radiation density Omega_r = 9.15e-5.
 */
export function computeLambdaCdmDistance(
  zInput: number,
  hubbleH0: number = 67.4,
  omegaM: number = 0.315,
  omegaL: number = 0.685
): LambdaCdmDistanceResult {
  const z = Math.max(0, Number.isFinite(zInput) ? zInput : 0);
  const H0 = Math.max(1, Number.isFinite(hubbleH0) ? hubbleH0 : 67.4);
  const omM = Math.max(0, Number.isFinite(omegaM) ? omegaM : 0.315);
  const omL = Number.isFinite(omegaL) ? omegaL : 0.685;
  const omegaR = 9.15e-5;
  const omegaK = 1 - omM - omL - omegaR;

  const cKmS = 299792.458;
  const hubbleDistanceMpc = cKmS / H0;
  // 1 Mpc in km / (Julian year seconds * 1e9) = 977.79222168
  const hubbleTimeGyr = 977.79222168 / H0;

  if (z <= 0) {
    return {
      comovingMpc: 0,
      comovingMly: 0,
      lookbackGyr: 0,
      luminosityMpc: 0,
      angularDiameterMpc: 0,
      omegaK,
    };
  }

  const steps = 64;
  const xMax = Math.log(1 + z);
  const h = xMax / steps;

  let chiIntegral = 0;
  let lookbackIntegral = 0;

  for (let i = 0; i <= steps; i++) {
    const x = i * h;
    const onePlusZ = Math.exp(x);
    const eSq = Math.max(
      1e-12,
      omegaR * Math.pow(onePlusZ, 4) +
        omM * Math.pow(onePlusZ, 3) +
        omegaK * Math.pow(onePlusZ, 2) +
        omL
    );
    const invE = 1 / Math.sqrt(eSq);
    const weight = i === 0 || i === steps ? 1 : i % 2 === 1 ? 4 : 2;
    chiIntegral += weight * onePlusZ * invE;
    lookbackIntegral += weight * invE;
  }

  chiIntegral *= h / 3;
  lookbackIntegral *= h / 3;

  const comovingMpc = hubbleDistanceMpc * chiIntegral;
  const comovingMly = comovingMpc * 3.261563777;
  const lookbackGyr = hubbleTimeGyr * lookbackIntegral;

  let transverseMpc = comovingMpc;
  if (Math.abs(omegaK) > 1e-6) {
    const sqrtAbsK = Math.sqrt(Math.abs(omegaK));
    const arg = sqrtAbsK * chiIntegral;
    transverseMpc =
      omegaK > 0
        ? (hubbleDistanceMpc / sqrtAbsK) * Math.sinh(arg)
        : (hubbleDistanceMpc / sqrtAbsK) * Math.sin(arg);
  }

  return {
    comovingMpc,
    comovingMly,
    lookbackGyr,
    luminosityMpc: transverseMpc * (1 + z),
    angularDiameterMpc: transverseMpc / (1 + z),
    omegaK,
  };
}
import {
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  X,
  Atom,
  Clock,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  Calculator,
  Search,
  Scroll,
  TrendingUp,
  Sliders,
  CheckCircle2,
  ArrowUp,
  Layers,
  Radio,
  Calendar,
  Award
} from 'lucide-react';

interface Props {
  onClose?: () => void;
}

interface CosmicEpoch {
  id: string;
  timeLabel: string;
  timeLabelHi: string;
  timeLabelEn: string;
  timeSeconds: string;
  tempKelvin: string;
  tempColor: string;
  titleOr: string;
  titleHi: string;
  titleEn: string;
  descOr: string;
  descHi: string;
  descEn: string;
  scaleFactor: number;
  redshiftZ: string;
  particles: string;
  dominantEnergy: string;
  vedicVerse: string;
  vedicVerseHi: string;
  vedicVerseEn: string;
  vedicSource: string;
  vedicSourceHi: string;
  vedicSourceEn: string;
}

const COSMIC_EPOCHS: CosmicEpoch[] = [
  {
    id: 'planck',
    timeLabel: 't = 0 ରୁ 10⁻⁴³ ସେକେଣ୍ଡ',
    timeLabelHi: 't = 0 से 10⁻⁴³ सेकंड',
    timeLabelEn: 't = 0 to 10⁻⁴³ s',
    timeSeconds: '10⁻⁴³ s',
    tempKelvin: '> 10³² K (Planck Temp)',
    tempColor: '#ffffff',
    titleOr: 'ପ୍ଲାଙ୍କ ଯୁଗ ଓ କ୍ୱାଣ୍ଟମ୍ ସିଙ୍ଗୁଲାରିଟି (The Planck Epoch)',
    titleHi: 'प्लांक युग एवं क्वांटम सिंगुलैरिटी',
    titleEn: 'Planck Epoch & The Primordial Singularity',
    descOr: 'ସମଗ୍ର ବ୍ରହ୍ମାଣ୍ଡର ସମସ୍ତ ଶକ୍ତି ଓ ସ୍ପେସ୍-ଟାଇମ୍ ଏକ ଅନନ୍ତ ଘନତ୍ୱବିଶିଷ୍ଟ ସୂକ୍ଷ୍ମ କ୍ୱାଣ୍ଟମ୍ ବିନ୍ଦୁ (Singularity) ରେ ନିହିତ ଥିଲା। ସମସ୍ତ ୪ଟି ମୌଳିକ ବଳ (ମାଧ୍ୟାକର୍ଷଣ, ବିଦ୍ୟୁତ୍-ଚୁମ୍ବକୀୟ, ଦୃଢ଼ ଓ ଦୁର୍ବଳ ନ୍ୟୁକ୍ଲିୟ ବଳ) ଏକତ୍ର ଏକୀଭୂତ ସୁପରଫୋର୍ସ ଭାବେ କାର୍ଯ୍ୟ କରୁଥିଲେ।',
    descHi: 'संपूर्ण ब्रह्मांड की ऊर्जा और स्पेस-टाइम अनंत घनत्व वाले एक सूक्ष्म क्वांटम बिंदु (Singularity) में केंद्रित थे। चारों मूलभूत बल (गुरुत्वाकर्षण, विद्युत-चुंबकीय, प्रबल और दुर्बल नाभिकीय बल) एक ही सुपरफोर्स में एकीकृत थे।',
    descEn: 'The entire observable universe was concentrated into a subatomic quantum singularity of infinite density and temperature. Gravitation was unified with the strong, weak, and electromagnetic forces in a single primordial superforce.',
    scaleFactor: 0.04,
    redshiftZ: 'z → ∞',
    particles: 'Pure Unified Quantum Gravitational Energy Field',
    dominantEnergy: 'Quantum Vacuum Energy (100%)',
    vedicVerse: 'ନାସଦାସୀନ୍ନୋ ସଦାସୀତ୍ତଦାନୀଂ ନାସୀଦ୍ରଜୋ ନୋ ବ୍ୟୋମା ପରୋ ୟତ୍ (ଋଗ୍‌ବେଦ ୧୦.୧୨୯.୧)',
    vedicVerseHi: 'नासदासीन्नो सदासीत्तदानीं नासीद्रजो नो व्योमा परो यत् (ऋग्वेद 10.129.1)',
    vedicVerseEn: 'Nāsad āsīn no sad āsīt tadānīṁ nāsīd rajo no vyomā paro yat (Rigveda 10.129.1)',
    vedicSource: 'ଋଗ୍‌ବେଦ ନାସଦୀୟ ସୂକ୍ତ',
    vedicSourceHi: 'ऋग्वेद नासदीय सूक्त',
    vedicSourceEn: 'Rigveda Nasadiya Sukta'
  },
  {
    id: 'inflation',
    timeLabel: 't = 10⁻³⁵ ରୁ 10⁻³² ସେକେଣ୍ଡ',
    timeLabelHi: 't = 10⁻³⁵ से 10⁻³² सेकंड',
    timeLabelEn: 't = 10⁻³⁵ to 10⁻³² s',
    timeSeconds: '10⁻³² s',
    tempKelvin: '10²⁷ K',
    tempColor: '#93c5fd',
    titleOr: 'ମହାପ୍ରସାରଣ ଯୁଗ (Cosmic Inflation & GUT Breaking)',
    titleHi: 'महाविस्तार युग (कॉस्मिक इन्फ़्लेशन)',
    titleEn: 'Grand Unification & Exponential Cosmic Inflation',
    descOr: 'ଆଲାନ୍ ଗୁଥ୍‌ଙ୍କ ତତ୍ତ୍ୱ ଅନୁଯାୟୀ ବ୍ରହ୍ମାଣ୍ଡ ଆଲୋକର ଗତି ଠାରୁ ମଧ୍ୟ ଦ୍ରୁତ ବେଗରେ ୧୦²୬ ରୁ ୧୦³୦ ଗୁଣ ପ୍ରସାରିତ ହେଲା! ଏହି ମହାପ୍ରସାରଣ ସ୍ପେସ୍-ଟାଇମ୍‌କୁ ସମ୍ପୂର୍ଣ୍ଣ ସମତଳ (Flatness) ଏବଂ ସର୍ବତ୍ର ସମରୂପ (Homogeneous) କରିଦେଲା।',
    descHi: 'इन्फ़्लेटॉन क्षेत्र V(φ) के कारण ब्रह्मांड 10²⁶ से 10³⁰ गुना चरघातांकी वेग से फैला, जिससे स्पेस-टाइम समतल (Euclidean) हुआ और प्रारंभिक क्वांटम उतार-चढ़ाव आकाशगंगाओं के बीज बने।',
    descEn: 'The universe underwent an exponential superluminal expansion driven by the inflaton field V(φ), diluting curvature to make spacetime mathematically Euclidean (flat) and seeding primordial density fluctuations.',
    scaleFactor: 0.18,
    redshiftZ: 'z ~ 10²⁸',
    particles: 'Inflaton Scalar Field, Reheating & Primordial Perturbations',
    dominantEnergy: 'Inflaton Potential Energy (99.9%)',
    vedicVerse: 'ଆନୀଦବାତଂ ସ୍ୱଧୟା ତଦେକଂ ତସ୍ମାଦ୍ଧାନ୍ୟନ୍ନ ପରଃ କିଞ୍ଚନାସ (ଋଗ୍‌ବେଦ ୧୦.୧୨୯.୨)',
    vedicVerseHi: 'आनीदवातं स्वधया तदेकं तस्माद्धान्यन्न परः किंचनास (ऋग्वेद 10.129.2)',
    vedicVerseEn: 'Ānīd avātaṁ svadhayā tad ekaṁ tasmād dhānyan na paraḥ kiṁcanāsa (Rigveda 10.129.2)',
    vedicSource: 'ଋଗ୍‌ବେଦ ନାସଦୀୟ ସୂକ୍ତ',
    vedicSourceHi: 'ऋग्वेद नासदीय सूक्त',
    vedicSourceEn: 'Rigveda Nasadiya Sukta'
  },
  {
    id: 'quark',
    timeLabel: 't = 10⁻¹² ରୁ 10⁻⁶ ସେକେଣ୍ଡ',
    timeLabelHi: 't = 10⁻¹² से 10⁻⁶ सेकंड',
    timeLabelEn: 't = 10⁻¹² to 10⁻⁶ s',
    timeSeconds: '10⁻⁶ s',
    tempKelvin: '10¹² K (Trillion K)',
    tempColor: '#38bdf8',
    titleOr: 'କ୍ୱାର୍କ-ଗ୍ଲୁଅନ୍ ପ୍ଲାଜ୍ମା ଓ ବାରିଓଜେନେସିସ୍ (Quark-Gluon Plasma)',
    titleHi: 'क्वार्क-ग्लूऑन प्लाज़्मा और बैरियोजेनेसिस',
    titleEn: 'Quark-Gluon Plasma & Baryogenesis',
    descOr: 'ହିଗ୍ସ ଫିଲ୍ଡ୍ ସକ୍ରିୟ ହୋଇ କଣିକାମାନଙ୍କୁ ଭର (Mass) ପ୍ରଦାନ କଲା। ପଦାର୍ଥ (Matter) ଓ ପ୍ରତି-ପଦାର୍ଥ (Antimatter) ର ମହାବିଲୋପ ସଂଗ୍ରାମରେ ପ୍ରତି ୧ ବିଲିୟନ ଯୋଡ଼ିରେ ୧ଟି ଅତିରିକ୍ତ ପଦାର୍ଥ କଣିକା ବଞ୍ଚିଗଲା, ଯାହା ଆଜିର ସମସ୍ତ ପରମାଣୁର ମୂଳଦୁଆ!',
    descHi: 'हिग्स तंत्र के सक्रिय होने से मूलभूत कणों को द्रव्यमान मिला। पदार्थ और प्रति-पदार्थ के विनाश में प्रति 10⁹ फोटॉन पर 1 अतिरिक्त बैरियन बचा, जिससे आधुनिक ब्रह्मांड का समस्त दृश्य पदार्थ बना।',
    descEn: 'Electroweak symmetry breaking imparted mass via the Higgs mechanism. A microscopic CP-violating matter-antimatter asymmetry (1 excess baryon per 10^9 photons) enabled the survival of all physical matter.',
    scaleFactor: 0.32,
    redshiftZ: 'z ~ 10¹²',
    particles: 'Quarks (u,d,s,c,b,t), Gluons, Leptons, W/Z Bosons',
    dominantEnergy: 'Relativistic Radiation Plasma (99.8%)',
    vedicVerse: 'ତମ ଆସୀତ୍ତମସା ଗୂଳ୍ହମଗ୍ରେଽପ୍ରକେତଂ ସଲିଲଂ ସର୍ବମା ଇଦମ୍ (ଋଗ୍‌ବେଦ ୧୦.୧୨୯.୩)',
    vedicVerseHi: 'तम आसीत्तमसा गूळ्हमग्रेऽप्रकेतं सलिलं सर्वमा इदम् (ऋग्वेद 10.129.3)',
    vedicVerseEn: 'Tama āsīt tamasā gūḷham agre praketam salilaṁ sarvam ā idam (Rigveda 10.129.3)',
    vedicSource: 'ଋଗ୍‌ବେଦ ନାସଦୀୟ ସୂକ୍ତ',
    vedicSourceHi: 'ऋग्वेद नासदीय सूक्त',
    vedicSourceEn: 'Rigveda Nasadiya Sukta'
  },
  {
    id: 'nucleosynthesis',
    timeLabel: 't = ୧୦ ସେକେଣ୍ଡ ରୁ ୨୦ ମିନିଟ୍',
    timeLabelHi: 't = 10 सेकंड से 20 मिनट',
    timeLabelEn: 't = 10 s to 20 min',
    timeSeconds: '3 min',
    tempKelvin: '10⁹ K (Billion K)',
    tempColor: '#fbbf24',
    titleOr: 'ବିଗ୍ ବ୍ୟାଙ୍ଗ୍ ନ୍ୟୁକ୍ଲିଓସିନ୍ଥେସିସ୍ (BBN Primordial Nuclei)',
    titleHi: 'बिग बैंग न्यूक्लियोसिंथेसिस (BBN)',
    titleEn: 'Big Bang Nucleosynthesis (BBN)',
    descOr: 'ପ୍ରୋଟନ୍ ଓ ନ୍ୟୁଟ୍ରନ୍ ଫ୍ୟୁଜନ୍ ହୋଇ ପ୍ରାଥମିକ ନ୍ୟୁକ୍ଲିୟସ୍ ଗଠନ କଲେ: ଠିକ୍ ୭୫% ହାଇଡ୍ରୋଜେନ୍ (H) ଏବଂ ୨୫% ହିଲିୟମ୍-୪ (He-4), ସହ ସାମାନ୍ୟ ଡ୍ୟୁଟେରିୟମ୍ ଓ ଲିଥିୟମ୍। ଏହି ଅନୁପାତ ବିଗ୍ ବ୍ୟାଙ୍ଗ୍ ଥିଓରୀର ସବୁଠାରୁ ଅକାଟ୍ୟ ପ୍ରମାଣ!',
    descHi: 'नाभिकीय संलयन से ब्रह्मांड के पहले हल्के तत्व बने: लगभग 75% हाइड्रोजन-1, 24.7% हीलियम-4 तथा अल्प ड्यूटेरियम व लिथियम-7, जो आधुनिक स्पेक्ट्रोस्कोपिक प्रेक्षणों से मेल खाते हैं।',
    descEn: 'Nuclear fusion synthesized the primordial light isotopes of the universe: exactly 75% Hydrogen-1, 24.7% Helium-4, and trace Deuterium and Lithium-7, matching modern spectrographic observations.',
    scaleFactor: 0.48,
    redshiftZ: 'z ~ 4 × 10⁸',
    particles: 'Protons, Neutrons, Deuterons, Helium-4 Nuclei, Electrons, Neutrinos',
    dominantEnergy: 'Radiation Dominated (90%)',
    vedicVerse: 'ତୁଚ୍ଛେନାଭ୍ୱପିହିତଂ ୟଦାସୀତ୍ ତପସସ୍ତନ୍ମହିନା ଜାୟତୈକମ୍ (ଋଗ୍‌ବେଦ ୧୦.୧୨୯.୩)',
    vedicVerseHi: 'तुच्छेनाभ्वपिहितं यदासीत् तपसस्तन्महिना जायतैकम् (ऋग्वेद 10.129.3)',
    vedicVerseEn: 'Tucchyenābhv apihitaṁ yad āsīt tapasastan mahinā jāyataikam (Rigveda 10.129.3)',
    vedicSource: 'ଋଗ୍‌ବେଦ ତପସ ସୃଷ୍ଟି',
    vedicSourceHi: 'ऋग्वेद तपस् सृष्टि',
    vedicSourceEn: 'Rigveda Tapas Hymn'
  },
  {
    id: 'cmbr',
    timeLabel: 't = ୩୮୦,୦୦୦ ବର୍ଷ (Redshift z = 1090)',
    timeLabelHi: 't = 380,000 वर्ष (Redshift z = 1090)',
    timeLabelEn: 't = 380,000 yrs (Redshift z = 1090)',
    timeSeconds: '380,000 yrs',
    tempKelvin: '3,000 K (Now 2.725 K)',
    tempColor: '#f97316',
    titleOr: 'ରିକମ୍ବିନେସନ୍ ଓ ପ୍ରଥମ ଆଲୋକ (Cosmic Microwave Background)',
    titleHi: 'पुनर्संयोजन एवं प्रथम प्रकाश (CMBR)',
    titleEn: 'Recombination, Photon Decoupling & The CMBR',
    descOr: 'ଇଲେକ୍ଟ୍ରନ୍ ମାନେ ପ୍ରୋଟନ୍ ସହ ବାନ୍ଧି ହୋଇ ସ୍ଥିର ହାଇଡ୍ରୋଜେନ୍ ପରମାଣୁ ଗଠନ କଲେ। ଫଳରେ ଆଲୋକ (Photons) ପ୍ରଥମ ଥର ପାଇଁ ମୁକ୍ତ ଭାବେ ଗତି କଲା! ଏହି ପ୍ରଥମ ଆଲୋକ ଆଜି କସ୍ମିକ୍ ମାଇକ୍ରୋୱେଭ୍ ବ୍ୟାକଗ୍ରାଉଣ୍ଡ୍ (CMBR 2.7255 K) ରୂପେ ସାରା ମହାକାଶରେ ପ୍ରବାହିତ!',
    descHi: 'इलेक्ट्रॉन नाभिक से जुड़कर उदासीन परमाणु बने और फोटॉन पहली बार मुक्त हुए। यही प्राचीन प्रकाश आज संपूर्ण अंतरिक्ष में 2.7255 K कॉस्मिक माइक्रोवेव बैकग्राउंड (CMBR) के रूप में देखा जाता है।',
    descEn: 'Electrons bound with nuclei to form neutral atoms. Photons decoupled from matter and streamed freely across the transparent cosmos, observable today as the 2.7255 K Cosmic Microwave Background.',
    scaleFactor: 0.65,
    redshiftZ: 'z = 1090',
    particles: 'Neutral Hydrogen & Helium Atoms, Decoupled CMB Photons',
    dominantEnergy: 'Matter-Radiation Equality Transition (Matter 75%, Radiation 25%)',
    vedicVerse: 'କାମସ୍ତଦଗ୍ରେ ସମବର୍ତ୍ତତାଧି ମନସୋ ରେତଃ ପ୍ରଥମଂ ୟଦାସୀତ୍ (ଋଗ୍‌ବେଦ ୧୦.୧୨୯.୪)',
    vedicVerseHi: 'कामस्तदग्रे समवर्तताधि मनसो रेतः प्रथमं यदासीत् (ऋग्वेद 10.129.4)',
    vedicVerseEn: 'Kāmas tad agre samavartatādhi manaso retaḥ prathamaṁ yad āsīt (Rigveda 10.129.4)',
    vedicSource: 'ଋଗ୍‌ବେଦ ନାସଦୀୟ ସୂକ୍ତ',
    vedicSourceHi: 'ऋग्वेद नासदीय सूक्त',
    vedicSourceEn: 'Rigveda Nasadiya Sukta'
  },
  {
    id: 'first_stars',
    timeLabel: 't = ୨୦୦ ରୁ ୪୦୦ ନିୟୁତ ବର୍ଷ',
    timeLabelHi: 't = 20 से 40 करोड़ वर्ष',
    timeLabelEn: 't = 200M to 400M yrs',
    timeSeconds: '200M yrs',
    tempKelvin: '60 K',
    tempColor: '#a855f7',
    titleOr: 'ଅନ୍ଧକାର ଯୁଗର ସମାପ୍ତି ଓ ପ୍ରଥମ ନକ୍ଷତ୍ର (Cosmic Dawn & Pop III Stars)',
    titleHi: 'प्रथम तारे एवं पुनरआयनीकरण (कॉस्मिक डॉन)',
    titleEn: 'Cosmic Dawn, Population III Stars & Reionization',
    descOr: 'ଡାର୍କ ମ୍ୟାଟର୍ ହାଲୋ ଭିତରେ ହାଇଡ୍ରୋଜେନ୍ ମେଘ ଜିନ୍ସ ମହାକର୍ଷଣ ବଳରେ ଘନୀଭୂତ ହୋଇ ପ୍ରଥମ ବିଶାଳ ନକ୍ଷତ୍ର (Population III—ସୂର୍ଯ୍ୟ ଠାରୁ ୧୦୦ ଗୁଣ ବଡ଼) ସୃଷ୍ଟି କଲେ। ତାରାମାନଙ୍କ ଭିତରେ କାର୍ବନ୍, ଅମ୍ଳଜାନ ଓ ଲୁହା ଭଳି ଭାରୀ ଉପାଦାନ ଫ୍ୟୁଜନ୍ ହେଲା।',
    descHi: 'डार्क मैटर प्रभामंडल के भीतर आदिम गैस संघनित होकर प्रथम महाकाय तारे (Population III) प्रज्वलित हुए। तारकीय नाभिकीय संलयन से कार्बन, ऑक्सीजन और लोहा जैसे भारी तत्व बने।',
    descEn: 'Primordial gas collapsed within dark matter potential wells, igniting the first zero-metallicity hypermassive stars (Pop III). Stellar nucleosynthesis forged the first carbon, oxygen, and heavy elements.',
    scaleFactor: 0.78,
    redshiftZ: 'z = 20 to 6',
    particles: 'Population III Stars, Proto-Galaxies, Supermassive Black Holes',
    dominantEnergy: 'Cold Dark Matter Dominated (82%)',
    vedicVerse: 'ସତୋ ବନ୍ଧୁମସତି ନିରବିନ୍ଦନ୍ ହୃଦି ପ୍ରତୀଷ୍ୟା କବୟୋ ମନୀଷା (ଋଗ୍‌ବେଦ ୧୦.୧୨୯.୪)',
    vedicVerseHi: 'सतो बन्धुमसति निरविन्दन् हृदि प्रतीष्या कवयो मनीषा (ऋग्वेद 10.129.4)',
    vedicVerseEn: 'Sato bandhum asati niravindan hṛdi pratīṣyā kavayo manīṣā (Rigveda 10.129.4)',
    vedicSource: 'ଋଗ୍‌ବେଦ ନାସଦୀୟ ସୂକ୍ତ',
    vedicSourceHi: 'ऋग्वेद नासदीय सूक्त',
    vedicSourceEn: 'Rigveda Nasadiya Sukta'
  },
  {
    id: 'solar_system',
    timeLabel: 't = ୯.୨ ବିଲିୟନ ବର୍ଷ (୪.୬ ବିଲିୟନ ବର୍ଷ ପୂର୍ବେ)',
    timeLabelHi: 't = 9.2 अरब वर्ष (4.6 अरब वर्ष पूर्व)',
    timeLabelEn: 't = 9.2B yrs (4.6B yrs ago)',
    timeSeconds: '9.2B yrs',
    tempKelvin: '15 K (Cosmic Ambient)',
    tempColor: '#eab308',
    titleOr: 'ସୌରମଣ୍ଡଳ, ପୃଥିବୀ ଓ ଜୀବନର ଉନ୍ମେଷ (Solar System Formation)',
    titleHi: 'सौरमंडल एवं पृथ्वी का निर्माण',
    titleEn: 'Solar Nebula Collapse & Terrestrial Accretion',
    descOr: 'ଏକ ପ୍ରାଚୀନ ସୁପରନୋଭା ବିସ୍ଫୋରଣରୁ ସୃଷ୍ଟି ହୋଇଥିବା ଆଣବିକ ଗ୍ୟାସ୍ ଏବଂ ଧୂଳି ମେଘ (Solar Nebula) ରୁ ଆମ ସୂର୍ଯ୍ୟ, ପୃଥିବୀ ଏବଂ ସୌରମଣ୍ଡଳର ୮ଟି ଗ୍ରହ ଜନ୍ମ ନେଲେ। ପୃଥିବୀରେ ଜଳ ଓ ପ୍ରାଣୀ ଜୀବନର ଉନ୍ମେଷ ଘଟିଲା।',
    descHi: 'घूर्णन करते विशाल आणविक बादल के गुरुत्वाकर्षण संकुचन से केंद्र में सूर्य और चारों ओर प्रोटोप्लैनेटरी डिस्क बनी, जिससे पृथ्वी, महासागर तथा कार्बन-आधारित जीवन का उदय हुआ।',
    descEn: 'A rotating giant molecular cloud collapsed under gravity to form the Sun at its core, with a protoplanetary disk coalescing into Earth, planets, oceans, and fostering carbon-based life.',
    scaleFactor: 0.90,
    redshiftZ: 'z = 0.4',
    particles: 'G2V Star, Rocky & Gas Planets, Water (H2O), Organic Compounds',
    dominantEnergy: 'Matter-Dark Energy Crossover (DE 45%, Matter 55%)',
    vedicVerse: 'ହିରଣ୍ୟଗର୍ଭଃ ସମବର୍ତ୍ତତାଗ୍ରେ ଭୂତସ୍ୟ ଜାତଃ ପତିରେକ ଆସୀତ୍ (ଋଗ୍‌ବେଦ ୧୦.୧୨୧.୧)',
    vedicVerseHi: 'हिरण्यगर्भः समवर्तताग्रे भूतस्य जातः पतिरेक आसीत् (ऋग्वेद 10.121.1)',
    vedicVerseEn: 'Hiraṇyagarbhaḥ samavartatāgre bhūtasya jātaḥ patir eka āsīt (Rigveda 10.121.1)',
    vedicSource: 'ଋଗ୍‌ବେଦ ହିରଣ୍ୟଗର୍ଭ ସୂକ୍ତ',
    vedicSourceHi: 'ऋग्वेद हिरण्यगर्भ सूक्त',
    vedicSourceEn: 'Rigveda Hiranyagarbha Sukta'
  },
  {
    id: 'present',
    timeLabel: 't = ୧୩.୭୮୭ ବିଲିୟନ ବର୍ଷ (ଆଜିର ବିଶ୍ୱ)',
    timeLabelHi: 't = 13.787 अरब वर्ष (वर्तमान ब्रह्मांड)',
    timeLabelEn: 't = 13.787B yrs (Present Era)',
    timeSeconds: '13.8B yrs',
    tempKelvin: '2.7255 K (Near Absolute Zero)',
    tempColor: '#22c55e',
    titleOr: 'ତ୍ୱରାନ୍ୱିତ ପ୍ରସାରଣ ଓ ଡାର୍କ ଏନର୍ଜି (Accelerating Universe)',
    titleHi: 'त्वरित विस्तार एवं डार्क एनर्जी प्रभुत्व',
    titleEn: 'Accelerating Universe & Dark Energy Dominance',
    descOr: 'ଆଜି ବ୍ରହ୍ମାଣ୍ଡ ଡାର୍କ ଏନର୍ଜି ଯୋଗୁଁ ଅଧିକ ଦ୍ରୁତ ବେଗରେ ତ୍ୱରାନ୍ୱିତ ପ୍ରସାରଣରେ ଅଛି। ନାସା ଓ ୟୁରୋପୀୟ ପ୍ଲାଙ୍କ ମହାକାଶଯାନର ମାପ ଅନୁଯାୟୀ ବ୍ରହ୍ମାଣ୍ଡର ୬୮.୩% ଶକ୍ତି ଡାର୍କ ଏନର୍ଜି, ୨୬.୮% ଡାର୍କ ମ୍ୟାଟର୍, ଏବଂ ମାତ୍ର ୪.୯% ସାଧାରଣ ପରମାଣୁ (Atoms)!',
    descHi: 'आधुनिक ब्रह्मांड डार्क एनर्जी (68.3%) के कारण त्वरित गति से फैल रहा है, जबकि डार्क मैटर 26.8% और सामान्य परमाण्विक पदार्थ केवल 4.9% है।',
    descEn: 'The modern universe is expanding at an accelerated rate driven by negative-pressure Dark Energy (68.3%), bounded by Dark Matter (26.8%), with ordinary atomic matter constituting only 4.9%.',
    scaleFactor: 1.0,
    redshiftZ: 'z = 0',
    particles: 'Galaxies, Clusters, Black Holes, Dark Energy, Dark Matter, Atoms',
    dominantEnergy: 'Dark Energy (68.3%), Dark Matter (26.8%), Baryons (4.9%)',
    vedicVerse: 'ସୂର୍ଯ୍ୟାଚନ୍ଦ୍ରମସୌ ଧାତା ୟଥାପୂର୍ବମକଳ୍ପୟତ୍ (ଋଗ୍‌ବେଦ ୧୦.୧୯୦.୩ - କଳ୍ପଚକ୍ର)',
    vedicVerseHi: 'सूर्याचन्द्रमसौ धाता यथापूर्वमकल्पयत् (ऋग्वेद 10.190.3 - कल्पचक्र)',
    vedicVerseEn: 'Sūryā-candramasau dhātā yathā-pūrvam akalpayat (Rigveda 10.190.3 - Kalpachakra)',
    vedicSource: 'ଋଗ୍‌ବେଦ କଳ୍ପଚକ୍ର ସୂକ୍ତ',
    vedicSourceHi: 'ऋग्वेद कल्पचक्र सूक्त',
    vedicSourceEn: 'Rigveda Kalpachakra Sukta'
  }
];

export const LiveBigBangSimulator: React.FC<Props> = ({ onClose }) => {
  const { language, formatNumber } = useI18n();
  const tr = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  // Primary Feature Tabs
  const [activeTab, setActiveTab] = useState<'3d_lab' | 'textbook' | 'calculators' | 'vedic'>('3d_lab');

  // 3D Timeline Epoch state
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1);

  // Textbook reader state
  const [activeChapterId, setActiveChapterId] = useState<string>('ch1_singularity');
  const [textbookSearch, setTextbookSearch] = useState<string>('');
  const [fontSizeLevel, setFontSizeLevel] = useState<'sm' | 'base' | 'lg'>('base');

  // Reading Pane Ref for Smooth Scrolling to Sections
  const readerScrollRef = useRef<HTMLDivElement | null>(null);

  // Astrophysics Calculator States
  // 1. Friedmann Simulator
  const [omegaM, setOmegaM] = useState<number>(0.315);
  const [omegaL, setOmegaL] = useState<number>(0.685);
  const [hubbleH0, setHubbleH0] = useState<number>(67.4);

  // 2. Redshift Solver
  const [inputZ, setInputZ] = useState<number>(1.5);
  const [restWavelengthNm, setRestWavelengthNm] = useState<number>(121.6); // Lyman-alpha default

  // 3. BBN Abundance
  const [baryonPhotonEta, setBaryonPhotonEta] = useState<number>(6.12);

  // 4. Hubble Slider
  const [customDistanceMpc, setCustomDistanceMpc] = useState<number>(100);

  // Vedic Interactive State
  const [vedicExplorerLevel, setVedicExplorerLevel] = useState<'mahakalpa' | 'kalpa' | 'manvantara' | 'yuga'>('kalpa');

  const safeIdx = Math.max(0, Math.min(COSMIC_EPOCHS.length - 1, currentIdx || 0));
  const activeEpoch = COSMIC_EPOCHS[safeIdx] || COSMIC_EPOCHS[0];

  // Auto-play timeline simulation in 3D mode
  useEffect(() => {
    if (!isPlaying || activeTab !== '3d_lab') return;
    const interval = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % COSMIC_EPOCHS.length);
    }, Math.max(250, 5500 / Math.max(0.1, speed)));
    return () => clearInterval(interval);
  }, [isPlaying, speed, activeTab]);

  // Friedmann Equation Calculations
  const omegaTot = (omegaM + omegaL).toFixed(3);
  const omegaK = (1.0 - (omegaM + omegaL)).toFixed(3);
  const decelerationQ0 = (omegaM / 2 - omegaL).toFixed(3);
  const safeHubbleH0 = Math.max(hubbleH0 || 67.4, 1.0);
  const safeOmegaM = Math.max(omegaM || 0.315, 0.001);
  const safeOmegaL = Math.max(omegaL || 0.685, 0.001);

  const calculatedAgeGyr = useMemo(() => {
    try {
      const h0Sec = (safeHubbleH0 * 1000) / (3.085677581e22);
      if (safeOmegaL > 0 && safeOmegaM > 0) {
        const factor = 2 / (3 * Math.sqrt(safeOmegaL));
        const val = Math.asinh(Math.sqrt(safeOmegaL / safeOmegaM));
        const ageSec = (factor * val) / h0Sec;
        const ageGyr = ageSec / (365.25 * 86400 * 1e9);
        return Number.isFinite(ageGyr) ? ageGyr.toFixed(2) : '13.79';
      }
      return '13.8';
    } catch {
      return '13.79';
    }
  }, [safeOmegaM, safeOmegaL, safeHubbleH0]);

  // Cosmological Horizons
  const particleHorizonGly = 46.5; // Comoving radius of observable universe
  const eventHorizonGly = useMemo(() => {
    try {
      if (safeOmegaL > 0) {
        const res = ((3.26156 * 299792 / (safeHubbleH0 * Math.sqrt(safeOmegaL))) * 0.001);
        return Number.isFinite(res) ? res.toFixed(1) : '17.5';
      }
      return '17.5';
    } catch {
      return '17.5';
    }
  }, [safeOmegaL, safeHubbleH0]);
  const hubbleRadiusGly = ((299792 / safeHubbleH0) * 3.26156 * 0.001).toFixed(1); // c / H0 in Gly

  // Dynamic Scale Factor Expansion Curve Points
  const expansionCurvePoints = useMemo(() => {
    const points: { t: number; a: number }[] = [];
    const age = parseFloat(calculatedAgeGyr) || 13.8;
    // Sample from t = -age (Big Bang) to t = +15 Gyr (Future)
    for (let tRel = -age; tRel <= 15; tRel += 1) {
      let aVal = 0;
      if (tRel < 0) {
        // In the past: a(t) approx ( (tRel + age) / age )^(2/3)
        const frac = Math.max((tRel + age) / age, 0);
        // ΛCDM scale factor: a(t) = (Ωm/ΩΛ)^(1/3) * sinh^(2/3)(3/2 * sqrt(ΩΛ) * H0 * t)
        const omRatio = safeOmegaM / safeOmegaL;
        const factor = 1.5 * Math.sqrt(safeOmegaL) * (safeHubbleH0 / 977.8); // H0 in Gyr^-1
        const t0 = (2 / (3 * Math.sqrt(safeOmegaL) * (safeHubbleH0 / 977.8))) * Math.asinh(Math.sqrt(safeOmegaL / safeOmegaM));
        const aNorm = Math.pow(omRatio, 1/3) * Math.pow(Math.sinh(factor * t0), 2/3); // a(t0) for normalization
        const tActual = frac * t0; // fraction of cosmic time
        aVal = Math.pow(omRatio, 1/3) * Math.pow(Math.sinh(factor * tActual), 2/3) / aNorm;
      } else {
        // In the future: accelerated if omegaL > omegaM
        const futureFactor = omegaL > omegaM ? 1.0 + (tRel / 10) * 1.3 : 1.0 + (tRel / 10) * 0.6;
        aVal = futureFactor;
      }
      points.push({ t: tRel, a: Math.min(aVal, 3.2) });
    }
    return points;
  }, [calculatedAgeGyr, omegaL, omegaM, safeOmegaM, safeOmegaL, safeHubbleH0]);

  // Redshift & Lookback Time Calculations
  const redshiftData = useMemo(() => {
    const z = Math.max(inputZ, 0.0001);
    const c = 299792.458;
    const vRel = c * (((1 + z) ** 2 - 1) / ((1 + z) ** 2 + 1));
    const scaleA = (1 / (1 + z)).toFixed(4);
    const lcdm = computeLambdaCdmDistance(z, safeHubbleH0, safeOmegaM, safeOmegaL);
    const lookbackGyr = lcdm.lookbackGyr.toFixed(2);
    const comovingMpc = Math.round(lcdm.comovingMpc).toString();
    const comovingMly = Math.round(lcdm.comovingMly).toString();
    const tempK = (2.7255 * (1 + z)).toFixed(1);

    // Observed wavelength: lambda_obs = lambda_rest * (1 + z)
    const obsWavelengthNm = (restWavelengthNm * (1 + z)).toFixed(1);
    let bandName = 'UV';
    let bandColor = '#a855f7';
    const wl = Number(obsWavelengthNm);
    if (wl < 380) { bandName = 'Ultraviolet (UV)'; bandColor = '#c084fc'; }
    else if (wl < 450) { bandName = 'Visible Violet'; bandColor = '#818cf8'; }
    else if (wl < 495) { bandName = 'Visible Blue'; bandColor = '#38bdf8'; }
    else if (wl < 570) { bandName = 'Visible Green'; bandColor = '#4ade80'; }
    else if (wl < 590) { bandName = 'Visible Yellow'; bandColor = '#facc15'; }
    else if (wl < 620) { bandName = 'Visible Orange'; bandColor = '#fb923c'; }
    else if (wl < 750) { bandName = 'Visible Red'; bandColor = '#f87171'; }
    else if (wl < 2500) { bandName = 'Near-Infrared (JWST NIRCam)'; bandColor = '#fb7185'; }
    else if (wl < 25000) { bandName = 'Mid-Infrared (JWST MIRI)'; bandColor = '#e11d48'; }
    else { bandName = 'Microwave / Radio'; bandColor = '#ea580c'; }

    return {
      vRel: vRel.toFixed(1),
      scaleA,
      lookbackGyr,
      comovingMpc,
      comovingMly,
      tempK,
      obsWavelengthNm,
      bandName,
      bandColor
    };
  }, [inputZ, restWavelengthNm, safeOmegaM, safeOmegaL, safeHubbleH0]);

  // BBN Elemental Abundances Calculation
  const bbnData = useMemo(() => {
    const eta = Math.max(baryonPhotonEta, 1.0);
    const he4Val = 24.6 + 0.9 * Math.log10(eta / 6.0);
    const safeHe4 = Math.min(27, Math.max(22, Number(he4Val.toFixed(1))));
    const safeH1 = Number((100 - safeHe4).toFixed(1));
    const deuterium = (2.55 * (6.0 / eta) ** 1.6).toFixed(2);
    const lithium = (4.7 * (eta / 6.0) ** 2).toFixed(1);

    return {
      he4: safeHe4,
      h1: safeH1,
      deuterium,
      lithium
    };
  }, [baryonPhotonEta]);

  const hubbleVelocityKmS = (67.4 * customDistanceMpc).toFixed(1);
  const redshiftFromDist = (Number(hubbleVelocityKmS) / 299792.458).toFixed(4);

  // Filtered textbook chapters
  const filteredChapters = useMemo(() => {
    if (!textbookSearch.trim()) return COSMOLOGY_TEXTBOOK;
    const q = textbookSearch.toLowerCase();
    return COSMOLOGY_TEXTBOOK.filter(
      (ch) =>
        ch.titleEn.toLowerCase().includes(q) ||
        ch.titleOr.toLowerCase().includes(q) ||
        ch.summaryEn.toLowerCase().includes(q) ||
        ch.summaryOr.toLowerCase().includes(q)
    );
  }, [textbookSearch]);

  const activeChapterIndex = COSMOLOGY_TEXTBOOK.findIndex((c) => c.id === activeChapterId);
  const activeChapter = COSMOLOGY_TEXTBOOK[activeChapterIndex >= 0 ? activeChapterIndex : 0];

  // Smooth Scroll Helper
  const scrollToReaderSection = (elementId: string) => {
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToReaderTop = () => {
    if (readerScrollRef.current) {
      readerScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="relative w-full rounded-3xl bg-gradient-to-b from-[#010409] via-[#050b18] to-[#02040a] border-2 border-cosmic-gold/50 shadow-2xl p-4 sm:p-6 space-y-6 animate-in fade-in duration-300">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500/30 via-rose-500/20 to-cyan-500/20 text-amber-400 flex items-center justify-center font-bold text-2xl animate-pulse border border-amber-500/40 shadow-lg shadow-amber-500/20">
            💥
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg sm:text-2xl font-black bg-gradient-to-r from-amber-300 via-cosmic-gold to-yellow-100 bg-clip-text text-transparent font-serif">
                {tr(
                  'ଲାଇଭ୍ ବିଗ୍ ବ୍ୟାଙ୍ଗ୍ ଓ ମହାଜାଗତିକ ବିକାଶ ଗବେଷଣାଗାର',
                  'लाइव बिग बैंग एवं ब्रह्मांड विकास प्रयोगशाला',
                  'Live Big Bang & Cosmic Evolution Master Laboratory'
                )}
              </h3>
              <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {tr('୧୦୦% ପ୍ରମାଣିତ ବାସ୍ତବ ତଥ୍ୟ', '100% सत्यापित वास्तविक डेटा', '100% Verified Real Data')}
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-400 block pt-0.5">
              t₀: {formatNumber('13.787 ± 0.020')} Gyr • H₀: {formatNumber('67.4')} km/s/Mpc • Ω_m: {formatNumber('0.315')} • Ω_Λ: {formatNumber('0.685')} • T_CMB: {formatNumber('2.7255')} K
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Feature Mode Switcher Tabs */}
          <div className="flex flex-wrap items-center bg-cosmic-950/90 border border-slate-800 p-1 rounded-2xl shadow-inner">
            <button
              type="button"
              onClick={() => setActiveTab('3d_lab')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === '3d_lab'
                  ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Atom className="w-3.5 h-3.5" />
              <span>{tr('🔬 ୩D କଣିକା ଲାବ୍', '🔬 3D कण प्रयोगशाला', '🔬 3D Particle Lab')}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('textbook')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'textbook'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{tr('📖 ବିଜ୍ଞାନ ପୁସ୍ତକ (୯ ଅଧ୍ୟାୟ)', '📖 पाठ्यपुस्तक (9 अध्याय)', '📖 Textbook (9 Ch)')}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('calculators')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'calculators'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>{tr('🧮 ଗଣକ ଓ ଲାବ୍', '🧮 कैलकुलेटर लैब', '🧮 Calculators')}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('vedic')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'vedic'
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-cosmic-950 font-black shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Scroll className="w-3.5 h-3.5" />
              <span>{tr('📜 ବୈଦିକ କାଳଚକ୍ର', '📜 वैदिक कालचक्र', '📜 Vedic Cycles')}</span>
            </button>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-2xl bg-cosmic-950 border border-slate-800 text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODE 1: 3D LIVE PARTICLE & SPACETIME EXPANSION LAB (Three.js WebGL Engine) */}
      {/* ========================================================================= */}
      {activeTab === '3d_lab' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-cosmic-950/80 border border-slate-800 p-2.5 rounded-2xl">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-cyan-300 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                <span>{tr('୧୨,୦୦୦+ WebGL ଆପେକ୍ଷିକ କଣିକା ଓ ବ୍ରହ୍ମାଣ୍ଡ ଜାଲ', '12,000+ WebGL सापेक्षिक कण एवं ब्रह्मांडीय जाल', '12,000+ WebGL Relativistic Particles & Cosmic Web')}</span>
              </span>
              <span className="text-slate-600 hidden sm:inline">•</span>
              <span className="text-xs font-mono text-slate-400 hidden sm:inline">
                {tr('3D ଘୂରାଇବା ପାଇଁ ଡ୍ରାଗ୍ • ଜୁମ୍ ପାଇଁ ସ୍କ୍ରୋଲ୍', '3D घुमाने के लिए ड्रैग करें • ज़ूम के लिए स्क्रॉल करें', 'Drag mouse to Orbit 3D • Scroll to Zoom')}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying(!isPlaying)}
                className={`px-3 py-1.5 rounded-xl cursor-pointer text-xs font-bold transition-all flex items-center gap-1.5 border ${
                  isPlaying
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 shadow-sm'
                    : 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                }`}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? tr('ବିରତି', 'रोकें', 'Pause') : tr('ଚାଲୁ', 'चलाएँ', 'Play')}</span>
              </button>

              <button
                type="button"
                onClick={() => setSpeed(speed === 1 ? 2 : speed === 2 ? 4 : speed === 4 ? 8 : 1)}
                className="px-2.5 py-1.5 text-xs font-bold text-cosmic-gold hover:text-white bg-cosmic-900 border border-slate-800 rounded-xl cursor-pointer"
              >
                {formatNumber(speed)}x {tr('ବେଗ', 'गति', 'Speed')}
              </button>

              <button
                type="button"
                onClick={() => setCurrentIdx(0)}
                className="p-1.5 rounded-xl bg-cosmic-900 border border-slate-800 text-slate-400 hover:text-cosmic-gold cursor-pointer"
                title={tr('ଆଦି ବିନ୍ଦୁକୁ ଫେରନ୍ତୁ', 'आदि बिंदु पर लौटें', 'Rewind to Singularity')}
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Advanced 3D Cosmic Evolution WebGL Engine (Volumetric Explosion, NASA Spacetime Funnel, Cosmic Web) */}
          <SafeErrorBoundary
            fallbackTitle={tr(
              '3D ବ୍ରହ୍ମାଣ୍ଡ ବିକାଶ ଦର୍ଶକ',
              '3D ब्रह्मांड विकास दर्शक',
              '3D Cosmic Evolution Viewer'
            )}
          >
            <CosmicEvolution3DViewer
              epochIndex={safeIdx}
              timeLabel={formatNumber(activeEpoch?.timeSeconds || '0 s')}
              tempKelvin={formatNumber(activeEpoch?.tempKelvin || '0 K')}
              scaleFactor={activeEpoch?.scaleFactor ?? 0.5}
              redshiftZ={activeEpoch?.redshiftZ || 'z=0'}
              onSelectEpoch={(idx) => {
                const clamped = Math.max(0, Math.min(COSMIC_EPOCHS.length - 1, idx));
                setCurrentIdx(clamped);
                setIsPlaying(false);
              }}
            />
          </SafeErrorBoundary>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400">
              <span className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-cosmic-gold" />
                <span>{tr('ସମୟ ପରିକ୍ରମା (ମହାଜାଗତିକ ଯୁଗ ଚୟନ କରନ୍ତୁ):', 'समय चक्र (ब्रह्मांडीय युग चुनें):', 'Cosmic Epoch Scrubber (Select Era):')}</span>
              </span>
              <span className="text-cosmic-gold font-mono">
                {tr(
                  `ଯୁଗ ${formatNumber(currentIdx + 1)} / ${formatNumber(COSMIC_EPOCHS.length)}`,
                  `युग ${formatNumber(currentIdx + 1)} / ${formatNumber(COSMIC_EPOCHS.length)}`,
                  `Epoch ${currentIdx + 1} of ${COSMIC_EPOCHS.length}`
                )}
              </span>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {COSMIC_EPOCHS.map((epoch, idx) => (
                <button
                  key={epoch.id}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(idx);
                    setIsPlaying(false);
                  }}
                  className={`p-2.5 rounded-2xl text-center transition-all cursor-pointer border text-[11px] font-mono ${
                    currentIdx === idx
                      ? 'bg-gradient-to-b from-cosmic-gold to-amber-500 text-cosmic-950 font-bold border-white shadow-lg scale-105'
                      : 'bg-cosmic-950/80 text-slate-400 border-slate-800 hover:border-slate-600 hover:text-slate-200'
                  }`}
                >
                  <div className="truncate font-bold text-xs">{formatNumber(epoch.timeSeconds)}</div>
                  <div className="text-[9px] opacity-80 truncate">{epoch.id}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-cosmic-950/90 border border-cosmic-gold/40 p-5 rounded-3xl space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <h4 className="text-lg sm:text-xl font-bold text-white font-serif flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full shadow-lg" style={{ backgroundColor: activeEpoch?.tempColor || '#ffffff' }} />
                <span>
                  {language === 'or'
                    ? activeEpoch?.titleOr || ''
                    : language === 'hi'
                    ? activeEpoch?.titleHi || activeEpoch?.titleEn || ''
                    : activeEpoch?.titleEn || ''}
                </span>
              </h4>
              <span className="text-xs font-mono text-cosmic-gold bg-cosmic-900 px-3.5 py-1.5 rounded-xl border border-slate-800">
                {language === 'or'
                  ? activeEpoch?.timeLabel || ''
                  : language === 'hi'
                  ? activeEpoch?.timeLabelHi || activeEpoch?.timeSeconds || ''
                  : activeEpoch?.timeLabelEn || activeEpoch?.timeSeconds || ''}
              </span>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">
              {language === 'or'
                ? activeEpoch?.descOr || ''
                : language === 'hi'
                ? activeEpoch?.descHi || activeEpoch?.descEn || ''
                : activeEpoch?.descEn || ''}
            </p>

            <div className="bg-gradient-to-r from-amber-950/30 via-cosmic-950 to-amber-950/20 border border-amber-500/30 p-4 rounded-2xl space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Scroll className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {tr('ବୈଦିକ ସୃଷ୍ଟି ବିଜ୍ଞାନ ସମନ୍ୱୟ', 'वैदिक सृष्टि विज्ञान समन्वय', 'Vedic Genesis Synthesis')} (
                    {language === 'or'
                      ? activeEpoch?.vedicSource || ''
                      : language === 'hi'
                      ? activeEpoch?.vedicSourceHi || ''
                      : activeEpoch?.vedicSourceEn || ''}
                    ):
                  </span>
                </span>
                <span className="text-[10px] font-mono text-amber-500/80">
                  {tr('ସୂର୍ଯ୍ୟ ସିଦ୍ଧାନ୍ତ ଓ ଋଗ୍‌ବେଦ', 'सूर्य सिद्धांत एवं ऋग्वेद', 'Surya Siddhanta & Rigveda')}
                </span>
              </div>
              <p className="text-xs text-amber-200 font-serif italic">
                "{language === 'or'
                  ? activeEpoch?.vedicVerse || ''
                  : language === 'hi'
                  ? activeEpoch?.vedicVerseHi || ''
                  : activeEpoch?.vedicVerseEn || ''}"
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: COMPLETE PROFESSIONAL COLORFUL COSMOLOGY TEXTBOOK WITH SCROLLBAR */}
      {/* ========================================================================= */}
      {activeTab === 'textbook' && (
        <div className="space-y-4 animate-in fade-in duration-300">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 bg-cosmic-950/90 border border-slate-800 p-4 rounded-3xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 flex items-center justify-center font-bold text-xl">
                📖
              </div>
              <div>
                <h4 className="text-base sm:text-lg font-bold text-white font-serif flex items-center gap-2">
                  <span>
                    {tr(
                      'ପୂର୍ଣ୍ଣ ବ୍ରହ୍ମାଣ୍ଡ ବିଜ୍ଞାନ ପାଠ୍ୟପୁସ୍ତକ (୯ଟି ବିଶ୍ୱବିଦ୍ୟାଳୟ ସ୍ତରୀୟ ଅଧ୍ୟାୟ)',
                      'पूर्ण ब्रह्मांड विज्ञान एवं खगोलभौतिकी पाठ्यपुस्तक (9 अध्याय)',
                      'Complete Cosmology & Astrophysics Textbook'
                    )}
                  </span>
                  <span className="text-[10px] font-mono bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded-full border border-cyan-500/30">
                    {tr('୯ଟି ମୂଳ ଅଧ୍ୟାୟ', '9 प्रमुख अध्याय', '9 Master Chapters')}
                  </span>
                </h4>
                <p className="text-xs text-slate-400">
                  {tr(
                    'ସିଙ୍ଗୁଲାରିଟି, ଇନ୍‌ଫ୍ଲେସନ୍, CMBR, ଫ୍ରିଡ୍‌ମ୍ୟାନ୍ ସମୀକରଣ ଓ ବୈଦିକ କାଳଚକ୍ରର ୧୦୦% ପ୍ରାମାଣିକ ବିଜ୍ଞାନ।',
                    'क्वांटम गुरुत्व, BBN, CMBR, फ्रीडमैन मीट्रिक, डार्क एनर्जी और वैदिक कालचक्र का प्रामाणिक विज्ञान।',
                    'Quantum Gravity, BBN, CMBR, Friedmann FLRW Metric, Dark Energy & Vedic Time Scale.'
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={textbookSearch}
                  onChange={(e) => setTextbookSearch(e.target.value.slice(0, 100))}
                  placeholder={tr('ଅଧ୍ୟାୟ ବା ତତ୍ତ୍ୱ ଖୋଜନ୍ତୁ...', 'अध्याय या सूत्र खोजें...', 'Search chapters, formulas...')}
                  className="w-full bg-cosmic-900 border border-slate-800 pl-10 pr-3 py-1.5 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="flex items-center bg-cosmic-900 border border-slate-800 p-1 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => setFontSizeLevel('sm')}
                  className={`px-2 py-1 text-[10px] font-bold rounded-lg cursor-pointer ${
                    fontSizeLevel === 'sm' ? 'bg-cyan-500 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                  title={tr('ଛୋଟ ଅକ୍ଷର', 'छोटा फ़ॉन्ट', 'Small Text')}
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() => setFontSizeLevel('base')}
                  className={`px-2 py-1 text-xs font-bold rounded-lg cursor-pointer ${
                    fontSizeLevel === 'base' ? 'bg-cyan-500 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                  title={tr('ସାଧାରଣ ଅକ୍ଷର', 'सामान्य फ़ॉन्ट', 'Normal Text')}
                >
                  A
                </button>
                <button
                  type="button"
                  onClick={() => setFontSizeLevel('lg')}
                  className={`px-2 py-1 text-sm font-bold rounded-lg cursor-pointer ${
                    fontSizeLevel === 'lg' ? 'bg-cyan-500 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                  title={tr('ବଡ଼ ଅକ୍ଷର', 'बड़ा फ़ॉन्ट', 'Large Text')}
                >
                  A+
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-4 bg-cosmic-950/90 border border-slate-800 rounded-3xl p-3.5 space-y-3 lg:sticky lg:top-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 px-1">
                <span className="text-xs font-bold text-cosmic-gold flex items-center gap-1.5 uppercase tracking-wider">
                  <Layers className="w-3.5 h-3.5 text-cosmic-gold" />
                  <span>{tr('ସୂଚୀପତ୍ର (Table of Contents)', 'विषय-सूची (Table of Contents)', 'Table of Contents')}</span>
                </span>
                <span className="text-[10px] font-mono text-cyan-400">
                  {formatNumber(activeChapterIndex + 1)} / {formatNumber(COSMOLOGY_TEXTBOOK.length)} {tr('ଅଧ୍ୟାୟ', 'अध्याय', 'Chapters')}
                </span>
              </div>

              <div className="space-y-1.5 max-h-[300px] lg:max-h-[620px] overflow-y-auto custom-book-scrollbar pr-1.5">
                {filteredChapters.map((ch) => {
                  const isActive = activeChapter.id === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setActiveChapterId(ch.id);
                        scrollToReaderTop();
                      }}
                      className={`w-full text-left p-2.5 rounded-2xl transition-all cursor-pointer border flex items-center gap-2.5 ${
                        isActive
                          ? `bg-gradient-to-r ${ch.theme.gradient} text-white shadow-lg ${ch.theme.borderColor} scale-[1.02]`
                          : 'bg-cosmic-900/60 text-slate-400 border-slate-800/80 hover:border-slate-700 hover:text-slate-200'
                      }`}
                      style={{
                        boxShadow: isActive ? `0 0 20px ${ch.theme.glowColor}` : 'none'
                      }}
                    >
                      <div
                        className="w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 border"
                        style={{
                          backgroundColor: isActive ? 'rgba(0,0,0,0.5)' : '#0f172a',
                          borderColor: isActive ? ch.theme.accentColor : '#334155',
                          color: ch.theme.accentColor
                        }}
                      >
                        {formatNumber(ch.chapterNumber)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold truncate">
                            {language === 'or' ? ch.titleOr.split('(')[0] : ch.titleEn.split('&')[0]}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 block truncate font-mono">
                          {ch.timeRange}
                        </span>
                      </div>

                      {isActive && (
                        <div className="w-2 h-2 rounded-full animate-ping shrink-0" style={{ backgroundColor: ch.theme.accentColor }} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-4">
              <div className="bg-cosmic-950/90 border border-slate-800 p-2.5 rounded-2xl flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <span className="text-slate-500 text-[10px] hidden sm:inline">{tr('ସିଧା ଯାଆନ୍ତୁ:', 'सीधे जाएँ:', 'Jump:')}</span>
                  <button
                    type="button"
                    onClick={() => scrollToReaderSection('formulas-section')}
                    className="px-2 py-1 rounded-lg bg-cosmic-900 border border-slate-800 text-slate-300 hover:border-cosmic-gold hover:text-cosmic-gold cursor-pointer text-[10px] whitespace-nowrap"
                  >
                    📐 {tr('ସମୀକରଣ', 'समीकरण', 'Formulas')}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToReaderSection('constants-section')}
                    className="px-2 py-1 rounded-lg bg-cosmic-900 border border-slate-800 text-slate-300 hover:border-cyan-400 hover:text-cyan-300 cursor-pointer text-[10px] whitespace-nowrap"
                  >
                    ⚡ {tr('ଧ୍ରୁବକ', 'नियतांक', 'Constants')}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToReaderSection('narrative-section')}
                    className="px-2 py-1 rounded-lg bg-cosmic-900 border border-slate-800 text-slate-300 hover:border-emerald-400 hover:text-emerald-300 cursor-pointer text-[10px] whitespace-nowrap"
                  >
                    🔬 {tr('ତଥ୍ୟ', 'भौतिकी', 'Physics')}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToReaderSection('evidence-section')}
                    className="px-2 py-1 rounded-lg bg-cosmic-900 border border-slate-800 text-slate-300 hover:border-amber-400 hover:text-amber-300 cursor-pointer text-[10px] whitespace-nowrap"
                  >
                    🔭 {tr('ପ୍ରମାଣ', 'साक्ष्य', 'Proof')}
                  </button>
                </div>

                <div className="flex items-center gap-1.5 ml-auto">
                  <button
                    type="button"
                    disabled={activeChapterIndex === 0}
                    onClick={() => {
                      if (activeChapterIndex > 0) {
                        setActiveChapterId(COSMOLOGY_TEXTBOOK[activeChapterIndex - 1].id);
                        scrollToReaderTop();
                      }
                    }}
                    className={`p-1.5 rounded-xl border flex items-center gap-1 cursor-pointer text-[10px] font-bold ${
                      activeChapterIndex > 0
                        ? 'bg-cosmic-900 border-slate-800 text-slate-300 hover:text-white'
                        : 'bg-cosmic-950 border-slate-900 text-slate-700 cursor-not-allowed'
                    }`}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>{tr('ପୂର୍ବ', 'पिछला', 'Prev')}</span>
                  </button>

                  <span className="text-slate-500 font-mono text-[10px]">
                    {formatNumber(activeChapterIndex + 1)}/{formatNumber(COSMOLOGY_TEXTBOOK.length)}
                  </span>

                  <button
                    type="button"
                    disabled={activeChapterIndex === COSMOLOGY_TEXTBOOK.length - 1}
                    onClick={() => {
                      if (activeChapterIndex < COSMOLOGY_TEXTBOOK.length - 1) {
                        setActiveChapterId(COSMOLOGY_TEXTBOOK[activeChapterIndex + 1].id);
                        scrollToReaderTop();
                      }
                    }}
                    className={`p-1.5 rounded-xl border flex items-center gap-1 cursor-pointer text-[10px] font-bold ${
                      activeChapterIndex < COSMOLOGY_TEXTBOOK.length - 1
                        ? 'bg-cosmic-900 border-slate-800 text-slate-300 hover:text-white'
                        : 'bg-cosmic-950 border-slate-900 text-slate-700 cursor-not-allowed'
                    }`}
                  >
                    <span>{tr('ପରବର୍ତ୍ତୀ', 'अगला', 'Next')}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div
                ref={readerScrollRef}
                className="max-h-[680px] sm:max-h-[740px] overflow-y-auto custom-book-scrollbar pr-2 sm:pr-4 space-y-6 scroll-smooth"
              >
                <div
                  className={`bg-gradient-to-b ${activeChapter.theme.gradient} border ${activeChapter.theme.borderColor} rounded-3xl p-6 sm:p-8 space-y-4 shadow-2xl relative overflow-hidden`}
                  style={{
                    boxShadow: `0 0 35px ${activeChapter.theme.glowColor}`
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${activeChapter.theme.badgeBg}`}>
                      {activeChapter.theme.icon} {tr(`ଅଧ୍ୟାୟ ${formatNumber(activeChapter.chapterNumber)} / ୯`, `अध्याय ${formatNumber(activeChapter.chapterNumber)} / 9`, `Chapter ${activeChapter.chapterNumber} of 9`)}
                    </span>
                    <span className="text-xs font-mono text-cosmic-gold bg-black/60 px-3 py-1 rounded-xl border border-white/10 backdrop-blur-md">
                      ⏳ {activeChapter.timeRange}
                    </span>
                  </div>

                  <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-white font-serif tracking-tight">
                    {language === 'or' ? activeChapter.titleOr : activeChapter.titleEn}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 font-medium">
                    {language === 'or' ? activeChapter.subtitleOr : activeChapter.subtitleEn}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-2 font-mono text-[11px]">
                    <span className="px-3 py-1.5 rounded-xl bg-black/50 text-slate-200 border border-white/10">
                      🌡️ {tr('ତାପମାତ୍ରା:', 'तापमान:', 'Temp:')} <span className="font-bold text-amber-300">{activeChapter.temperature}</span>
                    </span>
                    <span className="px-3 py-1.5 rounded-xl bg-black/50 text-slate-200 border border-white/10">
                      ⚡ {tr('ଶକ୍ତି:', 'ऊर्जा:', 'Energy:')} <span className="font-bold text-cyan-300">{activeChapter.energyScale}</span>
                    </span>
                    <span className="px-3 py-1.5 rounded-xl bg-black/50 text-slate-200 border border-white/10">
                      🔬 {tr('ନିୟମ:', 'नियम:', 'Law:')} <span className="font-bold text-emerald-300">{activeChapter.dominantPhysics}</span>
                    </span>
                  </div>
                </div>

                <div className="bg-cosmic-950/90 border border-slate-800 p-5 rounded-3xl space-y-2 shadow-lg">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 block flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-cyan-400" />
                    <span>{tr('ଅଧ୍ୟାୟ ସାରାଂଶ (Executive Abstract):', 'अध्याय सारांश (Executive Abstract):', 'Executive Abstract:')}</span>
                  </span>
                  <p className={`text-slate-200 leading-relaxed ${
                    fontSizeLevel === 'sm' ? 'text-xs' : fontSizeLevel === 'lg' ? 'text-base' : 'text-sm'
                  }`}>
                    {language === 'or' ? activeChapter.summaryOr : activeChapter.summaryEn}
                  </p>
                </div>

                {activeChapter.physicalConstants && activeChapter.physicalConstants.length > 0 && (
                  <div id="constants-section" className="bg-cosmic-950/90 border border-slate-800 p-5 rounded-3xl space-y-3 shadow-lg">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>{tr('ପ୍ରାମାଣିକ ଭୌତିକ ଧ୍ରୁବକ (Verified Constants):', 'सत्यापित वास्तविक भौतिक नियतांक:', 'Verified Real Scientific Constants:')}</span>
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-xs">
                      {activeChapter.physicalConstants.map((c, i) => (
                        <div key={i} className="bg-cosmic-900/80 p-3 rounded-2xl border border-slate-800/80 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[10px] text-slate-400 block">
                              {language === 'or' ? c.nameOr : c.nameEn}
                            </span>
                            <span className="font-bold text-slate-200 text-xs">
                              {c.symbol}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-cosmic-gold font-bold text-xs block">{c.value}</span>
                            <span className="text-[10px] text-cyan-400">{c.unit}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeChapter.keyEquations.length > 0 && (
                  <div id="formulas-section" className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-cosmic-gold flex items-center gap-2 font-serif">
                        <Calculator className="w-4 h-4 text-cosmic-gold" />
                        <span>{tr('ମୁଖ୍ୟ ଗାଣିତିକ ସମୀକରଣ (Key Mathematical Formulations):', 'प्रमुख गणितीय समीकरण (Key Formulations):', 'Key Mathematical Formulations:')}</span>
                      </h4>
                      <span className="text-[10px] font-mono text-slate-500">{tr('ସୂତ୍ର ପ୍ରଦର୍ଶନ', 'समीकरण प्रदर्शन', 'Equation Display')}</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {activeChapter.keyEquations.map((eq, i) => (
                        <div
                          key={i}
                          className="bg-cosmic-950/90 border border-slate-800 p-4 rounded-3xl space-y-2 shadow-lg"
                        >
                          <span className="text-xs font-bold text-white block">
                            {language === 'or' ? eq.name : eq.name.replace(/\s*\([^()]*[\u0B00-\u0B7F][^()]*\)/g, '').trim()}
                          </span>
                          <div className="bg-black/90 p-3.5 rounded-2xl font-mono text-xs sm:text-sm text-emerald-400 overflow-x-auto text-center border border-slate-800/80 shadow-inner">
                            {language === 'or' ? eq.latex : eq.latex.replace(/\s*\([^()]*[\u0B00-\u0B7F][^()]*\)/g, '')}
                          </div>
                          <p className="text-[11px] text-slate-400 leading-normal">
                            {language === 'or' ? eq.descriptionOr : eq.descriptionEn}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div id="narrative-section" className="space-y-4">
                  {activeChapter.sections.map((sec, idx) => (
                    <div
                      key={idx}
                      className="bg-cosmic-950/90 border border-slate-800 p-5 sm:p-6 rounded-3xl space-y-3 shadow-lg"
                      style={{
                        borderLeftWidth: '4px',
                        borderLeftColor: activeChapter.theme.accentColor
                      }}
                    >
                      <h5 className="text-base font-bold text-white font-serif flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: activeChapter.theme.accentColor }} />
                        <span>{language === 'or' ? sec.headingOr : sec.headingEn}</span>
                      </h5>
                      <p className={`text-slate-300 leading-relaxed whitespace-pre-line ${
                        fontSizeLevel === 'sm' ? 'text-xs' : fontSizeLevel === 'lg' ? 'text-base' : 'text-sm'
                      }`}>
                        {language === 'or' ? sec.contentOr : sec.contentEn}
                      </p>
                    </div>
                  ))}
                </div>

                {activeChapter.observationalEvidence.length > 0 && (
                  <div id="evidence-section" className="bg-emerald-950/20 border border-emerald-500/30 p-5 rounded-3xl space-y-3 shadow-lg">
                    <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wider">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>{tr('ପରୀକ୍ଷଣାଗାର ଓ ମହାକାଶଯାନ ପ୍ରମାଣ (Observational Evidence & Missions):', 'वेधशाला एवं अंतरिक्ष यान साक्ष्य:', 'Observational Evidence & Missions:')}</span>
                    </span>
                    {activeChapter.observationalEvidence.map((ev, i) => (
                      <div key={i} className="text-xs text-slate-200 bg-cosmic-900/60 p-3 rounded-2xl border border-emerald-500/20">
                        <span className="font-bold text-emerald-300 font-mono">
                          [{ev.instrumentOrMission}, {ev.discoveryYear}]:
                        </span>{' '}
                        <span>{language === 'or' ? ev.findingOr : ev.findingEn}</span>
                      </div>
                    ))}
                  </div>
                )}

                {activeChapter.vedicParallel && (
                  <div id="vedic-section" className="bg-amber-950/20 border border-amber-500/30 p-5 rounded-3xl space-y-3 shadow-lg">
                    <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                      <Scroll className="w-4 h-4 text-amber-400" />
                      <span>
                        {tr('ବୈଦିକ ସୃଷ୍ଟି ବିଜ୍ଞାନ ସମନ୍ୱୟ', 'वैदिक सृष्टि विज्ञान समन्वय', 'Vedic Genesis Synthesis')} (
                        {tr(
                          activeChapter.vedicParallel.source,
                          activeChapter.vedicParallel.sourceHi || activeChapter.vedicParallel.sourceEn || activeChapter.vedicParallel.source,
                          activeChapter.vedicParallel.sourceEn || activeChapter.vedicParallel.source
                        )}
                        ):
                      </span>
                    </span>
                    <p className="text-xs sm:text-sm text-amber-200 font-serif italic bg-cosmic-950/80 p-3.5 rounded-2xl border border-amber-500/20">
                      "{tr(
                        activeChapter.vedicParallel.verseText,
                        activeChapter.vedicParallel.verseTextHi || activeChapter.vedicParallel.verseTextEn || activeChapter.vedicParallel.verseText,
                        activeChapter.vedicParallel.verseTextEn || activeChapter.vedicParallel.verseText
                      )}"
                    </p>
                    <p className="text-xs text-slate-300">
                      <span className="font-bold text-amber-300">{tr('ଅର୍ଥ: ', 'अर्थ: ', 'Meaning: ')}</span>
                      {tr(
                        activeChapter.vedicParallel.meaningOr,
                        activeChapter.vedicParallel.meaningHi || activeChapter.vedicParallel.meaningEn,
                        activeChapter.vedicParallel.meaningEn
                      )}
                    </p>
                    <p className="text-[11px] text-amber-200/80 border-t border-amber-500/20 pt-2">
                      <span className="font-bold">{tr('ଦାର୍ଶନିକ ବିଶ୍ଳେଷଣ: ', 'दार्शनिक विश्लेषण: ', 'Philosophical Synthesis: ')}</span>
                      {tr(
                        activeChapter.vedicParallel.philosophicalSynthesis,
                        activeChapter.vedicParallel.philosophicalSynthesisHi || activeChapter.vedicParallel.philosophicalSynthesisEn || activeChapter.vedicParallel.philosophicalSynthesis,
                        activeChapter.vedicParallel.philosophicalSynthesisEn || activeChapter.vedicParallel.philosophicalSynthesis
                      )}
                    </p>
                  </div>
                )}

                <div className="bg-cosmic-950/90 border border-slate-800 p-4 rounded-3xl flex flex-wrap items-center justify-between gap-3 shadow-xl">
                  {activeChapterIndex > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveChapterId(COSMOLOGY_TEXTBOOK[activeChapterIndex - 1].id);
                        scrollToReaderTop();
                      }}
                      className="px-4 py-2 rounded-2xl bg-cosmic-900 border border-slate-800 text-slate-200 hover:text-white hover:border-slate-600 flex items-center gap-2 cursor-pointer text-xs font-bold"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>
                        {tr('ଅଧ୍ୟାୟ', 'अध्याय', 'Ch')} {formatNumber(activeChapterIndex)}: {language === 'or' ? COSMOLOGY_TEXTBOOK[activeChapterIndex - 1].titleOr.split('(')[0] : COSMOLOGY_TEXTBOOK[activeChapterIndex - 1].titleEn.split('&')[0]}
                      </span>
                    </button>
                  ) : (
                    <div />
                  )}

                  <button
                    type="button"
                    onClick={scrollToReaderTop}
                    className="p-2 rounded-2xl bg-cosmic-900 border border-slate-800 text-slate-400 hover:text-cosmic-gold cursor-pointer text-xs flex items-center gap-1 font-mono"
                    title={tr('ଶୀର୍ଷକୁ ଯାଆନ୍ତୁ', 'शीर्ष पर जाएँ', 'Scroll to Top')}
                  >
                    <ArrowUp className="w-4 h-4" />
                    <span>{tr('ଶୀର୍ଷ', 'शीर्ष', 'Top')}</span>
                  </button>

                  {activeChapterIndex < COSMOLOGY_TEXTBOOK.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveChapterId(COSMOLOGY_TEXTBOOK[activeChapterIndex + 1].id);
                        scrollToReaderTop();
                      }}
                      className="px-4 py-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white flex items-center gap-2 cursor-pointer text-xs font-bold shadow-md"
                    >
                      <span>
                        {tr('ଅଧ୍ୟାୟ', 'अध्याय', 'Ch')} {formatNumber(activeChapterIndex + 2)}: {language === 'or' ? COSMOLOGY_TEXTBOOK[activeChapterIndex + 1].titleOr.split('(')[0] : COSMOLOGY_TEXTBOOK[activeChapterIndex + 1].titleEn.split('&')[0]}
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <div />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 3: ASTROPHYSICS CALCULATORS & LABS (FRIEDMANN, REDSHIFT, BBN, HUBBLE) */}
      {/* ========================================================================= */}
      {activeTab === 'calculators' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-cosmic-950/80 border border-slate-800 p-4 rounded-3xl">
            <h4 className="text-lg font-bold text-white flex items-center gap-2 font-serif">
              <Calculator className="w-5 h-5 text-emerald-400" />
              <span>{tr('ଇଣ୍ଟରାକ୍ଟିଭ୍ ଆଷ୍ଟ୍ରୋଫିଜିକ୍ସ କାଲ୍‌କୁଲେଟର୍ସ', 'इंटरैक्टिव खगोलभौतिकी एवं ब्रह्मांड विज्ञान कैलकुलेटर', 'Interactive Astrophysics & Cosmology Calculators')}</span>
            </h4>
            <p className="text-xs text-slate-400 pt-0.5">
              {tr(
                'ଆଇନଷ୍ଟାଇନ୍‌ଙ୍କ ଫ୍ରିଡ୍‌ମ୍ୟାନ୍ ସମୀକରଣ, କସ୍ମୋଲୋଜିକାଲ୍ ରେଡ୍‌ସିଫ୍ଟ୍, ନ୍ୟୁକ୍ଲିଓସିନ୍ଥେସିସ୍ ଏବଂ ହବଲ୍ ନିୟମର ୧୦୦% ସଠିକ୍ ଗାଣିତିକ ସମାଧାନ।',
                'FLRW मीट्रिक ब्रह्मांडीय सॉल्वर, रेडशिफ्ट लुकबैक समय, BBN नाभिकीय संश्लेषण एवं हबल क्षितिज मापदंड।',
                'FLRW metric cosmological solver, redshift lookback time, BBN primordial light element nucleosynthesis, and Hubble horizon metrics.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* LAB 1: Friedmann Lambda-CDM Universe Simulator & Real-time Expansion Graph */}
            <div className="bg-cosmic-950/90 border border-emerald-500/30 p-5 rounded-3xl space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <h5 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-400" />
                  <span>
                    {tr(
                      '୧. ଫ୍ରିଡ୍‌ମ୍ୟାନ୍ ସମୀକରଣ ସିମୁଲେଟର୍ (ΛCDM)',
                      '1. फ्रीडमैन समीकरण सिम्युलेटर (ΛCDM)',
                      '1. Friedmann Equation Simulator (ΛCDM Engine)'
                    )}
                  </span>
                </h5>
                <span className="font-mono text-[10px] text-emerald-400">{tr('FLRW ମେଟ୍ରିକ୍', 'FLRW मीट्रिक', 'FLRW Metric')}</span>
              </div>

              {/* Dynamic Interactive SVG Expansion Curve */}
              <div className="bg-black/80 border border-slate-800/80 p-3 rounded-2xl space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-emerald-400" />
                    <span>{tr('ସ୍କେଲ୍ ଫ୍ୟାକ୍ଟର୍ a(t) ଓ ବ୍ରହ୍ମାଣ୍ଡ ସମୟ', 'स्केल फ़ैक्टर a(t) बनाम ब्रह्मांडीय समय', 'Scale Factor a(t) vs Cosmic Time')}</span>
                  </span>
                  <span>t₀ = {formatNumber(calculatedAgeGyr)} Gyr ({tr('ବର୍ତ୍ତମାନ', 'वर्तमान', 'Now')})</span>
                </div>

                <div className="relative w-full h-24 sm:h-28">
                  <svg className="w-full h-full overflow-visible" viewBox="0 0 300 90" preserveAspectRatio="none">
                    {/* Grid lines */}
                    <line x1="0" y1="45" x2="300" y2="45" stroke="#1e293b" strokeDasharray="3,3" />
                    <line x1="140" y1="0" x2="140" y2="90" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="2,2" />
                    
                    {/* Expansion Curve Path */}
                    {(() => {
                      const age = parseFloat(calculatedAgeGyr) || 13.8;
                      const pathD = expansionCurvePoints.map((pt, i) => {
                        // Map t from -age to +15 => x from 10 to 290
                        const x = 10 + ((pt.t + age) / (age + 15)) * 280;
                        // Map a from 0 to 3.0 => y from 80 down to 10
                        const y = 80 - (pt.a / 3.0) * 70;
                        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                      }).join(' ');

                      return (
                        <path
                          d={pathD}
                          fill="none"
                          stroke={Number(decelerationQ0) < 0 ? '#10b981' : '#f43f5e'}
                          strokeWidth="2.5"
                          className="transition-all duration-300"
                        />
                      );
                    })()}

                    {/* Today marker dot */}
                    <circle cx="140" cy="57" r="4" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
                  </svg>

                  <span className="absolute bottom-1 left-2 text-[9px] font-mono text-slate-500">
                    {tr('ବିଗ୍ ବ୍ୟାଙ୍ଗ୍ (a=୦)', 'बिग बैंग (a=0)', 'Big Bang (a=0)')}
                  </span>
                  <span className="absolute bottom-1 left-32 text-[9px] font-mono text-cosmic-gold font-bold">
                    {tr('ଆଜି (a=୧.୦)', 'आज (a=1.0)', 'Today (a=1.0)')}
                  </span>
                  <span className="absolute bottom-1 right-2 text-[9px] font-mono text-slate-500">
                    {tr('+୧୫ Gyr ଭବିଷ୍ୟତ', '+15 Gyr भविष्य', '+15 Gyr Future')}
                  </span>
                </div>
              </div>

              {/* Sliders */}
              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between font-mono pb-1">
                    <span className="text-slate-300">{tr('ପଦାର୍ଥ ଘନତ୍ୱ (Ω_m):', 'पदार्थ घनत्व (Ω_m):', 'Matter Density (Ω_m):')}</span>
                    <span className="text-emerald-400 font-bold">{formatNumber(omegaM.toFixed(3))}</span>
                  </div>
                  <input
                    type="range"
                    min="0.0"
                    max="1.5"
                    step="0.01"
                    value={omegaM}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (Number.isFinite(v)) setOmegaM(Math.max(0, Math.min(1.5, v)));
                    }}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between font-mono pb-1">
                    <span className="text-slate-300">{tr('ଡାର୍କ ଏନର୍ଜି (Ω_Λ):', 'डार्क एनर्जी (Ω_Λ):', 'Dark Energy (Ω_Λ):')}</span>
                    <span className="text-indigo-400 font-bold">{formatNumber(omegaL.toFixed(3))}</span>
                  </div>
                  <input
                    type="range"
                    min="0.0"
                    max="1.5"
                    step="0.01"
                    value={omegaL}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (Number.isFinite(v)) setOmegaL(Math.max(0, Math.min(1.5, v)));
                    }}
                    className="w-full accent-indigo-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between font-mono pb-1">
                    <span className="text-slate-300">{tr('ହବଲ୍ ଧ୍ରୁବକ (H₀):', 'हबल स्थिरांक (H₀):', 'Hubble Constant (H₀):')}</span>
                    <span className="text-cosmic-gold font-bold">{formatNumber(hubbleH0)} km/s/Mpc</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="90"
                    step="0.5"
                    value={hubbleH0}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (Number.isFinite(v)) setHubbleH0(Math.max(50, Math.min(90, v)));
                    }}
                    className="w-full accent-cosmic-gold cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 font-mono text-xs text-center">
                <div className="bg-cosmic-900 p-2.5 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">{tr('ମୋଟ ଘନତ୍ୱ (Ω_tot):', 'कुल घनत्व (Ω_tot):', 'Total Density (Ω_tot):')}</span>
                  <span className="text-sm font-bold text-white">{formatNumber(omegaTot)}</span>
                  <span className="text-[9px] text-cyan-300 block">
                    {Math.abs(Number(omegaK)) < 0.02
                      ? tr('ସମତଳ (k = ୦)', 'सपाट (k = 0)', 'Flat (k = 0)')
                      : Number(omegaK) < 0
                      ? tr('ବନ୍ଦ (k = +୧)', 'बंद (k = +1)', 'Closed (k = +1)')
                      : tr('ଖୋଲା (k = -୧)', 'खुला (k = -1)', 'Open (k = -1)')}
                  </span>
                </div>

                <div className="bg-cosmic-900 p-2.5 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">{tr('ଗଣିତ ବୟସ (t₀):', 'गणित आयु (t₀):', 'Calculated Age (t₀):')}</span>
                  <span className="text-sm font-bold text-cosmic-gold">
                    {formatNumber(calculatedAgeGyr)} {tr('ବିଲିୟନ ବର୍ଷ', 'अरब वर्ष', 'Billion Yrs')}
                  </span>
                  <span className="text-[9px] text-slate-400 block">{tr('ପ୍ଲାଙ୍କ ୨୦୧୮: ୧୩.୭୯ Gyr', 'प्लैंक 2018: 13.79 Gyr', 'Planck 2018: 13.79 Gyr')}</span>
                </div>

                <div className="bg-cosmic-900 p-2.5 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">{tr('ମନ୍ଥରତା (q₀):', 'मंदन (q₀):', 'Deceleration (q₀):')}</span>
                  <span className={`text-sm font-bold ${Number(decelerationQ0) < 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatNumber(decelerationQ0)}
                  </span>
                  <span className="text-[9px] text-slate-400 block">
                    {Number(decelerationQ0) < 0
                      ? tr('🚀 ତ୍ୱରିତ ପ୍ରସାରଣ', '🚀 त्वरित विस्तार', '🚀 Accelerating')
                      : tr('🛑 ମନ୍ଥର ପ୍ରସାରଣ', '🛑 मंदित विस्तार', '🛑 Decelerating')}
                  </span>
                </div>

                <div className="bg-cosmic-900 p-2.5 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">{tr('ବ୍ରହ୍ମାଣ୍ଡ ଭବିଷ୍ୟତ:', 'ब्रह्मांड भविष्य:', 'Cosmic Fate:')}</span>
                  <span className="text-xs font-bold text-amber-300 block pt-0.5">
                    {omegaL > omegaM
                      ? tr('ବିଗ୍ ଫ୍ରିଜ୍ (ଶୀତଳ ସମାପ୍ତି)', 'बिग फ़्रीज़ (ऊष्मा मृत्यु)', 'Big Freeze (Heat Death)')
                      : omegaM > 1
                      ? tr('ବିଗ୍ କ୍ରଞ୍ଚ୍ (ସଙ୍କୋଚନ)', 'बिग क्रंच (संकुचन)', 'Big Crunch')
                      : tr('ଅନନ୍ତ ପ୍ରସାରଣ', 'अनंत विस्तार', 'Eternal Expansion')}
                  </span>
                </div>
              </div>
            </div>

            {/* LAB 2: Cosmological Redshift & Electromagnetic Spectral Shift */}
            <div className="bg-cosmic-950/90 border border-cyan-500/30 p-5 rounded-3xl space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <h5 className="text-sm font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-cyan-400" />
                  <span>{tr('୨. ରେଡ୍‌ସିଫ୍ଟ୍ ଓ ଲୁକ୍‌ବ୍ୟାକ୍ ଟାଇମ୍ (Redshift & Distance Solver)', '२. रेडशिफ्ट और लुकबैक समय (Redshift & Distance)', '2. Cosmological Redshift & Lookback Time')}</span>
                </h5>
                <span className="font-mono text-[10px] text-cyan-400">z = Δλ / λ₀</span>
              </div>

              {/* Spectral Shift Visual Indicator */}
              <div className="bg-black/80 border border-slate-800 p-3 rounded-2xl space-y-1.5 font-mono text-xs">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-400">{tr('ସ୍ଥିର', 'स्थिर', 'Rest')}: {formatNumber(restWavelengthNm)} nm ({tr('ଲାଇମ୍ୟାନ୍-α', 'लाइमैन-α', 'Lyman-α')})</span>
                  <span className="font-bold" style={{ color: redshiftData.bandColor }}>
                    {tr('ପର୍ଯ୍ୟବେକ୍ଷିତ', 'प्रेक्षित', 'Observed')}: {formatNumber(redshiftData.obsWavelengthNm)} nm [{redshiftData.bandName}]
                  </span>
                </div>
                <div className="w-full h-3.5 rounded-full overflow-hidden flex shadow-inner border border-slate-700">
                  <div className="w-1/6 bg-purple-500" title={tr('ଅତିବାଇଗଣି (UV)', 'पराबैंगनी (UV)', 'UV')} />
                  <div className="w-1/6 bg-blue-500" title={tr('ନୀଳ', 'नीला', 'Blue')} />
                  <div className="w-1/6 bg-green-500" title={tr('ସବୁଜ', 'हरा', 'Green')} />
                  <div className="w-1/6 bg-yellow-500" title={tr('ହଳଦିଆ', 'पीला', 'Yellow')} />
                  <div className="w-1/6 bg-red-500" title={tr('ଲାଲ୍', 'लाल', 'Red')} />
                  <div className="w-1/6 bg-rose-700" title={tr('ଅବଲୋହିତ (Infrared)', 'अवरक्त (Infrared)', 'Infrared')} />
                </div>
                <span className="text-[9px] text-slate-500 block">
                  {tr('JWST NIRCam / MIRI ଫିଲ୍ଟର୍ ଏହି ରେଡ୍‌ସିଫ୍ଟ୍ ହୋଇଥିବା ଅବଲୋହିତ ଆଲୋକକୁ ଚିହ୍ନଟ କରେ!', 'JWST NIRCam / MIRI फ़िल्टर इस रेडशिफ्टेड अवरक्त प्रकाश का पता लगाते हैं!', 'JWST NIRCam / MIRI Filters detect this redshifted infrared light!')}
                </span>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] text-slate-400 block">{tr('କ୍ୱିକ୍ ପ୍ରିସେଟ୍ (ମହାକାଶୀୟ ଲକ୍ଷ୍ୟ):', 'क्विक प्रीसेट (खगोलीय लक्ष्य):', 'Quick Astronomical Targets:')}</span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: tr('ଆଣ୍ଡ୍ରୋମେଡା', 'एंड्रोमेडा', 'Andromeda'), z: 0.001 },
                    { label: tr('କ୍ୱାସାର୍ 3C 273', 'क्वासर 3C 273', 'Quasar 3C 273'), z: 0.158 },
                    { label: tr('ଗଭୀର ଗ୍ୟାଲେକ୍ସି', 'गहरी आकाशगंगा', 'Deep Galaxy'), z: 1.5 },
                    { label: 'JWST GN-z11', z: 10.6 },
                    { label: tr('CMBR କୁହୁଡ଼ି', 'CMBR कोहरा', 'CMBR Fog'), z: 1090 }
                  ].map((p) => (
                    <button
                      key={p.z}
                      type="button"
                      onClick={() => setInputZ(p.z)}
                      className="px-2 py-1 text-[10px] font-mono rounded-lg bg-cosmic-900 border border-slate-800 text-slate-300 hover:border-cyan-400 hover:text-white cursor-pointer"
                    >
                      {p.label} (z={formatNumber(p.z)})
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between font-mono text-xs">
                  <span className="text-slate-300">{tr('ମହାକାଶୀୟ ରେଡ୍‌ସିଫ୍ଟ୍ (z):', 'ब्रह्मांडीय रेडशिफ्ट (z):', 'Cosmological Redshift (z):')}</span>
                  <span className="text-cyan-300 font-bold text-sm">z = {formatNumber(inputZ)}</span>
                </div>
                <input
                  type="number"
                  min="0.001"
                  max="2000"
                  step="0.1"
                  value={inputZ}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (Number.isFinite(v)) setInputZ(Math.max(0.0001, Math.min(2000, v)));
                  }}
                  className="w-full bg-cosmic-900 border border-slate-800 px-3 py-1.5 rounded-xl font-mono text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 font-mono text-xs text-center">
                <div className="bg-cosmic-900 p-2.5 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">{tr('ଲୁକ୍‌ବ୍ୟାକ୍ ସମୟ:', 'लुकबैक समय:', 'Lookback Time:')}</span>
                  <span className="text-sm font-bold text-cyan-300">{formatNumber(redshiftData.lookbackGyr)} {tr('ବିଲିୟନ୍ ବର୍ଷ', 'अरब वर्ष', 'Billion Yrs')}</span>
                  <span className="text-[9px] text-slate-500 block">{tr('ଆଲୋକ ଯାତ୍ରା କରିଥିବା ସମୟ', 'प्रकाश द्वारा यात्रा किया गया समय', 'Time light travelled')}</span>
                </div>

                <div className="bg-cosmic-900 p-2.5 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">{tr('ସହ-ଗତିଶୀଳ ଦୂରତା:', 'सह-चल दूरी:', 'Comoving Distance:')}</span>
                  <span className="text-sm font-bold text-emerald-400">{formatNumber(redshiftData.comovingMly)} Mly</span>
                  <span className="text-[9px] text-slate-500 block">{formatNumber(redshiftData.comovingMpc)} Mpc</span>
                </div>

                <div className="bg-cosmic-900 p-2.5 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">{tr('ଆପେକ୍ଷିକ ବେଗ:', 'सापेक्षिक वेग:', 'Relativistic Velocity:')}</span>
                  <span className="text-xs font-bold text-amber-300">{formatNumber(redshiftData.vRel)} km/s</span>
                  <span className="text-[9px] text-slate-500 block">{formatNumber(((Number(redshiftData.vRel) / 299792) * 100).toFixed(1))}% {tr('ଆଲୋକର ବେଗ', 'प्रकाश की गति', 'Speed of Light')}</span>
                </div>

                <div className="bg-cosmic-900 p-2.5 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">{tr('ମହାକାଶୀୟ ସ୍କେଲ୍ ଫ୍ୟାକ୍ଟର a(t):', 'ब्रह्मांडीय स्केल कारक a(t):', 'Cosmic Scale Factor a(t):')}</span>
                  <span className="text-xs font-bold text-white">{formatNumber(redshiftData.scaleA)}</span>
                  <span className="text-[9px] text-slate-500 block">{tr('ତାପମାତ୍ରା', 'तापमान', 'Temp')}: {formatNumber(redshiftData.tempK)} K</span>
                </div>
              </div>
            </div>

            {/* LAB 3: Big Bang Nucleosynthesis (BBN) Abundance Simulator */}
            <div className="bg-cosmic-950/90 border border-amber-500/30 p-5 rounded-3xl space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <h5 className="text-sm font-bold text-white flex items-center gap-2">
                  <Atom className="w-4 h-4 text-amber-400" />
                  <span>{tr('୩. ପ୍ରାଥମିକ ମୌଳିକ ଅନୁପାତ (BBN)', '३. प्राथमिक तत्व अनुपात (BBN)', '3. BBN Elemental Abundances')}</span>
                </h5>
                <span className="font-mono text-[10px] text-amber-400">{tr('t = ୩ ମିନିଟ୍', 't = ३ मिनट', 't = 3 min')}</span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between font-mono text-xs">
                  <span className="text-slate-300">{tr('ବାରିଅନ୍-ଫୋଟନ୍ ଅନୁପାତ (η₁₀):', 'बैरियन-फोटॉन अनुपात (η₁₀):', 'Baryon-to-Photon Ratio (η₁₀):')}</span>
                  <span className="text-amber-400 font-bold">{formatNumber(baryonPhotonEta.toFixed(2))} × 10⁻¹⁰</span>
                </div>
                <input
                  type="range"
                  min="2.0"
                  max="10.0"
                  step="0.1"
                  value={baryonPhotonEta}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (Number.isFinite(v)) setBaryonPhotonEta(Math.max(1.0, Math.min(10.0, v)));
                  }}
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <span className="text-[10px] text-slate-500 block">
                  {tr('ପ୍ଲାଙ୍କ ମାନକ ମୂଲ୍ୟ: η₁₀ = ୬.୧୨ ± ୦.୦୪', 'मानक प्लैंक मान: η₁₀ = 6.12 ± 0.04', 'Standard Planck Value: η₁₀ = 6.12 ± 0.04')}
                </span>
              </div>

              <div className="space-y-2">
                <div className="w-full h-5 rounded-xl overflow-hidden flex bg-slate-900 border border-slate-700">
                  <div style={{ width: `${bbnData.h1}%` }} className="bg-amber-500 flex items-center justify-center text-[10px] font-bold text-black" title="Hydrogen-1">
                    {formatNumber(bbnData.h1)}% H
                  </div>
                  <div style={{ width: `${bbnData.he4}%` }} className="bg-cyan-500 flex items-center justify-center text-[10px] font-bold text-black" title="Helium-4">
                    {formatNumber(bbnData.he4)}% He
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 font-mono text-[11px] text-center">
                  <div className="p-2 rounded-xl bg-amber-950/40 border border-amber-500/30">
                    <span className="text-slate-400 block text-[9px]">{tr('ହାଇଡ୍ରୋଜେନ୍-୧:', 'हाइड्रोजन-1:', 'Hydrogen-1:')}</span>
                    <span className="font-bold text-amber-300">{formatNumber(bbnData.h1)}%</span>
                  </div>
                  <div className="p-2 rounded-xl bg-cyan-950/40 border border-cyan-500/30">
                    <span className="text-slate-400 block text-[9px]">{tr('ହିଲିୟମ୍-୪:', 'हीलियम-4:', 'Helium-4:')}</span>
                    <span className="font-bold text-cyan-300">{formatNumber(bbnData.he4)}%</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 block text-[9px]">{tr('ଡ୍ୟୁଟେରିୟମ୍:', 'ड्यूटेरियम:', 'Deuterium:')}</span>
                    <span className="font-bold text-emerald-400">{formatNumber(bbnData.deuterium)}×10⁻⁵</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 block text-[9px]">{tr('ଲିଥିୟମ୍-୭:', 'लिथियम-7:', 'Lithium-7:')}</span>
                    <span className="font-bold text-rose-400">{formatNumber(bbnData.lithium)}×10⁻¹⁰</span>
                  </div>
                </div>
              </div>
            </div>

            {/* LAB 4: Cosmological Horizons & The Hubble Tension */}
            <div className="bg-cosmic-950/90 border border-rose-500/30 p-5 rounded-3xl space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <h5 className="text-sm font-bold text-white flex items-center gap-2">
                  <Radio className="w-4 h-4 text-rose-400" />
                  <span>
                    {tr(
                      '୪. କସ୍ମୋଲୋଜିକାଲ୍ ଦିଗ୍‌ବଳୟ ଓ ହବଲ୍ ଟେନ୍‌ସନ୍',
                      '4. कॉस्मोलॉजिकल क्षितिज व हबल तनाव',
                      '4. Cosmological Horizons & Hubble Tension'
                    )}
                  </span>
                </h5>
                <span className="font-mono text-[10px] text-rose-400">{tr('୫.୦σ ପାର୍ଥକ୍ୟ', '5.0σ विसंगति', '5.0σ Discrepancy')}</span>
              </div>

              {/* Horizons Metrics */}
              <div className="grid grid-cols-3 gap-2 font-mono text-center text-xs">
                <div className="p-2.5 rounded-2xl bg-cosmic-900 border border-slate-800">
                  <span className="text-[9px] text-slate-400 block">{tr('କଣିକା ଦିଗ୍‌ବଳୟ:', 'कण क्षितिज:', 'Particle Horizon:')}</span>
                  <span className="text-sm font-bold text-cyan-300">{formatNumber(particleHorizonGly)} Gly</span>
                  <span className="text-[8px] text-slate-500 block">{tr('ଦୃଶ୍ୟମାନ ସୀମା', 'दृश्यमान सीमा', 'Observable Edge')}</span>
                </div>
                <div className="p-2.5 rounded-2xl bg-cosmic-900 border border-slate-800">
                  <span className="text-[9px] text-slate-400 block">{tr('ଘଟଣା ଦିଗ୍‌ବଳୟ:', 'घटना क्षितिज:', 'Event Horizon:')}</span>
                  <span className="text-sm font-bold text-emerald-300">{formatNumber(eventHorizonGly)} Gly</span>
                  <span className="text-[8px] text-slate-500 block">{tr('ଭବିଷ୍ୟତ ଆଲୋକ ସୀମା', 'भविष्य प्रकाश सीमा', 'Future Light Boundary')}</span>
                </div>
                <div className="p-2.5 rounded-2xl bg-cosmic-900 border border-slate-800">
                  <span className="text-[9px] text-slate-400 block">{tr('ହବଲ୍ ଗୋଲକ:', 'हबल गोला:', 'Hubble Sphere:')}</span>
                  <span className="text-sm font-bold text-cosmic-gold">{formatNumber(hubbleRadiusGly)} Gly</span>
                  <span className="text-[8px] text-slate-500 block">c / H₀ {tr('ବ୍ୟାସାର୍ଦ୍ଧ', 'त्रिज्या', 'Radius')}</span>
                </div>
              </div>

              {/* The Hubble Tension Breakdown */}
              <div className="bg-rose-950/20 border border-rose-500/30 p-3 rounded-2xl space-y-1.5 font-mono text-xs">
                <span className="text-[10px] font-bold text-rose-300 uppercase tracking-wider block">
                  {tr(
                    'ହବଲ୍ ଟେନ୍‌ସନ୍ ପ୍ରହେଳିକା (ଆଧୁନିକ ଜ୍ୟୋତିର୍ବିଜ୍ଞାନର ସବୁଠାରୁ ବଡ଼ ପ୍ରଶ୍ନ):',
                    'हबल तनाव विरोधाभास (आधुनिक खगोल भौतिकी का सबसे बड़ा रहस्य):',
                    'The Hubble Tension Paradox (Cosmology’s Greatest Mystery):'
                  )}
                </span>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 rounded-xl bg-black/50 border border-slate-800">
                    <span className="text-slate-400 block text-[9px]">{tr('ପ୍ରାରମ୍ଭିକ ବ୍ରହ୍ମାଣ୍ଡ (ପ୍ଲାଙ୍କ CMB):', 'प्रारंभिक ब्रह्मांड (प्लैंक CMB):', 'Early Universe (Planck CMB):')}</span>
                    <span className="text-emerald-400 font-bold">H₀ = 67.4 ± 0.5</span>
                  </div>
                  <div className="p-2 rounded-xl bg-black/50 border border-slate-800">
                    <span className="text-slate-400 block text-[9px]">{tr('ବର୍ତ୍ତମାନ ବ୍ରହ୍ମାଣ୍ଡ (SH0ES):', 'वर्तमान ब्रह्मांड (SH0ES):', 'Late Universe (SH0ES Cepheids):')}</span>
                    <span className="text-amber-400 font-bold">H₀ = 73.04 ± 1.04</span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 pt-0.5 leading-normal">
                  {tr(
                    'ଏହି ୫.୬ km/s/Mpc ର ପାର୍ଥକ୍ୟ ୫-ସିଗ୍ମା (5σ) ସ୍ତରକୁ ଟପି ସାରିଛି, ଯାହା ସୂଚାଉଛି ଯେ ବ୍ରହ୍ମାଣ୍ଡରେ ନୂତନ ପଦାର୍ଥ ବିଜ୍ଞାନ କାର୍ଯ୍ୟ କରୁଛି!',
                    'यह 5.6 km/s/Mpc का अंतर 5σ स्तर को पार कर चुका है, जो ब्रह्मांड में नए भौतिकी (Early Dark Energy) का संकेत देता है।',
                    'This 5.6 km/s/Mpc gap exceeds 5σ statistical significance, pointing toward new physics or Early Dark Energy.'
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 4: VEDIC GENESIS & COSMIC CYCLES SYNTHESIS (INTERACTIVE CHRONOLOGY) */}
      {/* ========================================================================= */}
      {activeTab === 'vedic' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Header Banner */}
          <div className="bg-cosmic-950/90 border border-amber-500/40 p-6 rounded-3xl space-y-3 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1.5 font-mono">
                <Scroll className="w-3.5 h-3.5 text-amber-400" />
                <span>{tr('ସୂର୍ଯ୍ୟ ସିଦ୍ଧାନ୍ତ ଓ ଆଧୁନିକ ଚକ୍ରୀୟ ବ୍ରହ୍ମାଣ୍ଡ ବିଜ୍ଞାନ', 'सूर्य सिद्धांत व आधुनिक चक्रीय ब्रह्मांड विज्ञान', 'Surya Siddhanta & Cyclic Cosmology')}</span>
              </span>
              <span className="text-xs font-mono text-cosmic-gold bg-black/50 px-3 py-1 rounded-xl border border-white/10">
                {tr('ସୂର୍ଯ୍ୟ ସିଦ୍ଧାନ୍ତ ଓ ପେନ୍‌ରୋଜ୍ CCC', 'सूर्य सिद्धांत एवं पेनरोज़ CCC', 'Surya Siddhanta & Penrose CCC Engine')}
              </span>
            </div>

            <h3 className="text-lg sm:text-2xl font-black text-amber-300 font-serif">
              {tr(
                'ବୈଦିକ କାଳଚକ୍ର, ନାସଦୀୟ ସୂକ୍ତ ଓ ସାର୍ ରୋଜର୍ ପେନ୍‌ରୋଜ୍‌ଙ୍କ Conformal Cyclic Cosmology',
                'वैदिक कालचक्र, नासदीय सूक्त एवं सर रोजर पेनरोज़ का Conformal Cyclic Cosmology',
                'Vedic Time Cycles, Nasadiya Sukta & Sir Roger Penrose’s Conformal Cyclic Cosmology'
              )}
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {tr(
                'ଭାରତୀୟ ସୂର୍ଯ୍ୟ ସିଦ୍ଧାନ୍ତରେ ବର୍ଣ୍ଣିତ ୪.୩୨ ବିଲିୟନ ବର୍ଷର "କଳ୍ପ" (ଯାହା ଆମ ପୃଥିବୀର ବୟସ ୪.୫୪ ବିଲିୟନ ବର୍ଷ ସହ ୯୫% ନିକଟବର୍ତ୍ତୀ) ଏବଂ ୩୧୧.୦୪ ଟ୍ରିଲିୟନ ବର୍ଷର "ମହାକଳ୍ପ" ସହିତ ନୋବେଲ୍ ବିଜେତା ସାର୍ ରୋଜର୍ ପେନ୍‌ରୋଜ୍‌ଙ୍କ CCC ଥିଓରୀର ଗଭୀର ଗାଣିତିକ ସମନ୍ୱୟ।',
                'सूर्य सिद्धांत में वर्णित 4.32 अरब वर्ष का "कल्प" (पृथ्वी की 4.54 अरब वर्ष की आयु से 95% सटीक) तथा 311.04 ट्रिलियन वर्ष के "महाकल्प" का नोबेल पुरस्कार विजेता रोजर पेनरोज़ के CCC सिद्धांत से गहरा गणितीय सामंजस्य।',
                'A deep mathematical synthesis pairing the Surya Siddhanta Kalpa (4.32 billion years — within 5% of Earth’s 4.54 Gyr radiometric age) and Maha-Kalpa (311.04 trillion years) with Sir Roger Penrose’s Conformal Cyclic Cosmology.'
              )}
            </p>
          </div>

          {/* Interactive Vedic Time Scale Explorer Buttons */}
          <div className="space-y-3 bg-cosmic-950/90 border border-slate-800 p-5 rounded-3xl shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-cosmic-gold flex items-center gap-2 uppercase tracking-wider">
                <Calendar className="w-4 h-4 text-cosmic-gold" />
                <span>{tr('ଆମେ ମହାକାଳର କେଉଁ ବିନ୍ଦୁରେ ଅଛେ?', 'हम महाकाल के किस बिंदु पर हैं?', 'Where Are We in Cosmic Deep Time?')}</span>
              </span>
              <span className="text-xs font-mono text-cyan-400">
                {tr('ବର୍ତ୍ତମାନ: ୫୧ତମ ବର୍ଷ, କଳିଯୁଗ ୫୧୨୬', 'वर्तमान: 51वाँ वर्ष, कलियुग 5126', 'Current Era: 51st Year, Kali Yuga 5126')}
              </span>
            </div>

            {/* Level Selector Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
              {[
                { id: 'mahakalpa', labelOr: '୧. ମହାକଳ୍ପ (ବ୍ରହ୍ମାଙ୍କ ୧୦୦ ବର୍ଷ)', labelHi: '1. महाकल्प (ब्रह्मा के 100 वर्ष)', labelEn: '1. Maha-Kalpa (Brahma 100 Yr)', span: tr('୩୧୧.୦୪ ଟ୍ରିଲିୟନ ବର୍ଷ', '311.04 ट्रिलियन वर्ष', '311.04 Trillion Yrs') },
                { id: 'kalpa', labelOr: '୨. ଶ୍ୱେତବରାହ କଳ୍ପ (ଦିବସ)', labelHi: '2. श्वेतवराह कल्प (दिवस)', labelEn: '2. Shveta Varaha Kalpa (Day)', span: tr('୪.୩୨ ବିଲିୟନ ବର୍ଷ', '4.32 अरब वर्ष', '4.32 Billion Yrs') },
                { id: 'manvantara', labelOr: '୩. ବୈବସ୍ୱତ ମନ୍ୱନ୍ତର', labelHi: '3. वैवस्वत मन्वंतर', labelEn: '3. Vaivasvata Manvantara', span: tr('୩୦୮.୪ ନିୟୁତ ବର୍ଷ', '308.4 मिलियन वर्ष', '308.4 Million Yrs') },
                { id: 'yuga', labelOr: '୪. କଳିଯୁଗ (ବର୍ତ୍ତମାନ ଯୁଗ)', labelHi: '4. कलियुग (वर्तमान काल)', labelEn: '4. Kali Yuga (Present Era)', span: tr('୪,୩୨,୦୦୦ ବର୍ଷ (୫,୧୨୬ ଅତୀତ)', '4,32,000 वर्ष (5,126 बीता)', '432,000 Yrs (5126 Passed)') }
              ].map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setVedicExplorerLevel(lvl.id as any)}
                  className={`p-3 rounded-2xl text-left border transition-all cursor-pointer ${
                    vedicExplorerLevel === lvl.id
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-cosmic-950 font-bold border-white shadow-lg'
                      : 'bg-cosmic-900 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  <div className="font-bold truncate text-xs">{tr(lvl.labelOr, lvl.labelHi, lvl.labelEn)}</div>
                  <div className="text-[10px] opacity-80">{lvl.span}</div>
                </button>
              ))}
            </div>

            {/* Detailed Active Level Dossier */}
            <div className="bg-black/80 border border-slate-800 p-5 rounded-2xl space-y-3">
              {vedicExplorerLevel === 'mahakalpa' && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-amber-400 font-bold">
                      {tr('ବ୍ରହ୍ମାଙ୍କ ୧୦୦ ବର୍ଷର ଜୀବନକାଳ (ମହାକଳ୍ପ)', 'ब्रह्मा का 100 वर्ष का जीवनकाल (महाकल्प)', '100-Year Life of Brahma (Maha-Kalpa / Para)')}
                    </span>
                    <span className="text-cosmic-gold">{tr('୩.୧୧୦୪ × ୧୦¹⁴ ସୌର ବର୍ଷ', '3.1104 × 10¹⁴ सौर वर्ष', '3.1104 × 10¹⁴ Solar Years (311.04 Trillion Yrs)')}</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-900 border border-slate-700 overflow-hidden flex">
                    <div style={{ width: '50%' }} className="bg-amber-500 h-full" title="50 Years Elapsed" />
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tr(
                      'ବର୍ତ୍ତମାନ ବ୍ରହ୍ମାଙ୍କର ପ୍ରଥମ ୫୦ ବର୍ଷ (ପ୍ରଥମ ପରାର୍ଦ୍ଧ = ୧୫୫.୫୨ ଟ୍ରିଲିୟନ ବର୍ଷ) ଅତୀତ ହୋଇସାରିଛି। ଆମେ ଏବେ ୫୧ତମ ବର୍ଷର ପ୍ରଥମ ଦିବସରେ (ଦ୍ୱିତୀୟ ପରାର୍ଦ୍ଧ) ବିଦ୍ୟମାନ। ଆଧୁନିକ ଡାର୍କ ଏନର୍ଜି ମଡେଲ୍ ଅନୁସାରେ ୧୦୦ ଟ୍ରିଲିୟନ ବର୍ଷ ପରେ ହିଁ ତାରାମାନଙ୍କ ଶେଷ ବିଲୋପ ଘଟିବ, ଯାହା ଏହି ୩୧୧ ଟ୍ରିଲିୟନ ବର୍ଷର ସ୍କେଲ୍ ସହିତ ଗଭୀର ଭାବେ ତାଳମେଳ ରଖେ।',
                      'ब्रह्मा के प्रथम 50 वर्ष (प्रथम परार्द्ध = 155.52 ट्रिलियन वर्ष) बीत चुके हैं। वर्तमान में हम 51वें वर्ष के प्रथम दिन में हैं। आधुनिक डार्क एनर्जी मॉडल के अनुसार भी अंतिम तारों का क्षय ~100 ट्रिलियन वर्षों में होगा।',
                      'The first 50 Brahma years (155.52 trillion solar years) have elapsed; we reside in the first day of the 51st year. Modern ΛCDM stellar-era projections likewise estimate the Stelliferous Era ends near 100 trillion years.'
                    )}
                  </p>
                </div>
              )}

              {vedicExplorerLevel === 'kalpa' && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-amber-400 font-bold">{tr('ଶ୍ୱେତ ବରାହ କଳ୍ପ (ବ୍ରହ୍ମାଙ୍କ ୧ ଦିବସ)', 'श्वेत वराह कल्प (ब्रह्मा का 1 दिवस)', 'Shveta Varaha Kalpa (1 Day of Brahma)')}</span>
                    <span className="text-emerald-400 font-bold">{tr('୪.୩୨ ବିଲିୟନ ବର୍ଷ', '4.32 अरब वर्ष', '4.32 Billion Years')}</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-900 border border-slate-700 overflow-hidden flex">
                    <div style={{ width: '45.6%' }} className="bg-emerald-500 h-full" title="1.972 Billion Years Elapsed" />
                  </div>
                  <div className="flex justify-between font-mono text-[10px] text-slate-400">
                    <span>{tr('ଅତୀତ: ୧.୯୭୨ ବିଲିୟନ ବର୍ଷ (୪୫.୬%)', 'व्यतीत: 1.972 अरब वर्ष (45.6%)', 'Elapsed: 1.972 Billion Yrs (45.6%)')}</span>
                    <span>{tr('ଅବଶିଷ୍ଟ: ୨.୩୪୮ ବିଲିୟନ ବର୍ଷ (୫୪.୪%)', 'शेष: 2.348 अरब वर्ष (54.4%)', 'Remaining: 2.348 Billion Yrs (54.4%)')}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tr(
                      'ସୂର୍ଯ୍ୟ ସିଦ୍ଧାନ୍ତ ଅନୁଯାୟୀ ୧ କଳ୍ପ = ୧,୦୦୦ ମହାଯୁଗ = ୪,୩୨୦,୦୦୦,୦୦୦ ସୌର ବର୍ଷ। ଭୂ-ବିଜ୍ଞାନୀମାନେ ରେଡିଓମେଟ୍ରିକ୍ ଡେଟିଂ ଦ୍ୱାରା ପ୍ରମାଣ କରିଛନ୍ତି ଯେ ଆମ ପୃଥିବୀର ପ୍ରକୃତ ବୟସ ୪.୫୪ ବିଲିୟନ ବର୍ଷ।',
                      'सूर्य सिद्धांत के अनुसार 1 कल्प = 1,000 महायुग = 4,320,000,000 सौर वर्ष। रेडियोमेट्रिक डेटिंग से पृथ्वी की वास्तविक आयु 4.54 अरब वर्ष सिद्ध हुई है।',
                      'Per the Surya Siddhanta, 1 Kalpa equals 1,000 Mahayugas (4.32 billion solar years) — remarkably close to Earth’s 4.54 billion-year radiometric age.'
                    )}
                  </p>
                </div>
              )}

              {vedicExplorerLevel === 'manvantara' && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-amber-400 font-bold">{tr('୭ମ ବୈବସ୍ୱତ ମନ୍ୱନ୍ତର', '7वाँ वैवस्वत मन्वंतर', '7th Vaivasvata Manvantara')}</span>
                    <span className="text-cyan-400 font-bold">{tr('୩୦୮.୪ ନିୟୁତ ବର୍ଷ (୭୧ ମହାଯୁଗ)', '308.4 मिलियन वर्ष (71 महायुग)', '308.4 Million Years (71 Mahayugas)')}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tr(
                      '୧ କଳ୍ପରେ ୧୪ଟି ମନ୍ୱନ୍ତର ଥାଏ। ପୂର୍ବର ୬ଟି ମନ୍ୱନ୍ତର (ସ୍ୱାୟମ୍ଭୁବ, ସ୍ୱାରୋଚିଷ, ଉତ୍ତମ, ତାମସ, ରୈବତ, ଚାକ୍ଷୁଷ) ସମାପ୍ତ ହୋଇସାରିଛି। ଆମେ ବର୍ତ୍ତମାନ ୭ମ ବୈବସ୍ୱତ ମନ୍ୱନ୍ତରରେ ଅଛୁ, ଯାହା ଭୂ-ବୈଜ୍ଞାନିକ ଫାନେରୋଜୋଇକ୍ ଏରା (Phanerozoic Eon - ଜୀବଜଗତର ବିକାଶ) ସହିତ ସମନ୍ୱିତ।',
                      '1 कल्प में 14 मन्वंतर होते हैं। पहले 6 मन्वंतर पूरे हो चुके हैं और वर्तमान में 7वाँ वैवस्वत मन्वंतर चल रहा है, जिसका कालखंड भूवैज्ञानिक Phanerozoic महाकल्प से मेल खाता है।',
                      'Each Kalpa comprises 14 Manvantaras. Six have passed, and the 7th (Vaivasvata) spans a geological timescale comparable to the Phanerozoic Eon.'
                    )}
                  </p>
                </div>
              )}

              {vedicExplorerLevel === 'yuga' && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-amber-400 font-bold">{tr('୨୮ତମ ଚତୁର୍ଯୁଗ ଓ କଳିଯୁଗ', '28वाँ चतुर्युग एवं कलियुग', '28th Chaturyuga & Kali Yuga')}</span>
                    <span className="text-rose-400 font-bold">{tr('୪,୩୨,୦୦୦ ସୌର ବର୍ଷ (୫,୧୨୬ ବର୍ଷ ଅତୀତ)', '4,32,000 सौर वर्ष (5,126 वर्ष व्यतीत)', '432,000 Solar Years (5,126 Passed)')}</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-900 border border-slate-700 overflow-hidden flex">
                    <div style={{ width: '1.2%' }} className="bg-rose-500 h-full" title="5,126 Years Elapsed (1.2%)" />
                  </div>
                  <div className="flex justify-between font-mono text-[10px] text-slate-400">
                    <span>{tr('ଆରମ୍ଭ: ଖ୍ରୀ.ପୂ. ୩୧୦୨', 'आरंभ: 3102 ईसा पूर्व', 'Epoch Start: 3102 BCE')}</span>
                    <span>{tr('ଅବଶିଷ୍ଟ: ୪୨୬,୮୭୪ ବର୍ଷ (୯୮.୮%)', 'शेष: 4,26,874 वर्ष (98.8%)', 'Remaining: 426,874 Years (98.8%)')}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tr(
                      '୧ ଚତୁର୍ଯୁଗ = ସତ୍ୟ (୧,୭୨୮,୦୦୦ ବର୍ଷ) + ତ୍ରେତା (୧,୨୯୬,୦୦୦ ବର୍ଷ) + ଦ୍ୱାପର (୮୬୪,୦୦୦ ବର୍ଷ) + କଳି (୪୩୨,୦୦୦ ବର୍ଷ) = ୪,୩୨୦,୦୦୦ ବର୍ଷ। ଆଜି କଳିଯୁଗର ମାତ୍ର ୫,୧୨୬ ବର୍ଷ ବିତିଛି।',
                      '1 चतुर्युग = सत्य (17,28,000) + त्रेता (12,96,000) + द्वापर (8,64,000) + कलि (4,32,000) = 43,20,000 सौर वर्ष। वर्तमान में कलियुग के केवल 5,126 वर्ष बीते हैं।',
                      '1 Mahayuga (4.32M solar years) follows the 4:3:2:1 ratio across Satya, Treta, Dvapara, and Kali Yuga, with 5,126 years elapsed in the current Kali Yuga.'
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Comparative Synthesis Matrix: Vedic vs Modern Astrophysics */}
          <div className="bg-cosmic-950/90 border border-slate-800 p-5 rounded-3xl space-y-4 shadow-xl">
            <h4 className="text-sm font-bold text-white flex items-center gap-2 uppercase tracking-wider font-serif">
              <Award className="w-4 h-4 text-amber-400" />
              <span>{tr('ବୈଦିକ ସିଦ୍ଧାନ୍ତ ଓ ଆଧୁନିକ ବ୍ରହ୍ମାଣ୍ଡ ବିଜ୍ଞାନ ମଧ୍ୟରେ ତୁଳନାତ୍ମକ ବିଶ୍ଳେଷଣ', 'वैदिक सिद्धांत एवं आधुनिक ब्रह्मांड विज्ञान तुलनात्मक विश्लेषण', 'Vedic Philosophy vs Modern Astrophysics Synthesis')}</span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-cosmic-900/70 border border-slate-800 p-4 rounded-2xl space-y-2">
                <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5 font-mono">
                  <span>{tr('୧. ନାସଦୀୟ ସୂକ୍ତ ↔ କ୍ୱାଣ୍ଟମ୍ ଭ୍ୟାକ୍ୟୁମ୍ ଫ୍ଲକଚୁଏସନ୍', '1. नासदीय सूक्त ↔ क्वांटम वैक्यूम फ्लक्चुएशन', '1. Nasadiya Sukta ↔ Quantum Vacuum Fluctuations')}</span>
                </span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {tr(
                    'ଋଗ୍‌ବେଦ ୧୦.୧୨୯ କୁହେ: "ସୃଷ୍ଟି ପୂର୍ବରୁ ନା ଅସତ୍ (Void) ଥିଲା ନା ସତ୍ (Matter) ଥିଲା।" ଆଧୁନିକ କ୍ୱାଣ୍ଟମ୍ ଫିଲ୍ଡ୍ ଥିଓରୀ ଅନୁସାରେ ଶୂନ୍ୟସ୍ଥାନ ମଧ୍ୟ ଶୂନ୍ୟ ନୁହେଁ, ତାହା କ୍ୱାଣ୍ଟମ୍ ଭ୍ୟାକ୍ୟୁମ୍ ଫ୍ଲକଚୁଏସନ୍ ଯେଉଁଠାରୁ ଭର୍ଚୁଆଲ୍ କଣିକାମାନେ ସୃଷ୍ଟି ହୁଅନ୍ତି।',
                    'ऋग्वेद 10.129 कहता है: "सृष्टि से पहले न असत् था न सत्।" क्वांटम फ़ील्ड थ्योरी भी मानती है कि शून्य वास्तव में क्वांटम उतार-चढ़ाव से भरा ऊर्जा क्षेत्र है।',
                    'Rigveda 10.129 asks what existed before being and non-being; Quantum Field Theory similarly describes the vacuum as an active ocean of zero-point quantum fluctuations.'
                  )}
                </p>
              </div>

              <div className="bg-cosmic-900/70 border border-slate-800 p-4 rounded-2xl space-y-2">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5 font-mono">
                  <span>{tr('୨. ହିରଣ୍ୟଗର୍ଭ ↔ ଜର୍ଜ ଲେମେଟ୍ରେଙ୍କ Primeval Atom', '2. हिरण्यगर्भ ↔ लेमैत्रे का आदिम अणु', '2. Hiranyagarbha ↔ Lemaître’s Primeval Atom')}</span>
                </span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {tr(
                    'ଋଗ୍‌ବେଦ ୧୦.୧୨୧ ର "ହିରଣ୍ୟଗର୍ଭ" (ସ୍ୱର୍ଣ୍ଣିମ କସ୍ମିକ୍ ଏଗ୍) ଏବଂ ବିଗ୍ ବ୍ୟାଙ୍ଗ୍‌ର ପିତାମହ ଜର୍ଜ ଲେମେଟ୍ରେଙ୍କ "Primeval Cosmic Egg / Cosmic Atom" ଏକା ତତ୍ତ୍ୱ—ଏକ ଅତି ଉତ୍ତପ୍ତ ଘନ ବିନ୍ଦୁରୁ ସମଗ୍ର ବିଶ୍ୱର ବିସ୍ଫୋରଣ।',
                    'ऋग्वेद 10.121 का "हिरण्यगर्भ" (स्वर्णिम ब्रह्मांडीय अंड) और जॉर्ज लेमैत्रे का "प्राइमीवल एटम" दोनों अत्यंत सघन उष्ण बिंदु से ब्रह्मांड के उद्भव का वर्णन करते हैं।',
                    'Rigveda 10.121’s Hiranyagarbha (“Golden Cosmic Germ”) parallels Georges Lemaître’s 1931 “Primeval Atom” singularity hypothesis.'
                  )}
                </p>
              </div>

              <div className="bg-cosmic-900/70 border border-slate-800 p-4 rounded-2xl space-y-2">
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5 font-mono">
                  <span>{tr('୩. ସୂର୍ଯ୍ୟ ସିଦ୍ଧାନ୍ତ କଳ୍ପ ↔ ପୃଥିବୀର ବୟସ (୪.୫୪ Gyr)', '3. सूर्य सिद्धांत कल्प ↔ पृथ्वी की आयु (4.54 Gyr)', '3. Surya Siddhanta Kalpa ↔ Earth Age (4.54 Gyr)')}</span>
                </span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {tr(
                    '୧ କଳ୍ପ = ୪.୩୨ ବିଲିୟନ ବର୍ଷ। ପୃଥିବୀର ପ୍ରକୃତ ବୟସ = ୪.୫୪ ବିଲିୟନ ବର୍ଷ। ଏହି ସଠିକତା ପ୍ରମାଣ କରେ ଯେ ପ୍ରାଚୀନ ଭାରତୀୟ ଖଗୋଳବିଦ୍‌ମାନେ ଗ୍ରହମାନଙ୍କ ଗତିବିଧି ଓ ମହାକାଳର ନିୟମ ଅତି ସୂକ୍ଷ୍ମ ଭାବେ ଆୟତ୍ତ କରିଥିଲେ।',
                    '1 कल्प = 4.32 अरब वर्ष और पृथ्वी की वास्तविक आयु = 4.54 अरब वर्ष। यह प्राचीन भारतीय खगोलविदों के गहन काल-गणना ज्ञान को दर्शाता है।',
                    'At 4.32 billion years vs radiometric 4.54 billion years, ancient Indian astronomers grasped deep planetary and solar timescales.'
                  )}
                </p>
              </div>

              <div className="bg-cosmic-900/70 border border-slate-800 p-4 rounded-2xl space-y-2">
                <span className="text-xs font-bold text-rose-300 flex items-center gap-1.5 font-mono">
                  <span>{tr('୪. ସୃଷ୍ଟି-ପ୍ରଳୟ ଚକ୍ର ↔ ପେନ୍‌ରୋଜ୍ CCC ଥିଓରୀ', '4. सृष्टि-प्रलय चक्र ↔ पेनरोज़ CCC सिद्धांत', '4. Creation-Dissolution Cycles ↔ Penrose CCC')}</span>
                </span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {tr(
                    'ନୋବେଲ୍ ବିଜେତା ସାର୍ ରୋଜର୍ ପେନ୍‌ରୋଜ୍‌ଙ୍କ Conformal Cyclic Cosmology (CCC) ଗାଣିତିକ ଭାବେ ପ୍ରମାଣ କରେ ଯେ ବିଗ୍ ବ୍ୟାଙ୍ଗ୍ ଏକମାତ୍ର ଘଟଣା ନୁହେଁ। ବ୍ରହ୍ମାଣ୍ଡ ଅନନ୍ତ ଚକ୍ର (Aeons) ରେ ପ୍ରସାରିତ ହୁଏ ଏବଂ ନୂତନ ବିଗ୍ ବ୍ୟାଙ୍ଗ୍ ଜନ୍ମ ନିଏ, ଯାହା ଋଗ୍‌ବେଦର "ଧାତା ୟଥାପୂର୍ବମକଳ୍ପୟତ୍" ସହିତ ସମାନ।',
                    'रोजर पेनरोज़ की Conformal Cyclic Cosmology (CCC) के अनुसार ब्रह्मांड अनंत कल्पों (Aeons) से गुजरता है और प्रत्येक महा-विस्तार के बाद नया ब्रह्मांड जन्म लेता है।',
                    'Roger Penrose’s Conformal Cyclic Cosmology models the universe across endless Aeons, resonating with Rigveda 10.190.3 (“Dhata shaped this universe just as before”).'
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
