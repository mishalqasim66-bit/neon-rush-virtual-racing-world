import * as THREE from 'three';

export const GARAGE_ORIGIN = new THREE.Vector3(0, 0, 260);

export interface LobbyGarageWorld {
  group: THREE.Group;
  update: (time: number, readyCount: number, ecoMode: boolean) => void;
  dispose: () => void;
}

export function createLobbyGarageWorld(maxAnisotropy: number): LobbyGarageWorld {
  const group = new THREE.Group();
  group.position.copy(GARAGE_ORIGIN);

  // Calibrated Garage Floor (Polished dark metallic epoxy with subtle RoomEnvironment sheen)
  const floorGeo = new THREE.PlaneGeometry(38, 34);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    color: '#0e121d',
    roughness: 0.2,
    metalness: 0.42,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = 0.01;
  floor.receiveShadow = true;
  group.add(floor);

  // Subtle floor grid / bay markings
  const bayMat = new THREE.MeshStandardMaterial({
    color: '#1b2234',
    roughness: 0.55,
    metalness: 0.35,
  });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    emissive: '#06b6d4',
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });
  const violetGlowMat = new THREE.MeshStandardMaterial({
    color: '#a78bfa',
    emissive: '#8b5cf6',
    emissiveIntensity: 1.3,
    roughness: 0.25,
  });
  const ceilingLedMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: '#bae6fd',
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#191f2e',
    roughness: 0.45,
    metalness: 0.65,
  });
  const darkWallMat = new THREE.MeshStandardMaterial({
    color: '#0b0e16',
    roughness: 0.72,
    metalness: 0.22,
  });

  // Hero Turntable Ring + Bay Strip Accents
  const ringGeo = new THREE.RingGeometry(2.8, 2.94, 48);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, cyanGlowMat);
  ring.position.set(0, 0.02, -3.5);
  group.add(ring);

  const innerRingGeo = new THREE.RingGeometry(1.15, 1.21, 36);
  innerRingGeo.rotateX(-Math.PI / 2);
  const driverRing = new THREE.Mesh(innerRingGeo, violetGlowMat);
  driverRing.position.set(0, 0.02, 0.5);
  group.add(driverRing);

  // Flanking Bay Divider Lines
  [-5.2, 5.2].forEach((x) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 22), cyanGlowMat);
    strip.position.set(x, 0.018, -2.5);
    group.add(strip);
  });

  // Back Architectural Wall (z = -14 relative to origin)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(38, 10.5, 0.8), darkWallMat);
  backWall.position.set(0, 5.25, -14.5);
  group.add(backWall);

  // Side Framing Walls
  [-18.8, 18.8].forEach((x) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 10.5, 34), darkWallMat);
    sideWall.position.set(x, 5.25, 0);
    group.add(sideWall);
  });

  // Steel Structural Ribs & Overhead Ceiling Gantry Beams
  const ribXs = [-16, -9, -3.5, 3.5, 9, 16];
  for (const x of ribXs) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 9.8, 0.75), steelMat);
    pillar.position.set(x, 4.9, -13.9);
    group.add(pillar);
  }

  const beamZs = [-11, -4, 3, 10];
  for (let i = 0; i < beamZs.length; i++) {
    const bz = beamZs[i];
    const beam = new THREE.Mesh(new THREE.BoxGeometry(37.6, 0.55, 0.85), steelMat);
    beam.position.set(0, 9.4, bz);
    group.add(beam);

    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(24, 0.12, 0.24), ceilingLedMat);
    ledStrip.position.set(0, 9.08, bz);
    group.add(ledStrip);

    // Side wall columns
    [-18.2, 18.2].forEach((sx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 9.5, 0.75), steelMat);
      col.position.set(sx, 4.75, bz);
      group.add(col);
    });
  }

  // Side Wall Neon Architectural Stripes
  [-18.25, 18.25].forEach((sx, idx) => {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.16, 28),
      idx === 0 ? cyanGlowMat : violetGlowMat
    );
    stripe.position.set(sx, 2.6, -1);
    group.add(stripe);
  });

  // Animated Digital Telemetry Main Screen (CanvasTexture updated cleanly)
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 512;
  screenCanvas.height = 256;
  const screenCtx = screenCanvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = maxAnisotropy;

  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
  const mainScreen = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 4.6), screenMat);
  mainScreen.position.set(0, 5.1, -13.98);
  group.add(mainScreen);

  const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(12.0, 5.0, 0.25), steelMat);
  screenFrame.position.set(0, 5.1, -14.14);
  group.add(screenFrame);

  // Flanking Auxiliary Display Panels
  const sideScreenMat = new THREE.MeshStandardMaterial({
    color: '#101828',
    emissive: '#0891b2',
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });
  [-11.5, 11.5].forEach((sx, idx) => {
    const panelFrame = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.2, 0.25), steelMat);
    panelFrame.position.set(sx, 4.8, -14.08);
    const panelFace = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.8), sideScreenMat);
    panelFace.position.set(sx, 4.8, -13.94);
    const accent = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.1, 0.12),
      idx === 0 ? cyanGlowMat : violetGlowMat
    );
    accent.position.set(sx, 6.5, -13.95);
    group.add(panelFrame, panelFace, accent);
  });

  // Pit Equipment Cabinets & Stacked Tire Racks (low-poly atmospheric props)
  [-15.6, 15.6].forEach((px, sideIdx) => {
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 5.2), bayMat);
    cabinet.position.set(px, 0.68, -7.5);
    cabinet.castShadow = true;
    const cabTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 5.22),
      sideIdx === 0 ? cyanGlowMat : violetGlowMat
    );
    cabTrim.position.set(px + (sideIdx === 0 ? 1.12 : -1.12), 1.25, -7.5);
    group.add(cabinet, cabTrim);

    // Stacked motorsport slick tires
    const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14);
    for (let t = 0; t < 3; t++) {
      const tire = new THREE.Mesh(tireGeo, darkWallMat);
      tire.position.set(px + (sideIdx === 0 ? 0.2 : -0.2), 0.14 + t * 0.29, -2.8);
      group.add(tire);
    }
  });

  let lastDrawTime = -1;
  const drawTelemetryScreen = (time: number, readyCount: number) => {
    if (!screenCtx) return;
    screenCtx.fillStyle = '#070b14';
    screenCtx.fillRect(0, 0, 512, 256);

    // Subtle grid
    screenCtx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    screenCtx.lineWidth = 1;
    for (let x = 0; x <= 512; x += 32) {
      screenCtx.beginPath();
      screenCtx.moveTo(x, 0);
      screenCtx.lineTo(x, 256);
      screenCtx.stroke();
    }
    for (let y = 0; y <= 256; y += 32) {
      screenCtx.beginPath();
      screenCtx.moveTo(0, y);
      screenCtx.lineTo(512, y);
      screenCtx.stroke();
    }

    // Header
    screenCtx.fillStyle = '#e2e8f0';
    screenCtx.font = 'bold 24px sans-serif';
    screenCtx.fillText('NEON RUSH // PADDOCK TELEMETRY', 24, 42);

    screenCtx.fillStyle = '#22d3ee';
    screenCtx.font = 'bold 14px monospace';
    screenCtx.fillText(`VESPERA CIRCUIT  |  SQUAD READY ${readyCount}/5`, 24, 68);

    // Animated aero waveform
    screenCtx.strokeStyle = '#22d3ee';
    screenCtx.lineWidth = 2.5;
    screenCtx.beginPath();
    for (let x = 24; x <= 488; x += 8) {
      const phase = time * 2.8 + x * 0.032;
      const y = 135 + Math.sin(phase) * 20 + Math.cos(phase * 1.7) * 9;
      if (x === 24) screenCtx.moveTo(x, y);
      else screenCtx.lineTo(x, y);
    }
    screenCtx.stroke();

    screenCtx.strokeStyle = '#a78bfa';
    screenCtx.lineWidth = 1.8;
    screenCtx.beginPath();
    for (let x = 24; x <= 488; x += 8) {
      const phase = time * 2.1 + x * 0.025 + 1.4;
      const y = 145 + Math.sin(phase) * 14;
      if (x === 24) screenCtx.moveTo(x, y);
      else screenCtx.lineTo(x, y);
    }
    screenCtx.stroke();

    // 5 Driver Telemetry Bars at Bottom
    for (let i = 0; i < 5; i++) {
      const bx = 24 + i * 94;
      const ready = i < readyCount;
      screenCtx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      screenCtx.fillRect(bx, 188, 84, 42);
      screenCtx.strokeStyle = ready ? '#22d3ee' : 'rgba(148, 163, 184, 0.3)';
      screenCtx.strokeRect(bx, 188, 84, 42);
      screenCtx.fillStyle = ready ? '#22d3ee' : '#94a3b8';
      screenCtx.font = 'bold 11px monospace';
      screenCtx.fillText(`SLOT 0${i + 1}`, bx + 10, 206);
      screenCtx.fillStyle = ready ? '#34d399' : '#64748b';
      screenCtx.fillText(ready ? 'READY' : 'STAGING', bx + 10, 222);
    }

    screenTex.needsUpdate = true;
  };

  drawTelemetryScreen(0, 3);

  return {
    group,
    update(time: number, readyCount: number, ecoMode: boolean) {
      const interval = ecoMode ? 0.45 : 0.16;
      if (lastDrawTime < 0 || time - lastDrawTime >= interval) {
        lastDrawTime = time;
        drawTelemetryScreen(time, readyCount);
      }
    },
    dispose() {
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      screenTex.dispose();
      screenMat.dispose();
      sideScreenMat.dispose();
      floorMat.dispose();
      bayMat.dispose();
      cyanGlowMat.dispose();
      violetGlowMat.dispose();
      ceilingLedMat.dispose();
      steelMat.dispose();
      darkWallMat.dispose();
    },
  };
}
