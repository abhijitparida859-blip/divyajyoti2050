import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Navigation,
  Compass,
  Volume2,
  VolumeX,
  Gauge,
  Milestone,
  Clock,
  Play,
  Pause,
  Sparkles,
  AlertCircle,
  CornerUpRight,
  CornerUpLeft,
  ArrowUp,
  FastForward,
  ExternalLink,
  X
} from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { RouteResult, calculateHaversineKm, calculateBearingDegrees } from './PilgrimageRouteNavigator';
import { formatDurationHuman } from '../../services/routeEngineService';

export interface SacredHighwayPoi {
  nameOr: string;
  nameHi: string;
  nameEn: string;
  lat: number;
  lon: number;
  radiusKm: number;
  significanceOr: string;
  significanceHi: string;
  significanceEn: string;
}

export const SACRED_HIGHWAY_POIS: SacredHighwayPoi[] = [
  {
    nameOr: 'ପବିତ୍ର ଦୟା ନଦୀ ଓ ଧଉଳି ଶାନ୍ତି ସ୍ତୂପ',
    nameHi: 'पवित्र दया नदी और धौली शांति स्तूप',
    nameEn: 'Sacred Daya River & Dhauli Shanti Stupa',
    lat: 20.1923,
    lon: 85.8394,
    radiusKm: 2.0,
    significanceOr: 'କଳିଙ୍ଗ ଯୁଦ୍ଧ ପରେ ସମ୍ରାଟ ଅଶୋକ ଏହି ଦୟା ନଦୀ କୂଳରେ ବୌଦ୍ଧ ଧର୍ମ ଓ ଶାନ୍ତି ଅହିଂସା ଗ୍ରହଣ କରିଥିଲେ।',
    significanceHi: 'कलिंग युद्ध के बाद सम्राट अशोक ने इसी दया नदी तट पर बौद्ध धर्म और अहिंसा का मार्ग अपनाया था।',
    significanceEn: 'After the Kalinga War, Emperor Ashoka embraced peace and non-violence here on the banks of the Daya River.'
  },
  {
    nameOr: 'ପିପିଲି ପ୍ରସିଦ୍ଧ ଚାନ୍ଦୁଆ ଶିଳ୍ପ ନଗରୀ',
    nameHi: 'पिपिली प्रसिद्ध चंदुआ (एप्लिक) शिल्प नगरी',
    nameEn: 'Pipli Historic Applique Craft Town',
    lat: 20.1172,
    lon: 85.8331,
    radiusKm: 2.5,
    significanceOr: 'ଶ୍ରୀଜଗନ୍ନାଥ ମହାପ୍ରଭୁଙ୍କ ରଥର ପବିତ୍ର ଚାନ୍ଦୁଆ, ଚିତ୍ର ଓ ଧ୍ୱଜା ଏହି ପିପିଲି ଗ୍ରାମରେ ପ୍ରସ୍ତୁତ ହୋଇଥାଏ।',
    significanceHi: 'श्रीजगन्नाथ महाप्रभु के रथ की पवित्र छतरी, चंदुआ और ध्वज पारंपरिक रूप से इसी पिपिली नगर में बनते हैं।',
    significanceEn: 'Traditional canopies and banners for Lord Jagannath’s Ratha Yatra chariots are crafted in Pipli.'
  },
  {
    nameOr: 'ସାକ୍ଷୀଗୋପାଳ ମନ୍ଦିର (ସତ୍ୟବାଦୀ)',
    nameHi: 'साक्षीगोपाल मंदिर (सत्यवादी)',
    nameEn: 'Sakhigopal Temple, Satyabadi',
    lat: 19.9535,
    lon: 85.8196,
    radiusKm: 2.5,
    significanceOr: 'ଶ୍ରୀକ୍ଷେତ୍ର ଯାତ୍ରାରେ ସାକ୍ଷୀଗୋପାଳ ଦର୍ଶନ ବିନା ପୁରୀ ଜଗନ୍ନାଥ ଯାତ୍ରା ଅସମ୍ପୂର୍ଣ୍ଣ ବୋଲି ବିଶ୍ୱାସ କରାଯାଏ।',
    significanceHi: 'मान्यता है कि साक्षीगोपाल के दर्शन के बिना श्रीक्षेत्र पुरी की जगन्नाथ तीर्थयात्रा अपूर्ण रहती है।',
    significanceEn: 'Pilgrimage to Puri Sriksetra is traditionally considered complete only after visiting Sakhigopal.'
  },
  {
    nameOr: 'ଚନ୍ଦନପୁର ପବିତ୍ର ଭାର୍ଗବୀ ନଦୀ ସେତୁ',
    nameHi: 'चंदनपुर पवित्र भार्गवी नदी सेतु',
    nameEn: 'Chandanpur Bhargabi River Crossing',
    lat: 19.8978,
    lon: 85.8184,
    radiusKm: 1.8,
    significanceOr: 'ଶ୍ରୀକ୍ଷେତ୍ର ପୁରୀର ପବିତ୍ର ସୀମା ଓ ପୁରାତନ ଅଠରନଳା ପ୍ରବେଶ ପଥ ନିକଟସ୍ଥ ଭାର୍ଗବୀ ନଦୀ।',
    significanceHi: 'श्रीक्षेत्र पुरी की पवित्र सीमा और प्राचीन अठरनाला प्रवेश द्वार के निकट प्रवाहित पावन भार्गवी नदी।',
    significanceEn: 'Sacred Bhargabi River marking the spiritual threshold of Puri Sriksetra Dham.'
  },
  {
    nameOr: 'ଐତିହାସିକ ଅଠରନଳା ପ୍ରବେଶ ଦ୍ୱାର (ପୁରୀ)',
    nameHi: 'ऐतिहासिक अठरनाला प्रवेश द्वार (पुरी)',
    nameEn: 'Historic Atharanala Bridge Entrance',
    lat: 19.8277,
    lon: 85.8288,
    radiusKm: 1.5,
    significanceOr: 'ପୁରୀ ଶ୍ରୀକ୍ଷେତ୍ର ଧାମର ୧୩ଶ ଶତାବ୍ଦୀର ପ୍ରାଚୀନ ୧୮ ନାଳ ଯୁକ୍ତ ପ୍ରବେଶ ଦ୍ୱାର।',
    significanceHi: 'पुरी श्रीक्षेत्र धाम का १३वीं शताब्दी का ऐतिहासिक १८ मेहराबों वाला प्राचीन प्रवेश सेतु।',
    significanceEn: '13th-century eighteen-arch stone bridge serving as the historic gateway to Puri Dham.'
  },
  {
    nameOr: 'କାଠଯୋଡ଼ି ନଦୀ ଓ ବାରବାଟୀ କଟକ ପ୍ରବେଶ',
    nameHi: 'काठजोड़ी नदी और ऐतिहासिक कटक प्रवेश',
    nameEn: 'Kathajodi River, Historic Cuttack',
    lat: 20.4485,
    lon: 85.8722,
    radiusKm: 2.0,
    significanceOr: 'ମହାନଦୀର ମୁଖ୍ୟ ଶାଖା କାଠଯୋଡ଼ି ଏବଂ ପ୍ରାଚୀନ କଟକ ନଗରୀର ସୀମା।',
    significanceHi: 'महानदी की प्रमुख शाखा काठजोड़ी नदी और प्राचीन कटक नगर की ऐतिहासिक सीमा।',
    significanceEn: 'Primary distributary of the Mahanadi marking the southern gateway to historic Cuttack.'
  }
];

