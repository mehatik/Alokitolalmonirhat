import * as THREE from 'three';

/**
 * TECHNIQUES 06, 08, 09, 10 + Procedural Sky Dome
 * - 06 Subsurface Scattering: cheap translucency (backlight * thickness) via onBeforeCompile
 * - 08 Water Caustics: animated Voronoi/Worley caustics GLSL on underwater ground/stones
 * - 09 Fresnel Rim Light: pow(1.0 - max(0.0, dot(N, V)), p) via onBeforeCompile
 * - 10 Volumetric Fog: height-fog tinting + god-ray shader planes
 */

export interface SkyPreset {
  name: string;
  topColor: number;
  midColor: number;
  horizonColor: number;
  sunDir: [number, number, number];
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  fogColor: number;
  fogDensity: number;
  ambientBoost?: number;
}

export const LIGHTING_PRESETS: Record<string, SkyPreset> = {
  golden_afternoon: {
    name: 'সোনালি বিকেল',
    topColor: 0x3b76ad,
    midColor: 0x8bb6d4,
    horizonColor: 0xf7cf9b,
    sunDir: [18, 13, -16],
    sunColor: 0xffe2b3,
    sunIntensity: 2.35,
    hemiSky: 0xa2cae6,
    hemiGround: 0x7d6243,
    hemiIntensity: 0.95,
    fogColor: 0xe3c7a3,
    fogDensity: 0.009,
  },
  twilight_courtyard: {
    name: 'গোধূলি উঠান',
    topColor: 0x16243d,
    midColor: 0x454663,
    horizonColor: 0xc97b4b,
    sunDir: [-14, 7, -14],
    sunColor: 0xffa65c,
    sunIntensity: 1.15,
    hemiSky: 0x4d628c,
    hemiGround: 0x4f3622,
    hemiIntensity: 0.72,
    fogColor: 0x3b3847,
    fogDensity: 0.018,
  },
  rain_night: {
    name: 'বৃষ্টির রাত',
    topColor: 0x0a131c,
    midColor: 0x152533,
    horizonColor: 0x243440,
    sunDir: [8, 16, 10],
    sunColor: 0x7da3c7,
    sunIntensity: 0.78,
    hemiSky: 0x2d445c,
    hemiGround: 0x1c2020,
    hemiIntensity: 0.58,
    fogColor: 0x1a2630,
    fogDensity: 0.028,
  },
  night_bulb: {
    name: 'রাতের চায়ের দোকান',
    topColor: 0x09101a,
    midColor: 0x121d2b,
    horizonColor: 0x242c36,
    sunDir: [5, 14, 6],
    sunColor: 0x6f8fb3,
    sunIntensity: 0.55,
    hemiSky: 0x2d3f5c,
    hemiGround: 0x2e2116,
    hemiIntensity: 0.55,
    fogColor: 0x161d24,
    fogDensity: 0.022,
  },
  morning_camp: {
    name: 'সকালের শিবির',
    topColor: 0x3b7cb3,
    midColor: 0x99bfd6,
    horizonColor: 0xf4dec1,
    sunDir: [16, 18, 12],
    sunColor: 0xfff0cc,
    sunIntensity: 2.25,
    hemiSky: 0xaad2ef,
    hemiGround: 0x6f6045,
    hemiIntensity: 0.95,
    fogColor: 0xd4d9cc,
    fogDensity: 0.01,
  },
  warm_library: {
    name: 'লাইব্রেরির লণ্ঠন',
    topColor: 0x1b2029,
    midColor: 0x333238,
    horizonColor: 0x694c31,
    sunDir: [10, 10, 10],
    sunColor: 0xffc77a,
    sunIntensity: 1.05,
    hemiSky: 0x6c7a96,
    hemiGround: 0x5c3e22,
    hemiIntensity: 0.85,
    fogColor: 0x2b2622,
    fogDensity: 0.016,
  },
  marigold_midday: {
    name: 'গাঁদাফুলের দুপুর',
    topColor: 0x2878b5,
    midColor: 0x7cb9e0,
    horizonColor: 0xedf2dc,
    sunDir: [10, 24, 12],
    sunColor: 0xfff5db,
    sunIntensity: 2.45,
    hemiSky: 0xb7dcfa,
    hemiGround: 0x7d7042,
    hemiIntensity: 0.95,
    fogColor: 0xd8e0cf,
    fogDensity: 0.008,
  },
  sunrise_embankment: {
    name: 'সূর্যোদয়ের বাঁধ',
    topColor: 0x284e7a,
    midColor: 0x997987,
    horizonColor: 0xf7b26d,
    sunDir: [-22, 8, -14],
    sunColor: 0xffb870,
    sunIntensity: 2.15,
    hemiSky: 0xc29eb0,
    hemiGround: 0x5c4f38,
    hemiIntensity: 0.88,
    fogColor: 0xe3b18d,
    fogDensity: 0.012,
  },
  evening_screening: {
    name: 'সন্ধ্যার প্রদর্শনী',
    topColor: 0x0e192b,
    midColor: 0x1e2c42,
    horizonColor: 0x453538,
    sunDir: [-8, 12, 10],
    sunColor: 0x8ca4c7,
    sunIntensity: 0.6,
    hemiSky: 0x3b4f70,
    hemiGround: 0x2c241b,
    hemiIntensity: 0.56,
    fogColor: 0x18212e,
    fogDensity: 0.018,
  },
  dawn_ghat: {
    name: 'ভোরের ঘাট',
    topColor: 0x2b5075,
    midColor: 0x8ba0b8,
    horizonColor: 0xf5caa2,
    sunDir: [20, 7, -18],
    sunColor: 0xffc78a,
    sunIntensity: 1.9,
    hemiSky: 0xaabed9,
    hemiGround: 0x5d503d,
    hemiIntensity: 0.9,
    fogColor: 0xd8bca3,
    fogDensity: 0.012,
  },
};

