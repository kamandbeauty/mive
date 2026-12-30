import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import riverNormalUrl from '../assets/river-normal.jpg';

const vertexShader = `
  uniform mat4 textureMatrix;
  varying vec4 vReflection;
  varying vec3 vWorld;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vReflection = textureMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = `
  uniform sampler2D tDiffuse;
  uniform sampler2D uNormalMap;
  uniform float uNormalReady;
  uniform float uTime;
  uniform float uDay;
  uniform vec3 color;
  uniform vec3 uFogColor;
  uniform vec2 uReflectionTexel;
  varying vec4 vReflection;
  varying vec3 vWorld;

  vec2 normalSample(vec2 uv) {
    return (texture2D(uNormalMap, uv).rg * 2.0 - 1.0) * uNormalReady;
  }

  vec3 reflectionAt(vec2 uv) {
    return texture2D(tDiffuse, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
  }

  void main() {
    vec2 p = vWorld.xz;
    // All scales share the river current, with a small cross-wind component.
    vec2 q = p - vec2(1.55, 0.07) * uTime;
    float footprint = max(length(dFdx(p)), length(dFdy(p)));
    float fineDetail = 1.0 - smoothstep(0.35, 1.8, footprint);
    vec2 swell = normalSample(q * vec2(0.017, 0.023));
    vec2 ripple = normalSample(q.yx * vec2(0.046, -0.032) + vec2(0.31, uTime * 0.009));
    vec2 detail = normalSample(q * vec2(0.093, 0.12) - uTime * 0.018);

    vec2 slope = swell * 0.15 + ripple.yx * 0.095 + detail * (0.035 * fineDetail);
    slope += vec2(
      sin(dot(q, vec2(0.38, 0.17))) * 0.018,
      sin(dot(q, vec2(-0.12, 0.67)) + 1.9) * 0.028
    );

    // Low, elongated eddies downstream of the piers, never additive particles.
    float downstream = max(0.0, p.x - 10.0);
    float pierDistance = abs(mod(p.y, 8.85) - 4.425);
    float wakeWidth = 0.8 + downstream * 0.045;
    float wake = exp(-pow(pierDistance / wakeWidth, 2.0))
      * exp(-downstream * 0.06) * smoothstep(9.0, 14.0, p.x)
      * (1.0 - smoothstep(141.0, 149.0, abs(p.y)));
    slope.y += sin(downstream * 1.35 - uTime * 2.9 + pierDistance) * wake * 0.042;

    vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 viewDir = normalize(cameraPosition - vWorld);
    float nDotV = clamp(dot(normal, viewDir), 0.0, 1.0);
    // Fresnel reflectance of water (IOR approximately 1.333).
    float fresnel = 0.0204 + 0.9796 * pow(1.0 - nDotV, 5.0);
    float distanceToEye = length(cameraPosition - vWorld);

    vec2 uv = vReflection.xy / vReflection.w;
    float distortion = clamp(distanceToEye / 180.0, 0.45, 1.6);
    uv += normal.xz * vec2(0.035, 0.092) * distortion;

    // A small anisotropic filter keeps reflected lights continuous, not glitter dots.
    vec2 blur = uReflectionTexel * (0.7 + (1.0 - fineDetail) * 1.2);
    vec3 reflected = reflectionAt(uv) * 0.44;
    reflected += reflectionAt(uv + vec2(blur.x, blur.y * 0.5)) * 0.18;
    reflected += reflectionAt(uv - vec2(blur.x, blur.y * 0.5)) * 0.18;
    reflected += reflectionAt(uv + vec2(0.0, blur.y * 1.7)) * 0.10;
    reflected += reflectionAt(uv - vec2(0.0, blur.y * 1.7)) * 0.10;

    float riverDepth = 1.0 - smoothstep(92.0, 125.0, abs(p.y));
    vec3 body = color * mix(1.1, 0.72, riverDepth);
    body *= 0.94 + 0.06 * dot(swell, vec2(0.4, 0.6));
    body += vec3(0.004, 0.008, 0.01) * uDay;
    float reflectance = mix(0.16, 0.96, fresnel);
    vec3 outgoing = mix(body, reflected * 0.92, reflectance);

    float fogDensity = mix(0.00082, 0.00045, uDay);
    float fogAmount = 1.0 - exp(-pow(distanceToEye * fogDensity, 2.0));
    gl_FragColor = vec4(mix(outgoing, uFogColor, fogAmount), 1.0);
  }
`;

export function createRiverSurface() {
  const width = Math.max(768, Math.min(1536, window.innerWidth));
  const height = Math.max(512, Math.min(1024, window.innerHeight));
  const mesh = new Reflector(new THREE.PlaneGeometry(2800, 272), {
    textureWidth: width,
    textureHeight: height,
    clipBias: 0.003,
    multisample: 0,
    shader: {
      name: 'FlowingRiver',
      uniforms: {
        tDiffuse: { value: null },
        textureMatrix: { value: new THREE.Matrix4() },
        color: { value: new THREE.Color(0x07151e) },
        uFogColor: { value: new THREE.Color(0x081527) },
        uNormalMap: { value: null },
        uNormalReady: { value: 0 },
        uReflectionTexel: { value: new THREE.Vector2(1 / width, 1 / height) },
        uTime: { value: 0 },
        uDay: { value: 0 },
      },
      vertexShader,
      fragmentShader,
    },
  });
  mesh.name = 'ZayanderudWater';
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  const uniforms = (mesh.material as THREE.ShaderMaterial).uniforms;
  let disposed = false;

  const normalMap = new THREE.TextureLoader().load(riverNormalUrl, () => {
    if (!disposed) uniforms.uNormalReady.value = 1;
  });
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.anisotropy = 8;
  normalMap.colorSpace = THREE.NoColorSpace;
  uniforms.uNormalMap.value = normalMap;

  // Stars stay in the sky; moving water cannot resolve them as bright point reflections.
  const renderReflection = mesh.onBeforeRender;
  mesh.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
    mesh.getReflectionCamera(camera).layers.set(0);
    renderReflection.call(this, renderer, scene, camera, geometry, material, group);
  };

  const night = new THREE.Color(0x07151e);
  const day = new THREE.Color(0x355b54);
  const nightFog = new THREE.Color(0x081527);
  const dayFog = new THREE.Color(0xbcdcec);

  return {
    mesh,
    uniforms,
    setDay(value: number) {
      uniforms.uDay.value = value;
      uniforms.color.value.lerpColors(night, day, value);
      uniforms.uFogColor.value.lerpColors(nightFog, dayFog, value);
    },
    dispose() {
      disposed = true;
      normalMap.dispose();
      mesh.dispose();
    },
  };
}