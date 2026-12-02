import * as THREE from 'three';

export function createAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich wet obsidian asphalt base
    ctx.fillStyle = '#141722';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle longitudinal tire-wear grooves
    const groove = ctx.createLinearGradient(0, 0, 512, 0);
    groove.addColorStop(0, '#0d1018');
    groove.addColorStop(0.22, '#181c2a');
    groove.addColorStop(0.5, '#131622');
    groove.addColorStop(0.78, '#181c2a');
    groove.addColorStop(1, '#0d1018');
    ctx.fillStyle = groove;
    ctx.fillRect(0, 0, 512, 512);

    // Fine aggregate micro-speckle
    for (let i = 0; i < 4200; i++) {
      const x = (i * 197) % 512;
      const y = (i * 331) % 512;
      const v = 22 + (i % 18);
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 10})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Crisp outer shoulder lines (subtle cyan & violet edge guides)
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(14, 0, 6, 512);
    ctx.fillStyle = '#8b5cf6';
    ctx.fillRect(492, 0, 6, 512);

    // Subtle dashed center lane divider
    ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
    for (let y = 20; y < 512; y += 96) {
      ctx.fillRect(253, y, 6, 48);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBuildingFacadeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0b0d14';
    ctx.fillRect(0, 0, 256, 512);

    const cols = 12;
    const rows = 28;
    const cellW = 256 / cols;
    const cellH = 512 / rows;

    for (let r = 1; r < rows - 1; r++) {
      for (let c = 1; c < cols - 1; c++) {
        const hash = (r * 37 + c * 73) % 100;
        if (hash < 32) {
          if (hash < 7) ctx.fillStyle = 'rgba(34, 211, 238, 0.65)';
          else if (hash < 13) ctx.fillStyle = 'rgba(167, 139, 250, 0.6)';
          else ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
          ctx.fillRect(c * cellW + 3, r * cellH + 4, cellW - 6, cellH - 8);
        } else {
          ctx.fillStyle = '#111521';
          ctx.fillRect(c * cellW + 3, r * cellH + 4, cellW - 6, cellH - 8);
        }
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createCheckeredTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cols = 16;
    const rows = 4;
    const cw = 256 / cols;
    const ch = 64 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#090b12';
        ctx.fillRect(c * cw, r * ch, cw, ch);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createGroundGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#070910';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.035)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(128, 0);
    ctx.lineTo(128, 256);
    ctx.moveTo(0, 128);
    ctx.lineTo(256, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(90, 90);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
