# 3D Hero Character Pipeline (`frontend/src/components/three/`)

Modular **React Three Fiber** + **Three.js** rendering pipeline powering both the public hero centerpiece and the Admin Dashboard live 3D model inspector.

## Components

| File | Responsibility |
| --- | --- |
| `types.ts` | Shared `CharacterConfig`, `HeroCharacterCanvasProps`, `CharacterPreviewCanvasProps`, defaults, and numeric sanitizer. |
| `StudioLighting.tsx` | Cinematic orange rim-light (`#FF5A1F` / `#E94B0B`) + crisp cool-white fill + warm shadow-casting key light + offline-safe procedural `<Lightformer>` `<Environment>` (no external HDR CDN fetch). |
| `FloatingParticles.tsx` | Single-draw-call atmospheric warm ember/dust particle field via `THREE.Points` + procedural soft radial sprite texture. |
| `GLBCharacterModel.tsx` | Loads `.glb`/`.gltf` via `useGLTF`, clones scene graph per instance, auto-plays embedded idle clip via `useAnimations` when `enableIdleAnimation` is enabled, tunes shadow/material properties, and smooths entrance scale-in. |
| `ProceduralHeroCharacter.tsx` | Artistic, stylized 3D portrait bust **stand-in** (not a photorealistic reconstruction of Girith Kumar's face) rendered immediately at 60fps when no `.glb` is uploaded. |
| `WebGLFallback.tsx` | WebGL1/2 support detection, `prefers-reduced-motion` hook, and clean architectural fallback panel when WebGL is unavailable or context is lost. |
| `HeroCharacterCanvas.tsx` | Lazy-loadable hero `<Canvas>` with React ErrorBoundary, `Suspense` loading overlay, DPR clamping (`[1, 1.75]`), mobile optimization, mouse parallax, and scroll-linked camera motion. |
| `CharacterPreviewCanvas.tsx` | Interactive `OrbitControls` studio preview for `/admin/dashboard` → 3D Character Management, supporting unsaved `blob:` file previews, live transform sliders, studio grid floor, camera reset, and inline parse errors. |
| `index.ts` | Barrel exports. |

## GLB / Coordinate Conventions

- **Coordinate system:** Right-handed (`+Y` up, `+Z` facing the camera/viewer).
- **Origin:** Placed cleanly at the base/feet of the character so default `positionY: -1.35` grounds it harmoniously in both hero and preview grid.
- **Scale:** Uniform world-space multiplier (`1.0` ≈ 1.8m–2.6m bust/figure height depending on export).
- **Rotation:** Euler angles in **radians** (`rotationX`, `rotationY`, `rotationZ`, default `0`).
- **Idle animation:** If the `.glb` contains animation clips, the loader prefers any clip matching `/idle|breath|stand/i` and otherwise plays the first clip (`names[0]`).
- **Auto-fit normalization:** On load, `GLBCharacterModel` measures the unscaled `Box3`, centers X/Z at `(0, 0)`, grounds `min.y` at `0`, and uniformly scales the model to `TARGET_MODEL_HEIGHT` (`2.15` world units, capped horizontally at `2.1`) paired with portrait `lookAt` Y = `-0.18` so default `positionY: -1.35, scale: 1.0` frames every uploaded `.glb` cleanly (`[-1.35, +0.80]`) with headroom in both the hero and admin preview studio (including the `3/4 Hero Portrait` preset).
- **PBR fidelity & skin accuracy:** Per-instance cloned materials (disposed on unmount) apply up to `8x` anisotropic texture filtering (`map`, `normalMap`, `roughnessMap`, `metalnessMap`, `emissiveMap`) with `SRGBColorSpace` on albedo/emissive maps. When rendering a real `.glb`, `StudioLighting` switches automatically to `portraitMode={true}` (balanced neutral key + soft fill + restrained orange edge rim), and the camera switches to portrait telephoto FOV (`32°` desktop / `38°` mobile) at `exposure: 1.0`.
- **Compression & offline Draco:** Standard glTF binary (`.glb`), Meshopt, and Draco-compressed `.glb` assets decode **100% offline** via self-hosted decoders in `frontend/public/draco/` (`draco_decoder.wasm`, `draco_wasm_wrapper.js`, `draco_decoder.js`) with zero external CDN requests. Keep polygon count modest (< 100k triangles) and file size under the backend's 50 MB limit (recommended < 10 MB for fast hero streaming).

## Zero-Code Replacement Flow

1. Upload Girith Kumar's reconstructed `.glb` character in **`/admin/dashboard` → 3D Character Management**.
2. Adjust live `scale`, `positionX/Y/Z`, `rotationX/Y/Z`, `cameraX/Y/Z`, and motion toggles inside `CharacterPreviewCanvas`.
3. Click **Save & Publish**. The public hero switches automatically from `ProceduralHeroCharacter` to `GLBCharacterModel` with zero frontend code changes.
