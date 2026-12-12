import * as THREE from 'three';
import { CityEnvironmentConfig } from '../data/beninCities';

export interface PlayerCarRefs {
  group: THREE.Group;
  leanGroup?: THREE.Group;
  wheels: THREE.Mesh[];
  frontPivots: THREE.Group[];
  steeringWheel: THREE.Group;
  leftBlinkers: THREE.Mesh[];
  rightBlinkers: THREE.Mesh[];
  brakeLights: THREE.Mesh[];
  blinkerMatLeft: THREE.MeshStandardMaterial;
  blinkerMatRight: THREE.MeshStandardMaterial;
  brakeMat: THREE.MeshStandardMaterial;
}

export interface TrafficLightRig {
  nsBulbs: THREE.MeshStandardMaterial[]; // 0: red, 1: amber, 2: green
  ewBulbs: THREE.MeshStandardMaterial[];
}

function makeAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2b303a';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 34 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeLateriteTexture(hexColor: number, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const col = new THREE.Color(hexColor);
  ctx.fillStyle = `#${col.getHexString()}`;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 3500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,230,190,0.07)';
    ctx.fillRect(x, y, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeSignTexture(label: string, bg: string, border: string, textCol: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = border;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = bg;
  ctx.fillRect(18, 18, 220, 220);
  ctx.fillStyle = textCol;
  ctx.font = 'bold 74px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildPlayerCar(isSoftwareGl: boolean): PlayerCarRefs {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    metalness: 0.35,
    roughness: 0.22,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.4,
    roughness: 0.7,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    metalness: 0.15,
    roughness: 0.4,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e3a5f,
    metalness: 0.1,
    roughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.65,
    transparent: true,
    opacity: isSoftwareGl ? 0.52 : 0.88,
    ior: 1.5,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.88,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.85,
  });

  // Lower chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.56, 4.28), bodyMat);
  chassis.position.set(0, 0.55, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Hood slope / front grille accent
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 1.35), bodyMat);
  hood.position.set(0, 0.85, -1.32);
  hood.rotation.x = 0.08;
  hood.castShadow = true;
  group.add(hood);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.08), trimMat);
  grille.position.set(0, 0.52, -2.14);
  group.add(grille);

  // Benin driving school green side stripes
  const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.13, 3.6), stripeMat);
  stripeL.position.set(-0.945, 0.58, 0);
  group.add(stripeL);
  const stripeR = stripeL.clone();
  stripeR.position.x = 0.945;
  group.add(stripeR);

  // Cabin upper structure + glass greenhouse
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.09, 1.85), bodyMat);
  cabinRoof.position.set(0, 1.44, 0.16);
  cabinRoof.castShadow = true;
  group.add(cabinRoof);

  const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.54, 1.92), glassMat);
  cabinGlass.position.set(0, 1.13, 0.15);
  group.add(cabinGlass);

  // Roof Auto-Ecole beacon sign
  const roofSignMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.1 });
  const roofSign = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.2, 0.24), roofSignMat);
  roofSign.position.set(0, 1.58, 0.1);
  roofSign.castShadow = true;
  group.add(roofSign);

  // Side mirrors (left & right)
  const mirrorGeo = new THREE.BoxGeometry(0.22, 0.12, 0.14);
  const mirrorL = new THREE.Mesh(mirrorGeo, bodyMat);
  mirrorL.position.set(-1.03, 0.95, -0.58);
  group.add(mirrorL);
  const mirrorR = new THREE.Mesh(mirrorGeo, bodyMat);
  mirrorR.position.set(1.03, 0.95, -0.58);
  group.add(mirrorR);

  // Interior steering wheel (visible in cockpit view)
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.36, 0.96, -0.45);
  steeringWheel.rotation.x = -0.35;
  const swRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 10, 24), trimMat);
  const swBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.025), trimMat);
  steeringWheel.add(swRing, swBar);
  group.add(steeringWheel);

  // Headlights
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff3c4,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });
  const headL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.15, 0.08), headMat);
  headL.position.set(-0.64, 0.6, -2.14);
  const headR = headL.clone();
  headR.position.x = 0.64;
  group.add(headL, headR);

  // Brake lights
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.25,
    roughness: 0.25,
  });
  const brakeL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.06), brakeMat);
  brakeL.position.set(-0.62, 0.62, 2.14);
  const brakeR = brakeL.clone();
  brakeR.position.x = 0.62;
  group.add(brakeL, brakeR);

  // Blinkers (left & right front+rear)
  const blinkerMatLeft = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    emissive: 0xf59e0b,
    emissiveIntensity: 0,
    roughness: 0.3,
  });
  const blinkerMatRight = blinkerMatLeft.clone();

  const bFL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.09), blinkerMatLeft);
  bFL.position.set(-0.86, 0.58, -2.13);
  const bRL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), blinkerMatLeft);
  bRL.position.set(-0.84, 0.62, 2.14);

  const bFR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.09), blinkerMatRight);
  bFR.position.set(0.86, 0.58, -2.13);
  const bRR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), blinkerMatRight);
  bRR.position.set(0.84, 0.62, 2.14);

  group.add(bFL, bRL, bFR, bRR);

  // 4 Wheels grounded so wheel bottom rests at y = 0
  const wheels: THREE.Mesh[] = [];
  const frontPivots: THREE.Group[] = [];
  const wheelRadius = 0.34;
  const positions: [number, number, boolean][] = [
    [-0.92, -1.32, true],
    [0.92, -1.32, true],
    [-0.92, 1.32, false],
    [0.92, 1.32, false],
  ];

  const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.24, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.25, 14);
  rimGeo.rotateZ(Math.PI / 2);

  for (const [wx, wz, isFront] of positions) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wheelRadius, wz);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    tire.add(rim);
    tire.castShadow = true;
    pivot.add(tire);
    group.add(pivot);
    wheels.push(tire);
    if (isFront) frontPivots.push(pivot);
  }

  return {
    group,
    wheels,
    frontPivots,
    steeringWheel,
    leftBlinkers: [bFL, bRL],
    rightBlinkers: [bFR, bRR],
    brakeLights: [brakeL, brakeR],
    blinkerMatLeft,
    blinkerMatRight,
    brakeMat,
  };
}

