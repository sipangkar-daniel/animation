import * as THREE from 'three';
import { makePost } from '/post.js';
import { applyStylePreset, applyStylePostFrame } from '/style_presets.js';
import { auditFrame } from '/camera_rig.js';

function defaultUpdateCaptions(t, captionsData, captionEl) {
  if (!captionsData || !captionsData.cues || !captionEl) return;
  let activeCue = null;
  for (const c of captionsData.cues) {
    if (t >= c.start && t <= c.end) {
      activeCue = c;
      break;
    }
  }
  if (!activeCue) {
    if (captionEl.innerHTML !== '') captionEl.innerHTML = '';
    return;
  }

  const html = activeCue.words
    .map((w) => {
      const kind = w.metadata?.kind || 'normal';
      const isCurrent = t >= w.start && t <= w.end;
      const isSpoken = t >= w.start;
      let cls = 'cap-word';
      if (kind !== 'normal') cls += ` ${kind}`;
      if (isCurrent) cls += ' active';
      else if (isSpoken) cls += ' spoken';
      return `<span class="${cls}">${w.text}</span>`;
    })
    .join(' ');

  if (captionEl.innerHTML !== html) {
    captionEl.innerHTML = html;
  }
}

async function init() {
  const params = new URLSearchParams(window.location.search);
  const quality = params.get('quality') || 'high';
  const fast = quality === 'fast';
  const isRecord = params.get('record') === '1';
  const noCaptions = params.get('nocaptions') === '1';
  const startT = parseFloat(params.get('t') || '0') || 0;

  let projectMeta = {};
  try {
    const pResp = await fetch('/project/project.json');
    if (pResp.ok) projectMeta = await pResp.json();
  } catch {
    projectMeta = {};
  }

  let captionsData = { cues: [] };
  try {
    const cResp = await fetch('/project/data/captions.json');
    if (cResp.ok) captionsData = await cResp.json();
  } catch {
    captionsData = { cues: [] };
  }

  const [worldMod, timelineMod] = await Promise.all([
    import('/project/scene/world.js'),
    import('/project/scene/timeline.js'),
  ]);

  const canvas = document.getElementById('webgl');
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = isRecord ? 1 : Math.min(window.devicePixelRatio || 1, 2);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  window.__gpuInfo = dbg
    ? {
        vendor: gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL),
        renderer: gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL),
      }
    : { vendor: 'unknown', renderer: gl.getParameter(gl.RENDERER) };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, w / h, 0.5, 700);

  const world = worldMod.buildWorld(scene, renderer, { fast, projectMeta });
  const post = makePost(renderer, scene, camera, Math.round(w * dpr), Math.round(h * dpr), {
    fast,
    msaa: fast ? 0 : 4,
  });

  const stylePreset = params.get('style') || projectMeta.style_preset || null;
  if (stylePreset) {
    applyStylePreset(stylePreset, scene, renderer, post, world);
  }

  const outroMainEl = document.getElementById('outro-main');
  const outroSubEl = document.getElementById('outro-sub');
  if (projectMeta.outro_title && outroMainEl) outroMainEl.textContent = projectMeta.outro_title;
  if (projectMeta.outro_subtitle && outroSubEl) outroSubEl.textContent = projectMeta.outro_subtitle;

  const dom = {
    outroTitle: document.getElementById('outro-title'),
    captionLine: document.getElementById('caption-line'),
  };

  const applyTimeline = timelineMod.applyTimeline;
  const captionFn = timelineMod.updateCaptions || defaultUpdateCaptions;
  const totalSec = Number(projectMeta.total_duration_sec || timelineMod.TOTAL_SEC || 82.0);

  let lastTime = 0;

  function renderAtTime(t) {
    lastTime = t;
    applyTimeline(t, world, camera, post, dom, projectMeta);
    if (stylePreset) applyStylePostFrame(stylePreset, scene, post, t, projectMeta);
    if (noCaptions && dom.captionLine) {
      dom.captionLine.innerHTML = '';
    } else {
      captionFn(t, captionsData, dom.captionLine);
    }
    post.composer.render();
  }

  window.__setTime = (t) => renderAtTime(t);
  window.__recordFrame = (t) => renderAtTime(t);
  window.__auditFrame = () => auditFrame(scene, camera, world, lastTime);

  window.addEventListener('resize', () => {
    const nw = window.innerWidth;
    const nh = window.innerHeight;
    renderer.setSize(nw, nh, false);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    post.composer.setSize(Math.round(nw * dpr), Math.round(nh * dpr));
  });

  renderAtTime(startT);
  window.__ready = true;

  if (!isRecord && !params.has('t')) {
    const t0 = performance.now();
    const tick = (now) => {
      const t = ((now - t0) / 1000) % totalSec;
      renderAtTime(t);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

init().catch((err) => {
  console.error(err);
  window.__initError = String(err);
});
