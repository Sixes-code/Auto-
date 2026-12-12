import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  AlertTriangle,
  Bike,
  Camera,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flag,
  Gamepad2,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BENIN_CITIES } from '../data/beninCities';
import { MISSIONS } from '../data/curriculum';
import { TRANSLATIONS } from '../i18n/translations';
import {
  BeninCity,
  CameraMode,
  DrivingInfraction,
  DrivingSessionResult,
  Language,
  ScoreBreakdown,
  TransmissionMode,
  VehicleKind,
} from '../types/app';
import {
  buildBeninEnvironment,
  buildPedestrian,
  buildPlayerCar,
  buildPlayerMotorcycle,
  buildTrafficVehicle,
  PlayerCarRefs,
  TrafficLightRig,
} from '../simulator/beninSceneBuilder';
import {
  CATEGORY_MAX,
  computeTotalScore,
  createInfraction,
  getAdaptiveExerciseAdvice,
  INITIAL_SCORE_BREAKDOWN,
} from '../simulator/instructorEngine';
import { computeStars, MISSION_CHECKPOINTS } from '../simulator/missionCheckpoints';
import { soundEngine } from '../utils/soundEngine';

interface DrivingSimulator3DProps {
  language: Language;
  initialCity: BeninCity;
  initialMissionId: string;
  initialVehicle?: VehicleKind;
  defaultTransmission: TransmissionMode;
  soundEnabled: boolean;
  steeringSensitivity: number;
  onToggleSound: () => void;
  onSessionComplete: (result: DrivingSessionResult) => void;
  onLaunchMission: (missionId: string, city: BeninCity, vehicle?: VehicleKind) => void;
}

type LightState = 'green' | 'amber' | 'red';

interface AiAgent {
  mesh: THREE.Group;
  axis: 'ns' | 'ew';
  dir: 1 | -1;
  laneOffset: number;
  speed: number;
  maxSpeed: number;
}

interface PedAgent {
  mesh: THREE.Group;
  crossZ: number;
  phase: number;
  speed: number;
}

// Pre-allocated vectors for zero-GC animation loop
const _camDesiredPos = new THREE.Vector3();
const _camDesiredLook = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3();
const _forwardVec = new THREE.Vector3();