export function buildPlayerMotorcycle(): PlayerCarRefs {
  const group = new THREE.Group();
  const leanGroup = new THREE.Group();
  group.add(leanGroup);

  const tankMat = new THREE.MeshPhysicalMaterial({
    color: 0xeab308,
    metalness: 0.4,
    roughness: 0.2,
    clearcoat: 0.9,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.75,
    roughness: 0.35,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.88,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.85,
  });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.72 });
  const helmetMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.18,
    metalness: 0.2,
    clearcoat: 0.85,
  });

  // Wheels (radius = 0.31)
  const wheelRadius = 0.31;
  const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.13, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.14, 14);
  rimGeo.rotateZ(Math.PI / 2);

  const frontPivot = new THREE.Group();
  frontPivot.position.set(0, wheelRadius, -0.72);
  const wheelF = new THREE.Mesh(tireGeo, tireMat);
  const rimF = new THREE.Mesh(rimGeo, rimMat);
  wheelF.add(rimF);
  wheelF.castShadow = true;
  frontPivot.add(wheelF);

  const rearPivot = new THREE.Group();
  rearPivot.position.set(0, wheelRadius, 0.72);
  const wheelR = new THREE.Mesh(tireGeo, tireMat);
  const rimR = new THREE.Mesh(rimGeo, rimMat);
  wheelR.add(rimR);
  wheelR.castShadow = true;
  rearPivot.add(wheelR);
  leanGroup.add(frontPivot, rearPivot);

  // Frame, Engine, Exhaust & Fuel Tank
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.56), frameMat);
  engine.position.set(0, 0.44, 0.05);
  engine.castShadow = true;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.74), tireMat);
  seat.position.set(0, 0.78, 0.24);
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.52), tankMat);
  tank.position.set(0, 0.86, -0.25);
  tank.castShadow = true;
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.85, 10), rimMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.19, 0.34, 0.36);

  // Fork & Handlebar steering group
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(0, 0.98, -0.52);
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.65, 0.07), rimMat);
  fork.position.set(0, -0.28, -0.06);
  fork.rotation.x = 0.28;
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.74, 10), frameMat);
  handlebar.rotation.z = Math.PI / 2;
  steeringWheel.add(fork, handlebar);

  // Headlight, Brake light, Blinkers
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff3c4,
    emissiveIntensity: 1.5,
  });
  const headLight = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), headMat);
  headLight.position.set(0, -0.04, -0.14);
  steeringWheel.add(headLight);

  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.35,
  });
  const brakeLight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.06), brakeMat);
  brakeLight.position.set(0, 0.72, 0.94);

  const blinkerMatLeft = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    emissive: 0xf59e0b,
    emissiveIntensity: 0,
  });
  const blinkerMatRight = blinkerMatLeft.clone();
  const bL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.07), blinkerMatLeft);
  bL.position.set(-0.22, 0.72, 0.9);
  const bR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.07), blinkerMatRight);
  bR.position.set(0.22, 0.72, 0.9);

  // Helmeted Rider (Yellow Zémidjan vest + fastened helmet)
  const riderLegs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.3), pantsMat);
  riderLegs.position.set(0, 0.74, 0.14);
  const riderTorso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.28), vestMat);
  riderTorso.position.set(0, 1.15, 0.18);
  riderTorso.rotation.x = 0.18;
  riderTorso.castShadow = true;
  const riderHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), skinMat);
  riderHead.position.set(0, 1.54, 0.09);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), helmetMat);
  helmet.position.set(0, 1.56, 0.09);
  helmet.castShadow = true;

  leanGroup.add(
    engine,
    seat,
    tank,
    exhaust,
    steeringWheel,
    brakeLight,
    bL,
    bR,
    riderLegs,
    riderTorso,
    riderHead,
    helmet
  );

  return {
    group,
    leanGroup,
    wheels: [wheelF, wheelR],
    frontPivots: [frontPivot],
    steeringWheel,
    leftBlinkers: [bL],
    rightBlinkers: [bR],
    brakeLights: [brakeLight],
    blinkerMatLeft,
    blinkerMatRight,
    brakeMat,
  };
}