export function createSkyDome(preset: SkyPreset): THREE.Mesh {
  const geo = new THREE.SphereGeometry(140, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(preset.topColor) },
      uMid: { value: new THREE.Color(preset.midColor) },
      uHorizon: { value: new THREE.Color(preset.horizonColor) },
      uSunDir: { value: new THREE.Vector3(...preset.sunDir).normalize() },
      uSunColor: { value: new THREE.Color(preset.sunColor) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      varying vec3 vWorldPos;

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
        col = mix(col, uTop, smoothstep(0.24, 0.9, h));

        // Soft sun glow disc
        float sunAmt = max(dot(dir, uSunDir), 0.0);
        col += uSunColor * pow(sunAmt, 36.0) * 0.65;
        col += uSunColor * pow(sunAmt, 5.0) * 0.12;

        // Subtle procedural clouds
        float cloudBand = smoothstep(0.06, 0.25, h) * (1.0 - smoothstep(0.45, 0.85, h));
        float cx = sin(dir.x * 7.0 + dir.z * 4.0) * cos(dir.z * 6.0 - dir.x * 3.0);
        col = mix(col, col + vec3(0.14, 0.13, 0.12), smoothstep(0.25, 0.85, cx) * cloudBand * 0.35);

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'sky_dome';
  return mesh;
}

export function updateSkyDome(sky: THREE.Mesh, preset: SkyPreset): void {
  const mat = sky.material as THREE.ShaderMaterial;
  mat.uniforms.uTop.value.setHex(preset.topColor);
  mat.uniforms.uMid.value.setHex(preset.midColor);
  mat.uniforms.uHorizon.value.setHex(preset.horizonColor);
  mat.uniforms.uSunDir.value.set(...preset.sunDir).normalize();
  mat.uniforms.uSunColor.value.setHex(preset.sunColor);
}

/**
 * TECHNIQUE 09: Fresnel Rim Light via onBeforeCompile
 * Adds pow(1.0 - max(0.0, dot(N, V)), p) rim lighting to characters, roofs, foliage.
 * Cheap on all quality tiers and individually toggleable via uniform uFresnelEnabled.
 */
export function applyFresnelAndSSS(
  material: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  options: {
    rimColor?: number;
    rimStrength?: number;
    rimPower?: number;
    sssColor?: number;
    sssStrength?: number;
    fresnelEnabled?: boolean;
    sssEnabled?: boolean;
    lightDir?: THREE.Vector3;
    tag?: string;
  }
): void {
  const rimColor = new THREE.Color(options.rimColor ?? 0xffe4b8);
  const sssColor = new THREE.Color(options.sssColor ?? 0xffb347);
  const lightDir = options.lightDir ?? new THREE.Vector3(0.6, 0.5, -0.6).normalize();

  material.customProgramCacheKey = () =>
    `alokito_fx_${options.tag ?? 'std'}_${options.sssStrength ? 'sss' : 'nosss'}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: rimColor };
    shader.uniforms.uRimStrength = { value: options.rimStrength ?? 0.35 };
    shader.uniforms.uRimPower = { value: options.rimPower ?? 2.8 };
    shader.uniforms.uFresnelEnabled = { value: options.fresnelEnabled === false ? 0 : 1 };

    shader.uniforms.uSSSColor = { value: sssColor };
    shader.uniforms.uSSSStrength = { value: options.sssStrength ?? 0 };
    shader.uniforms.uSSSEnabled = { value: options.sssEnabled === false ? 0 : 1 };
    shader.uniforms.uBackLightDir = { value: lightDir.clone().normalize() };

    shader.fragmentShader =
      `
      uniform vec3 uRimColor;
      uniform float uRimStrength;
      uniform float uRimPower;
      uniform float uFresnelEnabled;
      uniform vec3 uSSSColor;
      uniform float uSSSStrength;
      uniform float uSSSEnabled;
      uniform vec3 uBackLightDir;
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      // TECHNIQUE 09: Fresnel Rim Light
      vec3 alokitoN = normalize(normal);
      vec3 alokitoV = normalize(vViewPosition);
      float fres = pow(1.0 - clamp(dot(alokitoN, alokitoV), 0.0, 1.0), uRimPower);
      outgoingLight += uRimColor * fres * uRimStrength * uFresnelEnabled;

      // TECHNIQUE 06: Subsurface Scattering cheap translucency (backlight * thickness)
      if (uSSSStrength > 0.001) {
        vec3 backDir = normalize((viewMatrix * vec4(uBackLightDir, 0.0)).xyz);
        float trans = pow(clamp(dot(alokitoV, -backDir), 0.0, 1.0), 2.5);
        float wrap = clamp(dot(alokitoN, backDir) * -0.5 + 0.5, 0.0, 1.0);
        outgoingLight += uSSSColor * (trans * 0.75 + wrap * 0.25) * uSSSStrength * uSSSEnabled;
      }

      #include <opaque_fragment>
      `
    );

    material.userData.fxShader = shader;
  };
}

/**
 * TECHNIQUE 08: Animated Voronoi/Worley Water Caustics shader overlay
 * Placed just above underwater river bed/stones; on mobile can switch to dual-scrolling texture.
 */
export function createWaterCausticsMaterial(
  causticTex: THREE.CanvasTexture,
  useShaderVoronoi: boolean
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.35 },
      uColor: { value: new THREE.Color(0x9ce2e8) },
      uTex: { value: causticTex },
      uUseVoronoi: { value: useShaderVoronoi ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColor;
      uniform sampler2D uTex;
      uniform float uUseVoronoi;
      varying vec2 vUv;

      vec2 hash22(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return fract(sin(p) * 43758.5453);
      }

      float voronoiCaustic(vec2 p, float t) {
        vec2 n = floor(p);
        vec2 f = fract(p);
        float d1 = 8.0;
        float d2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash22(n + g);
            o = 0.5 + 0.4 * sin(t + 6.2831 * o);
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < d1) { d2 = d1; d1 = d; }
            else if (d < d2) { d2 = d; }
          }
        }
        return pow(clamp(1.0 - (sqrt(d2) - sqrt(d1)) * 2.2, 0.0, 1.0), 3.0);
      }

      void main() {
        float c = 0.0;
        if (uUseVoronoi > 0.5) {
          c = voronoiCaustic(vUv * 12.0, uTime * 0.9);
        } else {
          float c1 = texture2D(uTex, vUv * 6.0 + vec2(uTime * 0.03, uTime * 0.02)).r;
          float c2 = texture2D(uTex, vUv * 5.0 - vec2(uTime * 0.022, -uTime * 0.028)).r;
          c = (c1 + c2) * 0.55;
        }
        gl_FragColor = vec4(uColor * c * uIntensity, c * uIntensity);
      }
    `,
  });
}

/**
 * TECHNIQUE 10: Volumetric God-Ray planes
 * Desktop: 3-4 noisy additive planes; Mobile: 1-2 static additive planes.
 */
export function createGodRayPlanes(
  godRayTex: THREE.CanvasTexture,
  count: number,
  origin: [number, number, number],
  colorHex = 0xffdca0
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'god_rays';
  const mat = new THREE.MeshBasicMaterial({
    map: godRayTex,
    color: colorHex,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });

  const geo = new THREE.PlaneGeometry(5.5, 16);
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    const spread = (i - (count - 1) / 2) * 4.2;
    m.position.set(origin[0] + spread, origin[1], origin[2] - i * 1.1);
    m.rotation.z = -0.32 + i * 0.05;
    m.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.28;
    group.add(m);
  }
  return group;
}
