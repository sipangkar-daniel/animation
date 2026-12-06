import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const copyPassShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: VS,
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    void main() {
      gl_FragColor = texture2D(tDiffuse, vUv);
    }
  `,
};

const cocShader = {
  uniforms: {
    tColor: { value: null },
    tDepth: { value: null },
    focus: { value: 45 },
    aper: { value: 8 },
    maxCoc: { value: 12 },
    near: { value: 0.5 },
    far: { value: 600 },
    srcRes: { value: new THREE.Vector2(1080, 1920) },
    bandY: { value: 0.5 },
    bandW: { value: 0.25 },
    bandAmp: { value: 8 },
    bandMix: { value: 0.55 },
    bandTilt: { value: 0.0 },
    bandPow: { value: 1.25 },
  },
  vertexShader: VS,
  fragmentShader: `
    #include <packing>
    varying vec2 vUv;
    uniform sampler2D tColor, tDepth;
    uniform vec2 srcRes;
    uniform float focus, aper, maxCoc, near, far, bandY, bandW, bandAmp, bandMix, bandTilt, bandPow;

    float cocAt(vec2 uv) {
      float d = texture2D(tDepth, uv).x;
      if (d >= 0.9999) return aper * (1.0 / focus);
      float z = -perspectiveDepthToViewZ(d, near, far);
      return aper * (1.0 / max(focus, 0.1) - 1.0 / max(z, 0.2));
    }

    void main() {
      vec2 h = 0.5 / srcRes;
      float cp = 0.25 * (
        cocAt(vUv + vec2(-h.x, -h.y)) +
        cocAt(vUv + vec2(h.x, -h.y)) +
        cocAt(vUv + vec2(-h.x, h.y)) +
        cocAt(vUv + vec2(h.x, h.y))
      );
      float y = vUv.y + bandTilt * (vUv.x - 0.5);
      float dy = y - bandY;
      float cb = sign(dy) * bandAmp * pow(max(0.0, abs(dy) - bandW) / 0.5, bandPow);
      float c = clamp(mix(cp, cb, bandMix), -maxCoc, maxCoc);
      vec3 col = texture2D(tColor, vUv).rgb;
      gl_FragColor = vec4(col, c);
    }
  `,
};

function makeGatherShader(samplesCount) {
  return {
    uniforms: {
      tIn: { value: null },
      res: { value: new THREE.Vector2(1080, 1920) },
      maxCoc: { value: 12 },
    },
    vertexShader: VS,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tIn;
      uniform vec2 res;
      uniform float maxCoc;

      float h12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      void main() {
        vec4 c0 = texture2D(tIn, vUv);
        float a0 = abs(c0.a);
        if (maxCoc < 0.5 || a0 < 0.35) {
          gl_FragColor = vec4(c0.rgb, 1.0);
          return;
        }
        vec3 acc = c0.rgb / (a0 * a0 + 1.0);
        float wsum = 1.0 / (a0 * a0 + 1.0);
        float rot = h12(gl_FragCoord.xy) * 6.2831853;
        const int N = ${samplesCount};
        for (int i = 0; i < N; i++) {
          float r = maxCoc * sqrt((float(i) + 0.5) / float(N));
          float th = float(i) * 2.3999632 + rot;
          vec2 off = vec2(cos(th), sin(th)) * r / res;
          vec4 s = texture2D(tIn, clamp(vUv + off, vec2(0.001), vec2(0.999)));
          float sa = abs(s.a);
          if (s.a > c0.a) sa = min(sa, max(a0, 0.0));
          float w = smoothstep(r - 1.5, r + 0.5, sa) / (sa * sa + 1.0);
          acc += s.rgb * w;
          wsum += w;
        }
        gl_FragColor = vec4(acc / max(wsum, 1e-5), 1.0);
      }
    `,
  };
}

class TiltPass extends Pass {
  constructor(scene, camera, w, h, opts = {}) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.needsSwap = true;

    const scale = h / 1080;
    const msaa = opts.fast ? 0 : (opts.msaa ?? 4);
    const W = Math.max(1, w);
    const H = Math.max(1, h);

