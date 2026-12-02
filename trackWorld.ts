import * as THREE from 'three';
import {
  createAsphaltTexture,
  createBuildingFacadeTexture,
  createCheckeredTexture,
  createGroundGridTexture,
} from './proceduralTextures';

export interface TrackSample3D {
  pos: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  curvature: number;
  s: number;
}

export interface TrackWorld {
  group: THREE.Group;
  samples: TrackSample3D[];
  halfWidth: number;
  startIndex: number;
  minimapPoints: { x: number; z: number }[];
  findNearestIndex: (x: number, z: number, hintIdx?: number) => { idx: number; dist: number };
  dispose: () => void;
}

const CONTROL_POINTS_3D: THREE.Vector3[] = [
  new THREE.Vector3(-90, 0, 140),
  new THREE.Vector3(0, 0, 140),
  new THREE.Vector3(110, 0, 140),
  new THREE.Vector3(195, 2.5, 95),
  new THREE.Vector3(205, 5.0, -15),
  new THREE.Vector3(155, 4.0, -120),
  new THREE.Vector3(55, 1.5, -135),
  new THREE.Vector3(-10, 0.5, -60),
  new THREE.Vector3(-85, 3.0, -130),
  new THREE.Vector3(-175, 4.5, -80),
  new THREE.Vector3(-185, 1.5, 35),
  new THREE.Vector3(-155, 0, 120),
];

