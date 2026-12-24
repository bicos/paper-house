// 후처리: 번쩍임(블룸) + 색을 지켜 주는 톤 매핑(Khronos PBR Neutral)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const Neutral = {
  uniforms: { tDiffuse: { value: null }, exposure: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float exposure; varying vec2 vUv;
    vec3 neutral(vec3 c){
      const float s = 0.8 - 0.04, d = 0.15;
      float x = min(c.r, min(c.g, c.b)), o = x < 0.08 ? x - 6.25 * x * x : 0.04;
      c -= o; float p = max(c.r, max(c.g, c.b));
      if (p < s) return c;
      float k = 1.0 - s, np = 1.0 - k * k / (p + k - s);
      c *= np / p; float g = 1.0 - 1.0 / (d * (p - np) + 1.0);
      return mix(c, vec3(np), g);
    }
    void main(){
      vec3 c = neutral(texture2D(tDiffuse, vUv).rgb * exposure);
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      gl_FragColor = vec4(c, 1.0);
    }`,
};
export function makePost(renderer, scene, camera) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.12, 0.5, 1.0);
  composer.addPass(bloom);
  const out = new ShaderPass(Neutral);
  composer.addPass(out);
  return { composer, bloom, out };
}