    this.rt = new THREE.WebGLRenderTarget(W, H, {
      samples: msaa,
      type: THREE.HalfFloatType,
      depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType),
    });
    this.rt.texture.minFilter = THREE.LinearFilter;
    this.rt.texture.magFilter = THREE.LinearFilter;

    this.rtC = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });

    this.copyQuad = new FullScreenQuad(new THREE.ShaderMaterial(copyPassShader));
    this.coc = new FullScreenQuad(new THREE.ShaderMaterial(cocShader));
    this.coc.material.uniforms.srcRes.value.set(W, H);

    const gatherSamples = opts.fast ? 20 : 40;
    this.gat = new FullScreenQuad(new THREE.ShaderMaterial(makeGatherShader(gatherSamples)));
    this.gat.material.uniforms.res.value.set(w, h);

    this.focus = 48;
    this.aper = 8;
    this.maxCoc = 10 * scale;
    this.scale = scale;
    this.band = {
      y: 0.5,
      w: 0.24,
      amp: 8 * scale,
      mix: 0.55,
      tilt: 0.0,
      pow: 1.25,
    };
  }

  setSize(w, h) {
    this.scale = h / 1080;
    this.rt.setSize(w, h);
    this.rtC.setSize(w, h);
    this.coc.material.uniforms.srcRes.value.set(w, h);
    this.gat.material.uniforms.res.value.set(w, h);
  }

  render(renderer, writeBuffer) {
    renderer.setRenderTarget(this.rt);
    renderer.clear();
    renderer.render(this.scene, this.camera);

    // Smart DOF Bypass: skip expensive CoC + multi-tap gather passes when DOF is disabled
    if (this.maxCoc < 0.5 || this.band.amp < 0.5) {
      this.copyQuad.material.uniforms.tDiffuse.value = this.rt.texture;
      renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
      this.copyQuad.render(renderer);
      return;
    }

    const u = this.coc.material.uniforms;
    const b = this.band;
    u.tColor.value = this.rt.texture;
    u.tDepth.value = this.rt.depthTexture;
    u.focus.value = this.focus;
    u.aper.value = this.aper;
    u.maxCoc.value = this.maxCoc * this.scale;
    u.near.value = this.camera.near;
    u.far.value = this.camera.far;
    u.bandY.value = b.y;
    u.bandW.value = b.w;
    u.bandAmp.value = b.amp * this.scale;
    u.bandMix.value = b.mix;
    u.bandTilt.value = b.tilt;
    u.bandPow.value = b.pow;

    renderer.setRenderTarget(this.rtC);
    this.coc.render(renderer);

    const g = this.gat.material.uniforms;
    g.tIn.value = this.rtC.texture;
    g.maxCoc.value = this.maxCoc * this.scale;

    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.gat.render(renderer);
  }
}

const gradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    amt: { value: 0.22 },
    warm: { value: 0.05 },
    contrast: { value: 0.18 },
    sat: { value: 1.18 },
    lift: { value: 0.06 },
    expo: { value: 1.05 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float amt, warm, contrast, sat, lift, expo;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      c.rgb = max(c.rgb, 0.0) * expo;
      vec2 d = vUv - 0.5;
      d.x *= 0.85;
      float v = 1.0 - amt * smoothstep(0.32, 0.98, length(d));
      c.rgb *= v;
      c.rgb *= mix(vec3(1.0), vec3(1.07, 1.0, 0.88), warm);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = max(mix(vec3(l), c.rgb, sat), 0.0);
      c.rgb = c.rgb * (1.0 + contrast) / (1.0 + contrast * c.rgb / (c.rgb + 0.5));
      c.rgb += lift * (1.0 - c.rgb) * 0.05;
      gl_FragColor = c;
    }
  `,
};

export function makePost(renderer, scene, camera, w, h, opts = {}) {
  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType })
  );
  const dof = new TiltPass(scene, camera, w, h, opts);
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.14, 0.55, 1.02);
  const grade = new ShaderPass(gradeShader);
  const out = new OutputPass();

  composer.addPass(dof);
  composer.addPass(bloom);
  composer.addPass(grade);
  composer.addPass(out);

  return { composer, dof, bloom, grade };
}