interface Props {
  route: RouteResult;
  isSimulated: boolean;
  onVehiclePositionUpdate: (pos: { lat: number; lon: number; heading: number }) => void;
  onClose: () => void;
}

function computePolylineRemainingKm(
  coords: [number, number][],
  fromIdx: number,
  curLat: number,
  curLon: number
): number {
  if (!coords || coords.length === 0) return 0;
  const clampedIdx = Math.max(0, Math.min(fromIdx, coords.length - 1));
  let total = clampedIdx < coords.length - 1
    ? calculateHaversineKm(curLat, curLon, coords[clampedIdx + 1][0], coords[clampedIdx + 1][1])
    : 0;
  for (let i = clampedIdx + 1; i < coords.length - 1; i++) {
    total += calculateHaversineKm(coords[i][0], coords[i][1], coords[i + 1][0], coords[i + 1][1]);
  }
  return total;
}

export const LiveNavigationCockpit: React.FC<Props> = ({
  route,
  isSimulated,
  onVehiclePositionUpdate,
  onClose
}) => {
  const { language, formatNumber, formatTime } = useI18n();

  const isWalkingRoute =
    route.durationMinutes > 0 && route.distanceKm / Math.max(route.durationMinutes / 60, 0.01) < 12;

  // Navigation settings & audio states
  const [localSimMode, setLocalSimMode] = useState<boolean>(isSimulated);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState<boolean>(true);
  const [simulationSpeed, setSimulationSpeed] = useState<number>(1); // 1x, 2x, 4x
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [gpsStatus, setGpsStatus] = useState<'searching' | 'locked' | 'error'>(
    isSimulated ? 'locked' : 'searching'
  );
  const [gpsErrorMsg, setGpsErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setLocalSimMode(isSimulated);
    setGpsStatus(isSimulated ? 'locked' : 'searching');
    setGpsErrorMsg(null);
  }, [isSimulated]);

  // Live Vehicle Telemetry
  const [currentCoordIndex, setCurrentCoordIndex] = useState<number>(0);
  const [vehiclePos, setVehiclePos] = useState<{ lat: number; lon: number; heading: number }>({
    lat: route.coordinates[0]?.[0] || 20.2668,
    lon: route.coordinates[0]?.[1] || 85.8436,
    heading: route.bearingDegrees || 180
  });
  const [currentSpeedKmh, setCurrentSpeedKmh] = useState<number>(
    isSimulated ? (isWalkingRoute ? 5 : 54) : 0
  );
  const [remainingDistKm, setRemainingDistKm] = useState<number>(route.distanceKm);
  const [remainingDurationMin, setRemainingDurationMin] = useState<number>(route.durationMinutes);

  // Active Maneuver & Alert States
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [activeSacredAlert, setActiveSacredAlert] = useState<SacredHighwayPoi | null>(null);
  const lastSpokenAnnouncementRef = useRef<string>('');
  const activeStepRef = useRef<number>(0);
  const activeAlertRef = useRef<SacredHighwayPoi | null>(null);

  // Cumulative step end distances in meters from origin
  const cumulativeStepEndMeters = useMemo(() => {
    const ends: number[] = [];
    let acc = 0;
    for (const st of route.steps || []) {
      acc += Math.max(0, st.distanceM || 0);
      ends.push(acc);
    }
    return ends;
  }, [route.steps]);

  // Cumulative polyline vertex distances in km
  const cumulativeCoordDistKm = useMemo(() => {
    const coords = route.coordinates || [];
    const arr: number[] = new Array(coords.length).fill(0);
    for (let i = 1; i < coords.length; i++) {
      arr[i] = arr[i - 1] + calculateHaversineKm(coords[i - 1][0], coords[i - 1][1], coords[i][0], coords[i][1]);
    }
    return arr;
  }, [route.coordinates]);

  // Audio Speech Utterance
  const speakVoice = (text: string) => {
    if (!isVoiceEnabled || typeof window === 'undefined' || !window.speechSynthesis) return;
    if (lastSpokenAnnouncementRef.current === text) return;
    lastSpokenAnnouncementRef.current = text;

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.lang = language === 'or' ? 'or-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
      const voices = window.speechSynthesis.getVoices();
      const preferredPrefix = language === 'or' ? 'or' : language === 'hi' ? 'hi' : 'en';
      const voice =
        voices.find(v => v.lang.toLowerCase().startsWith(preferredPrefix)) ||
        voices.find(v => v.lang.toLowerCase().includes('hi') || v.lang.toLowerCase().includes('en-in') || v.lang.toLowerCase().includes('en'));
      if (voice) utterance.voice = voice;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('TTS voice warning:', e);
    }
  };

  // Welcome Announcement on Start
  useEffect(() => {
    const welcome =
      language === 'or'
        ? `ନେଭିଗେସନ୍ ଆରମ୍ଭ ହେଲା। ଗନ୍ତବ୍ୟ ସ୍ଥଳ ଦୂରତା ${route.distanceKm} କିଲୋମିଟର। ଶୁଭ ଯାତ୍ରା!`
        : language === 'hi'
        ? `नेविगेशन शुरू हुआ। गंतव्य की दूरी ${route.distanceKm} किलोमीटर है। आपकी यात्रा शुभ हो!`
        : `Navigation started. Distance to destination is ${route.distanceKm} kilometers. Have an auspicious journey!`;
    speakVoice(welcome);
  }, []);

  // 1. REAL LIVE GPS TRACKING (when not in simulation mode)
  useEffect(() => {
    if (localSimMode) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('error');
      setGpsErrorMsg(
        language === 'or'
          ? 'ଏହି ବ୍ରାଉଜର୍‌ରେ GPS ଉପଲବ୍ଧ ନାହିଁ। ସିମୁଲେସନ୍ ମୋଡ୍ ବ୍ୟବହାର କରନ୍ତୁ।'
          : language === 'hi'
          ? 'इस ब्राउज़र में GPS उपलब्ध नहीं है। सिमुलेशन मोड चलाएँ।'
          : 'GPS is not supported in this browser. Switch to Simulation Mode.'
      );
      return;
    }

    setGpsStatus('searching');
    let lastTime = Date.now();
    let lastLat = vehiclePos.lat;
    let lastLon = vehiclePos.lon;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const curLat = pos.coords.latitude;
        const curLon = pos.coords.longitude;
        const heading =
          pos.coords.heading !== null && !Number.isNaN(pos.coords.heading)
            ? pos.coords.heading
            : calculateBearingDegrees(lastLat, lastLon, curLat, curLon);

        // Speed from GPS (m/s -> km/h) or delta
        let speed = pos.coords.speed && pos.coords.speed > 0 ? pos.coords.speed * 3.6 : 0;
        if (!speed) {
          const dtHours = (Date.now() - lastTime) / 3600000;
          const dKm = calculateHaversineKm(lastLat, lastLon, curLat, curLon);
          if (dtHours > 0.0001) speed = Math.min(140, Math.round(dKm / dtHours));
        }

        lastTime = Date.now();
        lastLat = curLat;
        lastLon = curLon;
        setGpsStatus('locked');
        setGpsErrorMsg(null);

        const newPos = { lat: curLat, lon: curLon, heading };
        setVehiclePos(newPos);
        setCurrentSpeedKmh(Math.round(speed));
        onVehiclePositionUpdate(newPos);

        // Snap to closest route vertex to calculate real polyline remaining distance
        const coords = route.coordinates;
        let closestIdx = 0;
        if (coords && coords.length > 0) {
          let bestDist = Infinity;
          for (let i = 0; i < coords.length; i++) {
            const d = calculateHaversineKm(curLat, curLon, coords[i][0], coords[i][1]);
            if (d < bestDist) {
              bestDist = d;
              closestIdx = i;
            }
          }
          setCurrentCoordIndex(closestIdx);
          const remKm = Number(computePolylineRemainingKm(coords, closestIdx, curLat, curLon).toFixed(1));
          setRemainingDistKm(remKm);
          const fallbackAvgSpeed = route.durationMinutes > 0 ? (route.distanceKm / (route.durationMinutes / 60)) : 45;
          const effSpeed = speed > 2 ? speed : Math.max(isWalkingRoute ? 4.5 : 32, fallbackAvgSpeed);
          setRemainingDurationMin(Math.max(1, Math.round((remKm / effSpeed) * 60)));

          const totalPolyKm = cumulativeCoordDistKm[cumulativeCoordDistKm.length - 1] || route.distanceKm;
          const traveledM = Math.max(0, (cumulativeCoordDistKm[closestIdx] || 0) * 1000);
          const scaleRatio = totalPolyKm > 0 ? (cumulativeStepEndMeters[cumulativeStepEndMeters.length - 1] || totalPolyKm * 1000) / (totalPolyKm * 1000) : 1;
          const scaledTraveledM = traveledM * scaleRatio;
          const matchedStep = cumulativeStepEndMeters.findIndex(endM => endM >= scaledTraveledM);
          const nextStep = matchedStep >= 0 ? matchedStep : Math.max(0, (route.steps?.length || 1) - 1);
          if (nextStep !== activeStepRef.current) {
            activeStepRef.current = nextStep;
            setActiveStepIndex(nextStep);
            const stepText = route.steps[nextStep]?.instruction;
            if (stepText) speakVoice(stepText);
          }
        }

        // Check Sacred POIs along the way
        checkSacredPois(curLat, curLon);
      },
      (err) => {
        setGpsStatus('error');
        const msg =
          err.code === 1
            ? language === 'or'
              ? 'GPS ଅନୁମତି ପ୍ରତ୍ୟାଖ୍ୟାନ ହୋଇଛି। ବ୍ରାଉଜର୍ ସେଟିଂରେ ଲୋକେସନ୍ ଅନୁମତି ଦିଅନ୍ତୁ ବା ସିମୁଲେସନ୍ ଚଲାନ୍ତୁ।'
              : language === 'hi'
              ? 'GPS अनुमति अस्वीकृत हुई। लोकेशन चालू करें या सिमुलेशन मोड चलाएँ।'
              : 'Location permission denied. Enable GPS or switch to Simulation.'
            : language === 'or'
            ? 'GPS ସଙ୍କେତ ମିଳୁନାହିଁ। ସିମୁଲେସନ୍ ମୋଡ୍‌ରେ ରୁଟ୍ ଦେଖିପାରିବେ।'
            : language === 'hi'
            ? 'GPS सिग्नल उपलब्ध नहीं है। आप सिमुलेशन मोड चला सकते हैं।'
            : 'GPS signal unavailable. You can preview the route in Simulation Mode.';
        setGpsErrorMsg(msg);
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [localSimMode, route, language, cumulativeCoordDistKm, cumulativeStepEndMeters, isWalkingRoute]);

  // 2. SIMULATED TEST-DRIVE ENGINE (curvature & mode-aware animation along real road coordinates)
  useEffect(() => {
    if (!localSimMode || isPaused) return;
    const coords = route.coordinates;
    if (!coords || coords.length < 2) return;

    const intervalMs = Math.max(120, Math.round(400 / simulationSpeed));
    const routeAvgSpeed =
      route.durationMinutes > 0
        ? route.distanceKm / (route.durationMinutes / 60)
        : isWalkingRoute
        ? 4.8
        : 52;
    const baseSpeed = isWalkingRoute
      ? Math.max(3.8, Math.min(6.2, routeAvgSpeed))
      : Math.max(28, Math.min(72, routeAvgSpeed));

    const timer = setInterval(() => {
      setCurrentCoordIndex((prevIndex) => {
        const nextIndex = prevIndex + 1;
        if (nextIndex >= coords.length) {
          clearInterval(timer);
          setCurrentSpeedKmh(0);
          speakVoice(
            language === 'or'
              ? 'ଆପଣ ନିଜ ପବିତ୍ର ଗନ୍ତବ୍ୟ ସ୍ଥଳରେ ପହଞ୍ଚିଗଲେ!'
              : language === 'hi'
              ? 'आप अपने पवित्र गंतव्य पर पहुंच गए हैं!'
              : 'You have arrived at your sacred destination!'
          );
          return prevIndex;
        }

        const p1 = coords[prevIndex];
        const p2 = coords[nextIndex];
        const heading = calculateBearingDegrees(p1[0], p1[1], p2[0], p2[1]);

        // Curvature-aware road speed (slower around bends)
        let turnFactor = 1.0;
        if (prevIndex > 0) {
          const p0 = coords[prevIndex - 1];
          const prevHeading = calculateBearingDegrees(p0[0], p0[1], p1[0], p1[1]);
          const turnDeg = Math.abs(((heading - prevHeading + 540) % 360) - 180);
          turnFactor = Math.max(0.5, 1 - turnDeg / 150);
        }
        const realisticSpeed = isWalkingRoute
          ? Number((baseSpeed * turnFactor).toFixed(1))
          : Math.round(baseSpeed * turnFactor);
        setCurrentSpeedKmh(realisticSpeed);

        const newPos = { lat: p2[0], lon: p2[1], heading };
        setVehiclePos(newPos);
        onVehiclePositionUpdate(newPos);

        // Update remaining polyline distance and ETA
        const remKm = Number(computePolylineRemainingKm(coords, nextIndex, p2[0], p2[1]).toFixed(1));
        const effSpeed = Math.max(isWalkingRoute ? 4.2 : 25, baseSpeed);
        const remMins = Math.max(0, Math.round((remKm / effSpeed) * 60));
        setRemainingDistKm(remKm);
        setRemainingDurationMin(remMins);

        // Advance maneuver step by distance traveled
        const totalPolyKm = cumulativeCoordDistKm[cumulativeCoordDistKm.length - 1] || route.distanceKm;
        const traveledKm = cumulativeCoordDistKm[nextIndex] || 0;
        const totalStepM = cumulativeStepEndMeters[cumulativeStepEndMeters.length - 1] || totalPolyKm * 1000;
        const traveledM = totalPolyKm > 0 ? (traveledKm / totalPolyKm) * totalStepM : 0;
        const matchedStep = cumulativeStepEndMeters.findIndex(endM => endM >= traveledM);
        const currentStep = matchedStep >= 0 ? matchedStep : Math.max(0, (route.steps?.length || 1) - 1);
        if (currentStep !== activeStepRef.current) {
          activeStepRef.current = currentStep;
          setActiveStepIndex(currentStep);
          const stepText = route.steps[currentStep]?.instruction;
          if (stepText) {
            speakVoice(stepText);
          }
        }

        // Check for passing Sacred POIs
        checkSacredPois(p2[0], p2[1]);

        return nextIndex;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [localSimMode, isPaused, simulationSpeed, route, language, cumulativeCoordDistKm, cumulativeStepEndMeters, isWalkingRoute]);

  // Sacred POI Proximity Detection
  const checkSacredPois = (lat: number, lon: number) => {
    for (const poi of SACRED_HIGHWAY_POIS) {
      const dist = calculateHaversineKm(lat, lon, poi.lat, poi.lon);
      if (dist <= poi.radiusKm) {
        if (!activeAlertRef.current || activeAlertRef.current.nameOr !== poi.nameOr) {
          activeAlertRef.current = poi;
          setActiveSacredAlert(poi);
          const localizedName =
            language === 'or' ? poi.nameOr : language === 'hi' ? poi.nameHi : poi.nameEn;
          const alertVoice =
            language === 'or'
              ? `ଆପଣ ${localizedName} ଅତିକ୍ରମ କରୁଛନ୍ତି।`
              : language === 'hi'
              ? `आप ${localizedName} के समीप से गुजर रहे हैं।`
              : `Passing ${localizedName}.`;
          speakVoice(alertVoice);
        }
        return;
      }
    }
  };

  // Real remaining distance to the next turn/maneuver in meters
  const distToNextManeuverM = useMemo(() => {
    const totalStepM = cumulativeStepEndMeters[cumulativeStepEndMeters.length - 1] || route.distanceKm * 1000;
    const totalPolyKm = cumulativeCoordDistKm[cumulativeCoordDistKm.length - 1] || route.distanceKm;
    const polyTraveledKm = cumulativeCoordDistKm[currentCoordIndex] || Math.max(0, route.distanceKm - remainingDistKm);
    const traveledM = totalPolyKm > 0 ? (polyTraveledKm / totalPolyKm) * totalStepM : 0;
    const stepTargetM = cumulativeStepEndMeters[activeStepIndex] ?? totalStepM;
    return Math.max(0, Math.round(stepTargetM - traveledM));
  }, [cumulativeStepEndMeters, cumulativeCoordDistKm, currentCoordIndex, remainingDistKm, activeStepIndex, route.distanceKm]);

  const formattedNextTurnDist = useMemo(() => {
    if (distToNextManeuverM >= 1000) {
      const kmVal = (distToNextManeuverM / 1000).toFixed(1);
      const unit = language === 'or' ? 'କି.ମି.' : language === 'hi' ? 'किमी' : 'km';
      return `${formatNumber(kmVal)} ${unit}`;
    }
    const roundedM = distToNextManeuverM > 0 ? Math.max(10, Math.round(distToNextManeuverM / 10) * 10) : 0;
    const unit = language === 'or' ? 'ମିଟର' : language === 'hi' ? 'मीटर' : 'm';
    return `${formatNumber(roundedM)} ${unit}`;
  }, [distToNextManeuverM, language, formatNumber]);

  // ETA Clock Time (localized format)
  const etaClockTime = useMemo(() => {
    const arrivalDate = new Date(Date.now() + remainingDurationMin * 60000);
    const raw = arrivalDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    return formatTime(raw);
  }, [remainingDurationMin, formatTime]);

  // Current Maneuver Instruction
  const currentInstruction =
    route.steps[activeStepIndex]?.instruction ||
    (language === 'or'
      ? 'ରାଜପଥ ଦେଇ ସିଧା ଆଗକୁ ବଢ଼ନ୍ତୁ'
      : language === 'hi'
      ? 'राजमार्ग पर सीधे आगे बढ़ें'
      : 'Continue straight on highway');

  return (
    <div className="pointer-events-none absolute inset-0 z-[1001] flex flex-col justify-between p-3 sm:p-4 select-none">
      {/* ================= TOP MANEUVER HUD BANNER ================= */}
      <div className="pointer-events-auto flex flex-col items-center gap-2">
        <div className="w-full max-w-xl bg-cosmic-950/95 border-2 border-emerald-500/60 rounded-3xl p-3 sm:p-4 shadow-2xl backdrop-blur-2xl text-white animate-in slide-in-from-top duration-300">
          <div className="flex items-center justify-between gap-3">
            {/* Maneuver Arrow, Compass Bearing & Distance Badge */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-3 bg-gradient-to-tr from-emerald-600 to-teal-500 rounded-2xl text-slate-950 shadow-lg shadow-emerald-500/30 flex items-center justify-center shrink-0">
                {currentInstruction.includes('ବାମ') || currentInstruction.includes('बाएं') || currentInstruction.toLowerCase().includes('left') ? (
                  <CornerUpLeft className="w-6 h-6 stroke-[2.5]" />
                ) : currentInstruction.includes('ଡାହାଣ') || currentInstruction.includes('दाएं') || currentInstruction.toLowerCase().includes('right') ? (
                  <CornerUpRight className="w-6 h-6 stroke-[2.5]" />
                ) : (
                  <ArrowUp className="w-6 h-6 stroke-[2.5]" />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xl sm:text-2xl font-black font-mono tracking-tight text-white">
                    {formattedNextTurnDist}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-mono font-bold">
                    <Compass className="w-3 h-3" />
                    <span>{formatNumber(Math.round(vehiclePos.heading))}°</span>
                  </span>
                </div>
                <span className="text-xs sm:text-sm font-bold text-emerald-300 block line-clamp-1">
                  {currentInstruction}
                </span>
                <span className="text-[10px] text-slate-400 font-mono block">
                  {language === 'or'
                    ? 'ଅଫ୍‌ଲାଇନ୍ GPS କମ୍ପାସ୍ ଓ ଦୂରତା ଟ୍ରାକର୍'
                    : language === 'hi'
                    ? 'ऑफ़लाइन GPS कम्पास व दूरी ट्रैकर'
                    : 'Offline GPS Compass & Distance Tracker'}
                </span>
              </div>
            </div>

            {/* Live Navigation Mode Badge & Controls */}
            <div className="flex items-center gap-1.5">
              {localSimMode && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  🎮 {language === 'or' ? 'ମାର୍ଗ ପୂର୍ବାବଲୋକନ' : language === 'hi' ? 'मार्ग पूर्वावलोकन' : 'Route Preview'}
                </span>
              )}
              <button
                type="button"
                onClick={() => setIsVoiceEnabled(!isVoiceEnabled)}
                className={`p-2 rounded-xl border transition-all cursor-pointer ${
                  isVoiceEnabled
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                    : 'bg-slate-800/80 text-slate-400 border-slate-700'
                }`}
                title={isVoiceEnabled ? 'Mute Voice' : 'Enable Voice'}
              >
                {isVoiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-rose-950/80 text-rose-300 border border-rose-500/40 hover:bg-rose-900 cursor-pointer transition-all"
                title="Exit Navigation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* GPS Error Alert Banner with Google Maps + Simulation Fallback */}
          {!localSimMode && gpsStatus === 'error' && gpsErrorMsg && (
            <div className="mt-2.5 pt-2 border-t border-rose-500/30 flex flex-wrap items-center justify-between gap-2 text-xs bg-rose-950/50 p-2 rounded-xl border">
              <div className="flex items-center gap-2 text-rose-200 flex-1 min-w-0">
                <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                <span className="leading-snug">{gpsErrorMsg}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={route.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950 font-black text-[10px] whitespace-nowrap hover:bg-emerald-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Google Maps</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setLocalSimMode(true);
                    setGpsStatus('locked');
                    setGpsErrorMsg(null);
                    setIsPaused(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold text-[10px] whitespace-nowrap hover:bg-amber-400 cursor-pointer"
                >
                  🎮 {language === 'or' ? 'ପୂର୍ବାବଲୋକନ' : language === 'hi' ? 'पूर्वावलोकन' : 'Preview'}
                </button>
              </div>
            </div>
          )}

          {/* Sacred Highway Waypoint Alert Notification */}
          {activeSacredAlert && (
            <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center gap-2 text-xs bg-amber-950/40 p-2 rounded-xl border border-amber-500/30 animate-in fade-in">
              <Sparkles className="w-4 h-4 text-amber-400 flex-shrink-0 animate-pulse" />
              <div>
                <span className="font-bold text-amber-300 block font-serif">
                  🚩 {language === 'or' ? activeSacredAlert.nameOr : language === 'hi' ? activeSacredAlert.nameHi : activeSacredAlert.nameEn}
                </span>
                <span className="text-[10px] text-slate-300 block">
                  {language === 'or' ? activeSacredAlert.significanceOr : language === 'hi' ? activeSacredAlert.significanceHi : activeSacredAlert.significanceEn}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ================= BOTTOM DASHBOARD (Speedometer, ETA & Controls) ================= */}
      <div className="pointer-events-auto flex flex-col items-center gap-2">
        <div className="w-full max-w-xl bg-cosmic-950/95 border-2 border-cosmic-gold/50 rounded-3xl p-3 sm:p-4 shadow-2xl backdrop-blur-2xl text-white">
          <div className="grid grid-cols-3 gap-2 items-center text-center">
            {/* 1. Live Speedometer */}
            <div className="bg-cosmic-900/80 p-2.5 rounded-2xl border border-slate-800">
              <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest block flex items-center justify-center gap-1">
                <Gauge className="w-3 h-3 text-cyan-400" />
                <span>{language === 'or' ? 'ବେଗ' : language === 'hi' ? 'गति' : 'Speed'}</span>
              </span>
              <span className="text-xl sm:text-2xl font-black font-mono text-cyan-300 block mt-0.5">
                {formatNumber(currentSpeedKmh)}{' '}
                <span className="text-[10px] font-normal text-slate-400">
                  {language === 'or' ? 'କି.ମି./ଘ.' : language === 'hi' ? 'किमी/घं' : 'km/h'}
                </span>
              </span>
            </div>

            {/* 2. Remaining Distance */}
            <div className="bg-cosmic-900/80 p-2.5 rounded-2xl border border-cosmic-gold/40">
              <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest block flex items-center justify-center gap-1">
                <Milestone className="w-3 h-3 text-cosmic-gold" />
                <span>{language === 'or' ? 'ବାକି ଦୂରତା' : language === 'hi' ? 'शेष दूरी' : 'Distance Left'}</span>
              </span>
              <span className="text-xl sm:text-2xl font-black font-mono text-cosmic-gold block mt-0.5">
                {formatNumber(remainingDistKm)}{' '}
                <span className="text-[10px] font-normal text-slate-400">
                  {language === 'or' ? 'କି.ମି.' : language === 'hi' ? 'किमी' : 'KM'}
                </span>
              </span>
            </div>

            {/* 3. Live ETA Clock */}
            <div className="bg-cosmic-900/80 p-2.5 rounded-2xl border border-emerald-500/40">
              <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest block flex items-center justify-center gap-1">
                <Clock className="w-3 h-3 text-emerald-400" />
                <span>{language === 'or' ? 'ପହଞ୍ଚିବା ସମୟ' : language === 'hi' ? 'पहुंचने का समय' : 'Arrival Time'}</span>
              </span>
              <span className="text-base sm:text-lg font-black font-sans text-emerald-300 block mt-0.5">
                {etaClockTime}
              </span>
              <span className="text-[9px] text-slate-400 block font-mono">
                {formatNumber(formatDurationHuman(remainingDurationMin, language)[language === 'or' ? 'or' : language === 'hi' ? 'hi' : 'en'])}
              </span>
            </div>
          </div>

          {/* Navigation Action Buttons (Controls, Prominent Google Maps CTA, Exit) */}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-slate-800">
            {localSimMode ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsPaused(!isPaused)}
                  className="px-2.5 py-1.5 rounded-xl bg-cosmic-900 border border-slate-700 text-xs font-bold text-slate-200 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  {isPaused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5 text-amber-400" />}
                  <span>{isPaused ? (language === 'or' ? 'ଆଗକୁ ଚଲାନ୍ତୁ' : language === 'hi' ? 'चलाएं' : 'Resume') : (language === 'or' ? 'ରଖନ୍ତୁ' : language === 'hi' ? 'रोकें' : 'Pause')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSimulationSpeed(simulationSpeed === 1 ? 2 : simulationSpeed === 2 ? 4 : 1)}
                  className="px-2.5 py-1.5 rounded-xl bg-cosmic-900 border border-slate-700 text-xs font-bold text-cosmic-gold hover:text-white flex items-center gap-1 cursor-pointer"
                  title="Change preview speed"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>{formatNumber(simulationSpeed)}x {language === 'or' ? 'ବେଗ' : language === 'hi' ? 'गति' : 'Speed'}</span>
                </button>
              </div>
            ) : (
              <div className={`flex items-center gap-1.5 text-xs font-bold ${
                gpsStatus === 'locked' ? 'text-emerald-400' : gpsStatus === 'searching' ? 'text-amber-300' : 'text-rose-400'
              }`}>
                <span className={`w-2 h-2 rounded-full ${
                  gpsStatus === 'locked' ? 'bg-emerald-400 animate-ping' : gpsStatus === 'searching' ? 'bg-amber-400 animate-pulse' : 'bg-rose-500'
                }`} />
                <span>
                  {gpsStatus === 'locked'
                    ? (language === 'or' ? 'ଅଫ୍‌ଲାଇନ୍ GPS ସକ୍ରିୟ' : language === 'hi' ? 'ऑफ़लाइन जीपीएस सक्रिय' : 'Offline GPS Locked')
                    : gpsStatus === 'searching'
                    ? (language === 'or' ? 'GPS ସଙ୍କେତ ଖୋଜୁଛି...' : language === 'hi' ? 'जीपीएस सिग्नल खोज रहा है...' : 'Searching GPS Signal...')
                    : (language === 'or' ? 'GPS ତ୍ରୁଟି' : language === 'hi' ? 'जीपीएस त्रुटि' : 'GPS Unavailable')}
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5 ml-auto">
              <a
                href={route.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl font-black bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 text-xs shadow-lg border border-white/80 inline-flex items-center gap-1.5 cursor-pointer transition-all"
                title="Open turn-by-turn road navigation in Google Maps"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>
                  {language === 'or'
                    ? 'Google Maps ଖୋଲନ୍ତୁ'
                    : language === 'hi'
                    ? 'Google Maps खोलें'
                    : 'Open in Google Maps'}
                </span>
                <ExternalLink className="w-3 h-3" />
              </a>

              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-rose-600/30 transition-all cursor-pointer flex items-center gap-1"
              >
                <span>🛑 {language === 'or' ? 'ସମାପ୍ତ' : language === 'hi' ? 'समाप्त' : 'End'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
