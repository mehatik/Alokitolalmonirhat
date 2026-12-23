# আলোকিত — লালমনিরহাটের জাগরণ (Alokito: The Awakening of Lalmonirhat)

A mobile-first, client-side **3D interactive documentary game** built directly with **Three.js** (`0.174.0`) and a lightweight React Bangla UI overlay using **Noto Sans Bengali**. All 3D scenes, textures, shaders, and ambient Web Audio soundscapes are procedurally generated in code with zero external model, image, or audio dependencies.

## Features
- **Five Full Chapters**:
  1. অধ্যায় ১: ফিরে আসা — Teesta ferry ghat, eroding bank, Abdul Karim consent check, courtyard interviews (2 of 3), 6-second collapsing-house rain dilemma, 4 endings.
  2. অধ্যায় ২: জিরো টলারেন্স — Content notice, volunteer camp, bazaar street & Jalil, night tea stall with single hanging bulb, Sohel's confession, school session, mother's privacy dilemma, 4 endings.
  3. অধ্যায় ৩: লাইব্রেরি গ্রাম — Bamboo-and-tin library, Sohel repair path, 2-of-3 volunteer token allocation, Tania scholarship dilemma, golden rice field harvest conflict, 4 endings.
  4. অধ্যায় ৪: যৌতুকবিহীন বিবাহ — Content notice, TN<0 repair visit, Rina camera-off consent & 3-day countdown, school corridor allies, 3-argument persuasion with Anwar, example family, final day crisis options, adult dowry-free wedding in marigold field, 4 endings.
  5. অধ্যায় ৫: সবুজ তিস্তা — Optional Rina follow-up, embankment planting day (2 of 3 roles), smart-agriculture drip plot, **Editing Suite** (max 8 clips, green/amber/red consent lights, blur toggles, tone selection, live Consent Integrity `CI`), **Consent Round** doorstep cards, evening cloth-screen village screening, 4 final endings, credits, and epilogue.
- **Consent System & Viewfinder**: Camera REC toggle with viewfinder frame guides & battery icon.
- **12 Toggleable Visual Techniques**: Procedural Noise, Sobel Normal Mapping, Roughness & Mobile Packed R/G Roughness+AO, Ambient Occlusion (contact shadows + optional SSAO on High GPU), Soft Shadows (`PCFSoftShadowMap`), Subsurface Scattering (`onBeforeCompile` translucency), Planar Reflection (`Reflector` on river), Water Caustics (Voronoi GLSL / dual-scrolling tileable texture), Fresnel Rim Light, Volumetric Fog (`FogExp2` + god-ray planes), Emissive Bloom (`UnrealBloomPass` on High GPU / additive glow sprites on mobile), and ACES Filmic Tone Mapping with live exposure slider.
- **Adaptive Quality & Accessibility**: Auto/Low/Medium/High quality tiers, rolling-average frame-time scaler, Battery Saver (30 fps cap), `webglcontextlost`/`restored` handling, Save/Load via `localStorage`, History Log (last 30 lines), Reduce Motion, text size controls, optional gyroscope parallax, and triple-tap Debug Panel on the title screen.
- **Safeguarding**: All characters are fictional composites. No real person is given invented speech. The patron slot appears strictly as `[archival clip - to be sourced and cleared]`. Helpline numbers use `[local helpline numbers to be verified by local partners]`.

## Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

### Build for Production
```bash
npm run build
npm run preview
```

### Test on a Phone over Local Network
1. Ensure your computer and phone are on the same Wi-Fi network.
2. Start the dev server with `--host` (already configured in `package.json`: `vite --port=3000 --host=0.0.0.0`).
3. Find your computer's local IP address (e.g., `192.168.1.42`).
4. Open `http://192.168.1.42:3000` on your phone browser.
5. On iOS Safari, gyroscope parallax requires HTTPS or granting motion permission when prompted via the Settings panel.

### Notes & Simplifications
- Procedural textures are capped at 512px runtime generation across frames so mobile and software-WebGL environments load quickly without freezing while retaining crisp Sobel normal detail and roughness/AO maps.
- Outdoor environments use compact stylised low-poly silhouettes built from composite procedural primitives so all 5 chapters stay responsive on phones.
- All dialogue choices, conditions, flags, timers, allocations, editing timeline, consent round, and endings are fully implemented.
