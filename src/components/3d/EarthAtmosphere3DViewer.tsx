import { getSafePixelRatio } from '../../core/ui/appearance';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { loadRealPlanetTexture, loadEarthCloudsTexture } from './planetTextures';
import { useI18n } from '../../localization/i18n';
import { RotateCw, Compass, Eye, Sparkles, Layers, Rocket } from 'lucide-react';

interface EarthAtmosphere3DViewerProps {
  currentAltKm: number;
  selectedLayerId?: string;
  onSelectMilestone?: (altKm: number) => void;
}

export const EarthAtmosphere3DViewer: React.FC<EarthAtmosphere3DViewerProps> = ({
  currentAltKm,
  selectedLayerId = 'troposphere',
  onSelectMilestone
}) => {
  const { language, formatNumber } = useI18n();
  const tr = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const mountRef = useRef<HTMLDivElement>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [cameraMode, setCameraMode] = useState<'global' | 'vehicle'>('global');
  const [showShells, setShowShells] = useState(true);
  const [showAuroras, setShowAuroras] = useState(true);

  // References for live updates without WebGL scene rebuild
  const sceneRef = useRef<{
    vehicleGroup?: THREE.Group;
    shellsGroup?: THREE.Group;
    aurorasGroup?: THREE.Group;
    tropoMat?: THREE.MeshBasicMaterial;
    stratoMat?: THREE.MeshBasicMaterial;
    mesoMat?: THREE.MeshBasicMaterial;
    thermoMat?: THREE.MeshBasicMaterial;
    vehicleMeshes?: {
      ground: THREE.Object3D;
      jet: THREE.Object3D;
      balloon: THREE.Object3D;
      meteor: THREE.Object3D;
      rocket: THREE.Object3D;
      iss: THREE.Object3D;
    };
    cloudsMesh?: THREE.Mesh;
    earthMesh?: THREE.Mesh;
    beaconLine?: THREE.Line;
    altitudeRing?: THREE.Mesh;
    camera?: THREE.PerspectiveCamera;
  }>({});

  const currentAltRef = useRef(currentAltKm);
  currentAltRef.current = currentAltKm;

  const selectedLayerRef = useRef(selectedLayerId);
  selectedLayerRef.current = selectedLayerId;

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  const cameraModeRef = useRef(cameraMode);
  cameraModeRef.current = cameraMode;

  const showShellsRef = useRef(showShells);
  showShellsRef.current = showShells;

  const showAurorasRef = useRef(showAuroras);
  showAurorasRef.current = showAuroras;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 340;

    // Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.2, 3.8);
    camera.lookAt(0, 0, 0);
    sceneRef.current.camera = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(getSafePixelRatio(2));
    while (container.firstChild) container.removeChild(container.firstChild);
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.95);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffffff, 1.8);
    sunLight.position.set(6, 3, 5);
    scene.add(sunLight);

    const atmosphereLight = new THREE.PointLight(0x38bdf8, 1.5, 12);
    atmosphereLight.position.set(0, 2, 0);
    scene.add(atmosphereLight);

    // Master Globe Group with Earth 23.44° Axial Tilt
    const globeGroup = new THREE.Group();
    globeGroup.rotation.z = (23.44 * Math.PI) / 180;

    // 1. Earth Solid Surface Sphere (r = 1.0)
    const earthTexture = loadRealPlanetTexture('Earth');
    const earthGeo = new THREE.SphereGeometry(1.0, 64, 64);
    const earthMat = new THREE.MeshStandardMaterial({
      map: earthTexture,
      roughness: 0.65,
      metalness: 0.1
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    globeGroup.add(earthMesh);
    sceneRef.current.earthMesh = earthMesh;

    // 2. Earth Realistic Cloud Layer (r = 1.012)
    const cloudsTexture = loadEarthCloudsTexture();
    const cloudsGeo = new THREE.SphereGeometry(1.012, 64, 64);
    const cloudsMat = new THREE.MeshStandardMaterial({
      map: cloudsTexture,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending
    });
    const cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
    globeGroup.add(cloudsMesh);
    sceneRef.current.cloudsMesh = cloudsMesh;

    // 3. Concentric Atmospheric Layer Shells
    // Scale: Earth radius R = 6,371 km mapped to r = 1.0.
    // For educational visibility, atmospheric altitude is scaled logarithmically so 12 km, 50 km, 85 km, 100 km, 400 km are distinctly visible.
    const getScaledRadius = (altKm: number) => {
      // 0 km -> 1.0
      // 12 km -> 1.06
      // 50 km -> 1.15
      // 85 km -> 1.25
      // 100 km (Kármán) -> 1.30
      // 408 km (ISS) -> 1.55
      // 600 km -> 1.70
      const safeAlt = Math.max(0, Number.isFinite(altKm) ? altKm : 0);
      return 1.0 + Math.min(0.7, Math.pow(safeAlt / 600, 0.45) * 0.7);
    };

    // 3. Concentric Atmospheric Layer Shells (Always constructed; toggled cleanly via refs)
    const shellsGroup = new THREE.Group();

    const tropoGeo = new THREE.SphereGeometry(getScaledRadius(12), 48, 48);
    const tropoMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: selectedLayerRef.current === 'troposphere' ? 0.28 : 0.08,
      side: THREE.BackSide
    });
    shellsGroup.add(new THREE.Mesh(tropoGeo, tropoMat));
    sceneRef.current.tropoMat = tropoMat;

    const stratoGeo = new THREE.SphereGeometry(getScaledRadius(50), 48, 48);
    const stratoMat = new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: selectedLayerRef.current === 'stratosphere' ? 0.25 : 0.07,
      side: THREE.BackSide
    });
    shellsGroup.add(new THREE.Mesh(stratoGeo, stratoMat));
    sceneRef.current.stratoMat = stratoMat;

    const mesoGeo = new THREE.SphereGeometry(getScaledRadius(85), 48, 48);
    const mesoMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: selectedLayerRef.current === 'mesosphere' ? 0.25 : 0.06,
      side: THREE.BackSide
    });
    shellsGroup.add(new THREE.Mesh(mesoGeo, mesoMat));
    sceneRef.current.mesoMat = mesoMat;

    const karmanR = getScaledRadius(100);
    const karmanGeo = new THREE.RingGeometry(karmanR - 0.005, karmanR + 0.005, 64);
    const karmanMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6
    });
    const karmanMesh = new THREE.Mesh(karmanGeo, karmanMat);
    karmanMesh.rotation.x = Math.PI * 0.5;
    shellsGroup.add(karmanMesh);

    const thermoGeo = new THREE.SphereGeometry(getScaledRadius(450), 48, 48);
    const thermoMat = new THREE.MeshBasicMaterial({
      color: 0xec4899,
      transparent: true,
      opacity: selectedLayerRef.current === 'thermosphere' ? 0.22 : 0.04,
      side: THREE.BackSide
    });
    shellsGroup.add(new THREE.Mesh(thermoGeo, thermoMat));
    sceneRef.current.thermoMat = thermoMat;

    shellsGroup.visible = showShellsRef.current;
    globeGroup.add(shellsGroup);
    sceneRef.current.shellsGroup = shellsGroup;

    // 4. Polar Auroras (Always constructed; toggled cleanly via refs)
    const aurorasGroup = new THREE.Group();
    const auroraGeo = new THREE.RingGeometry(0.35, 0.52, 48);
    const auroraMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending
    });
    const northAurora = new THREE.Mesh(auroraGeo, auroraMat);
    northAurora.position.y = 0.95;
    northAurora.rotation.x = Math.PI * 0.5;
    aurorasGroup.add(northAurora);

    const southAurora = new THREE.Mesh(auroraGeo, auroraMat);
    southAurora.position.y = -0.95;
    southAurora.rotation.x = Math.PI * 0.5;
    aurorasGroup.add(southAurora);

    aurorasGroup.visible = showAurorasRef.current;
    globeGroup.add(aurorasGroup);
    sceneRef.current.aurorasGroup = aurorasGroup;

    // 5. Active Flight Vehicle / Probe Group (All 6 regime meshes pre-built once)
    const vehicleGroup = new THREE.Group();
    const initAlt = currentAltRef.current || 0;
    const vehR = getScaledRadius(initAlt);
    vehicleGroup.position.set(0, vehR, 0);

    const groundPin = new THREE.Mesh(
      new THREE.ConeGeometry(0.04, 0.1, 8),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669 })
    );
    groundPin.rotation.x = Math.PI;
    vehicleGroup.add(groundPin);

    const jetGroup = new THREE.Group();
    const jetMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.8, roughness: 0.2 });
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 12), jetMat);
    fuselage.rotation.z = Math.PI * 0.5;
    jetGroup.add(fuselage);
    jetGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.005, 0.04), jetMat));
    vehicleGroup.add(jetGroup);

    const balloonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.5 })
    );
    vehicleGroup.add(balloonMesh);

    const meteorGroup = new THREE.Group();
    meteorGroup.add(
      new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.04),
        new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.2 })
      )
    );
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.03, 0.14, 8),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.8 })
    );
    tail.position.y = -0.07;
    meteorGroup.add(tail);
    vehicleGroup.add(meteorGroup);

    const rocketMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.03, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.9, roughness: 0.1 })
    );
    vehicleGroup.add(rocketMesh);

    const issGroup = new THREE.Group();
    issGroup.add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.1, 12),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9 })
      )
    );
    issGroup.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.005, 0.06),
        new THREE.MeshStandardMaterial({
          color: 0x0284c7,
          emissive: 0x0369a1,
          emissiveIntensity: 0.6,
          metalness: 0.9
        })
      )
    );
    vehicleGroup.add(issGroup);

    sceneRef.current.vehicleMeshes = {
      ground: groundPin,
      jet: jetGroup,
      balloon: balloonMesh,
      meteor: meteorGroup,
      rocket: rocketMesh,
      iss: issGroup
    };

    // Glowing Halo Beacon around the vehicle
    const beaconGeo = new THREE.RingGeometry(0.07, 0.09, 32);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9
    });
    const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
    beaconMesh.rotation.x = Math.PI * 0.5;
    vehicleGroup.add(beaconMesh);

    globeGroup.add(vehicleGroup);
    sceneRef.current.vehicleGroup = vehicleGroup;

    // 6. Vertical Altitude Laser Line connecting Earth surface to Vehicle
    const linePoints = [new THREE.Vector3(0, 1.0, 0), new THREE.Vector3(0, vehR, 0)];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
    const lineMat = new THREE.LineDashedMaterial({
      color: 0x38bdf8,
      dashSize: 0.04,
      gapSize: 0.02
    });
    const beaconLine = new THREE.Line(lineGeo, lineMat);
    beaconLine.computeLineDistances();
    globeGroup.add(beaconLine);
    sceneRef.current.beaconLine = beaconLine;

    scene.add(globeGroup);

    // Mouse / Touch Drag Orbit
    let isDragging = false;
    let prevMouse = { x: 0, y: 0 };
    let rotY = 0.2;
    let rotX = 0.15;

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      prevMouse = { x: e.clientX, y: e.clientY };
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevMouse.x;
      const dy = e.clientY - prevMouse.y;
      rotY += dx * 0.01;
      rotX += dy * 0.01;
      rotX = Math.max(-1.1, Math.min(1.1, rotX));
      prevMouse = { x: e.clientX, y: e.clientY };
    };
    const onMouseUp = () => {
      isDragging = false;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    // Touch events
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        isDragging = true;
        prevMouse = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!isDragging || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - prevMouse.x;
      const dy = e.touches[0].clientY - prevMouse.y;
      rotY += dx * 0.01;
      rotX += dy * 0.01;
      rotX = Math.max(-1.1, Math.min(1.1, rotX));
      prevMouse = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchEnd = () => {
      isDragging = false;
    };
    domEl.addEventListener('touchstart', onTouchStart, { passive: true });
    domEl.addEventListener('touchmove', onTouchMove, { passive: true });
    domEl.addEventListener('touchend', onTouchEnd);

    // Animation Loop
    let animId: number;
    let clock = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      clock += 0.02;

      const currentAlt = currentAltRef.current || 0;
      const currentVehR = getScaledRadius(currentAlt);
      const layer = selectedLayerRef.current;

      if (sceneRef.current.shellsGroup) {
        sceneRef.current.shellsGroup.visible = showShellsRef.current;
      }
      if (sceneRef.current.aurorasGroup) {
        sceneRef.current.aurorasGroup.visible = showAurorasRef.current;
      }
      if (sceneRef.current.tropoMat) sceneRef.current.tropoMat.opacity = layer === 'troposphere' ? 0.28 : 0.08;
      if (sceneRef.current.stratoMat) sceneRef.current.stratoMat.opacity = layer === 'stratosphere' ? 0.25 : 0.07;
      if (sceneRef.current.mesoMat) sceneRef.current.mesoMat.opacity = layer === 'mesosphere' ? 0.25 : 0.06;
      if (sceneRef.current.thermoMat) sceneRef.current.thermoMat.opacity = layer === 'thermosphere' ? 0.22 : 0.04;

      const vm = sceneRef.current.vehicleMeshes;
      if (vm) {
        vm.ground.visible = currentAlt <= 9;
        vm.jet.visible = currentAlt > 9 && currentAlt <= 20;
        vm.balloon.visible = currentAlt > 20 && currentAlt <= 50;
        vm.meteor.visible = currentAlt > 50 && currentAlt <= 95;
        vm.rocket.visible = currentAlt > 95 && currentAlt <= 200;
        vm.iss.visible = currentAlt > 200;
      }

      if (vehicleGroup) {
        vehicleGroup.position.set(0, currentVehR, 0);
      }

      if (beaconLine) {
        const linePoints = [new THREE.Vector3(0, 1.0, 0), new THREE.Vector3(0, currentVehR, 0)];
        beaconLine.geometry.setFromPoints(linePoints);
        beaconLine.computeLineDistances();
      }

      if (autoRotateRef.current && !isDragging) {
        rotY += 0.003;
      }

      // Rotate clouds slightly faster than earth
      if (cloudsMesh) {
        cloudsMesh.rotation.y += 0.0008;
      }

      // Pulse beacon ring
      if (beaconMesh) {
        const s = 1.0 + Math.sin(clock * 3) * 0.15;
        beaconMesh.scale.set(s, s, s);
      }

      // Camera position
      if (cameraModeRef.current === 'vehicle' && vehicleGroup) {
        // Cockpit / Follow probe camera
        camera.position.x = 0.4;
        camera.position.y = currentVehR + 0.35;
        camera.position.z = 0.8;
        camera.lookAt(0, currentVehR, 0);
      } else {
        const radius = 3.8;
        camera.position.x = radius * Math.sin(rotY) * Math.cos(rotX);
        camera.position.y = radius * Math.sin(rotX);
        camera.position.z = radius * Math.cos(rotY) * Math.cos(rotX);
        camera.lookAt(0, 0, 0);
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      domEl.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      domEl.removeEventListener('touchstart', onTouchStart);
      domEl.removeEventListener('touchmove', onTouchMove);
      domEl.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('resize', handleResize);
      
      scene.traverse((obj: any) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m: any) => { if (m.map) m.map.dispose(); m.dispose(); });
          else { if (obj.material.map) obj.material.map.dispose(); obj.material.dispose(); }
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      
      if (container.contains(domEl)) {
        container.removeChild(domEl);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[360px] sm:h-[400px] rounded-3xl overflow-hidden bg-gradient-to-b from-[#020617] via-[#050b1a] to-[#020617] border-2 border-slate-800/90 shadow-2xl flex flex-col justify-between group">
      {/* 3D WebGL Canvas */}
      <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* Top Overlay: Controls & Live Altitude Badge */}
      <div className="relative z-10 flex flex-wrap items-center justify-between p-3 sm:p-4 gap-2 pointer-events-none">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono font-bold px-3 py-1 rounded-full bg-sky-500/20 border border-sky-500/40 text-sky-300 backdrop-blur-md flex items-center gap-1.5 shadow-lg">
            <Compass className="w-3.5 h-3.5 text-sky-400" />
            {tr('3D ବାୟୁମଣ୍ଡଳୀୟ ଉଡ଼ାଣ ସିମୁଲେଟର୍', '3D वायुमंडलीय उड़ान सिम्युलेटर', '3D Atmospheric Flight Simulator')}
          </span>

          <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 backdrop-blur-md flex items-center gap-1 animate-pulse">
            <Rocket className="w-3 h-3 text-emerald-400" />
            {tr('ଉଚ୍ଚତା:', 'ऊँचाई:', 'Alt:')} {formatNumber(currentAltKm.toFixed(1))} km
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {/* Camera View Mode */}
          <button
            type="button"
            onClick={() => setCameraMode(cameraMode === 'global' ? 'vehicle' : 'global')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-mono font-bold border backdrop-blur-md transition-all flex items-center gap-1 cursor-pointer ${
              cameraMode === 'vehicle'
                ? 'bg-sky-500 text-cosmic-950 border-white shadow-lg'
                : 'bg-slate-900/80 hover:bg-slate-800 text-slate-200 border-slate-700'
            }`}
            title={tr('ଗ୍ଲୋବାଲ୍ ଓ ପ୍ରୋବ୍ କ୍ୟାମେରା ବଦଳାନ୍ତୁ', 'ग्लोबल व यान कैमरा बदलें', 'Toggle Global Orbit vs Probe Follow Camera')}
          >
            <Eye className="w-3 h-3" />
            <span>{cameraMode === 'vehicle' ? tr('ଯାନ ଦୃଶ୍ୟ', 'यान दृश्य', 'Vehicle View') : tr('ବିଶ୍ୱ କକ୍ଷପଥ', 'वैश्विक ऑर्बिट', 'Global Orbit')}</span>
          </button>

          {/* Toggle Atmosphere Shells */}
          <button
            type="button"
            onClick={() => setShowShells(!showShells)}
            className={`px-2 py-1 rounded-xl text-[10px] font-mono font-bold border backdrop-blur-md transition-all flex items-center gap-1 cursor-pointer ${
              showShells
                ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                : 'bg-slate-900/80 text-slate-400 border-slate-700'
            }`}
            title={tr('ବାୟୁମଣ୍ଡଳ ସ୍ତର ଦେଖାନ୍ତୁ/ଲୁଚାନ୍ତୁ', 'वायुमंडलीय परतें दिखाएँ/छिपाएँ', 'Toggle Atmosphere Concentric Shells')}
          >
            <Layers className="w-3 h-3" />
          </button>

          {/* Toggle Aurora Curtains */}
          <button
            type="button"
            onClick={() => setShowAuroras(!showAuroras)}
            className={`px-2 py-1 rounded-xl text-[10px] font-mono font-bold border backdrop-blur-md transition-all flex items-center gap-1 cursor-pointer ${
              showAuroras
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-900/80 text-slate-400 border-slate-700'
            }`}
            title={tr('ଧ୍ରୁବୀୟ ମେରୁପ୍ରଭା (ଅରୋରା)', 'ध्रुवीय अरोरा', 'Toggle Polar Auroras')}
          >
            <Sparkles className="w-3 h-3 text-emerald-400" />
          </button>

          {/* Auto Spin */}
          <button
            type="button"
            onClick={() => setAutoRotate(!autoRotate)}
            className="px-2 py-1 rounded-xl text-[10px] font-mono font-bold bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-slate-700 backdrop-blur-md transition-all flex items-center gap-1 cursor-pointer"
            title={tr('ସ୍ୱୟଂ ଘୂର୍ଣ୍ଣନ', 'ऑटो रोटेट', 'Toggle Auto Spin')}
          >
            <RotateCw className={`w-3 h-3 text-emerald-400 ${autoRotate ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Bottom Overlay: Altitude Layer Pins */}
      <div className="relative z-10 p-3 sm:p-4 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-transparent flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono pointer-events-auto">
          <button
            type="button"
            onClick={() => onSelectMilestone && onSelectMilestone(8.849)}
            className="px-2 py-1 rounded-lg bg-emerald-950/60 text-emerald-300 border border-emerald-500/30 hover:border-emerald-400 transition-all cursor-pointer"
          >
            🏔️ {tr(`ଏଭରେଷ୍ଟ (${formatNumber('8.85')} km)`, `एवरेस्ट (${formatNumber('8.85')} km)`, 'Everest (8.85 km)')}
          </button>

          <button
            type="button"
            onClick={() => onSelectMilestone && onSelectMilestone(11.5)}
            className="px-2 py-1 rounded-lg bg-sky-950/60 text-sky-300 border border-sky-500/30 hover:border-sky-400 transition-all cursor-pointer"
          >
            ✈️ {tr(`ଜେଟ୍ (${formatNumber('11.5')} km)`, `जेट (${formatNumber('11.5')} km)`, 'Jet (11.5 km)')}
          </button>

          <button
            type="button"
            onClick={() => onSelectMilestone && onSelectMilestone(25)}
            className="px-2 py-1 rounded-lg bg-indigo-950/60 text-indigo-300 border border-indigo-500/30 hover:border-indigo-400 transition-all cursor-pointer"
          >
            🛡️ {tr(`ଓଜୋନ୍ (${formatNumber('25')} km)`, `ओज़ोन (${formatNumber('25')} km)`, 'Ozone (25 km)')}
          </button>

          <button
            type="button"
            onClick={() => onSelectMilestone && onSelectMilestone(80)}
            className="px-2 py-1 rounded-lg bg-purple-950/60 text-purple-300 border border-purple-500/30 hover:border-purple-400 transition-all cursor-pointer"
          >
            ☄️ {tr(`ଉଲ୍‌କା (${formatNumber('80')} km)`, `उल्का (${formatNumber('80')} km)`, 'Meteor (80 km)')}
          </button>

          <button
            type="button"
            onClick={() => onSelectMilestone && onSelectMilestone(100)}
            className="px-2 py-1 rounded-lg bg-amber-950/60 text-amber-300 border border-amber-500/30 hover:border-amber-400 transition-all cursor-pointer"
          >
            🚀 {tr(`ମହାକାଶ (${formatNumber('100')} km)`, `अंतरिक्ष (${formatNumber('100')} km)`, 'Space (100 km)')}
          </button>

          <button
            type="button"
            onClick={() => onSelectMilestone && onSelectMilestone(408)}
            className="px-2 py-1 rounded-lg bg-rose-950/60 text-rose-300 border border-rose-500/30 hover:border-rose-400 transition-all cursor-pointer"
          >
            🛰️ {tr(`ISS (${formatNumber('408')} km)`, `ISS (${formatNumber('408')} km)`, 'ISS (408 km)')}
          </button>
        </div>

        <span className="text-[10px] text-slate-400 font-mono hidden md:inline">
          {tr('୩୬୦° ଘୂରାଇବା ପାଇଁ ଡ୍ରାଗ୍ କରନ୍ତୁ', '360° घुमाने के लिए ड्रैग करें', 'Drag to orbit 360°')}
        </span>
      </div>
    </div>
  );
};
