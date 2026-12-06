import * as THREE from 'three';

function makeDioramaSkyTex() {
  const cv = document.createElement('canvas');
  cv.width = 32;
  cv.height = 512;
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.00, '#123c73');
  g.addColorStop(0.34, '#346cb0');
  g.addColorStop(0.66, '#e39662');
  g.addColorStop(0.86, '#f8cca0');
  g.addColorStop(1.00, '#ffe6c7');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 512);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAnimeSkyTex() {
  const cv = document.createElement('canvas');
  cv.width = 32;
  cv.height = 512;
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.00, '#163a84');
  g.addColorStop(0.32, '#3485e0');
  g.addColorStop(0.62, '#9ce0ff');
  g.addColorStop(0.84, '#ffb98a');
  g.addColorStop(1.00, '#ff8d72');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 512);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeToonGradientMap() {
  const data = new Uint8Array([
    102, 102, 102, 255,
    196, 196, 196, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function makeToonOutlineMat(hex = '#231934', width = 0.016) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: true,
    uniforms: {
      uColor: { value: new THREE.Color(hex) },
      uWidth: { value: width },
    },
    vertexShader: /* glsl */ `
      uniform float uWidth;
      void main() {
        vec3 displaced = position + normal * uWidth;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
  });
}

export const STYLE_PRESETS = [
  {
    id: 'semi_realistic_pbr',
    title: 'Semi-Realistic 3D PBR/IBL',
    shortLabel: '1. Semi-Realistic 3D (Rekomendasi)',
    description: 'Pencahayaan matahari & IBL seimbang, material PBR metal/kain realistis, dan kedalaman sinematik natural.',
  },
  {
    id: 'color_coded_mechanism',
    title: 'Color-Coded Engineering Cutaway',
    shortLabel: '2. Color-Coded Cutaway',
    description: 'Garis tepi teknik tegas pada komponen mekanis dengan saturasi kode warna fungsional tinggi dan fokus tajam.',
  },
  {
    id: 'stylized_diorama',
    title: 'Stylized 3D Miniature Diorama',
    shortLabel: '3. Stylized 3D Diorama',
    description: 'Material matte-satin hangat, pencahayaan keemasan ramah keluarga, dan efek tilt-shift miniatur.',
  },
  {
    id: 'blueprint_cutaway',
    title: '3D-to-Blueprint Engineering Cutaway',
    shortLabel: '4. Blueprint CAD Cutaway',
    description: 'Tampilan CAD biru Prusia dengan garis rancangan cyan tajam dan aksen gaya tekanan oranye menyala.',
  },
  {
    id: 'diorama_blueprint_hybrid',
    title: 'Hybrid: Stylized 3D Diorama + Blueprint CAD Cutaway',
    shortLabel: '5. Hybrid Diorama + Blueprint CAD',
    description: 'Adegan cerita & bandara bergaya Diorama 3D hangat, beralih ke mode Blueprint CAD biru Prusia saat membedah mekanika fisika.',
  },
  {
    id: 'cel_anime_toon',
    title: 'Cel-Shaded 80s Anime / Toon 3D',
    shortLabel: '6. Cel-Shaded 80s Anime 3D',
    description: 'Shading cel 3-tingkat tegas, garis tinta indigo bergaya anime 80-an, langit airbrush city-pop, dan sedikit halation hangat.',
  },
  {
    id: 'white_maquette',
    title: 'Projection-Mapped White Maquette',
    shortLabel: '7. White Maquette (Projection)',
    description: 'Maket arsitektur putih matte dalam ruang galeri gelap; data mekanika, gaya, dan panas diproyeksikan sebagai cahaya berwarna di atas permukaan putih.',
  },
];

function shouldOutlineMesh(mesh) {
  if (!mesh || !mesh.isMesh || !mesh.geometry) return false;
  if (mesh.material && mesh.material.side === THREE.BackSide) return false;
  if (mesh.geometry.type === 'SphereGeometry') {
    const r = mesh.geometry.parameters?.radius || 0;
    if (r > 1.2 || r < 0.08) return false;
  }
  return true;
}

function addEdgeLines(scene, lineHex, opacity, thresholdAngle = 26) {
  const lineMat = new THREE.LineBasicMaterial({
    color: lineHex,
    transparent: opacity < 1.0,
    opacity,
    depthWrite: false,
  });
  const toAttach = [];
  scene.traverse((obj) => {
    if (obj.userData?.isStyleEdge) return;
    if (shouldOutlineMesh(obj) && !obj.userData?.hasStyleEdges) {
      toAttach.push(obj);
    }
  });
  for (const mesh of toAttach) {
    const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
    const lines = new THREE.LineSegments(edges, lineMat);
    lines.userData.isStyleEdge = true;
    lines.renderOrder = 2;
    mesh.add(lines);
    mesh.userData.hasStyleEdges = true;
  }
}

export function applyStylePreset(presetId, scene, renderer, post, world = {}) {
  if (!presetId) return;

  if (presetId === 'semi_realistic_pbr') {
    renderer.toneMappingExposure = 1.02;
    applyStylePostFrame(presetId, scene, post);
    return;
  }

  if (presetId === 'color_coded_mechanism') {
    renderer.toneMappingExposure = 1.05;
    scene.background = new THREE.Color('#dde5ef');
    scene.fog = new THREE.FogExp2('#dde5ef', 0.0022);
    scene.traverse((obj) => {
      if (!obj.isMesh || obj.userData?.isStyleEdge) return;
      if (obj.material && obj.material.side === THREE.BackSide) {
        obj.visible = false; // clean neutral engineering studio backdrop
        return;
      }
      if (obj.geometry?.type === 'ExtrudeGeometry' && obj.parent === world.plugDoorSlide) {
        obj.material = new THREE.MeshStandardMaterial({
          color: '#ef4444',
          roughness: 0.36,
          metalness: 0.25,
        });
      }
    });
    addEdgeLines(scene, '#0f172a', 0.72, 18);
    applyStylePostFrame(presetId, scene, post);
    return;
  }

  if (presetId === 'stylized_diorama') {
    renderer.toneMappingExposure = 1.08;
    scene.background = new THREE.Color('#fed7aa');
    scene.fog = new THREE.FogExp2('#ffedd5', 0.0026);
    scene.traverse((obj) => {
      if (obj.isMesh && obj.material && !obj.material.userData?.dioramaTuned) {
        if (obj.material.side === THREE.BackSide) {
          obj.visible = false;
          return;
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m.isMeshStandardMaterial) {
            m.roughness = Math.min(0.95, (m.roughness ?? 0.5) + 0.22);
            m.metalness = (m.metalness ?? 0.0) * 0.40;
            m.userData.dioramaTuned = true;
          }
        }
      }
    });
    applyStylePostFrame(presetId, scene, post);
    return;
  }

  if (presetId === 'cel_anime_toon') {
    renderer.toneMappingExposure = 1.06;
    scene.background = new THREE.Color('#6db8f2');
    scene.fog = new THREE.FogExp2('#ffd6ba', 0.0018);

    const toonGrad = makeToonGradientMap();
    const animeSkyMat = new THREE.MeshBasicMaterial({
      map: makeAnimeSkyTex(),
      side: THREE.BackSide,
      depthWrite: false,
    });
    const inkLineMat = new THREE.LineBasicMaterial({
      color: '#231934',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });

    const hardEdgeTypes = new Set([
      'BoxGeometry',
      'ExtrudeGeometry',
      'CylinderGeometry',
      'ConeGeometry',
      'LatheGeometry',
    ]);
    const smoothHullTypes = new Set([
      'RoundedBoxGeometry',
      'SphereGeometry',
      'CapsuleGeometry',
      'TorusGeometry',
      'IcosahedronGeometry',
      'CylinderGeometry',
      'LatheGeometry',
    ]);

    const toAddEdges = [];
    const toAddHulls = [];

    scene.traverse((obj) => {
      if (obj.isHemisphereLight) {
        obj.color.set('#b7d9ff');
        obj.groundColor.set('#3e3a6e');
        obj.intensity = Math.max(obj.intensity, 0.88);
        return;
      }
      if (!obj.isMesh || obj.userData?.isStyleEdge) return;

      const m0 = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (m0 && m0.side === THREE.BackSide) {
        obj.material = animeSkyMat;
        return;
      }
      if (!m0 || m0.isMeshBasicMaterial) return;

      // Convert PBR/Phong/Lambert material to crisp 3-band MeshToonMaterial
      if (!m0.isMeshToonMaterial) {
        const c = (m0.color ? m0.color.clone() : new THREE.Color(0xffffff)).offsetHSL(0, 0.10, 0.02);
        const toonMat = new THREE.MeshToonMaterial({
          color: c,
          gradientMap: toonGrad,
          map: m0.map || null,
          emissive: m0.emissive ? m0.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: m0.emissiveIntensity ?? 1.0,
          transparent: !!m0.transparent,
          opacity: m0.opacity ?? 1.0,
          side: m0.side ?? THREE.FrontSide,
          vertexColors: !!m0.vertexColors,
        });
        obj.material = toonMat;
      }

      const gType = obj.geometry?.type || '';
      if (hardEdgeTypes.has(gType) && shouldOutlineMesh(obj) && !obj.userData?.hasStyleEdges) {
        toAddEdges.push(obj);
      }

      const activeMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (smoothHullTypes.has(gType) && !activeMat?.transparent && obj.geometry) {
        if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
        const r = obj.geometry.boundingSphere?.radius ?? 0;
        if (r >= 0.04 && r <= 6.5 && !obj.userData?.hasToonHull) {
          toAddHulls.push({ mesh: obj, radius: r });
        }
      }
    });

    for (const mesh of toAddEdges) {
      const edges = new THREE.EdgesGeometry(mesh.geometry, 24);
      const lines = new THREE.LineSegments(edges, inkLineMat);
      lines.userData.isStyleEdge = true;
      lines.renderOrder = 2;
      mesh.add(lines);
      mesh.userData.hasStyleEdges = true;
    }

    for (const { mesh, radius } of toAddHulls) {
      const w = THREE.MathUtils.clamp(radius * 0.028, 0.008, 0.036);
      const hull = new THREE.Mesh(mesh.geometry, makeToonOutlineMat('#231934', w));
      hull.userData.isStyleEdge = true;
      mesh.add(hull);
      mesh.userData.hasToonHull = true;
    }

    applyStylePostFrame(presetId, scene, post);
    return;
  }

  if (presetId === 'white_maquette') {
    renderer.toneMappingExposure = 1.06;
    scene.background = new THREE.Color('#0c1018');
    scene.fog = new THREE.FogExp2('#0c1018', 0.0028);
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.35;

    scene.traverse((obj) => {
      if (obj.isHemisphereLight) {
        obj.color.set('#dce6f2');
        obj.groundColor.set('#1b2230');
        obj.intensity = 0.52;
      } else if (obj.isDirectionalLight) {
        obj.color.set('#f8fafc');
        obj.intensity = Math.min(obj.intensity, 1.35);
      }
    });

    const projSpot = new THREE.SpotLight(0xffc988, 2.2, 45, Math.PI / 4, 0.7, 1.0);
    projSpot.position.set(3.5, 9.5, 5.5);
    projSpot.target.position.set(0, 0.5, 0);
    scene.add(projSpot);
    scene.add(projSpot.target);

    const maquetteWhiteMat = new THREE.MeshStandardMaterial({
      color: '#e6e8ec',
      roughness: 0.92,
      metalness: 0.02,
    });
    const maquettePlinthMat = new THREE.MeshStandardMaterial({
      color: '#18202c',
      roughness: 0.72,
      metalness: 0.10,
    });
    const projectedAmberMat = new THREE.MeshStandardMaterial({
      color: '#ff9d3b',
      emissive: '#f97316',
      emissiveIntensity: 1.15,
      roughness: 0.42,
      metalness: 0.04,
    });
    const projectedCyanMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 0.72,
      roughness: 0.42,
      metalness: 0.04,
    });

    scene.traverse((obj) => {
      if (!obj.isMesh || obj.userData?.isStyleEdge) return;
      const m0 = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (m0 && m0.side === THREE.BackSide) {
        obj.visible = false; // show dark museum gallery room cleanly
        return;
      }

      if (m0 && m0.transparent) {
        obj.material = new THREE.MeshStandardMaterial({
          color: '#bae6fd',
          emissive: '#38bdf8',
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: m0.opacity ?? 0.35,
          roughness: 0.25,
          depthWrite: false,
        });
        return;
      }

      const gType = obj.geometry?.type || '';
      const gp = obj.geometry?.parameters || {};
      const isLargePlinth =
        gType === 'PlaneGeometry' ||
        gType === 'CircleGeometry' ||
        ((gType === 'BoxGeometry' || gType === 'RoundedBoxGeometry') &&
          (gp.height ?? 99) < 0.75 &&
          Math.max(gp.width ?? 0, gp.depth ?? 0) > 6.0);

      if (isLargePlinth) {
        obj.material = maquettePlinthMat;
        return;
      }

      const em = m0 && m0.emissive ? m0.emissive : null;
      const col = m0 && m0.color ? m0.color : null;
      const isWarmAccent =
        obj.userData?.maquetteAccent === 'amber' ||
        (em && em.r > 0.35 && (m0.emissiveIntensity || 0) > 0.25) ||
        (col && col.r > 0.72 && col.g < 0.58 && col.b < 0.32);
      if (isWarmAccent) {
        obj.material = projectedAmberMat;
        return;
      }

      const isCyanAccent =
        obj.userData?.maquetteAccent === 'cyan' ||
        (em && em.b > 0.45 && (m0.emissiveIntensity || 0) > 0.25);
      if (isCyanAccent) {
        obj.material = projectedCyanMat;
        return;
      }

      if (m0 && m0.map) {
        obj.material = new THREE.MeshStandardMaterial({
          map: m0.map,
          color: '#ffffff',
          roughness: 0.75,
          metalness: 0.02,
          emissive: '#ffffff',
          emissiveIntensity: 0.16,
        });
        return;
      }

      obj.material = maquetteWhiteMat;
    });

    addEdgeLines(scene, '#94a3b8', 0.30, 26);
    applyStylePostFrame(presetId, scene, post);
    return;
  }

  if (presetId === 'blueprint_cutaway') {
    renderer.toneMappingExposure = 1.08;
    const bpColor = new THREE.Color('#0a2548');
    scene.background = bpColor;
    scene.fog = new THREE.FogExp2('#0d2f5e', 0.0035);

    const cadFillMat = new THREE.MeshStandardMaterial({
      color: '#123e73',
      emissive: '#0a2548',
      emissiveIntensity: 0.35,
      roughness: 0.45,
      metalness: 0.15,
      transparent: true,
      opacity: 0.62,
      depthWrite: true,
    });
    const cadAccentMat = new THREE.MeshStandardMaterial({
      color: '#fb923c',
      emissive: '#f97316',
      emissiveIntensity: 0.85,
      roughness: 0.3,
    });

    scene.traverse((obj) => {
      if (!obj.isMesh || obj.userData?.isStyleEdge) return;
      if (obj.material && obj.material.side === THREE.BackSide) {
        obj.visible = false; // hide sky dome so Prussian blue background shows cleanly
        return;
      }
      if (obj.geometry?.type === 'SphereGeometry' && (obj.geometry.parameters?.radius || 0) > 1.3) {
        // Soft blueprint wireframe clouds
        obj.material = new THREE.MeshBasicMaterial({
          color: '#1e4e8c',
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
        });
        return;
      }
      const m = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      const em = m && m.emissive ? m.emissive : null;
      const isWarmAccent =
        em && (em.r > 0.45 && em.g < 0.7 && (m.emissiveIntensity || 0) > 0.35);
      obj.material = isWarmAccent ? cadAccentMat : cadFillMat;
    });

    addEdgeLines(scene, '#67e8f9', 0.88, 22);
    applyStylePostFrame(presetId, scene, post);
    return;
  }

  if (presetId === 'diorama_blueprint_hybrid') {
    renderer.toneMappingExposure = 1.07;
    const cadFillMat = new THREE.MeshStandardMaterial({
      color: '#123e73',
      emissive: '#0a2548',
      emissiveIntensity: 0.35,
      roughness: 0.45,
      metalness: 0.15,
      transparent: true,
      opacity: 0.62,
      depthWrite: true,
    });
    const cadAccentMat = new THREE.MeshStandardMaterial({
      color: '#fb923c',
      emissive: '#f97316',
      emissiveIntensity: 0.85,
      roughness: 0.3,
    });
    const cadCloudMat = new THREE.MeshBasicMaterial({
      color: '#1e4e8c',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const cadPuffMat = new THREE.MeshBasicMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const cyanLineMat = new THREE.LineBasicMaterial({
      color: '#67e8f9',
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });

    const isChildOf = (obj, parent) => {
      let cur = obj;
      while (cur) {
        if (cur === parent) return true;
        cur = cur.parent;
      }
      return false;
    };

    const skyMeshes = [];
    const dioramaSkyMat = new THREE.MeshBasicMaterial({
      map: makeDioramaSkyTex(),
      side: THREE.BackSide,
      depthWrite: false,
    });
    const puffSet = new Set(world.valveAirPuffs || []);
    const coldSet = new Set(world.coldAirStreaks || []);
    const cache = [];
    const toAttachEdges = [];

    scene.traverse((obj) => {
      if (!obj.isMesh || obj.userData?.isStyleEdge) return;

      if (obj.material && obj.material.side === THREE.BackSide) {
        obj.material = dioramaSkyMat;
        skyMeshes.push(obj);
        return;
      }
      if (obj.geometry?.type === 'CircleGeometry' && (obj.geometry.parameters?.radius || 0) > 5) {
        if (obj !== world.cloudShadowDisk) {
          skyMeshes.push(obj);
        }
        return;
      }

      // Tune diorama matte-satin material
      const origMats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of origMats) {
        if (m && m.isMeshStandardMaterial && !m.userData?.dioramaTuned) {
          m.roughness = Math.min(0.95, (m.roughness ?? 0.5) + 0.18);
          m.metalness = (m.metalness ?? 0.0) * 0.45;
          m.userData.dioramaTuned = true;
        }
      }
      const dioramaMat = obj.material;

      let bpMat = cadFillMat;
      let attachEdge = shouldOutlineMesh(obj);

      if (world.dialGroup && isChildOf(obj, world.dialGroup)) {
        bpMat = dioramaMat; // keep 0 / ATM / 13T dial crisp and legible in Blueprint mode
      } else if (puffSet.has(obj)) {
        bpMat = cadPuffMat;
        attachEdge = false;
      } else if (coldSet.has(obj)) {
        bpMat = dioramaMat;
        attachEdge = false;
      } else if (obj.geometry?.type === 'SphereGeometry' && (obj.geometry.parameters?.radius || 0) > 1.3) {
        bpMat = cadCloudMat;
        attachEdge = false;
      } else {
        const m0 = origMats[0];
        const em = m0 && m0.emissive ? m0.emissive : null;
        const isWarmAccent =
          em && em.r > 0.45 && em.g < 0.7 && (m0.emissiveIntensity || 0) > 0.35;
        if (isWarmAccent) {
          bpMat = cadAccentMat;
        }
      }

      const entry = { mesh: obj, dioramaMat, bpMat, bpEdges: null };
      cache.push(entry);
      if (attachEdge && !obj.userData?.hasStyleEdges) {
        toAttachEdges.push(entry);
      }
    });

    for (const entry of toAttachEdges) {
      const edges = new THREE.EdgesGeometry(entry.mesh.geometry, 22);
      const lines = new THREE.LineSegments(edges, cyanLineMat);
      lines.userData.isStyleEdge = true;
      lines.renderOrder = 2;
      lines.visible = false;
      entry.mesh.add(lines);
      entry.mesh.userData.hasStyleEdges = true;
      entry.bpEdges = lines;
    }

    scene.userData.hybridCache = cache;
    scene.userData.hybridSkyMeshes = skyMeshes;
    scene.userData.hybridMode = null;
    applyStylePostFrame(presetId, scene, post, 0, {});
  }
}

export function applyStylePostFrame(presetId, scene, post, t = 0, projectMeta = {}) {
  if (!presetId || !post) return;

  if (presetId === 'semi_realistic_pbr') {
    post.grade.uniforms.amt.value = 0.20;
    post.grade.uniforms.warm.value = 0.06;
    post.grade.uniforms.contrast.value = 0.22;
    post.grade.uniforms.sat.value = 1.14;
    post.grade.uniforms.lift.value = 0.04;
    post.grade.uniforms.expo.value = 1.03;
    post.bloom.strength = 0.16;
    post.bloom.radius = 0.50;
    post.bloom.threshold = 0.92;
  } else if (presetId === 'color_coded_mechanism') {
    scene.background = new THREE.Color('#dde5ef');
    post.dof.maxCoc = 0.0;
    post.grade.uniforms.amt.value = 0.10;
    post.grade.uniforms.warm.value = -0.05;
    post.grade.uniforms.contrast.value = 0.28;
    post.grade.uniforms.sat.value = 1.32;
    post.grade.uniforms.lift.value = 0.05;
    post.grade.uniforms.expo.value = 1.05;
    post.bloom.strength = 0.08;
    post.bloom.threshold = 0.98;
  } else if (presetId === 'stylized_diorama') {
    scene.background = new THREE.Color('#fed7aa');
    post.dof.maxCoc = 11.0;
    post.dof.band.amp = 10.0;
    post.dof.band.w = 0.20;
    post.grade.uniforms.amt.value = 0.22;
    post.grade.uniforms.warm.value = 0.24;
    post.grade.uniforms.contrast.value = 0.14;
    post.grade.uniforms.sat.value = 1.26;
    post.grade.uniforms.lift.value = 0.12;
    post.grade.uniforms.expo.value = 1.08;
    post.bloom.strength = 0.22;
    post.bloom.radius = 0.65;
    post.bloom.threshold = 0.86;
  } else if (presetId === 'cel_anime_toon') {
    post.dof.maxCoc = 0.0;
    post.grade.uniforms.amt.value = 0.16;
    post.grade.uniforms.warm.value = 0.08;
    post.grade.uniforms.contrast.value = 0.24;
    post.grade.uniforms.sat.value = 1.30;
    post.grade.uniforms.lift.value = 0.05;
    post.grade.uniforms.expo.value = 1.04;
    post.bloom.strength = 0.26;
    post.bloom.radius = 0.52;
    post.bloom.threshold = 0.85;
  } else if (presetId === 'white_maquette') {
    scene.background = new THREE.Color('#0c1018');
    post.dof.maxCoc = 4.0;
    post.dof.band.amp = 4.0;
    post.dof.band.w = 0.28;
    post.grade.uniforms.amt.value = 0.18;
    post.grade.uniforms.warm.value = -0.02;
    post.grade.uniforms.contrast.value = 0.24;
    post.grade.uniforms.sat.value = 1.18;
    post.grade.uniforms.lift.value = 0.01;
    post.grade.uniforms.expo.value = 1.00;
    post.bloom.strength = 0.22;
    post.bloom.radius = 0.50;
    post.bloom.threshold = 0.94;
  } else if (presetId === 'blueprint_cutaway') {
    scene.background = new THREE.Color('#0a2548');
    post.dof.maxCoc = 0.0;
    post.grade.uniforms.amt.value = 0.24;
    post.grade.uniforms.warm.value = -0.08;
    post.grade.uniforms.contrast.value = 0.28;
    post.grade.uniforms.sat.value = 1.18;
    post.grade.uniforms.lift.value = 0.04;
    post.grade.uniforms.expo.value = 1.08;
    post.bloom.strength = 0.24;
    post.bloom.radius = 0.45;
    post.bloom.threshold = 0.78;
  } else if (presetId === 'diorama_blueprint_hybrid') {
    const ranges = Array.isArray(projectMeta.style_blueprint_ranges)
      ? projectMeta.style_blueprint_ranges
      : [[24.22, 55.85], [63.00, 72.07]];
    const inBlueprint = ranges.some(([a, b]) => t >= a && t < b);
    const cache = scene.userData?.hybridCache;
    const skyMeshes = scene.userData?.hybridSkyMeshes || [];
    if (cache && scene.userData.hybridMode !== inBlueprint) {
      for (const entry of cache) {
        entry.mesh.material = inBlueprint ? entry.bpMat : entry.dioramaMat;
        if (entry.bpEdges) entry.bpEdges.visible = inBlueprint;
      }
      for (const sm of skyMeshes) {
        sm.visible = !inBlueprint;
      }
      scene.userData.hybridMode = inBlueprint;
    }

    if (inBlueprint) {
      scene.background = new THREE.Color('#0a2548');
      if (scene.fog) scene.fog.color.set('#0d2f5e');
      post.dof.maxCoc = 0.0;
      post.grade.uniforms.amt.value = 0.24;
      post.grade.uniforms.warm.value = -0.08;
      post.grade.uniforms.contrast.value = 0.28;
      post.grade.uniforms.sat.value = 1.18;
      post.grade.uniforms.lift.value = 0.04;
      post.grade.uniforms.expo.value = 1.08;
      post.bloom.strength = 0.24;
      post.bloom.radius = 0.45;
      post.bloom.threshold = 0.78;
    } else {
      scene.background = new THREE.Color('#6ca2d6');
      if (scene.fog) scene.fog.color.set('#e8c8ad');
      const isWideExterior = t < 3.85 || (t >= 55.85 && t < 63.0);
      post.dof.maxCoc = isWideExterior ? 5.5 : 0.0;
      post.dof.band.amp = 5.0;
      post.dof.band.w = 0.25;
      post.grade.uniforms.amt.value = 0.18;
      post.grade.uniforms.warm.value = 0.16;
      post.grade.uniforms.contrast.value = 0.22;
      post.grade.uniforms.sat.value = 1.24;
      post.grade.uniforms.lift.value = 0.06;
      post.grade.uniforms.expo.value = 1.05;
      post.bloom.strength = 0.16;
      post.bloom.radius = 0.58;
      post.bloom.threshold = 0.90;
    }
  }
}
