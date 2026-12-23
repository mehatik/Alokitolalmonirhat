import * as THREE from 'three';

/**
 * TECHNIQUES 06, 08, 09, 10 + Procedural Atmospheric Sky Dome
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
  cloudCoverage?: number;
  cloudDarkness?: number;
  starVisibility?: number;
  ambientBoost?: number;
}

export const LIGHTING_PRESETS: Record<string, SkyPreset> = {
  golden_afternoon: {
    name: 'সোনালি বিকেল',
    topColor: 0x3f73a3,
    midColor: 0x9ab7cc,
    horizonColor: 0xebd0aa,
    sunDir: [22, 11, -18],
    sunColor: 0xffe0ad,
    sunIntensity: 2.55,
    hemiSky: 0x9fc2de,
    hemiGround: 0x6f5a3e,
    hemiIntensity: 0.96,
    fogColor: 0xdcc4a4,
    fogDensity: 0.011,
    cloudCoverage: 0.42,
    cloudDarkness: 0.08,
    starVisibility: 0.0,
  },
  erosion_golden: {
    name: 'ভাঙনের সোনালি বিকেল',
    topColor: 0x34608c,
    midColor: 0x8ea6ba,
    horizonColor: 0xf2ba80,
    sunDir: [-24, 9.5, -15],
    sunColor: 0xffc882,
    sunIntensity: 2.65,
    hemiSky: 0x95b2cc,
    hemiGround: 0x6b4f34,
    hemiIntensity: 0.88,
    fogColor: 0xd9b38c,
    fogDensity: 0.012,
    cloudCoverage: 0.5,
    cloudDarkness: 0.14,
    starVisibility: 0.0,
  },
  twilight_courtyard: {
    name: 'গোধূলি উঠান',
    topColor: 0x162540,
    midColor: 0x4b4863,
    horizonColor: 0xd4804a,
    sunDir: [-18, 5.5, -16],
    sunColor: 0xff9e54,
    sunIntensity: 1.05,
    hemiSky: 0x52648c,
    hemiGround: 0x4d3420,
    hemiIntensity: 0.72,
    fogColor: 0x3d3847,
    fogDensity: 0.017,
    cloudCoverage: 0.48,
    cloudDarkness: 0.25,
    starVisibility: 0.25,
  },
  rain_night: {
    name: 'বৃষ্টির রাত',
    topColor: 0x091119,
    midColor: 0x15222e,
    horizonColor: 0x24333d,
    sunDir: [10, 18, 12],
    sunColor: 0x84a6c7,
    sunIntensity: 0.78,
    hemiSky: 0x2f4459,
    hemiGround: 0x1c2020,
    hemiIntensity: 0.62,
    fogColor: 0x1a252d,
    fogDensity: 0.024,
    cloudCoverage: 0.92,
    cloudDarkness: 0.52,
    starVisibility: 0.0,
  },
  after_rain_night: {
    name: 'বৃষ্টি-পরবর্তী রাতের ঘাট',
    topColor: 0x0a1728,
    midColor: 0x1c3147,
    horizonColor: 0x394f63,
    sunDir: [16, 15, -14],
    sunColor: 0xa2bfe0,
    sunIntensity: 0.96,
    hemiSky: 0x3b5878,
    hemiGround: 0x21292e,
    hemiIntensity: 0.66,
    fogColor: 0x203140,
    fogDensity: 0.016,
    cloudCoverage: 0.36,
    cloudDarkness: 0.22,
    starVisibility: 0.65,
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
    cloudCoverage: 0.3,
    cloudDarkness: 0.25,
    starVisibility: 0.55,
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
    cloudCoverage: 0.34,
    cloudDarkness: 0.05,
    starVisibility: 0.0,
  },
  morning_camp_haze: {
    name: 'ভোরের শিবির',
    topColor: 0x4b77a1,
    midColor: 0xaec2cf,
    horizonColor: 0xf2dac0,
    sunDir: [22, 10.5, -14],
    sunColor: 0xffe4b8,
    sunIntensity: 2.1,
    hemiSky: 0xb6cee0,
    hemiGround: 0x6d5f4a,
    hemiIntensity: 0.96,
    fogColor: 0xd8d3c5,
    fogDensity: 0.016,
    cloudCoverage: 0.36,
    cloudDarkness: 0.06,
    starVisibility: 0.0,
  },
  bazaar_midmorning: {
    name: 'সকালের বাজার',
    topColor: 0x2c7ab8,
    midColor: 0x82b9df,
    horizonColor: 0xebe6d3,
    sunDir: [14, 24, 14],
    sunColor: 0xfff6e0,
    sunIntensity: 2.55,
    hemiSky: 0xb4daf7,
    hemiGround: 0x7b6a4e,
    hemiIntensity: 0.98,
    fogColor: 0xdad5c6,
    fogDensity: 0.009,
    cloudCoverage: 0.32,
    cloudDarkness: 0.04,
    starVisibility: 0.0,
  },
  school_morning: {
    name: 'স্কুলের উঠান',
    topColor: 0x337db8,
    midColor: 0x90bede,
    horizonColor: 0xf0e8d4,
    sunDir: [18, 20, 12],
    sunColor: 0xfff3d4,
    sunIntensity: 2.38,
    hemiSky: 0xb3d7f2,
    hemiGround: 0x736348,
    hemiIntensity: 0.98,
    fogColor: 0xd8dccf,
    fogDensity: 0.01,
    cloudCoverage: 0.3,
    cloudDarkness: 0.04,
    starVisibility: 0.0,
  },
  afternoon_home: {
    name: 'সোহেলের বাড়ির বিকেল',
    topColor: 0x3b6e9e,
    midColor: 0x98afc4,
    horizonColor: 0xf2c99b,
    sunDir: [-20, 11.5, 14],
    sunColor: 0xffd59c,
    sunIntensity: 2.35,
    hemiSky: 0xadc2d6,
    hemiGround: 0x6e563b,
    hemiIntensity: 0.92,
    fogColor: 0xdcc5a9,
    fogDensity: 0.011,
    cloudCoverage: 0.38,
    cloudDarkness: 0.07,
    starVisibility: 0.0,
  },
  dawn_camp: {
    name: 'শিবিরে ভোর',
    topColor: 0x2e4e7c,
    midColor: 0xb08694,
    horizonColor: 0xf7b988,
    sunDir: [24, 6.8, -18],
    sunColor: 0xffbe80,
    sunIntensity: 1.95,
    hemiSky: 0xc9a3b5,
    hemiGround: 0x5c4d3a,
    hemiIntensity: 0.92,
    fogColor: 0xdfb8a2,
    fogDensity: 0.015,
    cloudCoverage: 0.34,
    cloudDarkness: 0.08,
    starVisibility: 0.0,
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
    cloudCoverage: 0.2,
    cloudDarkness: 0.2,
    starVisibility: 0.35,
  },
  library_morning: {
    name: 'সকালের লাইব্রেরি',
    topColor: 0x327bb5,
    midColor: 0x90bede,
    horizonColor: 0xf4e3c8,
    sunDir: [18, 20, 14],
    sunColor: 0xfff3d4,
    sunIntensity: 2.38,
    hemiSky: 0xb1d7f4,
    hemiGround: 0x736246,
    hemiIntensity: 0.96,
    fogColor: 0xd8ddcf,
    fogDensity: 0.0095,
    cloudCoverage: 0.3,
    cloudDarkness: 0.04,
    starVisibility: 0.0,
  },
  library_lantern_night: {
    name: 'সন্ধ্যার লণ্ঠন পাঠচক্র',
    topColor: 0x070d18,
    midColor: 0x101828,
    horizonColor: 0x261c1d,
    sunDir: [8, 12, 10],
    sunColor: 0x5c729c,
    sunIntensity: 0.16,
    hemiSky: 0x243452,
    hemiGround: 0x1d140e,
    hemiIntensity: 0.18,
    fogColor: 0x0e1218,
    fogDensity: 0.024,
    cloudCoverage: 0.25,
    cloudDarkness: 0.35,
    starVisibility: 0.72,
  },
  rice_field_morning: {
    name: 'সোনালি ধানের মাঠ',
    topColor: 0x2d7ab8,
    midColor: 0x89bee0,
    horizonColor: 0xf6deae,
    sunDir: [24, 15, -14],
    sunColor: 0xffe6ad,
    sunIntensity: 2.58,
    hemiSky: 0xb5dbf7,
    hemiGround: 0x7c6e3f,
    hemiIntensity: 0.96,
    fogColor: 0xdfd8be,
    fogDensity: 0.0085,
    cloudCoverage: 0.28,
    cloudDarkness: 0.04,
    starVisibility: 0.0,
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
    cloudCoverage: 0.3,
    cloudDarkness: 0.04,
    starVisibility: 0.0,
  },
  dusk_paddy: {
    name: 'সন্ধ্যার ধানের মাঠ',
    topColor: 0x223859,
    midColor: 0x825e68,
    horizonColor: 0xf09d58,
    sunDir: [-18, 5.2, -16],
    sunColor: 0xffa65e,
    sunIntensity: 1.35,
    hemiSky: 0x7a7e9e,
    hemiGround: 0x57432a,
    hemiIntensity: 0.78,
    fogColor: 0x6b534d,
    fogDensity: 0.014,
    cloudCoverage: 0.42,
    cloudDarkness: 0.18,
    starVisibility: 0.18,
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
    cloudCoverage: 0.42,
    cloudDarkness: 0.1,
    starVisibility: 0.0,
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
    cloudCoverage: 0.25,
    cloudDarkness: 0.25,
    starVisibility: 0.6,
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
    cloudCoverage: 0.3,
    cloudDarkness: 0.08,
    starVisibility: 0.0,
  },
};

export function createSkyDome(preset: SkyPreset): THREE.Mesh {
  const geo = new THREE.SphereGeometry(155, 32, 20);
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
      uTime: { value: 0 },
      uCloudCoverage: { value: preset.cloudCoverage ?? 0.42 },
      uCloudDarkness: { value: preset.cloudDarkness ?? 0.1 },
      uStars: { value: preset.starVisibility ?? 0.0 },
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
      uniform float uTime;
      uniform float uCloudCoverage;
      uniform float uCloudDarkness;
      uniform float uStars;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += vnoise(p) * a;
          p = p * 2.03 + vec2(11.3, 7.1);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
        col = mix(col, uTop, smoothstep(0.22, 0.86, h));

        // Soft warm Mie scatter + sun disc (attenuated by overcast clouds)
        float sunAmt = max(dot(dir, uSunDir), 0.0);
        float sunClear = 1.0 - smoothstep(0.55, 0.92, uCloudCoverage);
        col += uSunColor * pow(sunAmt, 42.0) * 0.75 * sunClear;
        col += uSunColor * pow(sunAmt, 6.0) * 0.16 * (0.4 + 0.6 * sunClear);

        // Layered drifting cumulus / monsoon clouds
        float cloudBand = smoothstep(0.04, 0.18, h) * (1.0 - smoothstep(0.75, 0.98, h));
        vec2 cUv = dir.xz / (h + 0.24) * 1.45 + vec2(uTime * 0.008, uTime * 0.003);
        float cl = fbm(cUv);
        float clEdge = smoothstep(1.0 - uCloudCoverage - 0.18, 1.0 - uCloudCoverage + 0.26, cl);
        float clLit = smoothstep(0.38, 0.82, fbm(cUv + uSunDir.xz * 0.12));
        vec3 cloudBase = mix(uHorizon, vec3(0.96, 0.93, 0.9), 0.5) * (1.0 - uCloudDarkness * 0.72);
        vec3 cloudSun = uSunColor * (0.42 + 0.35 * sunClear);
        vec3 cloudCol = mix(cloudBase * 0.78, cloudBase + cloudSun * 0.35, clLit);
        col = mix(col, cloudCol, clEdge * cloudBand * 0.78);

        // Crisp subtle stars on clear dusk / post-rain nights
        if (uStars > 0.01 && h > 0.12) {
          vec2 sUv = floor(dir.xz / (dir.y + 0.15) * 115.0);
          float s = hash21(sUv);
          float star = smoothstep(0.9965, 0.9998, s);
          float twinkle = 0.75 + 0.25 * sin(uTime * 2.1 + s * 80.0);
          col += vec3(0.86, 0.92, 1.0) * star * twinkle * uStars * (1.0 - clEdge) * smoothstep(0.12, 0.38, h);
        }

        // Horizon atmospheric haze skirt
        float haze = exp(-h * 8.5) * 0.18;
        col = mix(col, uHorizon, haze);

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

export function updateSkyDome(sky: THREE.Mesh, preset: SkyPreset, time?: number): void {
  const mat = sky.material as THREE.ShaderMaterial;
  mat.uniforms.uTop.value.setHex(preset.topColor);
  mat.uniforms.uMid.value.setHex(preset.midColor);
  mat.uniforms.uHorizon.value.setHex(preset.horizonColor);
  mat.uniforms.uSunDir.value.set(...preset.sunDir).normalize();
  mat.uniforms.uSunColor.value.setHex(preset.sunColor);
  mat.uniforms.uCloudCoverage.value = preset.cloudCoverage ?? 0.42;
  mat.uniforms.uCloudDarkness.value = preset.cloudDarkness ?? 0.1;
  mat.uniforms.uStars.value = preset.starVisibility ?? 0.0;
  if (time !== undefined) {
    mat.uniforms.uTime.value = time;
  }
}

export function updateSkyDomeTime(sky: THREE.Mesh, time: number): void {
  const mat = sky.material as THREE.ShaderMaterial;
  if (mat.uniforms?.uTime) {
    mat.uniforms.uTime.value = time;
  }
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
      uIntensity: { value: 0.26 },
      uColor: { value: new THREE.Color(0xb6cbb2) },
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
    opacity: 0.2,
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
