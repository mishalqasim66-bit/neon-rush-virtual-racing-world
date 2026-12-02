import * as THREE from 'three';
import { LiveryDefinition } from '../types';

export interface RacingCarRig {
  root: THREE.Group;
  frontLeftSteer: THREE.Group;
  frontRightSteer: THREE.Group;
  wheelSpinMeshes: THREE.Object3D[];
  tailLightMat: THREE.MeshStandardMaterial;
  boostFlames: THREE.Mesh[];
  bodyPaintMat: THREE.MeshPhysicalMaterial;
  stripeMat: THREE.MeshStandardMaterial;
  glowMat: THREE.MeshStandardMaterial;
  applyLivery: (livery: LiveryDefinition) => void;
  setBraking: (braking: boolean) => void;
  setBoosting: (boosting: boolean, time: number) => void;
  updateMotion: (speed: number, steerAngle: number, dt: number) => void;
  dispose: () => void;
}

export function createRacingCarRig(livery: LiveryDefinition): RacingCarRig {
  const root = new THREE.Group();

  // Calibrated clearcoat paint + carbon + glass materials
  const bodyPaintMat = new THREE.MeshPhysicalMaterial({
    color: livery.bodyColor,
    metalness: 0.78,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    color: '#0e1118',
    metalness: 0.24,
    roughness: 0.7,
  });

  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: '#070b14',
    metalness: 0.15,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const stripeMat = new THREE.MeshStandardMaterial({
    color: livery.stripeColor,
    metalness: 0.62,
    roughness: 0.24,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: livery.glowColor,
    emissive: livery.glowColor,
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: '#bae6fd',
    emissiveIntensity: 2.3,
    roughness: 0.1,
  });

  const tailLightMat = new THREE.MeshStandardMaterial({
    color: '#fb7185',
    emissive: '#e11d48',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: '#101218',
    metalness: 0.05,
    roughness: 0.88,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: '#dbe4f0',
    metalness: 0.92,
    roughness: 0.16,
  });

  const caliperMat = new THREE.MeshStandardMaterial({
    color: livery.glowColor,
    metalness: 0.5,
    roughness: 0.3,
  });

  // Car faces -Z forward in local space
  // 1. Sculpted side-profile extruded chassis core
  const profile = new THREE.Shape();
  profile.moveTo(-2.4, 0.25);
  profile.lineTo(-2.14, 0.54);
  profile.lineTo(-1.05, 0.72);
  profile.lineTo(-0.34, 1.08);
  profile.lineTo(0.84, 1.08);
  profile.lineTo(1.78, 0.77);
  profile.lineTo(2.38, 0.69);
  profile.lineTo(2.4, 0.28);
  profile.lineTo(-2.4, 0.25);

  const coreGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.68,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  coreGeo.center();
  coreGeo.rotateY(-Math.PI / 2);
  const coreMesh = new THREE.Mesh(coreGeo, bodyPaintMat);
  coreMesh.position.y = 0.64;
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  root.add(coreMesh);

  // 2. Carbon lower aero splitter, side skirts & front canards
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.11, 5.04), carbonMat);
  floorMesh.position.set(0, 0.23, 0.02);
  floorMesh.castShadow = true;
  root.add(floorMesh);

  const splitterLip = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.04, 0.38), stripeMat);
  splitterLip.position.set(0, 0.21, -2.42);
  root.add(splitterLip);

  [-1.06, 1.06].forEach((x) => {
    const canard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.36), carbonMat);
    canard.position.set(x, 0.32, -2.18);
    canard.rotation.z = x < 0 ? 0.22 : -0.22;
    root.add(canard);
  });

  // 3. Flared front & rear fender pods + Side air intake blades
  const fenderGeo = new THREE.BoxGeometry(2.16, 0.34, 1.26);
  const frontFenders = new THREE.Mesh(fenderGeo, bodyPaintMat);
  frontFenders.position.set(0, 0.48, -1.42);
  frontFenders.castShadow = true;
  root.add(frontFenders);

  const rearFenders = new THREE.Mesh(fenderGeo, bodyPaintMat);
  rearFenders.position.set(0, 0.52, 1.44);
  rearFenders.castShadow = true;
  root.add(rearFenders);

  [-0.99, 0.99].forEach((x) => {
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.92), carbonMat);
    intake.position.set(x, 0.49, 0.42);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.14), carbonMat);
    mirror.position.set(x * 1.02, 0.85, -0.58);
    root.add(intake, mirror);
  });

  // 4. Glass cockpit canopy, windshield slope, hood vents & roof scoop
  const canopyMesh = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.35, 1.98), canopyMat);
  canopyMesh.position.set(0, 0.98, 0.04);
  root.add(canopyMesh);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.85), canopyMat);
  windshield.position.set(0, 0.95, -0.78);
  windshield.rotation.x = 0.42;
  root.add(windshield);

  const scoopMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.95), carbonMat);
  scoopMesh.position.set(0, 1.18, 0.46);
  root.add(scoopMesh);

  // Hood vents
  [-0.36, 0.36].forEach((x) => {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.48), carbonMat);
    vent.position.set(x, 0.78, -1.35);
    vent.rotation.x = 0.14;
    root.add(vent);
  });

  // 5. Center racing stripe & side neon accent trim
  const stripeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 4.55), stripeMat);
  stripeMesh.position.set(0, 0.92, 0.04);
  root.add(stripeMesh);

  const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.045, 2.55), glowMat);
  sideTrim.position.set(0, 0.27, 0.04);
  root.add(sideTrim);

  // 6. Rear GT Wing, Carbon Uprights & Rear Diffuser Fins
  const wingMesh = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.07, 0.44), carbonMat);
  wingMesh.position.set(0, 1.18, 2.24);
  wingMesh.rotation.x = 0.12;
  wingMesh.castShadow = true;
  root.add(wingMesh);

  [-1.09, 1.09].forEach((x) => {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.5), stripeMat);
    ep.position.set(x, 1.14, 2.24);
    root.add(ep);
  });

  [-0.54, 0.54].forEach((x) => {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.18), carbonMat);
    st.position.set(x, 0.97, 2.16);
    root.add(st);
  });

  // Rear Diffuser Fins & Titanium Exhausts
  [-0.58, -0.2, 0.2, 0.58].forEach((x) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.34), carbonMat);
    fin.position.set(x, 0.26, 2.42);
    root.add(fin);
  });

  const exhaustGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.24, 12);
  exhaustGeo.rotateX(Math.PI / 2);
  [-0.36, 0.36].forEach((x) => {
    const pipe = new THREE.Mesh(exhaustGeo, rimMat);
    pipe.position.set(x, 0.38, 2.44);
    root.add(pipe);
  });

  // 7. LED Headlights & Rear Full-Width Taillight Bar
  [-0.68, 0.68].forEach((x) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.075, 0.14), headlightMat);
    hl.position.set(x, 0.52, -2.44);
    root.add(hl);
  });

  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.085, 0.09), tailLightMat);
  tailBar.position.set(0, 0.68, 2.44);
  root.add(tailBar);

  // 8. Twin Boost Exhaust Glow Cones
  const boostFlames: THREE.Mesh[] = [];
  const flameGeo = new THREE.ConeGeometry(0.14, 0.8, 10);
  flameGeo.rotateX(Math.PI / 2);
  [-0.36, 0.36].forEach((x) => {
    const flame = new THREE.Mesh(flameGeo, glowMat);
    flame.position.set(x, 0.38, 2.82);
    flame.visible = false;
    root.add(flame);
    boostFlames.push(flame);
  });

  // 9. Ground Contact Shadow Disc
  const contactGeo = new THREE.PlaneGeometry(2.65, 5.45);
  contactGeo.rotateX(-Math.PI / 2);
  const contactMat = new THREE.MeshBasicMaterial({
    color: '#000000',
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(contactGeo, contactMat);
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  // 10. Multi-Part Wheels (Tire + Rim + Multi-Spoke + Brake Caliper)
  const wheelSpinMeshes: THREE.Object3D[] = [];
  const frontLeftSteer = new THREE.Group();
  const frontRightSteer = new THREE.Group();

  const buildWheel = (isLeft: boolean) => {
    const wheelGroup = new THREE.Group();
    const spinGroup = new THREE.Group();

    const tireGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.31, 22);
    tireGeo.rotateZ(Math.PI / 2);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    spinGroup.add(tire);

    const rimGeo = new THREE.CylinderGeometry(0.245, 0.245, 0.32, 16);
    rimGeo.rotateZ(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    spinGroup.add(rim);

    // 3 overlapping spokes (6-spoke visual pattern)
    const spokeGeo = new THREE.BoxGeometry(0.33, 0.44, 0.042);
    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Mesh(spokeGeo, carbonMat);
      sp.rotation.x = (s * Math.PI) / 3;
      spinGroup.add(sp);
    }

    const capGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.34, 12);
    capGeo.rotateZ(Math.PI / 2);
    const cap = new THREE.Mesh(capGeo, glowMat);
    cap.position.x = isLeft ? -0.01 : 0.01;
    spinGroup.add(cap);

    wheelGroup.add(spinGroup);
    wheelSpinMeshes.push(spinGroup);

    // Stationary Brake Caliper inside wheel hub
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.14), caliperMat);
    caliper.position.set(isLeft ? 0.05 : -0.05, 0.05, 0.12);
    wheelGroup.add(caliper);

    return wheelGroup;
  };

  frontLeftSteer.position.set(-0.99, 0.38, -1.42);
  frontLeftSteer.add(buildWheel(true));
  root.add(frontLeftSteer);

  frontRightSteer.position.set(0.99, 0.38, -1.42);
  frontRightSteer.add(buildWheel(false));
  root.add(frontRightSteer);

  const rlWheel = buildWheel(true);
  rlWheel.position.set(-0.99, 0.38, 1.44);
  root.add(rlWheel);

  const rrWheel = buildWheel(false);
  rrWheel.position.set(0.99, 0.38, 1.44);
  root.add(rrWheel);

  return {
    root,
    frontLeftSteer,
    frontRightSteer,
    wheelSpinMeshes,
    tailLightMat,
    boostFlames,
    bodyPaintMat,
    stripeMat,
    glowMat,
    applyLivery(next: LiveryDefinition) {
      bodyPaintMat.color.set(next.bodyColor);
      stripeMat.color.set(next.stripeColor);
      glowMat.color.set(next.glowColor);
      glowMat.emissive.set(next.glowColor);
      caliperMat.color.set(next.glowColor);
    },
    setBraking(braking: boolean) {
      tailLightMat.emissiveIntensity = braking ? 3.6 : 1.3;
    },
    setBoosting(boosting: boolean, time: number) {
      const flicker = 0.85 + Math.sin(time * 40) * 0.25;
      for (const flame of boostFlames) {
        flame.visible = boosting;
        if (boosting) {
          flame.scale.set(1, 1, flicker);
        }
      }
    },
    updateMotion(speed: number, steerAngle: number, dt: number) {
      const wheelAngular = (speed / 0.38) * dt;
      for (const w of wheelSpinMeshes) {
        w.rotation.x -= wheelAngular;
      }
      frontLeftSteer.rotation.y = steerAngle;
      frontRightSteer.rotation.y = steerAngle;
    },
    dispose() {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      bodyPaintMat.dispose();
      carbonMat.dispose();
      canopyMat.dispose();
      stripeMat.dispose();
      glowMat.dispose();
      headlightMat.dispose();
      tailLightMat.dispose();
      tireMat.dispose();
      rimMat.dispose();
      caliperMat.dispose();
      contactMat.dispose();
    },
  };
}