function createBannerTexture(title: string, subtitle: string, accent: string, maxAnisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#090d17';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 512, 8);
    ctx.fillRect(0, 120, 512, 8);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 62);
    ctx.fillStyle = accent;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(subtitle, 256, 98);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTrackWorld(maxAnisotropy: number): TrackWorld {
  const group = new THREE.Group();
  const halfWidth = 11.5;
  const sampleCount = 280;

  const curve = new THREE.CatmullRomCurve3(CONTROL_POINTS_3D, true, 'catmullrom', 0.45);
  const samples: TrackSample3D[] = [];
  const upVec = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < sampleCount; i++) {
    const s = i / sampleCount;
    const pos = curve.getPointAt(s);
    const tangent = curve.getTangentAt(s).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, upVec).normalize();

    const sPrev = (s - 0.02 + 1) % 1;
    const sNext = (s + 0.02) % 1;
    const tPrev = curve.getTangentAt(sPrev);
    const tNext = curve.getTangentAt(sNext);
    const curvature = tPrev.angleTo(tNext);

    samples.push({ pos, tangent, right, curvature, s });
  }

  // Build Road Ribbon + Raised Barriers
  const roadPositions: number[] = [];
  const roadNormals: number[] = [];
  const roadUvs: number[] = [];
  const roadIndices: number[] = [];

  const barrierPositions: number[] = [];
  const barrierNormals: number[] = [];
  const barrierIndices: number[] = [];

  for (let i = 0; i <= sampleCount; i++) {
    const sp = samples[i % sampleCount];
    const leftPt = sp.pos.clone().addScaledVector(sp.right, -halfWidth);
    const rightPt = sp.pos.clone().addScaledVector(sp.right, halfWidth);

    roadPositions.push(leftPt.x, leftPt.y + 0.02, leftPt.z);
    roadPositions.push(rightPt.x, rightPt.y + 0.02, rightPt.z);
    roadNormals.push(0, 1, 0, 0, 1, 0);
    roadUvs.push(0, (i / sampleCount) * 42);
    roadUvs.push(1, (i / sampleCount) * 42);

    if (i < sampleCount) {
      const base = i * 2;
      roadIndices.push(base, base + 1, base + 2);
      roadIndices.push(base + 1, base + 3, base + 2);
    }

    const outerL = sp.pos.clone().addScaledVector(sp.right, -(halfWidth + 0.9));
    const innerL = sp.pos.clone().addScaledVector(sp.right, -(halfWidth + 0.15));
    const innerR = sp.pos.clone().addScaledVector(sp.right, halfWidth + 0.15);
    const outerR = sp.pos.clone().addScaledVector(sp.right, halfWidth + 0.9);
    const wallH = 1.25;

    barrierPositions.push(
      innerL.x, innerL.y, innerL.z,
      innerL.x, innerL.y + wallH, innerL.z,
      outerL.x, outerL.y + wallH, outerL.z,
      innerR.x, innerR.y, innerR.z,
      innerR.x, innerR.y + wallH, innerR.z,
      outerR.x, outerR.y + wallH, outerR.z
    );
    for (let k = 0; k < 6; k++) barrierNormals.push(0, 1, 0);

    if (i < sampleCount) {
      const b = i * 6;
      const n = (i + 1) * 6;
      barrierIndices.push(b + 0, n + 0, b + 1, b + 1, n + 0, n + 1);
      barrierIndices.push(b + 1, n + 1, b + 2, b + 2, n + 1, n + 2);
      barrierIndices.push(b + 3, b + 4, n + 3, b + 4, n + 4, n + 3);
      barrierIndices.push(b + 4, b + 5, n + 4, b + 5, n + 5, n + 4);
    }
  }

  const asphaltTex = createAsphaltTexture(maxAnisotropy);
  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
  roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(roadNormals, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
  roadGeo.setIndex(roadIndices);

  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.4,
    metalness: 0.18,
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  const barrierGeo = new THREE.BufferGeometry();
  barrierGeo.setAttribute('position', new THREE.Float32BufferAttribute(barrierPositions, 3));
  barrierGeo.setAttribute('normal', new THREE.Float32BufferAttribute(barrierNormals, 3));
  barrierGeo.setIndex(barrierIndices);
  barrierGeo.computeVertexNormals();

  const barrierMat = new THREE.MeshStandardMaterial({
    color: '#1b2030',
    roughness: 0.65,
    metalness: 0.25,
  });
  const barrierMesh = new THREE.Mesh(barrierGeo, barrierMat);
  barrierMesh.receiveShadow = true;
  group.add(barrierMesh);

  // Neon Top Barrier Rails
  const railCurveL = new THREE.CatmullRomCurve3(
    samples.map((s) => s.pos.clone().addScaledVector(s.right, -(halfWidth + 0.2)).add(new THREE.Vector3(0, 1.28, 0))),
    true
  );
  const railCurveR = new THREE.CatmullRomCurve3(
    samples.map((s) => s.pos.clone().addScaledVector(s.right, halfWidth + 0.2).add(new THREE.Vector3(0, 1.28, 0))),
    true
  );
  const railGeoL = new THREE.TubeGeometry(railCurveL, 220, 0.09, 6, true);
  const railGeoR = new THREE.TubeGeometry(railCurveR, 220, 0.09, 6, true);
  const railMatL = new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    emissive: '#06b6d4',
    emissiveIntensity: 1.35,
  });
  const railMatR = new THREE.MeshStandardMaterial({
    color: '#a78bfa',
    emissive: '#8b5cf6',
    emissiveIntensity: 1.35,
  });
  group.add(new THREE.Mesh(railGeoL, railMatL), new THREE.Mesh(railGeoR, railMatR));

  // Instanced Apex Corner Kerbs (Alternating Slate & Cyan/Violet along curves)
  const kerbPoints: { pos: THREE.Vector3; yaw: number; side: number; alt: boolean }[] = [];
  for (let i = 0; i < sampleCount; i++) {
    const sp = samples[i];
    if (sp.curvature > 0.085) {
      [-1, 1].forEach((side) => {
        kerbPoints.push({
          pos: sp.pos.clone().addScaledVector(sp.right, side * (halfWidth - 0.65)),
          yaw: Math.atan2(sp.tangent.x, sp.tangent.z),
          side,
          alt: i % 2 === 0,
        });
      });
    }
  }
  const kerbGeo = new THREE.BoxGeometry(1.1, 0.08, 2.2);
  const kerbMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.25 });
  const kerbInst = new THREE.InstancedMesh(kerbGeo, kerbMat, Math.max(1, kerbPoints.length));
  const dummy = new THREE.Object3D();
  const cObj = new THREE.Color();
  kerbPoints.forEach((kp, idx) => {
    dummy.position.set(kp.pos.x, kp.pos.y + 0.04, kp.pos.z);
    dummy.rotation.set(0, kp.yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    kerbInst.setMatrixAt(idx, dummy.matrix);
    kerbInst.setColorAt(
      idx,
      cObj.setHex(kp.alt ? (kp.side < 0 ? 0x06b6d4 : 0x8b5cf6) : 0xe2e8f0)
    );
  });
  if (kerbPoints.length > 0) {
    kerbInst.computeBoundingSphere();
    if (kerbInst.instanceColor) kerbInst.instanceColor.needsUpdate = true;
    group.add(kerbInst);
  }

  // Extended Horizon Ground Floor
  const groundTex = createGroundGridTexture(maxAnisotropy);
  const groundGeo = new THREE.PlaneGeometry(1600, 1600);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.88,
    metalness: 0.1,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.position.y = -0.08;
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // Start/Finish Index
  const startIndex = 24;
  const sf = samples[startIndex];
  const sfAngle = Math.atan2(sf.tangent.x, sf.tangent.z);

  const checkeredTex = createCheckeredTexture(maxAnisotropy);
  const sfLineGeo = new THREE.PlaneGeometry(halfWidth * 2 - 0.5, 3.6);
  sfLineGeo.rotateX(-Math.PI / 2);
  const sfLineMat = new THREE.MeshStandardMaterial({
    map: checkeredTex,
    roughness: 0.5,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const sfLine = new THREE.Mesh(sfLineGeo, sfLineMat);
  sfLine.position.copy(sf.pos).add(new THREE.Vector3(0, 0.045, 0));
  sfLine.rotation.y = sfAngle;
  group.add(sfLine);

  // Overhead Start/Finish Gantry + Sector Arches
  const pillarMat = new THREE.MeshStandardMaterial({
    color: '#1e2436',
    metalness: 0.65,
    roughness: 0.35,
  });

  const bannerTextures: THREE.CanvasTexture[] = [];
  const bannerMats: THREE.MeshBasicMaterial[] = [];

  const buildArch = (sampleIdx: number, title: string, subtitle: string, accent: string) => {
    const sp = samples[sampleIdx % sampleCount];
    const yaw = Math.atan2(sp.tangent.x, sp.tangent.z);
    const arch = new THREE.Group();
    arch.position.copy(sp.pos);
    arch.rotation.y = yaw;

    const pGeo = new THREE.BoxGeometry(1.3, 9.4, 1.6);
    const pL = new THREE.Mesh(pGeo, pillarMat);
    pL.position.set(-(halfWidth + 1.2), 4.7, 0);
    const pR = new THREE.Mesh(pGeo, pillarMat);
    pR.position.set(halfWidth + 1.2, 4.7, 0);
    arch.add(pL, pR);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(halfWidth * 2 + 4.2, 2.2, 1.8), pillarMat);
    beam.position.set(0, 9.1, 0);
    arch.add(beam);

    const tex = createBannerTexture(title, subtitle, accent, maxAnisotropy);
    bannerTextures.push(tex);
    const bMat = new THREE.MeshBasicMaterial({ map: tex });
    bannerMats.push(bMat);

    const signF = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.0), bMat);
    signF.position.set(0, 9.1, 0.92);
    const signB = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.0), bMat);
    signB.position.set(0, 9.1, -0.92);
    signB.rotation.y = Math.PI;
    arch.add(signF, signB);

    const lightBar = new THREE.Mesh(
      new THREE.BoxGeometry(halfWidth * 2 + 1.0, 0.22, 1.95),
      accent === '#22d3ee' ? railMatL : railMatR
    );
    lightBar.position.set(0, 7.9, 0);
    arch.add(lightBar);

    group.add(arch);
  };

  buildArch(startIndex, 'NEON RUSH', 'START / FINISH // VESPERA CIRCUIT', '#22d3ee');
  buildArch(startIndex + 85, 'SECTOR 02', 'HIGH SPEED CHICANE', '#a78bfa');
  buildArch(startIndex + 185, 'SECTOR 03', 'FINAL STRAIGHT APPROACH', '#22d3ee');

  // Instanced Trackside Cantilever Light Pylons (44 along circuit)
  const poleCount = 44;
  const poleGeo = new THREE.BoxGeometry(0.35, 7.2, 0.35);
  const poleMat = new THREE.MeshStandardMaterial({
    color: '#252b3d',
    metalness: 0.7,
    roughness: 0.35,
  });
  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, poleCount);

  const lampGeo = new THREE.BoxGeometry(2.8, 0.22, 0.45);
  const lampMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: '#38bdf8',
    emissiveIntensity: 1.8,
  });
  const lampInst = new THREE.InstancedMesh(lampGeo, lampMat, poleCount);

  for (let i = 0; i < poleCount; i++) {
    const idx = Math.floor((i / poleCount) * sampleCount);
    const sp = samples[idx];
    const side = i % 2 === 0 ? 1 : -1;
    const basePos = sp.pos.clone().addScaledVector(sp.right, side * (halfWidth + 1.6));
    const yaw = Math.atan2(sp.tangent.x, sp.tangent.z);

    dummy.position.set(basePos.x, basePos.y + 3.6, basePos.z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    const lampPos = sp.pos.clone().addScaledVector(sp.right, side * (halfWidth + 0.4));
    dummy.position.set(lampPos.x, lampPos.y + 7.2, lampPos.z);
    dummy.updateMatrix();
    lampInst.setMatrixAt(i, dummy.matrix);
  }
  poleInst.computeBoundingSphere();
  lampInst.computeBoundingSphere();
  group.add(poleInst, lampInst);

  // Instanced Futuristic City Skyline (excluding track + Garage Plaza at (0,0,260))
  const bldgTex = createBuildingFacadeTexture(maxAnisotropy);
  const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
  const bldgMat = new THREE.MeshStandardMaterial({
    map: bldgTex,
    roughness: 0.45,
    metalness: 0.45,
  });
  const crownGeo = new THREE.BoxGeometry(1.02, 0.04, 1.02);
  const crownMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#22d3ee',
    emissiveIntensity: 1.1,
  });

  const placements: { x: number; z: number; w: number; h: number; d: number; colorHex: number }[] = [];
  for (let i = 0; i < 165; i++) {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const radius = 235 + ((i * 53) % 210);
    const cx = Math.cos(angle) * radius * 1.18;
    const cz = Math.sin(angle) * radius * 0.92;

    // Keep Futuristic Paddock Garage at (0, 0, 260) completely clear
    if (Math.hypot(cx, cz - 260) < 75) continue;

    let minTrackDist = Infinity;
    for (let s = 0; s < sampleCount; s += 4) {
      const dx = cx - samples[s].pos.x;
      const dz = cz - samples[s].pos.z;
      const d = Math.hypot(dx, dz);
      if (d < minTrackDist) minTrackDist = d;
    }
    if (minTrackDist < 28) continue;

    const w = 16 + ((i * 19) % 22);
    const d = 16 + ((i * 29) % 22);
    const h = 38 + ((i * 47) % 115);
    const colorHex = i % 3 === 0 ? 0x22d3ee : i % 3 === 1 ? 0x8b5cf6 : 0x94a3b8;
    placements.push({ x: cx, z: cz, w, h, d, colorHex });
  }

  const infieldSpots = [
    { x: 65, z: -20, w: 22, h: 92, d: 22, colorHex: 0x06b6d4 },
    { x: -105, z: -15, w: 20, h: 78, d: 20, colorHex: 0x8b5cf6 },
    { x: 105, z: 32, w: 18, h: 64, d: 18, colorHex: 0x38bdf8 },
  ];
  for (const spot of infieldSpots) placements.push(spot);

  const bldgInst = new THREE.InstancedMesh(bldgGeo, bldgMat, placements.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, placements.length);

  placements.forEach((b, idx) => {
    dummy.position.set(b.x, b.h / 2 - 0.1, b.z);
    dummy.rotation.set(0, ((idx * 17) % 4) * (Math.PI / 2), 0);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.updateMatrix();
    bldgInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(b.x, b.h - 0.5, b.z);
    dummy.scale.set(b.w, 12, b.d);
    dummy.updateMatrix();
    crownInst.setMatrixAt(idx, dummy.matrix);
    crownInst.setColorAt(idx, cObj.setHex(b.colorHex));
  });
  bldgInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  group.add(bldgInst, crownInst);

  const minimapPoints = samples
    .filter((_, i) => i % 4 === 0)
    .map((s) => ({ x: s.pos.x, z: s.pos.z }));

  const findNearestIndex = (x: number, z: number, hintIdx?: number) => {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintIdx !== undefined) {
      for (let off = -22; off <= 22; off++) {
        const idx = (hintIdx + off + sampleCount) % sampleCount;
        const p = samples[idx].pos;
        const dx = x - p.x;
        const dz = z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = idx;
        }
      }
      if (bestDistSq < 35 * 35) {
        return { idx: bestIdx, dist: Math.sqrt(bestDistSq) };
      }
    }

    for (let i = 0; i < sampleCount; i++) {
      const p = samples[i].pos;
      const dx = x - p.x;
      const dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }
    return { idx: bestIdx, dist: Math.sqrt(bestDistSq) };
  };

  return {
    group,
    samples,
    halfWidth,
    startIndex,
    minimapPoints,
    findNearestIndex,
    dispose() {
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      asphaltTex.dispose();
      bldgTex.dispose();
      checkeredTex.dispose();
      groundTex.dispose();
      bannerTextures.forEach((t) => t.dispose());
      bannerMats.forEach((m) => m.dispose());
      roadMat.dispose();
      barrierMat.dispose();
      railMatL.dispose();
      railMatR.dispose();
      kerbMat.dispose();
      groundMat.dispose();
      sfLineMat.dispose();
      pillarMat.dispose();
      poleMat.dispose();
      lampMat.dispose();
      bldgMat.dispose();
      crownMat.dispose();
    },
  };
}