export const DrivingSimulator3D: React.FC<DrivingSimulator3DProps> = ({
  language,
  initialCity,
  initialMissionId,
  initialVehicle = 'car',
  defaultTransmission,
  soundEnabled,
  steeringSensitivity,
  onToggleSound,
  onSessionComplete,
  onLaunchMission,
}) => {
  const t = TRANSLATIONS[language];
  const mountRef = useRef<HTMLDivElement | null>(null);

  const radarCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [cityId, setCityId] = useState<BeninCity>(initialCity);
  const [missionId, setMissionId] = useState<string>(initialMissionId);
  const [vehicleKind, setVehicleKind] = useState<VehicleKind>(initialVehicle);
  const [transmission, setTransmission] = useState<TransmissionMode>('automatic');
  const [beginnerAssist, setBeginnerAssist] = useState(true);
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  const initialCps = MISSION_CHECKPOINTS[initialMissionId] ?? MISSION_CHECKPOINTS['mission-cotonou-lights'];

  // Live HUD state synced smoothly from simulation ref
  const [hud, setHud] = useState({
    speedKmh: 0,
    rpm: 850,
    gear: 1,
    stalled: false,
    leftBlinker: false,
    rightBlinker: false,
    clutch: false,
    handbrake: false,
    nsLight: 'green' as LightState,
    zoneLimit: BENIN_CITIES[initialCity].defaultSpeedLimit,
    inParkingBay: false,
    parkingAligned: false,
    totalScore: 100,
    distanceMeters: 0,
    elapsedSec: 0,
    checkpointIdx: 0,
    checkpointTotal: initialCps.length,
    checkpointDist: Math.round(Math.hypot(initialCps[0].x - 3.2, initialCps[0].z - 68)),
    checkpointDirHint: '↑ Tout droit',
    bonusXp: 0,
  });

  const [breakdown, setBreakdown] = useState<ScoreBreakdown>({ ...INITIAL_SCORE_BREAKDOWN });
  const [infractions, setInfractions] = useState<DrivingInfraction[]>([]);
  const [activeCoachBanner, setActiveCoachBanner] = useState<{
    title: string;
    advice: string;
    severity: 'info' | 'warning' | 'danger' | 'success';
  } | null>(null);
  const [sessionSummary, setSessionSummary] = useState<DrivingSessionResult | null>(null);
  const [webglError, setWebglError] = useState(false);

  // Mutable simulation state accessed inside requestAnimationFrame without re-mounting WebGL
  const simRef = useRef({
    x: 3.2,
    z: 68,
    heading: 0, // 0 points toward -Z (North)
    speed: 0, // m/s
    steerAngle: 0,
    gear: 1, // -1 R, 0 N, 1..5
    rpm: 850,
    stalled: false,
    clutch: false,
    handbrake: false,
    leftBlinker: false,
    rightBlinker: false,
    transmission: 'automatic' as TransmissionMode,
    beginnerAssist: true,
    vehicleKind: initialVehicle as VehicleKind,
    cameraMode: 'chase' as CameraMode,
    sensitivity: steeringSensitivity,
    cityId: initialCity,
    missionId: initialMissionId,
    distance: 0,
    elapsed: 0,
    nsLight: 'green' as LightState,
    ewLight: 'red' as LightState,
    keys: {} as Record<string, boolean>,
    touch: { throttle: false, brake: false, left: false, right: false },
    breakdown: { ...INITIAL_SCORE_BREAKDOWN },
    infractions: [] as DrivingInfraction[],
    cooldowns: {
      redLight: 0,
      speed: 0,
      offroad: 0,
      pedestrian: 0,
      collision: 0,
      stopSign: 0,
      signalTurn: 0,
    },
    checkpointIdx: 0,
    bonusXp: 0,
    missionCompleted: false,
    stoppedAtStopSign: false,
    parkingAwarded: false,
    paused: true,
    resetRequested: false,
  });

  useEffect(() => {
    simRef.current.transmission = transmission;
    if (transmission === 'automatic') {
      simRef.current.stalled = false;
      if (simRef.current.gear === 0) simRef.current.gear = 1;
    }
  }, [transmission]);

  useEffect(() => {
    simRef.current.beginnerAssist = beginnerAssist;
  }, [beginnerAssist]);

  useEffect(() => {
    simRef.current.vehicleKind = vehicleKind;
  }, [vehicleKind]);

  useEffect(() => {
    simRef.current.cameraMode = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    simRef.current.sensitivity = steeringSensitivity;
  }, [steeringSensitivity]);

  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    setCityId(initialCity);
    setMissionId(initialMissionId);
    setVehicleKind(initialVehicle);
    simRef.current.cityId = initialCity;
    simRef.current.missionId = initialMissionId;
    simRef.current.vehicleKind = initialVehicle;
    simRef.current.resetRequested = true;
  }, [initialCity, initialMissionId, initialVehicle]);

  const startGamePlay = () => {
    simRef.current.paused = false;
    setGameStarted(true);
    soundEngine.startEngine();
    const cps = MISSION_CHECKPOINTS[simRef.current.missionId] ?? MISSION_CHECKPOINTS['mission-cotonou-lights'];
    setActiveCoachBanner({
      title: `Objectif 1/${cps.length}`,
      advice: cps[0].label[language],
      severity: 'info',
    });
  };

  const triggerReset = (autoStart = true) => {
    simRef.current.x = 3.2;
    simRef.current.z = 68;
    simRef.current.heading = 0;
    simRef.current.speed = 0;
    simRef.current.steerAngle = 0;
    simRef.current.gear = 1;
    simRef.current.rpm = 850;
    simRef.current.stalled = false;
    simRef.current.leftBlinker = false;
    simRef.current.rightBlinker = false;
    simRef.current.handbrake = false;
    simRef.current.distance = 0;
    simRef.current.elapsed = 0;
    simRef.current.breakdown = { ...INITIAL_SCORE_BREAKDOWN };
    simRef.current.infractions = [];
    simRef.current.checkpointIdx = 0;
    simRef.current.bonusXp = 0;
    simRef.current.missionCompleted = false;
    simRef.current.stoppedAtStopSign = false;
    simRef.current.parkingAwarded = false;
    simRef.current.paused = !autoStart;
    setGameStarted(autoStart);
    setBreakdown({ ...INITIAL_SCORE_BREAKDOWN });
    setInfractions([]);
    setSessionSummary(null);
    const cps = MISSION_CHECKPOINTS[simRef.current.missionId] ?? MISSION_CHECKPOINTS['mission-cotonou-lights'];
    setActiveCoachBanner(
      autoStart
        ? {
            title: `Objectif 1/${cps.length}`,
            advice: cps[0].label[language],
            severity: 'info',
          }
        : null
    );
  };

  const applyPenalty = (inf: DrivingInfraction) => {
    const s = simRef.current;
    s.breakdown[inf.category] = Math.max(0, s.breakdown[inf.category] - inf.penalty);
    s.infractions = [inf, ...s.infractions].slice(0, 30);
    setBreakdown({ ...s.breakdown });
    setInfractions([...s.infractions]);
    setActiveCoachBanner({
      title: `${inf.title} (-${inf.penalty} pts)`,
      advice: `${inf.ruleExplanation} ${inf.instructorAdvice}`,
      severity: inf.severity === 'dangerous' ? 'danger' : 'warning',
    });
    soundEngine.playWarningChime(inf.severity === 'dangerous');
  };

  const handleFinishSession = (victory = false) => {
    const s = simRef.current;
    s.paused = true;
    soundEngine.updateEngine(0, false);
    const total = computeTotalScore(s.breakdown);
    const mission = MISSIONS.find((m) => m.id === s.missionId) ?? MISSIONS[0];
    const result: DrivingSessionResult = {
      id: `drive-${Date.now()}`,
      dateIso: new Date().toISOString(),
      city: s.cityId,
      vehicleKind: s.vehicleKind,
      missionId: mission.id,
      missionTitle: mission.title[language],
      transmission: s.transmission,
      durationSec: Math.round(s.elapsed),
      distanceMeters: Math.round(s.distance),
      totalScore: total,
      breakdown: { ...s.breakdown },
      infractions: [...s.infractions],
      passed: total >= mission.minScoreToPass,
    };
    if (victory && result.passed) {
      soundEngine.playVictoryFanfare();
    }
    setSessionSummary(result);
    onSessionComplete(result);
  };

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      const s = simRef.current;
      s.keys[e.code] = true;
      if (
        s.paused &&
        !s.missionCompleted &&
        (e.code === 'KeyW' ||
          e.code === 'KeyZ' ||
          e.code === 'ArrowUp' ||
          e.code === 'Enter')
      ) {
        startGamePlay();
      }

      if (e.code === 'KeyQ' || e.code === 'Digit1') {
        s.leftBlinker = !s.leftBlinker;
        if (s.leftBlinker) s.rightBlinker = false;
        soundEngine.playIndicatorTick(true);
      } else if (e.code === 'KeyE' || e.code === 'Digit2') {
        s.rightBlinker = !s.rightBlinker;
        if (s.rightBlinker) s.leftBlinker = false;
        soundEngine.playIndicatorTick(true);
      } else if (e.code === 'KeyV') {
        setCameraMode((prev) => (prev === 'chase' ? 'cockpit' : prev === 'cockpit' ? 'parking' : 'chase'));
      } else if (e.code === 'KeyH') {
        setDockCollapsed((prev) => !prev);
      } else if (e.code === 'KeyC') {
        s.clutch = true;
      } else if (e.code === 'Space') {
        s.handbrake = !s.handbrake;
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyR') {
        if (s.transmission === 'manual') {
          if (s.clutch) s.gear = Math.min(5, s.gear + 1);
        } else {
          s.gear = s.gear === -1 ? 1 : s.gear;
        }
      } else if (e.code === 'ControlLeft' || e.code === 'KeyF') {
        if (s.transmission === 'manual') {
          if (s.clutch) s.gear = Math.max(-1, s.gear - 1);
        } else {
          s.gear = -1;
        }
      } else if (e.code === 'KeyK') {
        soundEngine.playHorn();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.keys[e.code] = false;
      if (e.code === 'KeyC') simRef.current.clutch = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Main Three.js WebGL Mount & Game Loop (rebuilds scene cleanly when cityId changes)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      360
    );

    // 3-Point Outdoor Daylight Rig (Warm sun + Cool sky/ground hemisphere)
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0xb45309, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4d6, 1.85);
    sunLight.position.set(35, 55, 40);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    const d = 55;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 160;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const cityCfg = BENIN_CITIES[cityId];
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { trafficLights }: { trafficLights: TrafficLightRig } = buildBeninEnvironment(
      scene,
      cityCfg,
      maxAniso
    );

    const playerCar: PlayerCarRefs =
      vehicleKind === 'moto' ? buildPlayerMotorcycle() : buildPlayerCar(isSoftwareGl);
    playerCar.group.position.set(simRef.current.x, 0, simRef.current.z);
    scene.add(playerCar.group);

    // Build Beninese Traffic AI (taxis, zémidjans, trucks)
    const aiAgents: AiAgent[] = [];
    const vehicleCount = Math.round(7 * cityCfg.trafficDensity);
    for (let i = 0; i < vehicleCount; i++) {
      const r = (i * 0.27) % 1;
      const kind: 'taxi' | 'zemidjan' | 'truck' =
        r < cityCfg.motoRatio ? 'zemidjan' : r < cityCfg.motoRatio + cityCfg.taxiRatio ? 'taxi' : 'truck';
      const mesh = buildTrafficVehicle(kind);
      const axis: 'ns' | 'ew' = i % 2 === 0 ? 'ns' : 'ew';
      const dir: 1 | -1 = i % 4 < 2 ? -1 : 1;
      const laneOffset = axis === 'ns' ? (dir === -1 ? 3.2 : -3.2) : dir === 1 ? 3.2 : -3.2;
      const posAlong = -110 + i * 32;
      if (axis === 'ns') {
        mesh.position.set(laneOffset, 0, posAlong);
        mesh.rotation.y = dir === -1 ? 0 : Math.PI;
      } else {
        mesh.position.set(posAlong, 0, laneOffset);
        mesh.rotation.y = dir === 1 ? -Math.PI / 2 : Math.PI / 2;
      }
      scene.add(mesh);
      aiAgents.push({
        mesh,
        axis,
        dir,
        laneOffset,
        speed: 7,
        maxSpeed: kind === 'truck' ? 7.5 : kind === 'zemidjan' ? 10.5 : 9.2,
      });
    }

    // Build Pedestrians at crosswalks
    const pedColors = [0x0284c7, 0xdc2626, 0x059669, 0xd97706];
    const pedestrians: PedAgent[] = [
      { mesh: buildPedestrian(pedColors[0]), crossZ: 12.2, phase: 0.4, speed: 0.55 },
      { mesh: buildPedestrian(pedColors[1]), crossZ: -12.2, phase: 2.1, speed: 0.5 },
      { mesh: buildPedestrian(pedColors[2]), crossZ: -55, phase: 1.2, speed: 0.62 },
      { mesh: buildPedestrian(pedColors[3]), crossZ: -55, phase: 3.7, speed: 0.48 },
    ];
    pedestrians.forEach((p) => {
      p.mesh.position.set(Math.sin(p.phase) * 7.5, 0, p.crossZ);
      scene.add(p.mesh);
    });

    // Glowing 3D Checkpoint Ring & Beacon Pillar
    const checkpointGroup = new THREE.Group();
    const cpRingMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.8,
      roughness: 0.25,
    });
    const cpBeamMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const cpGroundRing = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.75, 32), cpRingMat);
    cpGroundRing.rotation.x = -Math.PI / 2;
    cpGroundRing.position.y = 0.08;
    const cpHalo = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.14, 12, 32), cpRingMat);
    cpHalo.position.y = 2.6;
    const cpBeam = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 7.5, 24, 1, true), cpBeamMat);
    cpBeam.position.y = 3.75;
    checkpointGroup.add(cpGroundRing, cpHalo, cpBeam);
    scene.add(checkpointGroup);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Initialize camera behind car
    camera.position.set(simRef.current.x, 4.2, simRef.current.z + 9.5);
    _camLookCurrent.set(simRef.current.x, 1.2, simRef.current.z - 6);
    camera.lookAt(_camLookCurrent);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    soundEngine.startEngine();

    let frameId = 0;
    let lightTimer = 0;
    let blinkTimer = 0;
    let hudSyncTimer = 0;
    let prevTurnRate = 0;
    let lastTime = performance.now();

    function updateTrafficLightVisuals(ns: LightState, ew: LightState) {
      trafficLights.nsBulbs[0].emissiveIntensity = ns === 'red' ? 2.6 : 0;
      trafficLights.nsBulbs[1].emissiveIntensity = ns === 'amber' ? 2.6 : 0;
      trafficLights.nsBulbs[2].emissiveIntensity = ns === 'green' ? 2.6 : 0;

      trafficLights.ewBulbs[0].emissiveIntensity = ew === 'red' ? 2.6 : 0;
      trafficLights.ewBulbs[1].emissiveIntensity = ew === 'amber' ? 2.6 : 0;
      trafficLights.ewBulbs[2].emissiveIntensity = ew === 'green' ? 2.6 : 0;
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.005, (now - lastTime) / 1000));
      lastTime = now;

      const s = simRef.current;

      if (s.resetRequested) {
        s.resetRequested = false;
        triggerReset(false);
      }

      // Position & animate 3D Checkpoint Beacon
      const cps = MISSION_CHECKPOINTS[s.missionId] ?? MISSION_CHECKPOINTS['mission-cotonou-lights'];
      const activeCp = cps[s.checkpointIdx];
      if (activeCp && !s.missionCompleted) {
        checkpointGroup.visible = true;
        checkpointGroup.position.set(activeCp.x, 0, activeCp.z);
        cpHalo.rotation.y += dt * 1.8;
        cpHalo.position.y = 2.6 + Math.sin(now * 0.004) * 0.25;
      } else {
        checkpointGroup.visible = false;
      }

      if (!s.paused) {
        s.elapsed += dt;
        // Decrement cooldowns
        (Object.keys(s.cooldowns) as (keyof typeof s.cooldowns)[]).forEach((k) => {
          if (s.cooldowns[k] > 0) s.cooldowns[k] = Math.max(0, s.cooldowns[k] - dt);
        });

        // 1. Traffic light cycle (26s loop)
        lightTimer = (lightTimer + dt) % 26;
        if (lightTimer < 10) {
          s.nsLight = 'green';
          s.ewLight = 'red';
        } else if (lightTimer < 13) {
          s.nsLight = 'amber';
          s.ewLight = 'red';
        } else if (lightTimer < 14.5) {
          s.nsLight = 'red';
          s.ewLight = 'red';
        } else if (lightTimer < 22.5) {
          s.nsLight = 'red';
          s.ewLight = 'green';
        } else if (lightTimer < 25) {
          s.nsLight = 'red';
          s.ewLight = 'amber';
        } else {
          s.nsLight = 'red';
          s.ewLight = 'red';
        }
        updateTrafficLightVisuals(s.nsLight, s.ewLight);

        // 2. Player inputs (Keyboard + Touch)
        const accelInput = s.keys['KeyW'] || s.keys['KeyZ'] || s.keys['ArrowUp'] || s.touch.throttle ? 1 : 0;
        const brakeInput = s.keys['KeyS'] || s.keys['ArrowDown'] || s.touch.brake ? 1 : 0;
        const steerLeft = s.keys['KeyA'] || s.keys['ArrowLeft'] || s.touch.left ? 1 : 0;
        const steerRight = s.keys['KeyD'] || s.keys['ArrowRight'] || s.touch.right ? 1 : 0;
        const steerRaw = steerLeft - steerRight;

        // Smooth steering wheel
        const targetSteer = steerRaw * 0.56 * s.sensitivity;
        s.steerAngle = THREE.MathUtils.damp(s.steerAngle, targetSteer, 8, dt);

        // Automatic gear shifting
        const speedKmhAbs = Math.abs(s.speed) * 3.6;
        if (s.transmission === 'automatic' && s.gear > 0) {
          if (speedKmhAbs < 14) s.gear = 1;
          else if (speedKmhAbs < 28) s.gear = 2;
          else if (speedKmhAbs < 44) s.gear = 3;
          else s.gear = 4;
        }

        // Manual stall detection when stopping in gear >= 1 without clutch
        if (
          s.transmission === 'manual' &&
          !s.stalled &&
          s.gear > 0 &&
          speedKmhAbs < 1.8 &&
          brakeInput > 0 &&
          !s.clutch
        ) {
          s.stalled = true;
          s.rpm = 0;
          if (s.cooldowns.collision <= 0) {
            applyPenalty(
              createInfraction(
                'control',
                'minor',
                6,
                'Calage moteur (boîte manuelle)',
                'Vous avez immobilisé le véhicule en prise sans appuyer sur la pédale d’embrayage.',
                'Maintenez l’embrayage [C] avant l’arrêt complet ou passez au point mort.'
              )
            );
            s.cooldowns.collision = 3.5;
          }
        }

        // Acceleration & braking physics
        const inSchoolZoneNow = s.z <= -40 && s.z >= -70;
        const zoneLimitNow = inSchoolZoneNow ? 30 : BENIN_CITIES[s.cityId].defaultSpeedLimit;
        const beginnerMaxMs = (zoneLimitNow - 2) / 3.6;
        const maxGearSpeedMs =
          s.gear === -1
            ? 6.5
            : s.transmission === 'automatic' && s.beginnerAssist
            ? Math.min(beginnerMaxMs, [0, 7.5, 13, 18.5, 24, 30][Math.max(0, s.gear)])
            : [0, 7.5, 13, 18.5, 24, 30][Math.max(0, s.gear)];
        if (s.transmission === 'automatic') {
          s.stalled = false;
          if (accelInput > 0) {
            if (s.handbrake) s.handbrake = false;
            if (s.gear <= 0) s.gear = 1;
            const accelForce = 8.4;
            s.speed += accelForce * dt;
            s.speed = Math.min(s.speed, maxGearSpeedMs);
          }
          if (brakeInput > 0) {
            if (s.speed > 0.35) {
              const decel = Math.min(s.speed, 16.0 * dt);
              s.speed -= decel;
            } else {
              s.gear = -1;
              s.speed = Math.max(s.speed - 5.8 * dt, -6.2);
            }
          }
        } else {
          if (!s.stalled && !s.handbrake) {
            if (accelInput > 0 && s.gear !== 0) {
              const clutchFactor = s.clutch ? 0.05 : 1;
              const dir = s.gear === -1 ? -1 : 1;
              const accelForce = 7.2 * clutchFactor;
              s.speed += dir * accelForce * dt;
              if (dir === 1) s.speed = Math.min(s.speed, maxGearSpeedMs);
              else s.speed = Math.max(s.speed, -maxGearSpeedMs);
            }
          }

          if (brakeInput > 0) {
            const sign = Math.sign(s.speed);
            const decel = Math.min(Math.abs(s.speed), 14.5 * dt);
            s.speed -= sign * decel;
          }
        }

        // Handbrake / rolling resistance
        const drag = s.handbrake ? 16 : 1.15;
        if (
          (s.transmission === 'automatic' && accelInput === 0 && brakeInput === 0) ||
          (s.transmission === 'manual' && (accelInput === 0 || s.stalled || s.clutch || s.gear === 0))
        ) {
          const drop = Math.min(Math.abs(s.speed), drag * dt);
          s.speed -= Math.sign(s.speed) * drop;
        }

        // Bicycle kinematics update
        if (Math.abs(s.speed) > 0.04) {
          const turnRate = (s.speed / 2.75) * Math.tan(s.steerAngle);
          s.heading += turnRate * dt;

          // Check sharp turn without blinker
          if (Math.abs(turnRate) > 0.38 && Math.abs(prevTurnRate) <= 0.38 && s.cooldowns.signalTurn <= 0) {
            const turningLeft = turnRate > 0;
            if ((turningLeft && !s.leftBlinker) || (!turningLeft && !s.rightBlinker)) {
              applyPenalty(
                createInfraction(
                  'signals',
                  'minor',
                  s.beginnerAssist ? 3 : 5,
                  'Oubli du clignotant',
                  'Changement de direction effectué sans signalisation préalable.',
                  'Actionnez le clignotant [Q] ou [E] avant de tourner.'
                )
              );
              s.cooldowns.signalTurn = 4.5;
            }
          }
          prevTurnRate = turnRate;
        } else {
          prevTurnRate = 0;
        }

        _forwardVec.set(-Math.sin(s.heading), 0, -Math.cos(s.heading));
        s.x += _forwardVec.x * s.speed * dt;
        s.z += _forwardVec.z * s.speed * dt;
        s.x = THREE.MathUtils.clamp(s.x, -145, 145);
        s.z = THREE.MathUtils.clamp(s.z, -145, 145);
        s.distance += Math.abs(s.speed) * dt;

        // Engine RPM estimation
        if (!s.stalled) {
          const targetRpm =
            s.gear === 0 || s.clutch
              ? 850 + accelInput * 2600
              : 900 + (Math.abs(s.speed) / Math.max(4, maxGearSpeedMs)) * 3100;
          s.rpm = THREE.MathUtils.damp(s.rpm, targetRpm, 7, dt);
        }
        soundEngine.updateEngine(s.rpm, !s.stalled);

        // Update player 3D meshes
        playerCar.group.position.set(s.x, 0, s.z);
        playerCar.group.rotation.y = s.heading;
        playerCar.frontPivots.forEach((p) => (p.rotation.y = s.steerAngle));
        playerCar.wheels.forEach((w) => (w.rotation.x -= (s.speed * dt) / 0.34));
        if (playerCar.leanGroup) {
          const targetLean = -s.steerAngle * Math.min(1, Math.abs(s.speed) / 8) * 0.55;
          playerCar.leanGroup.rotation.z = THREE.MathUtils.damp(
            playerCar.leanGroup.rotation.z,
            targetLean,
            8,
            dt
          );
          playerCar.steeringWheel.rotation.y = s.steerAngle;
        } else {
          playerCar.steeringWheel.rotation.z = s.steerAngle * 3.4;
        }
        playerCar.brakeMat.emissiveIntensity = brakeInput > 0 || s.handbrake ? 2.4 : 0.25;

        // Blinker visual flash
        blinkTimer = (blinkTimer + dt) % 0.7;
        const blinkOn = blinkTimer < 0.35;
        playerCar.blinkerMatLeft.emissiveIntensity = s.leftBlinker && blinkOn ? 2.8 : 0;
        playerCar.blinkerMatRight.emissiveIntensity = s.rightBlinker && blinkOn ? 2.8 : 0;

        // 3. Update Traffic AI
        for (const ai of aiAgents) {
          let mustStop = false;
          if (ai.axis === 'ns') {
            const distToBox = ai.dir === -1 ? ai.mesh.position.z - 10.5 : -10.5 - ai.mesh.position.z;
            if (distToBox > 0 && distToBox < 7.5 && s.nsLight !== 'green') mustStop = true;
            // Avoid hitting player
            const dx = ai.mesh.position.x - s.x;
            const dz = ai.mesh.position.z - s.z;
            if (Math.abs(dx) < 2.2 && ((ai.dir === -1 && dz > 0 && dz < 9) || (ai.dir === 1 && dz < 0 && dz > -9))) {
              mustStop = true;
            }
          } else {
            const distToBox = ai.dir === 1 ? -10.5 - ai.mesh.position.x : ai.mesh.position.x - 10.5;
            if (distToBox > 0 && distToBox < 7.5 && s.ewLight !== 'green') mustStop = true;
            const dx = ai.mesh.position.x - s.x;
            const dz = ai.mesh.position.z - s.z;
            if (Math.abs(dz) < 2.2 && ((ai.dir === 1 && dx < 0 && dx > -9) || (ai.dir === -1 && dx > 0 && dx < 9))) {
              mustStop = true;
            }
          }

          ai.speed = THREE.MathUtils.damp(ai.speed, mustStop ? 0 : ai.maxSpeed, 4.5, dt);
          if (ai.axis === 'ns') {
            ai.mesh.position.z += ai.dir * ai.speed * dt;
            if (ai.mesh.position.z < -130) ai.mesh.position.z = 130;
            if (ai.mesh.position.z > 130) ai.mesh.position.z = -130;
          } else {
            ai.mesh.position.x += ai.dir * ai.speed * dt;
            if (ai.mesh.position.x < -130) ai.mesh.position.x = 130;
            if (ai.mesh.position.x > 130) ai.mesh.position.x = -130;
          }

          // Animate moving traffic motorcycle wheels
          const wheels = ai.mesh.userData.wheels as THREE.Mesh[] | undefined;
          if (wheels) {
            wheels.forEach((w) => (w.rotation.x -= (ai.speed * dt) / 0.28));
          }

          // Collision check with player
          const distToPlayer = Math.hypot(ai.mesh.position.x - s.x, ai.mesh.position.z - s.z);
          if (distToPlayer < 2.45 && s.cooldowns.collision <= 0) {
            s.speed *= -0.25;
            applyPenalty(
              createInfraction(
                'control',
                'dangerous',
                s.beginnerAssist ? 10 : 18,
                'Collision avec un usager',
                'Contact détecté avec un véhicule du trafic béninois.',
                'Maintenez vos distances de sécurité et surveillez les taxis et zémidjans.'
              )
            );
            s.cooldowns.collision = 4.5;
          }
        }

        // 4. Update Pedestrians & Yield Check
        for (const p of pedestrians) {
          p.phase += p.speed * dt;
          const px = Math.sin(p.phase) * 7.8;
          p.mesh.position.x = px;
          p.mesh.rotation.y = Math.cos(p.phase) >= 0 ? Math.PI / 2 : -Math.PI / 2;
          const legL = p.mesh.userData.legL as THREE.Mesh | undefined;
          const legR = p.mesh.userData.legR as THREE.Mesh | undefined;
          if (legL && legR) {
            const swing = Math.sin(p.phase * 10) * 0.45;
            legL.rotation.x = swing;
            legR.rotation.x = -swing;
          }

          const onRoad = Math.abs(px) < 5.6;
          if (onRoad && Math.hypot(px - s.x, p.crossZ - s.z) < 4.6 && speedKmhAbs > 5 && s.cooldowns.pedestrian <= 0) {
            applyPenalty(
              createInfraction(
                'pedestrians',
                'dangerous',
                s.beginnerAssist ? 12 : 20,
                'Refus de priorité piéton',
                'Un piéton traversait sur le passage protégé sans que vous ne cédiez le passage.',
                'Immobilisez le véhicule dès qu’un piéton est engagé sur les bandes blanches.'
              )
            );
            s.cooldowns.pedestrian = 5.5;
          }
        }

        // 5. Rule & Zone Detection (Pedagogical Telemetry)
        const currentCityCfg = BENIN_CITIES[s.cityId];
        const inSchoolZone = s.z <= -40 && s.z >= -70;
        const zoneLimit = inSchoolZone ? 30 : currentCityCfg.defaultSpeedLimit;

        // Speed check (forgiving +9 km/h tolerance)
        if (speedKmhAbs > zoneLimit + 9 && s.cooldowns.speed <= 0) {
          const dangerous = speedKmhAbs > zoneLimit + 18;
          applyPenalty(
            createInfraction(
              'speed',
              dangerous ? 'dangerous' : 'major',
              s.beginnerAssist ? 5 : dangerous ? 14 : 7,
              inSchoolZone ? 'Excès en zone scolaire (30 km/h)' : `Excès de vitesse (> ${zoneLimit} km/h)`,
              `Vous roulez à ${Math.round(speedKmhAbs)} km/h dans une zone limitée à ${zoneLimit} km/h.`,
              'Relâchez l’accélérateur doucement pour adapter votre allure.'
            )
          );
          s.cooldowns.speed = 5;
        }

        // STOP sign check around Z = 13..16 on northbound approach
        if (s.x > 0 && s.x < 6.5 && s.z <= 16.5 && s.z >= 12.0 && speedKmhAbs < 2.2) {
          s.stoppedAtStopSign = true;
        }

        // Traffic Light Red / Amber check at main intersection line (Z crossing 10.2 heading North)
        if (
          Math.abs(s.x) < 6.5 &&
          s.z < 9.8 &&
          s.z > 6.5 &&
          _forwardVec.z < -0.5 &&
          speedKmhAbs > 5 &&
          s.cooldowns.redLight <= 0
        ) {
          if (s.nsLight === 'red') {
            applyPenalty(
              createInfraction(
                'lights',
                'dangerous',
                s.beginnerAssist ? 12 : 20,
                'Franchissement de feu rouge',
                'Vous avez franchi la ligne d’effet alors que le feu tricolore était au rouge fixe.',
                'Anticipez le feu jaune et arrêtez-vous avant la ligne blanche.'
              )
            );
            s.cooldowns.redLight = 7;
          } else if (s.nsLight === 'amber') {
            applyPenalty(
              createInfraction(
                'lights',
                'minor',
                s.beginnerAssist ? 4 : 6,
                'Passage au feu jaune',
                'Le feu jaune impose l’arrêt lorsque la distance de freinage est suffisante.',
                'Préférez freiner souplement dès l’allumage du feu jaune.'
              )
            );
            s.cooldowns.redLight = 7;
          }
        }

        // Off-road check (laterite shoulder outside road cross & parking bay)
        const onNSRoad = Math.abs(s.x) <= 7.2;
        const onEWRoad = Math.abs(s.z) <= 7.2;
        const onRoundabout = Math.hypot(s.x, s.z + 95) <= 12.6;
        if (!onNSRoad && !onEWRoad && !onRoundabout && speedKmhAbs > 6 && s.cooldowns.offroad <= 0) {
          applyPenalty(
            createInfraction(
              'control',
              'major',
              s.beginnerAssist ? 5 : 8,
              'Sortie de chaussée',
              'Votre véhicule quitte la voie goudronnée vers le bas-côté en latérite.',
              'Corrigez doucement votre trajectoire vers la droite de la route.'
            )
          );
          s.cooldowns.offroad = 4;
        }

        // Parking Bay Precision Check (X: 3.2..6.4, Z: 32..40)
        const inBay = s.x >= 3.2 && s.x <= 6.4 && s.z >= 32.2 && s.z <= 39.8;
        const aligned = Math.abs(Math.sin(s.heading)) < 0.24;
        if (inBay && aligned && speedKmhAbs < 1.8 && !s.parkingAwarded) {
          s.parkingAwarded = true;
          setActiveCoachBanner({
            title: 'Créneau réussi dans la zone P',
            advice: 'Véhicule bien aligné dans l’emplacement sans empiéter sur la chaussée.',
            severity: 'success',
          });
        }

        // Mission Checkpoint Progression Check
        if (activeCp && !s.missionCompleted) {
          const distCp = Math.hypot(s.x - activeCp.x, s.z - activeCp.z);
          const stopSatisfied = !activeCp.requiresStop || speedKmhAbs < 2.2;
          if (distCp <= activeCp.radius && stopSatisfied) {
            s.bonusXp += 35;
            if (s.checkpointIdx + 1 < cps.length) {
              s.checkpointIdx += 1;
              const nextCp = cps[s.checkpointIdx];
              soundEngine.playCheckpointChime();
              setActiveCoachBanner({
                title: `Étape ${s.checkpointIdx}/${cps.length} validée · +35 XP`,
                advice: nextCp.label[language],
                severity: 'success',
              });
            } else {
              s.missionCompleted = true;
              handleFinishSession(true);
            }
          }
        }
      }

      // 6. Camera Choreography (Smooth Damping between Chase / Cockpit / Parking)
      if (s.cameraMode === 'cockpit') {
        const isMoto = s.vehicleKind === 'moto';
        const localEyeX = isMoto ? 0 : -0.35;
        const localEyeY = isMoto ? 1.56 : 1.22;
        const localEyeZ = isMoto ? -0.06 : 0.05;
        const cosH = Math.cos(s.heading);
        const sinH = Math.sin(s.heading);
        _camDesiredPos.set(
          s.x + localEyeX * cosH + localEyeZ * sinH,
          localEyeY,
          s.z - localEyeX * sinH + localEyeZ * cosH
        );
        _camDesiredLook.set(
          _camDesiredPos.x - Math.sin(s.heading) * 18,
          isMoto ? 1.38 : 1.12,
          _camDesiredPos.z - Math.cos(s.heading) * 18
        );
        camera.position.lerp(_camDesiredPos, 1 - Math.exp(-16 * dt));
        _camLookCurrent.lerp(_camDesiredLook, 1 - Math.exp(-16 * dt));
      } else if (s.cameraMode === 'parking') {
        _camDesiredPos.set(
          s.x + Math.sin(s.heading) * 6.8 + 2.5,
          5.8,
          s.z + Math.cos(s.heading) * 6.8 + 1.5
        );
        _camDesiredLook.set(s.x, 0.4, s.z);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesiredPos.x, 6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesiredPos.y, 6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesiredPos.z, 6, dt);
        _camLookCurrent.lerp(_camDesiredLook, 1 - Math.exp(-8 * dt));
      } else {
        // Third-person chase camera
        _camDesiredPos.set(
          s.x + Math.sin(s.heading) * 7.8,
          3.35,
          s.z + Math.cos(s.heading) * 7.8
        );
        _camDesiredLook.set(
          s.x - Math.sin(s.heading) * 6.5,
          1.05,
          s.z - Math.cos(s.heading) * 6.5
        );
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesiredPos.x, 6.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesiredPos.y, 6.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesiredPos.z, 6.5, dt);
        _camLookCurrent.lerp(_camDesiredLook, 1 - Math.exp(-9 * dt));
      }
      camera.lookAt(_camLookCurrent);

      // Periodic React HUD & 2D Radar Minimap update (10Hz) so React re-renders never throttle WebGL
      hudSyncTimer += dt;
      if (hudSyncTimer >= 0.1) {
        hudSyncTimer = 0;
        const inSchool = s.z <= -40 && s.z >= -70;
        const cpDist = activeCp ? Math.round(Math.hypot(s.x - activeCp.x, s.z - activeCp.z)) : 0;
        let dirHint = '↑ Tout droit';
        if (activeCp) {
          const dx = activeCp.x - s.x;
          const dz = activeCp.z - s.z;
          const fx = -Math.sin(s.heading);
          const fz = -Math.cos(s.heading);
          const dot = fx * dx + fz * dz;
          const cross = fx * dz - fz * dx;
          const ang = Math.atan2(cross, dot);
          if (Math.abs(ang) > 2.2) dirHint = '↺ Demi-tour';
          else if (ang > 0.35) dirHint = '↱ À droite';
          else if (ang < -0.35) dirHint = '↰ À gauche';
        }
        setHud({
          speedKmh: Math.round(Math.abs(s.speed) * 3.6),
          rpm: Math.round(s.rpm),
          gear: s.gear,
          stalled: s.stalled,
          leftBlinker: s.leftBlinker,
          rightBlinker: s.rightBlinker,
          clutch: s.clutch,
          handbrake: s.handbrake,
          nsLight: s.nsLight,
          zoneLimit: inSchool ? 30 : BENIN_CITIES[s.cityId].defaultSpeedLimit,
          inParkingBay: s.x >= 3.2 && s.x <= 6.4 && s.z >= 32.2 && s.z <= 39.8,
          parkingAligned: Math.abs(Math.sin(s.heading)) < 0.24,
          totalScore: computeTotalScore(s.breakdown),
          distanceMeters: Math.round(s.distance),
          elapsedSec: Math.round(s.elapsed),
          checkpointIdx: s.checkpointIdx,
          checkpointTotal: cps.length,
          checkpointDist: cpDist,
          checkpointDirHint: dirHint,
          bonusXp: s.bonusXp,
        });

        // Draw Live 2D Radar Mini-Map
        const radar = radarCanvasRef.current;
        if (radar) {
          const ctx = radar.getContext('2d');
          if (ctx) {
            const w = radar.width;
            const h = radar.height;
            ctx.fillStyle = '#090d16';
            ctx.fillRect(0, 0, w, h);

            const toRadar = (wx: number, wz: number) => [
              w / 2 + wx * 0.42,
              h * 0.62 + wz * 0.42,
            ];

            // Roads
            ctx.fillStyle = '#263042';
            const [rx0, rz0] = toRadar(-6.5, -140);
            ctx.fillRect(rx0, 0, 13 * 0.42, h);
            ctx.fillRect(0, toRadar(0, -6.5)[1], w, 13 * 0.42);

            // Roundabout ring
            const [rbX, rbZ] = toRadar(0, -95);
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(rbX, rbZ, 9 * 0.42, 0, Math.PI * 2);
            ctx.stroke();

            // Blue parking bay
            const [px, pz] = toRadar(3.2, 32.2);
            ctx.fillStyle = '#0284c7';
            ctx.fillRect(px, pz, 3.2 * 0.42, 7.6 * 0.42);

            // Traffic light dot at center
            const [tlX, tlZ] = toRadar(0, 0);
            ctx.fillStyle =
              s.nsLight === 'green' ? '#22c55e' : s.nsLight === 'amber' ? '#f59e0b' : '#ef4444';
            ctx.beginPath();
            ctx.arc(tlX, tlZ, 3, 0, Math.PI * 2);
            ctx.fill();

            // AI traffic agents
            ctx.fillStyle = '#94a3b8';
            for (const ai of aiAgents) {
              const [ax, az] = toRadar(ai.mesh.position.x, ai.mesh.position.z);
              ctx.fillRect(ax - 1.5, az - 1.5, 3, 3);
            }

            // Active Checkpoint Beacon Target
            if (activeCp && !s.missionCompleted) {
              const [cx, cz] = toRadar(activeCp.x, activeCp.z);
              ctx.strokeStyle = '#f59e0b';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(cx, cz, 5.5, 0, Math.PI * 2);
              ctx.stroke();
              ctx.fillStyle = '#34d399';
              ctx.beginPath();
              ctx.arc(cx, cz, 2.5, 0, Math.PI * 2);
              ctx.fill();
            }

            // Player directional triangle
            const [plX, plZ] = toRadar(s.x, s.z);
            ctx.save();
            ctx.translate(plX, plZ);
            ctx.rotate(-s.heading);
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.moveTo(0, -6);
            ctx.lineTo(-4, 4);
            ctx.lineTo(4, 4);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      soundEngine.stopEngine();
      envTex.dispose();
      renderer.dispose();
    };
  }, [cityId, vehicleKind]);

  const gearLabel = (g: number) => (g === -1 ? 'R' : g === 0 ? 'N' : `${g}`);
  const currentMission = MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0];

  if (webglError) {
    return (
      <div className="flex h-[calc(100vh-72px)] items-center justify-center bg-slate-950 p-6">
        <div className="max-w-lg border border-slate-800 bg-slate-900 p-6 rounded-xl text-slate-200">
          <h2 className="text-lg font-semibold mb-2">Contexte 3D WebGL indisponible</h2>
          <p className="text-sm text-slate-400">
            Votre navigateur n’a pas pu initialiser WebGL. Activez l’accélération matérielle ou consultez les modules Code, Examens et Architecture Unity C#.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[calc(100vh-65px)] min-h-[560px] overflow-hidden bg-slate-950 select-none">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Compact Telemetry Spec Readout (Solid high-contrast surface, zero backdrop-blur) */}
      <div className="pointer-events-auto absolute top-4 left-4 z-10 flex flex-col gap-2 max-w-[340px]">
        <div className="bg-slate-950/90 border border-slate-800 rounded-xl px-4 py-3 text-slate-100">
          <div className="flex items-center justify-between gap-4">
            <div className="text-xs text-slate-400">
              <span className="font-semibold text-slate-100">{BENIN_CITIES[cityId].name}</span>
              <span className="mx-1.5">·</span>
              <span>{currentMission.title[language]}</span>
            </div>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-4">
            <div className="flex items-baseline gap-1.5">
              <span
                className={`font-mono text-3xl font-semibold tabular-nums ${
                  hud.speedKmh > hud.zoneLimit ? 'text-rose-400' : 'text-white'
                }`}
              >
                {hud.speedKmh}
              </span>
              <span className="text-xs text-slate-400">km/h</span>
              <span className="text-xs text-slate-500 ml-1 tabular-nums">
                / {hud.zoneLimit} max
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span>
                {t.simulator.gear}: <strong className="font-mono text-amber-400">{gearLabel(hud.gear)}</strong>
              </span>
              <span>
                {t.simulator.score}:{' '}
                <strong
                  className={`font-mono ${
                    hud.totalScore >= 80
                      ? 'text-emerald-400'
                      : hud.totalScore >= 60
                      ? 'text-amber-400'
                      : 'text-rose-400'
                  }`}
                >
                  {hud.totalScore}
                </strong>
              </span>
            </div>
          </div>

          {/* Traffic Light + Checkpoint Progress + Indicators */}
          <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span>{t.simulator.trafficLight}:</span>
              <span
                className={`font-semibold ${
                  hud.nsLight === 'green'
                    ? 'text-emerald-400'
                    : hud.nsLight === 'amber'
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}
              >
                {hud.nsLight === 'green' ? 'VERT' : hud.nsLight === 'amber' ? 'JAUNE' : 'ROUGE'}
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <span className={hud.leftBlinker ? 'text-amber-400 font-bold' : 'text-slate-600'}>◀</span>
              <span className={hud.rightBlinker ? 'text-amber-400 font-bold' : 'text-slate-600'}>▶</span>
              <span className="text-emerald-400">
                Étape {Math.min(hud.checkpointIdx + 1, hud.checkpointTotal)}/{hud.checkpointTotal}
              </span>
              <span>· {hud.checkpointDist} m</span>
            </div>
          </div>
        </div>

        {/* City & Vehicle quick selectors */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1 bg-slate-950/90 border border-slate-800 rounded-lg p-1">
            {(['cotonou', 'porto_novo', 'abomey_calavi', 'parakou'] as BeninCity[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setCityId(c);
                  simRef.current.cityId = c;
                }}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  cityId === c ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {BENIN_CITIES[c].name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-slate-950/90 border border-slate-800 rounded-lg p-1">
            <button
              type="button"
              onClick={() => setVehicleKind('car')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                vehicleKind === 'car' ? 'bg-emerald-500 text-slate-950 font-semibold' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Car className="w-3.5 h-3.5" />
              <span>Voiture</span>
            </button>
            <button
              type="button"
              onClick={() => setVehicleKind('moto')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                vehicleKind === 'moto' ? 'bg-emerald-500 text-slate-950 font-semibold' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Bike className="w-3.5 h-3.5" />
              <span>Moto 3D</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setBeginnerAssist((v) => !v)}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              beginnerAssist
                ? 'bg-emerald-950/90 border-emerald-500 text-emerald-300'
                : 'bg-slate-950/90 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {beginnerAssist ? 'Aide Débutant : ON' : 'Aide Débutant : OFF'}
          </button>
        </div>
      </div>

      {/* Top-Right Live 2D Radar Mini-Map & Direction Hint */}
      <div className="pointer-events-none absolute top-4 right-4 z-10 flex flex-col items-end gap-1.5">
        <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-2 flex flex-col items-center">
          <canvas
            ref={radarCanvasRef}
            width={132}
            height={132}
            className="w-[96px] h-[96px] sm:w-[132px] sm:h-[132px] rounded-lg border border-slate-800"
          />
          <div className="mt-1.5 w-full flex items-center justify-between text-[10px] font-mono text-slate-400 px-0.5 gap-2">
            <span className="text-amber-400">{hud.checkpointDirHint} · {hud.checkpointDist}m</span>
            <span className="text-emerald-400">+{hud.bonusXp} XP</span>
          </div>
        </div>
      </div>

      {/* Top-Center Rearview Mirror (Cockpit/Parking) & Virtual Instructor Alert */}
      <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2 w-full max-w-md px-4">
        {cameraMode === 'cockpit' && (
          <div className="w-56 bg-slate-950/90 border border-slate-700 rounded-lg px-3 py-1.5 flex items-center justify-between text-[11px] text-slate-300">
            <span>Rétroviseur central</span>
            <span className="font-mono text-emerald-400 tabular-nums">
              {hud.inParkingBay ? 'ZONE P' : 'VOIE LIBRE'}
            </span>
          </div>
        )}

        {hud.stalled && (
          <div className="pointer-events-auto bg-rose-950/95 border border-rose-700 text-rose-100 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 w-full">
            <span className="text-xs font-medium">{t.simulator.stalled}</span>
            <button
              type="button"
              onClick={() => {
                simRef.current.stalled = false;
                simRef.current.gear = 1;
                simRef.current.rpm = 950;
              }}
              className="px-3 py-1 bg-rose-500 text-white text-xs font-semibold rounded-md hover:bg-rose-400 whitespace-nowrap shrink-0"
            >
              {t.simulator.restartEngine}
            </button>
          </div>
        )}

        {activeCoachBanner && !hud.stalled && (
          <div
            className={`pointer-events-auto rounded-xl px-4 py-2.5 border w-full ${
              activeCoachBanner.severity === 'danger'
                ? 'bg-rose-950/95 border-rose-700 text-rose-100'
                : activeCoachBanner.severity === 'warning'
                ? 'bg-amber-950/95 border-amber-700 text-amber-100'
                : activeCoachBanner.severity === 'success'
                ? 'bg-emerald-950/95 border-emerald-700 text-emerald-100'
                : 'bg-slate-950/90 border-slate-800 text-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
              <span className="flex items-center gap-1.5">
                {activeCoachBanner.severity === 'success' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : activeCoachBanner.severity !== 'info' ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                ) : null}
                {activeCoachBanner.title}
              </span>
              <button
                type="button"
                onClick={() => setActiveCoachBanner(null)}
                className="text-[11px] opacity-70 hover:opacity-100"
              >
                Fermer
              </button>
            </div>
            <p className="text-xs mt-1 opacity-90 leading-relaxed">{activeCoachBanner.advice}</p>
          </div>
        )}
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 z-20 transition-transform duration-200 w-[min(940px,95vw)] ${
          dockCollapsed ? 'bottom-3 translate-y-[calc(100%-34px)]' : 'bottom-4 translate-y-0'
        }`}
      >
        <div className="flex justify-center mb-1">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="bg-slate-950/92 border border-slate-700 text-slate-200 px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 hover:bg-slate-900"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? t.simulator.showControls : t.simulator.hideControls} (H)</span>
          </button>
        </div>

        <div className="bg-slate-950/92 border border-slate-800 rounded-xl p-3 text-slate-100 flex flex-col gap-2.5">
          {/* Row 1: Mode, Camera, Blinkers, Gearbox, Session Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => setTransmission('automatic')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                    transmission === 'automatic' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Auto (Facile)
                </button>
                <button
                  type="button"
                  onClick={() => setTransmission('manual')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                    transmission === 'manual' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {t.simulator.manual}
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  setCameraMode((prev) => (prev === 'chase' ? 'cockpit' : prev === 'cockpit' ? 'parking' : 'chase'))
                }
                className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-medium hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Camera className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {cameraMode === 'chase' ? 'Extérieure' : cameraMode === 'cockpit' ? 'Cockpit' : 'Créneau'} (V)
                </span>
              </button>
            </div>

            {/* Blinkers & Manual Clutch / Gear */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  simRef.current.leftBlinker = !simRef.current.leftBlinker;
                  if (simRef.current.leftBlinker) simRef.current.rightBlinker = false;
                  soundEngine.playIndicatorTick(true);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                  hud.leftBlinker
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                ◀ {t.simulator.blinkerLeft} [Q]
              </button>
              <button
                type="button"
                onClick={() => {
                  simRef.current.rightBlinker = !simRef.current.rightBlinker;
                  if (simRef.current.rightBlinker) simRef.current.leftBlinker = false;
                  soundEngine.playIndicatorTick(true);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                  hud.rightBlinker
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                {t.simulator.blinkerRight} ▶ [E]
              </button>

              {transmission === 'manual' ? (
                <>
                  <button
                    type="button"
                    onPointerDown={() => (simRef.current.clutch = true)}
                    onPointerUp={() => (simRef.current.clutch = false)}
                    onPointerLeave={() => (simRef.current.clutch = false)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                      hud.clutch
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : 'bg-slate-900 text-slate-300 border-slate-800'
                    }`}
                  >
                    {t.simulator.clutch} [C]
                  </button>
                  <button
                    type="button"
                    onClick={() => (simRef.current.gear = Math.max(-1, simRef.current.gear - 1))}
                    className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    − Rapport
                  </button>
                  <button
                    type="button"
                    onClick={() => (simRef.current.gear = Math.min(5, simRef.current.gear + 1))}
                    className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    + Rapport
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => (simRef.current.gear = simRef.current.gear === -1 ? 1 : -1)}
                  className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {hud.gear === -1 ? 'Passer en D' : 'Marche R'}
                </button>
              )}
            </div>

            {/* Audio, Reset, Finish */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleSound}
                aria-label="Audio"
                className="p-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 hover:text-white"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => triggerReset(true)}
                className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.simulator.reset}</span>
              </button>
              <button
                type="button"
                onClick={() => handleFinishSession(false)}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{t.simulator.finish}</span>
              </button>
            </div>
          </div>

          {/* Row 2: Touch / Mouse Driving Controls + Keyboard Hint */}
          <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-800/80">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => (simRef.current.touch.left = true)}
                onPointerUp={() => (simRef.current.touch.left = false)}
                onPointerLeave={() => (simRef.current.touch.left = false)}
                className="px-3.5 py-2 bg-slate-900 active:bg-amber-500 active:text-slate-950 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Gauche</span>
              </button>
              <button
                type="button"
                onPointerDown={() => (simRef.current.touch.right = true)}
                onPointerUp={() => (simRef.current.touch.right = false)}
                onPointerLeave={() => (simRef.current.touch.right = false)}
                className="px-3.5 py-2 bg-slate-900 active:bg-amber-500 active:text-slate-950 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1"
              >
                <span>Droite</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="hidden md:block text-[11px] text-slate-400">
              Clavier : Z/W ou ↑ Accélérer · S/↓ Freiner · A/D ou ←/→ Tourner · Espace Frein à main · K Klaxon
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => (simRef.current.handbrake = !simRef.current.handbrake)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 ${
                  hud.handbrake
                    ? 'bg-rose-600 text-white border-rose-500'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                {t.simulator.handbrake}
              </button>
              <button
                type="button"
                onPointerDown={() => {
                  if (!gameStarted) startGamePlay();
                  simRef.current.touch.brake = true;
                }}
                onPointerUp={() => (simRef.current.touch.brake = false)}
                onPointerLeave={() => (simRef.current.touch.brake = false)}
                className="px-4 py-2 bg-rose-950/90 active:bg-rose-600 border border-rose-700 text-rose-100 rounded-lg text-xs font-semibold flex items-center gap-1"
              >
                <ArrowDown className="w-4 h-4" />
                <span>{transmission === 'automatic' ? 'Frein / Recul' : 'Frein'}</span>
              </button>
              <button
                type="button"
                onPointerDown={() => {
                  if (!gameStarted) startGamePlay();
                  simRef.current.touch.throttle = true;
                }}
                onPointerUp={() => (simRef.current.touch.throttle = false)}
                onPointerLeave={() => (simRef.current.touch.throttle = false)}
                className="px-4 py-2 bg-emerald-700 active:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
              >
                <ArrowUp className="w-4 h-4" />
                <span>Accélérer</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Pre-Game Ready Overlay over live 3D Benin Scene */}
      {!gameStarted && !sessionSummary && (
        <div className="absolute inset-0 z-25 bg-slate-950/65 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 text-slate-100 shadow-2xl">
            <div className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
              <Gamepad2 className="w-4 h-4" />
              <span>
                {BENIN_CITIES[cityId].name} · Niveau {MISSIONS.findIndex((m) => m.id === missionId) + 1}/{MISSIONS.length}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white mt-1">
              {currentMission.title[language]}
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <div className="text-[11px] text-slate-400 mb-2">Véhicule</div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setVehicleKind('car')}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                      vehicleKind === 'car'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-900 text-slate-300'
                    }`}
                  >
                    <Car className="w-4 h-4" />
                    <span>Voiture</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVehicleKind('moto')}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                      vehicleKind === 'moto'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-900 text-slate-300'
                    }`}
                  >
                    <Bike className="w-4 h-4" />
                    <span>Moto 3D</span>
                  </button>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <div className="text-[11px] text-slate-400 mb-2">Mode de conduite</div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTransmission('automatic')}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold ${
                      transmission === 'automatic'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-900 text-slate-300'
                    }`}
                  >
                    Auto Facile
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransmission('manual')}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold ${
                      transmission === 'manual'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-900 text-slate-300'
                    }`}
                  >
                    Manuelle
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                <div className="font-mono font-bold text-emerald-400">↑ / Z</div>
                <div className="text-slate-400 mt-0.5">Avancer</div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                <div className="font-mono font-bold text-rose-400">↓ / S</div>
                <div className="text-slate-400 mt-0.5">Frein / Recul</div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                <div className="font-mono font-bold text-amber-400">← / →</div>
                <div className="text-slate-400 mt-0.5">Tourner</div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span>Objectif : <strong className="font-mono text-white">{currentMission.minScoreToPass}/100</strong></span>
              </span>
              <button
                type="button"
                onClick={startGamePlay}
                className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                <span>JOUER</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* End-of-Session 3-Star Victory & Evaluation Modal */}
      {sessionSummary && (
        <div className="absolute inset-0 z-30 bg-slate-950/90 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 text-slate-100 my-auto">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <div className="text-xs text-slate-400">
                  {BENIN_CITIES[sessionSummary.city].name} · {sessionSummary.transmission === 'manual' ? t.simulator.manual : t.simulator.automatic} · {sessionSummary.distanceMeters} m
                </div>
                <h2 className="text-2xl font-semibold mt-1">{sessionSummary.missionTitle}</h2>
                <div className="flex items-center gap-1.5 mt-2">
                  {[1, 2, 3].map((sIdx) => {
                    const earnedStars = computeStars(
                      sessionSummary.totalScore,
                      currentMission.minScoreToPass,
                      sessionSummary.passed
                    );
                    const lit = sIdx <= earnedStars;
                    return (
                      <Star
                        key={sIdx}
                        className={`w-5 h-5 ${
                          lit ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                        }`}
                      />
                    );
                  })}
                  <span className="text-xs text-slate-400 ml-2">
                    {sessionSummary.passed ? 'Niveau validé' : 'Rejouez pour obtenir les étoiles'}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div
                  className={`font-mono text-3xl font-bold tabular-nums ${
                    sessionSummary.passed ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {sessionSummary.totalScore}/100
                </div>
                <div className="text-xs font-medium text-slate-400 mt-0.5">
                  {sessionSummary.passed ? t.common.passed : t.common.needsWork}
                </div>
              </div>
            </div>

            {/* 8-Axis Benin Rubric */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5">
              {(Object.keys(CATEGORY_MAX) as (keyof ScoreBreakdown)[]).map((cat) => (
                <div key={cat} className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                  <div className="text-xs text-slate-400 truncate">{t.scoring[cat]}</div>
                  <div className="font-mono text-lg font-semibold tabular-nums mt-1">
                    {sessionSummary.breakdown[cat]}{' '}
                    <span className="text-xs text-slate-500">/ {CATEGORY_MAX[cat]}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Adaptive Instructor Recommendation */}
            {(() => {
              const advice = getAdaptiveExerciseAdvice(sessionSummary.breakdown);
              const curIdx = MISSIONS.findIndex((m) => m.id === sessionSummary.missionId);
              const nextLevelMission =
                sessionSummary.passed && curIdx >= 0 && curIdx + 1 < MISSIONS.length
                  ? MISSIONS[curIdx + 1]
                  : MISSIONS.find((m) => m.id === advice.targetMissionId) ?? MISSIONS[0];
              return (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-amber-400">
                      {sessionSummary.passed ? 'Niveau suivant débloqué' : 'Recommandation du moniteur virtuel'}
                    </div>
                    <p className="text-sm text-slate-200 mt-1">{advice.recommendation}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSessionSummary(null);
                      onLaunchMission(
                        nextLevelMission.id,
                        nextLevelMission.city,
                        nextLevelMission.recommendedVehicle
                      );
                    }}
                    className="px-4 py-2 bg-amber-500 text-slate-950 text-xs font-semibold rounded-lg hover:bg-amber-400 whitespace-nowrap shrink-0"
                  >
                    {sessionSummary.passed ? `Niveau suivant : ${nextLevelMission.title[language]}` : `S'exercer : ${nextLevelMission.title[language]}`}
                  </button>
                </div>
              );
            })()}

            {/* Infractions Log */}
            {sessionSummary.infractions.length > 0 && (
              <div className="max-h-40 overflow-y-auto space-y-2 mb-5 pr-1">
                {sessionSummary.infractions.map((inf) => (
                  <div key={inf.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs">
                    <div className="flex justify-between font-semibold text-rose-300">
                      <span>{inf.title}</span>
                      <span className="font-mono tabular-nums">-{inf.penalty} pts</span>
                    </div>
                    <p className="text-slate-400 mt-1">{inf.ruleExplanation}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <span className="text-[11px] text-slate-500">{t.common.educationalDisclaimer}</span>
              <button
                type="button"
                onClick={() => triggerReset(true)}
                className="px-4 py-2 bg-slate-100 text-slate-950 rounded-lg text-xs font-semibold hover:bg-white whitespace-nowrap shrink-0"
              >
                Rejouer le niveau
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
