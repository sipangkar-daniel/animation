import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeCanvasTex, makeMetalPlateTexture } from '/textures.js';

export function buildWorld(scene, renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  scene.background = new THREE.Color('#4a9be8');
  scene.fog = new THREE.FogExp2('#8cc5f5', 0.004);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(180, 24, 16),
    new THREE.MeshBasicMaterial({ color: '#4da3eb', side: THREE.BackSide, depthWrite: false })
  );
  scene.add(sky);

  scene.add(new THREE.HemisphereLight('#d6ecff', '#334155', 0.72));
  const sun = new THREE.DirectionalLight('#fff2d6', 2.6);
  sun.position.set(14, 22, 16);
  sun.castShadow = true;
  scene.add(sun);

  // Textured mechanical base stage
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(8, 8, 0.4, 32),
    new THREE.MeshStandardMaterial({ map: makeMetalPlateTexture('#475569'), roughness: 0.48, metalness: 0.55 })
  );
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Sample cutaway mechanical housing + glowing internal piston/pressure core
  const housing = new THREE.Mesh(
    new RoundedBoxGeometry(2.6, 2.2, 1.8, 4, 0.14),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.36, metalness: 0.62 })
  );
  housing.position.set(0, 1.3, 0);
  housing.castShadow = true;
  scene.add(housing);

  const innerCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 2.4, 20),
    new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#ea580c', emissiveIntensity: 0.7, roughness: 0.3 })
  );
  innerCore.rotation.z = Math.PI * 0.5;
  innerCore.position.set(0.2, 1.3, 0.75);
  scene.add(innerCore);

  const dial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.12, 24),
    new THREE.MeshStandardMaterial({
      map: makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.arc(128, 128, 88, Math.PI * 0.8, Math.PI * 2.1);
        ctx.stroke();
      }),
      roughness: 0.4,
    })
  );
  dial.rotation.x = Math.PI * 0.5;
  dial.position.set(-0.6, 1.7, 0.94);
  scene.add(dial);

  return { innerCore };
}
