import * as THREE from 'three';
import {
  ACCESSORIES,
  CHARACTERS,
  FOOTWEAR,
  OUTFITS,
  WRIST_GEAR,
} from '../data/gameData';
import { AvatarConfig, EmoteId } from '../types';

export interface HumanAvatarRig {
  root: THREE.Group;
  upperBody: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  applyConfig: (config: AvatarConfig) => void;
  triggerEmote: (emote: EmoteId) => void;
  updateIdle: (time: number, phaseOffset: number, ready: boolean, walkPreview?: boolean) => void;
  dispose: () => void;
}

export function createHumanAvatar3D(initialConfig: AvatarConfig): HumanAvatarRig {
  const root = new THREE.Group();

  // Calibrated PBR Materials
  const skinMat = new THREE.MeshStandardMaterial({
    color: '#dfb699',
    roughness: 0.56,
    metalness: 0.02,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: '#b57b6c',
    roughness: 0.45,
    metalness: 0.05,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.42,
    metalness: 0.14,
  });
  const hairHighlightMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.22,
  });
  const primarySuitMat = new THREE.MeshStandardMaterial({
    color: '#161a25',
    roughness: 0.62,
    metalness: 0.16,
  });
  const secondarySuitMat = new THREE.MeshStandardMaterial({
    color: '#262c3d',
    roughness: 0.5,
    metalness: 0.24,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#06b6d4',
    emissive: '#06b6d4',
    emissiveIntensity: 0.9,
    roughness: 0.24,
    metalness: 0.5,
  });
  const innerTeeMat = new THREE.MeshStandardMaterial({
    color: '#0e111a',
    roughness: 0.72,
    metalness: 0.08,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: '#11141d',
    roughness: 0.55,
    metalness: 0.25,
  });
  const shoePrimaryMat = new THREE.MeshStandardMaterial({
    color: '#0e1119',
    roughness: 0.58,
    metalness: 0.18,
  });
  const shoeSoleMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.42,
    metalness: 0.1,
  });
  const shoeAccentMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.45,
  });

  // Anime Eye Materials
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  const irisMat = new THREE.MeshStandardMaterial({
    color: '#06b6d4',
    emissive: '#06b6d4',
    emissiveIntensity: 0.28,
    roughness: 0.15,
    metalness: 0.1,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#090d16' });
  const lashMat = new THREE.MeshBasicMaterial({ color: '#0b0e17' });

  const visorMat = new THREE.MeshPhysicalMaterial({
    color: '#0891b2',
    metalness: 0.25,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.82,
  });
  const darkLensMat = new THREE.MeshPhysicalMaterial({
    color: '#0a0d16',
    metalness: 0.45,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });
  const helmetShellMat = new THREE.MeshPhysicalMaterial({
    color: '#141824',
    metalness: 0.55,
    roughness: 0.24,
    clearcoat: 1.0,
  });
  const metalAccMat = new THREE.MeshStandardMaterial({
    color: '#dbe4f0',
    metalness: 0.9,
    roughness: 0.2,
  });
  const watchGlowMat = new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    emissive: '#22d3ee',
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });

  // Ground contact shadow disc
  const shadowGeo = new THREE.CircleGeometry(0.44, 24);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#000000',
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.position.y = 0.015;
  root.add(shadowDisc);

  // Articulated Legs + Switchable Footwear (y = 0 to 0.93)
  const legGroups: THREE.Group[] = [];
  const cargoPockets: THREE.Mesh[] = [];
  const kneePads: THREE.Mesh[] = [];
  const bootSets: THREE.Group[] = [];
  const sneakerSets: THREE.Group[] = [];
  const highTopSets: THREE.Group[] = [];

  const buildLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.105, 0.92, 0);

    // Thigh (relative to hip pivot at y = 0.92)
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.084, 0.064, 0.41, 14),
      primarySuitMat
    );
    thigh.position.set(0, -0.2, 0);
    thigh.castShadow = true;
    leg.add(thigh);

    // Streetwear cargo pocket
    const cargo = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.14, 0.11),
      secondarySuitMat
    );
    cargo.position.set(side * 0.072, -0.25, 0.01);
    leg.add(cargo);
    cargoPockets.push(cargo);

    // Knee pad (Racing Suit)
    const knee = new THREE.Mesh(
      new THREE.BoxGeometry(0.098, 0.095, 0.055),
      secondarySuitMat
    );
    knee.position.set(0, -0.41, 0.052);
    leg.add(knee);
    kneePads.push(knee);

    // Shin
    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.064, 0.05, 0.36, 14),
      primarySuitMat
    );
    shin.position.set(0, -0.58, 0);
    shin.castShadow = true;
    leg.add(shin);

    // Side telemetry stripe
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.66, 0.02), trimMat);
    seam.position.set(side * 0.068, -0.39, 0);
    leg.add(seam);

    // Footwear 1: Pro Racing Boots
    const bootGroup = new THREE.Group();
    bootGroup.position.set(0, -0.92, 0);
    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.042, 0.245), shoePrimaryMat);
    bootSole.position.set(0, 0.021, 0.038);
    bootSole.castShadow = true;
    const bootUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.054, 0.06, 0.18, 12),
      shoePrimaryMat
    );
    bootUpper.position.set(0, 0.115, 0);
    const bootToe = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), shoePrimaryMat);
    bootToe.scale.set(0.95, 0.62, 1.35);
    bootToe.position.set(0, 0.055, 0.095);
    const bootAccent = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.016, 0.14), shoeAccentMat);
    bootAccent.position.set(0, 0.052, 0.01);
    bootGroup.add(bootSole, bootUpper, bootToe, bootAccent);
    leg.add(bootGroup);
    bootSets.push(bootGroup);

    // Footwear 2: Designer Low-Top Sneakers
    const sneakerGroup = new THREE.Group();
    sneakerGroup.position.set(0, -0.92, 0);
    const sSole = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.048, 0.265), shoeSoleMat);
    sSole.position.set(0, 0.024, 0.04);
    sSole.castShadow = true;
    const sBody = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.078, 0.23), shoePrimaryMat);
    sBody.position.set(0, 0.082, 0.036);
    const sTongue = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.065, 0.04), shoeAccentMat);
    sTongue.position.set(0, 0.115, 0.08);
    sTongue.rotation.x = -0.35;
    const sHeel = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.022, 0.055), shoeAccentMat);
    sHeel.position.set(0, 0.045, -0.078);
    sneakerGroup.add(sSole, sBody, sTongue, sHeel);
    leg.add(sneakerGroup);
    sneakerSets.push(sneakerGroup);

    // Footwear 3: Apex Cyber High-Tops
    const highTopGroup = new THREE.Group();
    highTopGroup.position.set(0, -0.92, 0);
    const hSole = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.05, 0.27), shoeSoleMat);
    hSole.position.set(0, 0.025, 0.04);
    hSole.castShadow = true;
    const hBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.066, 0.17, 12),
      shoePrimaryMat
    );
    hBody.position.set(0, 0.12, 0.005);
    const hToe = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.07, 0.14), shoePrimaryMat);
    hToe.position.set(0, 0.075, 0.085);
    const hStrap = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.022, 0.125), shoeAccentMat);
    hStrap.position.set(0, 0.165, 0.01);
    highTopGroup.add(hSole, hBody, hToe, hStrap);
    leg.add(highTopGroup);
    highTopSets.push(highTopGroup);

    return leg;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  legGroups.push(leftLeg, rightLeg);
  root.add(leftLeg, rightLeg);

  // Pelvis / Waist
  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.155, 0.15, 16),
    secondarySuitMat
  );
  pelvis.position.set(0, 0.94, 0);
  pelvis.scale.set(1.04, 1, 0.72);
  pelvis.castShadow = true;
  root.add(pelvis);

  // Upper body group (breathing, torso tilt, outfit geometry swap)
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 1.0, 0);
  root.add(upperBody);

  // Base core torso (slim athletic proportions)
  const abdomen = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.15, 0.21, 16),
    primarySuitMat
  );
  abdomen.position.set(0, 0.11, 0);
  abdomen.scale.set(1.06, 1, 0.72);
  abdomen.castShadow = true;
  upperBody.add(abdomen);

  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.175, 0.27, 16),
    primarySuitMat
  );
  chest.position.set(0, 0.34, 0);
  chest.scale.set(1.12, 1, 0.74);
  chest.castShadow = true;
  upperBody.add(chest);

  // --- OUTFIT 1: Racing Suit Panels ---
  const suitOverlay = new THREE.Group();
  const chestPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.27, 0.23, 0.055),
    secondarySuitMat
  );
  chestPlate.position.set(0, 0.35, 0.125);
  const chestTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.34, 0.025), trimMat);
  chestTrimL.position.set(-0.095, 0.28, 0.15);
  chestTrimL.rotation.z = -0.14;
  const chestTrimR = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.34, 0.025), trimMat);
  chestTrimR.position.set(0.095, 0.28, 0.15);
  chestTrimR.rotation.z = 0.14;
  const suitCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.084, 0.102, 0.072, 16),
    secondarySuitMat
  );
  suitCollar.position.set(0, 0.495, 0);
  suitOverlay.add(chestPlate, chestTrimL, chestTrimR, suitCollar);
  upperBody.add(suitOverlay);

  // --- OUTFIT 2: Stylish Hoodie ---
  const hoodieOverlay = new THREE.Group();
  const hoodieTorso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.228, 0.205, 0.46, 16),
    primarySuitMat
  );
  hoodieTorso.position.set(0, 0.24, 0);
  hoodieTorso.scale.set(1.12, 1, 0.8);
  hoodieTorso.castShadow = true;
  const hoodCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.044, 10, 18),
    secondarySuitMat
  );
  hoodCollar.rotation.x = Math.PI / 2 + 0.24;
  hoodCollar.position.set(0, 0.49, -0.025);
  const hoodBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.14, 0.11),
    secondarySuitMat
  );
  hoodBack.position.set(0, 0.44, -0.155);
  hoodBack.rotation.x = 0.28;
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.05), secondarySuitMat);
  pocket.position.set(0, 0.11, 0.152);
  const cordL = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.17, 6), trimMat);
  cordL.position.set(-0.04, 0.36, 0.168);
  const cordR = cordL.clone();
  cordR.position.x = 0.04;
  const hoodieStripe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.022, 0.02), trimMat);
  hoodieStripe.position.set(0, 0.31, 0.17);
  hoodieOverlay.add(hoodieTorso, hoodCollar, hoodBack, pocket, cordL, cordR, hoodieStripe);
  upperBody.add(hoodieOverlay);

  // --- OUTFIT 3: Futuristic Jacket ---
  const jacketOverlay = new THREE.Group();
  const innerTee = new THREE.Mesh(
    new THREE.CylinderGeometry(0.195, 0.17, 0.43, 14),
    innerTeeMat
  );
  innerTee.position.set(0, 0.25, 0.015);
  innerTee.scale.set(1.06, 1, 0.72);
  const jPanelL = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.4, 0.16), primarySuitMat);
  jPanelL.position.set(-0.125, 0.27, 0.04);
  jPanelL.rotation.z = -0.05;
  const jPanelR = jPanelL.clone();
  jPanelR.position.x = 0.125;
  jPanelR.rotation.z = 0.05;
  const jLapelL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.36, 0.035), trimMat);
  jLapelL.position.set(-0.065, 0.29, 0.135);
  const jLapelR = jLapelL.clone();
  jLapelR.position.x = 0.065;
  const techCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.12, 0.11, 14, 1, true, 0.6, Math.PI * 1.65),
    secondarySuitMat
  );
  techCollar.position.set(0, 0.51, -0.01);
  const collarGlow = new THREE.Mesh(
    new THREE.TorusGeometry(0.106, 0.009, 8, 18, Math.PI * 1.45),
    trimMat
  );
  collarGlow.rotation.x = Math.PI / 2;
  collarGlow.rotation.z = -Math.PI * 0.22;
  collarGlow.position.set(0, 0.56, -0.01);
  jacketOverlay.add(innerTee, jPanelL, jPanelR, jLapelL, jLapelR, techCollar, collarGlow);
  upperBody.add(jacketOverlay);

  // --- OUTFIT 4: Streetwear Set ---
  const streetOverlay = new THREE.Group();
  const bomberBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.19, 0.36, 16),
    primarySuitMat
  );
  bomberBody.position.set(0, 0.3, 0);
  bomberBody.scale.set(1.14, 1, 0.78);
  const utilityBelt = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.055, 0.26), secondarySuitMat);
  utilityBelt.position.set(0, 0.04, 0.01);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.03), trimMat);
  buckle.position.set(0, 0.04, 0.145);
  const streetBand = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.28), trimMat);
  streetBand.position.set(0, 0.16, 0.01);
  streetOverlay.add(bomberBody, utilityBelt, buckle, streetBand);
  upperBody.add(streetOverlay);

  // Arms & Sculpted Hands + Gloves + Wrist Watch
  const bareHands: THREE.Group[] = [];
  const glovedHands: THREE.Group[] = [];
  let leftWatchMesh: THREE.Group | null = null;

  const buildArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.255, 0.44, 0);

    const shoulder = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 14, 12),
      secondarySuitMat
    );
    shoulder.castShadow = true;
    arm.add(shoulder);

    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.048, 0.25, 12),
      primarySuitMat
    );
    upper.position.set(0, -0.135, 0);
    upper.castShadow = true;
    arm.add(upper);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.038, 0.24, 12),
      secondarySuitMat
    );
    forearm.position.set(0, -0.36, 0.025);
    forearm.rotation.x = -0.18;
    forearm.castShadow = true;
    arm.add(forearm);

    // Wrist Watch on Left Forearm
    if (side === -1) {
      const watch = new THREE.Group();
      watch.position.set(0, -0.445, 0.042);
      watch.rotation.x = -0.18;
      const strap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.044, 0.035, 14),
        shoePrimaryMat
      );
      const bezel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.016, 12),
        metalAccMat
      );
      bezel.rotation.z = Math.PI / 2;
      bezel.position.set(-0.04, 0, 0.01);
      const dial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.018, 12),
        watchGlowMat
      );
      dial.rotation.z = Math.PI / 2;
      dial.position.set(-0.041, 0, 0.01);
      watch.add(strap, bezel, dial);
      arm.add(watch);
      leftWatchMesh = watch;
    }

    // Articulated Hand Builder (Palm + Fingers + Thumb)
    const makeHand = (mat: THREE.Material, cuffMat?: THREE.Material) => {
      const h = new THREE.Group();
      h.position.set(0, -0.49, 0.052);
      h.rotation.x = -0.18;
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.058, 0.032), mat);
      const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.052, 0.026), mat);
      fingers.position.set(0, -0.052, 0.004);
      fingers.rotation.x = 0.14;
      const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.038, 0.022), mat);
      thumb.position.set(-side * 0.028, -0.015, 0.018);
      thumb.rotation.z = side * 0.35;
      h.add(palm, fingers, thumb);
      if (cuffMat) {
        const cuff = new THREE.Mesh(
          new THREE.CylinderGeometry(0.043, 0.042, 0.032, 12),
          cuffMat
        );
        cuff.position.set(0, 0.032, 0);
        h.add(cuff);
      }
      return h;
    };

    const bare = makeHand(skinMat);
    const gloved = makeHand(gloveMat, trimMat);
    arm.add(bare, gloved);
    bareHands.push(bare);
    glovedHands.push(gloved);

    return arm;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  upperBody.add(leftArm, rightArm);

  // Neck
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.058, 0.1, 14),
    skinMat
  );
  neck.position.set(0, 0.54, 0.01);
  upperBody.add(neck);

  // Head Group (Anime Face + Expressive Eyes + Multi-Section Hairstyles)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.66, 0.015);
  upperBody.add(headGroup);

  const faceGroup = new THREE.Group();
  headGroup.add(faceGroup);

  // Anime Head Sculpt: rounded upper cranium + tapered pointed-soft chin/jaw
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.114, 22, 18), skinMat);
  cranium.scale.set(0.92, 1.02, 0.98);
  cranium.position.set(0, 0.022, 0);
  cranium.castShadow = true;
  faceGroup.add(cranium);

  const jaw = new THREE.Mesh(
    new THREE.ConeGeometry(0.096, 0.125, 16),
    skinMat
  );
  jaw.rotation.x = Math.PI;
  jaw.scale.set(0.92, 1.0, 0.85);
  jaw.position.set(0, -0.05, 0.014);
  faceGroup.add(jaw);

  // Subtle Ears
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), skinMat);
    ear.scale.set(0.42, 0.95, 0.65);
    ear.position.set(s * 0.104, -0.005, -0.01);
    faceGroup.add(ear);
  });

  // Delicate Anime Nose + Subtle Mouth Line
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.028, 6), skinMat);
  nose.rotation.x = Math.PI * 0.4;
  nose.position.set(0, -0.02, 0.108);
  faceGroup.add(nose);

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.004, 0.008), lipMat);
  mouth.position.set(0, -0.054, 0.096);
  faceGroup.add(mouth);

  // Expressive Layered Anime Eyes (Sclera + Colored Iris + Pupil + Specular Catchlights + Lash Arch + Brow)
  const browMeshes: THREE.Mesh[] = [];
  [-1, 1].forEach((s) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(s * 0.038, 0.008, 0.092);
    eyePivot.rotation.y = s * 0.18;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), eyeWhiteMat);
    sclera.scale.set(1.18, 0.92, 0.35);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 12, 10), irisMat);
    iris.scale.set(0.88, 1.12, 0.38);
    iris.position.set(-s * 0.001, -0.001, 0.005);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), pupilMat);
    pupil.scale.set(0.85, 1.05, 0.4);
    pupil.position.set(-s * 0.001, -0.001, 0.008);

    // Dual anime catchlight highlights for lively glossy expression
    const catchMain = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 6), eyeWhiteMat);
    catchMain.position.set(-0.005, 0.006, 0.011);
    const catchSub = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 6, 6), eyeWhiteMat);
    catchSub.position.set(0.004, -0.005, 0.011);

    // Curved upper lash line
    const upperLash = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.0065, 0.012), lashMat);
    upperLash.position.set(0, 0.015, 0.005);
    upperLash.rotation.z = -s * 0.08;

    eyePivot.add(sclera, iris, pupil, catchMain, catchSub, upperLash);
    faceGroup.add(eyePivot);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.0065, 0.012), hairMat);
    brow.position.set(s * 0.039, 0.036, 0.098);
    brow.rotation.y = s * 0.16;
    brow.rotation.z = -s * 0.08;
    faceGroup.add(brow);
    browMeshes.push(brow);
  });

  // --- 5 DISTINCT MULTI-SECTION ANIME HAIRSTYLES ---

  // 1. Kaelen: Swept silver layered crown + angled front spikes + side locks
  const hairKaelen = new THREE.Group();
  const kCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.122, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  kCrown.position.set(0, 0.025, -0.008);
  const kSweep = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 8), hairMat);
  kSweep.rotation.set(-0.85, 0, -0.35);
  kSweep.position.set(0.02, 0.115, 0.035);
  const kBangL = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 6), hairMat);
  kBangL.rotation.set(Math.PI - 0.3, 0, 0.28);
  kBangL.position.set(-0.045, 0.065, 0.098);
  const kBangR = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 6), hairHighlightMat);
  kBangR.rotation.set(Math.PI - 0.25, 0, -0.22);
  kBangR.position.set(0.04, 0.068, 0.102);
  const kBack = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.135, 0.095), hairMat);
  kBack.position.set(0, 0.025, -0.088);
  hairKaelen.add(kCrown, kSweep, kBangL, kBangR, kBack);
  faceGroup.add(hairKaelen);

  // 2. Sora: Sleek dark-navy layered bob + feathered fringe + twin cheek side-locks
  const hairSora = new THREE.Group();
  const sCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.124, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  sCap.position.set(0, 0.022, -0.008);
  const sBack = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.132, 0.19, 14), hairMat);
  sBack.scale.set(0.95, 1, 0.72);
  sBack.position.set(0, -0.028, -0.055);
  const sSideL = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.22, 7), hairMat);
  sSideL.rotation.x = Math.PI;
  sSideL.position.set(-0.092, -0.015, 0.048);
  const sSideR = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.22, 7), hairHighlightMat);
  sSideR.rotation.x = Math.PI;
  sSideR.position.set(0.092, -0.015, 0.048);
  const sFringe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.045), hairMat);
  sFringe.position.set(0, 0.072, 0.092);
  sFringe.rotation.x = 0.22;
  hairSora.add(sCap, sBack, sSideL, sSideR, sFringe);
  faceGroup.add(hairSora);

  // 3. Marek: Clean undercut back-swept pompadour + sculpted temples
  const hairMarek = new THREE.Group();
  const mTop = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.078, 0.215), hairMat);
  mTop.position.set(0, 0.105, -0.005);
  mTop.rotation.x = -0.15;
  const mCrest = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.05, 0.14), hairHighlightMat);
  mCrest.position.set(-0.025, 0.128, 0.028);
  mCrest.rotation.x = -0.22;
  const mBack = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.125, 0.075), hairMat);
  mBack.position.set(0, 0.03, -0.09);
  hairMarek.add(mTop, mCrest, mBack);
  faceGroup.add(hairMarek);

  // 4. Ren: Dynamic spiky anime crown + asymmetrical cyan highlight fringe
  const hairRen = new THREE.Group();
  const rCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.122, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  rCap.position.set(0, 0.024, -0.008);
  hairRen.add(rCap);
  const spikeOffsets = [
    { x: -0.06, y: 0.12, z: 0.03, rx: -0.5, rz: 0.45, hi: false },
    { x: 0.0, y: 0.135, z: 0.01, rx: -0.35, rz: 0.05, hi: false },
    { x: 0.065, y: 0.115, z: 0.02, rx: -0.45, rz: -0.45, hi: false },
    { x: -0.035, y: 0.072, z: 0.105, rx: 2.7, rz: 0.22, hi: true },
    { x: 0.045, y: 0.068, z: 0.1, rx: 2.6, rz: -0.28, hi: false },
    { x: 0.0, y: 0.06, z: -0.105, rx: -1.1, rz: 0.0, hi: false },
  ];
  for (const sp of spikeOffsets) {
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.042, 0.125, 6),
      sp.hi ? hairHighlightMat : hairMat
    );
    spike.position.set(sp.x, sp.y, sp.z);
    spike.rotation.set(sp.rx, 0, sp.rz);
    hairRen.add(spike);
  }
  faceGroup.add(hairRen);

  // 5. Elena: Smooth crown + parted side bangs + animated high ponytail
  const hairElena = new THREE.Group();
  const eCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.124, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.65),
    hairMat
  );
  eCap.position.set(0, 0.024, -0.008);
  const eBangL = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.125, 7), hairMat);
  eBangL.rotation.set(Math.PI - 0.2, 0, 0.42);
  eBangL.position.set(-0.065, 0.052, 0.088);
  const eBangR = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.125, 7), hairMat);
  eBangR.rotation.set(Math.PI - 0.2, 0, -0.42);
  eBangR.position.set(0.065, 0.052, 0.088);

  const ponytailGroup = new THREE.Group();
  ponytailGroup.position.set(0, 0.078, -0.108);
  const ponyTie = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.009, 8, 14), hairHighlightMat);
  const ponyMain = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.29, 10), hairMat);
  ponyMain.rotation.x = 2.62;
  ponyMain.position.set(0, -0.115, -0.068);
  const ponyTip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 8), hairHighlightMat);
  ponyTip.rotation.x = 2.55;
  ponyTip.position.set(0, -0.22, -0.105);
  ponytailGroup.add(ponyTie, ponyMain, ponyTip);

  hairElena.add(eCap, eBangL, eBangR, ponytailGroup);
  faceGroup.add(hairElena);

  // --- HEAD / FACE / HAIR ACCESSORIES ---

  // Titanium Visor
  const accVisor = new THREE.Group();
  const visorShield = new THREE.Mesh(
    new THREE.CylinderGeometry(0.116, 0.112, 0.044, 18, 1, true, -0.95, 1.9),
    visorMat
  );
  visorShield.position.set(0, 0.01, 0.01);
  const visorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.02), metalAccMat);
  visorFrame.position.set(0, 0.032, 0.105);
  accVisor.add(visorShield, visorFrame);
  headGroup.add(accVisor);

  // Aero Comms
  const accComms = new THREE.Group();
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.122, 0.011, 8, 20, Math.PI),
    metalAccMat
  );
  band.position.set(0, 0.024, 0);
  const earCup = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.028, 12), gloveMat);
  earCup.rotation.z = Math.PI / 2;
  earCup.position.set(-0.118, 0.0, 0);
  const micBoom = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.009, 0.11), metalAccMat);
  micBoom.position.set(-0.082, -0.042, 0.06);
  micBoom.rotation.y = 0.45;
  accComms.add(band, earCup, micBoom);
  headGroup.add(accComms);

  // Quantum HUD Glasses
  const accQuantum = new THREE.Group();
  const qLensL = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.03, 0.01), visorMat);
  qLensL.position.set(-0.04, 0.01, 0.11);
  const qLensR = qLensL.clone();
  qLensR.position.x = 0.04;
  const qBridge = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.008, 0.01), trimMat);
  qBridge.position.set(0, 0.014, 0.111);
  accQuantum.add(qLensL, qLensR, qBridge);
  headGroup.add(accQuantum);

  // Noir Aviator Sunglasses
  const accSunglasses = new THREE.Group();
  const sLensL = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.034, 0.01), darkLensMat);
  sLensL.position.set(-0.041, 0.009, 0.11);
  const sLensR = sLensL.clone();
  sLensR.position.x = 0.041;
  const sRimTop = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.007, 0.012), metalAccMat);
  sRimTop.position.set(0, 0.026, 0.111);
  accSunglasses.add(sLensL, sLensR, sRimTop);
  headGroup.add(accSunglasses);

  // Chrome Twin Hairclips
  const accHairpin = new THREE.Group();
  const clip1 = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.009, 0.014), metalAccMat);
  clip1.position.set(-0.068, 0.072, 0.095);
  clip1.rotation.z = 0.35;
  const clip2 = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.009, 0.014), trimMat);
  clip2.position.set(-0.062, 0.056, 0.098);
  clip2.rotation.z = 0.35;
  accHairpin.add(clip1, clip2);
  headGroup.add(accHairpin);

  // Cyber Tech Headband
  const accHeadband = new THREE.Group();
  const hbRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.119, 0.014, 8, 24),
    gloveMat
  );
  hbRing.rotation.x = Math.PI / 2 - 0.28;
  hbRing.position.set(0, 0.055, -0.005);
  const hbGlow = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.012, 0.016), trimMat);
  hbGlow.position.set(0, 0.075, 0.106);
  accHeadband.add(hbRing, hbGlow);
  headGroup.add(accHeadband);

  // Full Holo-Carbon Helmet
  const accHelmet = new THREE.Group();
  const hShell = new THREE.Mesh(new THREE.SphereGeometry(0.146, 20, 18), helmetShellMat);
  hShell.scale.set(0.95, 1.05, 1.08);
  hShell.castShadow = true;
  const hChin = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.088, 0.16), helmetShellMat);
  hChin.position.set(0, -0.065, 0.045);
  const hStripe = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.15, 0.24), trimMat);
  hStripe.position.set(0, 0.095, -0.01);
  const hVisor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.142, 0.138, 0.068, 20, 1, true, -1.05, 2.1),
    visorMat
  );
  hVisor.position.set(0, 0.01, 0.018);
  accHelmet.add(hShell, hChin, hStripe, hVisor);
  headGroup.add(accHelmet);

  // Emote Playback State
  let activeEmote: EmoteId = 'none';
  let emoteTimer = 0;
  let lastUpdateTime = -1;
  const EMOTE_DURATION = 1.9;

  const applyConfig = (config: AvatarConfig) => {
    const char = CHARACTERS.find((c) => c.id === config.characterId) ?? CHARACTERS[0];
    const outfit = OUTFITS.find((o) => o.id === config.outfitId) ?? OUTFITS[0];
    const acc = ACCESSORIES.find((a) => a.id === config.accessoryId) ?? ACCESSORIES[0];
    const fw = FOOTWEAR.find((f) => f.id === config.footwearId) ?? FOOTWEAR[0];
    const wrist = WRIST_GEAR.find((w) => w.id === config.wristGearId) ?? WRIST_GEAR[0];

    // Character Skin, Hair & Eye Palette
    skinMat.color.set(char.skinTone);
    hairMat.color.set(char.hairColor);
    hairHighlightMat.color.set(char.hairHighlight);
    hairHighlightMat.emissive.set(char.hairHighlight);
    irisMat.color.set(char.eyeColor);
    irisMat.emissive.set(char.eyeColor);

    // Subtle Gender Silhouette Calibration
    const isFemale = char.gender === 'female';
    chest.scale.set(isFemale ? 0.98 : 1.15, 1, isFemale ? 0.7 : 0.75);
    abdomen.scale.set(isFemale ? 0.92 : 1.06, 1, 0.7);
    pelvis.scale.set(isFemale ? 1.06 : 1.0, 1, 0.72);
    leftArm.position.x = isFemale ? -0.232 : -0.262;
    rightArm.position.x = isFemale ? 0.232 : 0.262;
    browMeshes.forEach((b) => {
      b.scale.y = isFemale ? 0.8 : 1.1;
    });

    // Hair Selection
    hairKaelen.visible = char.id === 'kaelen';
    hairSora.visible = char.id === 'sora';
    hairMarek.visible = char.id === 'marek';
    hairRen.visible = char.id === 'ren';
    hairElena.visible = char.id === 'elena';

    // Outfit Colors & 3D Clothing Silhouette
    primarySuitMat.color.set(outfit.primaryColor);
    secondarySuitMat.color.set(outfit.secondaryColor);
    trimMat.color.set(outfit.trimColor);
    trimMat.emissive.set(outfit.trimColor);

    suitOverlay.visible = outfit.category === 'racing-suit';
    hoodieOverlay.visible = outfit.category === 'hoodie';
    jacketOverlay.visible = outfit.category === 'futuristic-jacket';
    streetOverlay.visible = outfit.category === 'streetwear';

    kneePads.forEach((k) => {
      k.visible = outfit.category === 'racing-suit';
    });
    cargoPockets.forEach((c) => {
      c.visible = outfit.category === 'streetwear' || outfit.category === 'hoodie';
    });

    // Footwear Swap
    shoePrimaryMat.color.set(fw.primaryColor);
    shoeSoleMat.color.set(fw.soleColor);
    shoeAccentMat.color.set(fw.accentColor);
    shoeAccentMat.emissive.set(fw.accentColor);

    bootSets.forEach((g) => {
      g.visible = fw.id === 'racing-boots';
    });
    sneakerSets.forEach((g) => {
      g.visible = fw.id === 'designer-sneakers';
    });
    highTopSets.forEach((g) => {
      g.visible = fw.id === 'cyber-high-tops';
    });

    // Wrist Gear & Gloves
    bareHands.forEach((h) => {
      h.visible = !wrist.hasGloves;
    });
    glovedHands.forEach((h) => {
      h.visible = wrist.hasGloves;
    });
    if (leftWatchMesh) {
      leftWatchMesh.visible = wrist.hasWatch;
      watchGlowMat.color.set(wrist.accentColor);
      watchGlowMat.emissive.set(wrist.accentColor);
    }

    // Head / Face / Hair Accessories
    const isHelmet = acc.id === 'holo-helmet';
    faceGroup.visible = !isHelmet;
    accHelmet.visible = isHelmet;
    accVisor.visible = !isHelmet && acc.id === 'titanium-visor';
    accComms.visible = !isHelmet && acc.id === 'aero-comms';
    accQuantum.visible = !isHelmet && acc.id === 'quantum-hud';
    accSunglasses.visible = !isHelmet && acc.id === 'noir-sunglasses';
    accHairpin.visible = !isHelmet && acc.id === 'chrome-hairpin';
    accHeadband.visible = !isHelmet && acc.id === 'cyber-headband';
  };

  applyConfig(initialConfig);

  return {
    root,
    upperBody,
    headGroup,
    leftArm,
    rightArm,
    applyConfig,
    triggerEmote(emote: EmoteId) {
      activeEmote = emote;
      emoteTimer = EMOTE_DURATION;
    },
    updateIdle(time: number, phaseOffset: number, ready: boolean, walkPreview = false) {
      const dt = lastUpdateTime < 0 ? 0.016 : Math.min(0.06, Math.max(0.001, time - lastUpdateTime));
      lastUpdateTime = time;
      const t = time + phaseOffset;

      // Subtle breathing & organic head motion
      upperBody.position.y = 1.0 + Math.sin(t * 1.9) * 0.008;
      upperBody.rotation.y = Math.sin(t * 0.65) * 0.04;
      headGroup.rotation.y = Math.sin(t * 0.7) * 0.12;
      headGroup.rotation.x = Math.sin(t * 1.1) * 0.035;
      ponytailGroup.rotation.x = Math.sin(t * 2.2) * 0.08;
      ponytailGroup.rotation.z = Math.sin(t * 1.5) * 0.05;

      if (walkPreview) {
        // Subtle natural paddock walk-in-place step preview
        const step = Math.sin(t * 4.2);
        leftLeg.rotation.x = step * 0.24;
        rightLeg.rotation.x = -step * 0.24;
        leftArm.rotation.x = -step * 0.26;
        rightArm.rotation.x = step * 0.26;
        leftArm.rotation.z = 0.09;
        rightArm.rotation.z = -0.09;
        upperBody.position.y = 1.0 + Math.abs(Math.cos(t * 4.2)) * 0.018;
        return;
      }

      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;

      // Check Emote Animation
      if (activeEmote !== 'none' && emoteTimer > 0) {
        emoteTimer = Math.max(0, emoteTimer - dt);
        const p = 1 - emoteTimer / EMOTE_DURATION;
        const env = Math.sin(p * Math.PI); // Smooth ease in & out

        if (activeEmote === 'wave') {
          rightArm.rotation.z = -0.1 - env * 2.15;
          rightArm.rotation.x = -0.25 * env;
          rightArm.rotation.y = Math.sin(p * Math.PI * 5) * 0.28 * env;
          leftArm.rotation.z = 0.1;
          leftArm.rotation.x = 0.05;
          headGroup.rotation.z = -0.08 * env;
        } else if (activeEmote === 'salute') {
          rightArm.rotation.z = -0.1 - env * 1.45;
          rightArm.rotation.x = -1.15 * env;
          rightArm.rotation.y = 0;
          leftArm.rotation.z = 0.14;
          leftArm.rotation.x = -0.18 * env;
          headGroup.rotation.x = -0.06 * env;
        } else if (activeEmote === 'victory') {
          leftArm.rotation.z = 0.14 + env * 1.9;
          rightArm.rotation.z = -0.14 - env * 1.9;
          leftArm.rotation.x = -0.35 * env;
          rightArm.rotation.x = -0.35 * env;
          upperBody.position.y = 1.0 + env * 0.04;
        }

        if (emoteTimer <= 0) {
          activeEmote = 'none';
          rightArm.rotation.y = 0;
          headGroup.rotation.z = 0;
        }
        return;
      }

      rightArm.rotation.y = 0;
      headGroup.rotation.z = 0;

      if (ready) {
        // Confident ready stance
        leftArm.rotation.z = 0.15;
        rightArm.rotation.z = -0.15;
        leftArm.rotation.x = -0.28 + Math.sin(t * 1.9) * 0.025;
        rightArm.rotation.x = -0.28 + Math.sin(t * 1.9) * 0.025;
      } else {
        // Relaxed paddock stance
        leftArm.rotation.z = 0.09;
        rightArm.rotation.z = -0.09;
        leftArm.rotation.x = Math.sin(t * 1.35) * 0.045;
        rightArm.rotation.x = -Math.sin(t * 1.35) * 0.045;
      }
    },
    dispose() {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      skinMat.dispose();
      lipMat.dispose();
      hairMat.dispose();
      hairHighlightMat.dispose();
      primarySuitMat.dispose();
      secondarySuitMat.dispose();
      trimMat.dispose();
      innerTeeMat.dispose();
      gloveMat.dispose();
      shoePrimaryMat.dispose();
      shoeSoleMat.dispose();
      shoeAccentMat.dispose();
      eyeWhiteMat.dispose();
      irisMat.dispose();
      pupilMat.dispose();
      lashMat.dispose();
      visorMat.dispose();
      darkLensMat.dispose();
      helmetShellMat.dispose();
      metalAccMat.dispose();
      watchGlowMat.dispose();
      shadowMat.dispose();
    },
  };
}