export function buildTrafficVehicle(kind: 'taxi' | 'zemidjan' | 'truck'): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'zemidjan') {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5, metalness: 0.6 });
    const vestMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 }); // Iconic yellow Benin zemidjan vest
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.75 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.11, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const wF = new THREE.Mesh(wheelGeo, tireMat);
    wF.position.set(0, 0.28, -0.62);
    const wR = new THREE.Mesh(wheelGeo, tireMat);
    wR.position.set(0, 0.28, 0.62);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 1.3), frameMat);
    chassis.position.set(0, 0.55, 0);
    const riderTorso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.32), vestMat);
    riderTorso.position.set(0, 1.05, 0.08);
    const riderHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skinMat);
    riderHead.position.set(0, 1.46, 0.05);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), frameMat);
    helmet.position.set(0, 1.48, 0.05);

    g.userData.wheels = [wF, wR];
    g.userData.isMoto = true;
    g.add(wF, wR, chassis, riderTorso, riderHead, helmet);
    return g;
  }

  if (kind === 'truck') {
    const cabMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.35 });
    const cargoMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7, metalness: 0.1 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 1.9), cabMat);
    cab.position.set(0, 1.2, -2.0);
    cab.castShadow = true;
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.35, 4.4), cargoMat);
    cargo.position.set(0, 1.55, 1.2);
    cargo.castShadow = true;

    const wGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.3, 14);
    wGeo.rotateZ(Math.PI / 2);
    for (const [x, z] of [
      [-1.08, -2.0],
      [1.08, -2.0],
      [-1.08, 0.8],
      [1.08, 0.8],
      [-1.08, 2.5],
      [1.08, 2.5],
    ]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(x, 0.44, z);
      g.add(w);
    }
    g.add(cab, cargo);
    return g;
  }

  // Benin yellow taxi
  const taxiMat = new THREE.MeshPhysicalMaterial({
    color: 0xeab308,
    roughness: 0.28,
    metalness: 0.3,
    clearcoat: 0.7,
  });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.5 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.54, 4.05), taxiMat);
  body.position.set(0, 0.52, 0);
  body.castShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.52, 1.85), glassMat);
  cabin.position.set(0, 1.05, 0.12);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.8), taxiMat);
  roof.position.set(0, 1.34, 0.12);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.16, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 0.5 })
  );
  sign.position.set(0, 1.46, 0.05);

  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14);
  wGeo.rotateZ(Math.PI / 2);
  for (const [x, z] of [
    [-0.88, -1.25],
    [0.88, -1.25],
    [-0.88, 1.25],
    [0.88, 1.25],
  ]) {
    const w = new THREE.Mesh(wGeo, tireMat);
    w.position.set(x, 0.32, z);
    g.add(w);
  }
  g.add(body, cabin, roof, sign);
  return g;
}

