import * as THREE from 'three';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvasTex(w, h, drawFn, rx = 1, ry = 1, srgb = true) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeOceanTexture() {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(901);
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0b3d5c');
    grad.addColorStop(0.5, '#0f4c75');
    grad.addColorStop(1, '#09314d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 420; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const len = 18 + rng() * 44;
      const thick = 2 + rng() * 4;
      ctx.fillStyle = rng() > 0.35 ? 'rgba(86, 189, 232, 0.16)' : 'rgba(225, 246, 255, 0.2)';
      ctx.beginPath();
      ctx.ellipse(x, y, len, thick, (rng() - 0.5) * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 8, 8, true);
}

export function makeCabinWallTexture() {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d9e2ec';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9fb3c8';
    ctx.lineWidth = 3;
    for (let x = 0; x <= w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
    ctx.fillRect(0, h * 0.48, w, 14);
  }, 2, 2, true);
}

export function makeWoodDeckTexture() {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    const rng = mulberry32(77);
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 24) {
      ctx.fillStyle = `rgb(${128 + (rng() * 24) | 0}, ${86 + (rng() * 18) | 0}, ${54 + (rng() * 14) | 0})`;
      ctx.fillRect(0, y, w, 22);
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(0, y + 22, w, 2);
    }
  }, 2, 2, true);
}

export function makeMetalPlateTexture(baseHex = '#64748b', seamColor = 'rgba(15, 23, 42, 0.25)') {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    const rng = mulberry32(303);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = seamColor;
    ctx.lineWidth = 2;
    for (let x = 0; x <= w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.02 + rng() * 0.04})`;
      ctx.fillRect(rng() * w, rng() * h, 14, 4);
    }
  }, 2, 2, true);
}