export function buildPedestrian(shirtColor: number): THREE.Group {
  const g = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.72 });

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.76, 0.16), pantsMat);
  legL.position.set(-0.1, 0.38, 0);
  const legR = legL.clone();
  legR.position.x = 0.1;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), shirtMat);
  torso.position.set(0, 1.04, 0);
  torso.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), skinMat);
  head.position.set(0, 1.48, 0);
  head.castShadow = true;

  g.userData.legL = legL;
  g.userData.legR = legR;
  g.add(legL, legR, torso, head);
  return g;
}

export function buildRoadSign3D(
  label: string,
  bg: string,
  border: string,
  textCol: string,
  maxAnisotropy: number
): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.35 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.7, 10), poleMat);
  pole.position.y = 1.35;
  pole.castShadow = true;

  const tex = makeSignTexture(label, bg, border, textCol, maxAnisotropy);
  const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6, metalness: 0.4 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.05), [
    backMat,
    backMat,
    backMat,
    backMat,
    faceMat,
    backMat,
  ]);
  board.position.set(0, 2.45, 0.04);
  board.castShadow = true;

  g.add(pole, board);
  return g;
}

export function buildBeninEnvironment(
  scene: THREE.Scene,
  city: CityEnvironmentConfig,
  maxAnisotropy: number
): { trafficLights: TrafficLightRig } {
  scene.background = new THREE.Color(city.skyHex);
  scene.fog = new THREE.FogExp2(city.fogHex, 0.0055);

  // Terrain ground (laterite Beninese shoulder)
  const lateriteTex = makeLateriteTexture(city.shoulderHex, maxAnisotropy);
  const groundMat = new THREE.MeshStandardMaterial({
    map: lateriteTex,
    roughness: 0.92,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  scene.add(ground);

  // Main N-S and E-W Asphalt Roads (offset Y >= 0.02 to prevent Z-fighting)
  const asphaltTex = makeAsphaltTexture(maxAnisotropy);
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.8,
    metalness: 0.05,
  });

  const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(13, 360), roadMat);
  roadNS.rotation.x = -Math.PI / 2;
  roadNS.position.y = 0.025;
  roadNS.receiveShadow = true;
  scene.add(roadNS);

  const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(360, 13), roadMat);
  roadEW.rotation.x = -Math.PI / 2;
  roadEW.position.y = 0.03;
  roadEW.receiveShadow = true;
  scene.add(roadEW);

  // Sidewalks around intersection corners
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  const cornerCoords = [
    [-16, -16],
    [16, -16],
    [-16, 16],
    [16, 16],
  ];
  for (const [cx, cz] of cornerCoords) {
    const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(19, 0.16, 19), curbMat);
    sidewalk.position.set(cx, 0.08, cz);
    sidewalk.receiveShadow = true;
    scene.add(sidewalk);
  }

  // Lane markings & stop lines (Instanced / batched cleanly)
  const paintMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.5,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const dashGeo = new THREE.PlaneGeometry(0.24, 3.2);
  dashGeo.rotateX(-Math.PI / 2);
  const dashCoords: [number, number, number][] = [];
  for (let z = -150; z <= 150; z += 7.5) {
    if (Math.abs(z) < 12) continue;
    dashCoords.push([0, z, 0]);
  }
  for (let x = -150; x <= 150; x += 7.5) {
    if (Math.abs(x) < 12) continue;
    dashCoords.push([x, 0, Math.PI / 2]);
  }
  const dashInst = new THREE.InstancedMesh(dashGeo, paintMat, dashCoords.length);
  const dummy = new THREE.Object3D();
  dashCoords.forEach(([x, z, rotY], i) => {
    dummy.position.set(x, 0.045, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.updateMatrix();
    dashInst.setMatrixAt(i, dummy.matrix);
  });
  dashInst.computeBoundingSphere();
  scene.add(dashInst);

  // Stop lines (4 approaches)
  const stopLineGeo = new THREE.PlaneGeometry(6.2, 0.55);
  stopLineGeo.rotateX(-Math.PI / 2);
  const stopSouth = new THREE.Mesh(stopLineGeo, paintMat);
  stopSouth.position.set(3.2, 0.048, 10.2); // Approaching North (+Z -> -Z)
  const stopNorth = new THREE.Mesh(stopLineGeo, paintMat);
  stopNorth.position.set(-3.2, 0.048, -10.2);
  const stopEast = new THREE.Mesh(stopLineGeo, paintMat);
  stopEast.rotation.y = Math.PI / 2;
  stopEast.position.set(10.2, 0.048, -3.2);
  const stopWest = new THREE.Mesh(stopLineGeo, paintMat);
  stopWest.rotation.y = Math.PI / 2;
  stopWest.position.set(-10.2, 0.048, 3.2);
  scene.add(stopSouth, stopNorth, stopEast, stopWest);

  // Crosswalk zebra stripes near intersection (Z = +12.2 and Z = -12.2)
  const zebraGeo = new THREE.PlaneGeometry(0.65, 2.5);
  zebraGeo.rotateX(-Math.PI / 2);
  const zebraPositions: [number, number][] = [];
  for (let x = -5.2; x <= 5.2; x += 1.3) {
    zebraPositions.push([x, 12.2]);
    zebraPositions.push([x, -12.2]);
  }
  // School zone crosswalk further along road at Z = -55
  for (let x = -5.2; x <= 5.2; x += 1.3) {
    zebraPositions.push([x, -55]);
  }
  const zebraInst = new THREE.InstancedMesh(zebraGeo, paintMat, zebraPositions.length);
  zebraPositions.forEach(([x, z], i) => {
    dummy.position.set(x, 0.048, z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    zebraInst.setMatrixAt(i, dummy.matrix);
  });
  zebraInst.computeBoundingSphere();
  scene.add(zebraInst);

  // Blue Parking Bay (Zone Créneau) at X = +5.3, Z = 36..44
  const parkingBoxMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0.38,
    roughness: 0.6,
  });
  const parkingZone = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 7.6), parkingBoxMat);
  parkingZone.rotation.x = -Math.PI / 2;
  parkingZone.position.set(4.8, 0.042, 36);
  scene.add(parkingZone);

  const parkingOutline = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 7.8), paintMat);
  parkingOutline.rotation.x = -Math.PI / 2;
  parkingOutline.position.set(4.8, 0.036, 36);
  scene.add(parkingOutline);

  // Roundabout island marker at Z = -95 for Porto-Novo / extended practice
  const islandMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  const roundaboutIsland = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.8, 0.35, 28), islandMat);
  roundaboutIsland.position.set(0, 0.175, -95);
  roundaboutIsland.receiveShadow = true;
  const roundaboutRing = new THREE.Mesh(new THREE.RingGeometry(5.8, 12.2, 32), roadMat);
  roundaboutRing.rotation.x = -Math.PI / 2;
  roundaboutRing.position.set(0, 0.034, -95);
  scene.add(roundaboutIsland, roundaboutRing);

  // Traffic Light Rig (4 Poles at the main intersection)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

  const nsRedMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 0 });
  const nsAmberMat = new THREE.MeshStandardMaterial({ color: 0x451a03, emissive: 0xf59e0b, emissiveIntensity: 0 });
  const nsGreenMat = new THREE.MeshStandardMaterial({ color: 0x052e16, emissive: 0x22c55e, emissiveIntensity: 2.2 });

  const ewRedMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 2.2 });
  const ewAmberMat = new THREE.MeshStandardMaterial({ color: 0x451a03, emissive: 0xf59e0b, emissiveIntensity: 0 });
  const ewGreenMat = new THREE.MeshStandardMaterial({ color: 0x052e16, emissive: 0x22c55e, emissiveIntensity: 0 });

  const lightPlacements: [number, number, number, boolean][] = [
    [7.2, 9.2, 0, true], // Facing Southbound/Northbound player
    [-7.2, -9.2, Math.PI, true],
    [9.2, -7.2, -Math.PI / 2, false],
    [-9.2, 7.2, Math.PI / 2, false],
  ];

  for (const [lx, lz, rotY, isNS] of lightPlacements) {
    const rig = new THREE.Group();
    rig.position.set(lx, 0, lz);
    rig.rotation.y = rotY;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 4.6, 10), poleMat);
    pole.position.y = 2.3;
    pole.castShadow = true;

    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.14), poleMat);
    arm.position.set(-1.1, 4.5, 0);

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.25, 0.34), housingMat);
    box.position.set(-1.8, 4.1, 0);

    const mats = isNS ? [nsRedMat, nsAmberMat, nsGreenMat] : [ewRedMat, ewAmberMat, ewGreenMat];
    const offsets = [0.36, 0, -0.36];
    offsets.forEach((oy, idx) => {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mats[idx]);
      bulb.position.set(-1.8, 4.1 + oy, 0.16);
      rig.add(bulb);
      const bulbBack = bulb.clone();
      bulbBack.position.z = -0.16;
      rig.add(bulbBack);
    });

    rig.add(pole, arm, box);
    scene.add(rig);
  }

  // Roadside Benin Road Signs
  const sign50 = buildRoadSign3D('50', '#ffffff', '#dc2626', '#0f172a', maxAnisotropy);
  sign50.position.set(7.4, 0, 52);
  scene.add(sign50);

  const signStop = buildRoadSign3D('STOP', '#dc2626', '#ffffff', '#ffffff', maxAnisotropy);
  signStop.position.set(7.4, 0, 14.5);
  scene.add(signStop);

  const sign30 = buildRoadSign3D('30', '#ffffff', '#dc2626', '#0f172a', maxAnisotropy);
  sign30.position.set(7.4, 0, -40);
  scene.add(sign30);

  const signP = buildRoadSign3D('P', '#0284c7', '#ffffff', '#ffffff', maxAnisotropy);
  signP.position.set(7.4, 0, 32);
  scene.add(signP);

  // Palm Trees via InstancedMesh (>25 trees along Beninese avenues)
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 5.2, 8);
  trunkGeo.translate(0, 2.6, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.9 });
  const crownGeo = new THREE.ConeGeometry(2.1, 1.9, 7);
  crownGeo.translate(0, 5.5, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.8 });

  const treeCoords: [number, number][] = [];
  for (let z = -125; z <= 125; z += 18) {
    if (Math.abs(z) < 22) continue;
    treeCoords.push([-10.5, z]);
    treeCoords.push([10.5, z]);
  }
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
  treeCoords.forEach(([tx, tz], i) => {
    const s = 0.85 + ((i * 37) % 30) / 100;
    dummy.position.set(tx, 0, tz);
    dummy.rotation.set(0, (i * 1.1) % Math.PI, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    crownInst.setMatrixAt(i, dummy.matrix);
  });
  trunkInst.castShadow = true;
  crownInst.castShadow = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  scene.add(trunkInst, crownInst);

  // Urban Beninese Buildings lining avenues
  const bGeo = new THREE.BoxGeometry(1, 1, 1);
  bGeo.translate(0, 0.5, 0);
  const bMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const buildingSpots: [number, number, number, number, number][] = [];
  for (let z = -120; z <= 120; z += 24) {
    if (Math.abs(z) < 28) continue;
    buildingSpots.push([-22, z, 11, 6 + (Math.abs(z) % 7), 14]);
    buildingSpots.push([22, z, 11, 5 + (Math.abs(z + 5) % 8), 14]);
  }
  const bInst = new THREE.InstancedMesh(bGeo, bMat, buildingSpots.length);
  const tmpColor = new THREE.Color();
  buildingSpots.forEach(([bx, bz, bw, bh, bd], i) => {
    dummy.position.set(bx, 0, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(bw, bh, bd);
    dummy.updateMatrix();
    bInst.setMatrixAt(i, dummy.matrix);
    tmpColor.setHex(city.buildingPalette[i % city.buildingPalette.length]);
    bInst.setColorAt(i, tmpColor);
  });
  bInst.receiveShadow = true;
  bInst.castShadow = true;
  bInst.computeBoundingSphere();
  scene.add(bInst);

  return {
    trafficLights: {
      nsBulbs: [nsRedMat, nsAmberMat, nsGreenMat],
      ewBulbs: [ewRedMat, ewAmberMat, ewGreenMat],
    },
  };
}
