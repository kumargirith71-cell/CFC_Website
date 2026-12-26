import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { CharacterConfig } from './types';

/** Self-hosted offline glTF Draco decoder path (under `frontend/public/draco/`). */
export const DRACO_DECODER_PATH = '/draco/';

/**
 * Target normalized height (world units) for any uploaded `.glb`/`.gltf`.
 * Tuned for the portrait telephoto `fov = 32` camera (`cameraZ = 4.4–4.8`) so
 * a model grounded at `positionY = -1.35` (`[-1.35, +0.80]`) sits cleanly
 * inside the frame with comfortable top headroom and grounded feet.
 */
export const TARGET_MODEL_HEIGHT = 2.15;

const MAX_NORMALIZED_SPAN = 2.1;

export interface GLBLoadedInfo {
  animations: string[];
  meshCount: number;
  normalizedHeight?: number;
  rawSize?: [number, number, number];
  centerOffset?: [number, number, number];
  autoFitted?: boolean;
}

export interface GLBCharacterModelProps {
  /** URL to a `.glb` or `.gltf` asset (supports `/api/media/...`, HTTPS, or `blob:` URLs). */
  url: string;
  /** Transform and animation config controlled from the Admin CMS. */
  config: CharacterConfig;
  /** Enable cast/receive shadows on all meshes inside the scene. */
  enableShadows?: boolean;
  /** Respect user reduced-motion preference. */
  reducedMotion?: boolean;
  /** Callback invoked once the GLB finishes loading with auto-fit inspection metadata. */
  onLoaded?: (info: GLBLoadedInfo) => void;
}

function applyTextureSharpness(
  material: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  maxAnisotropy: number
): void {
  const srgbMaps = [material.map, material.emissiveMap];
  const linearMaps = [
    material.normalMap,
    material.roughnessMap,
    material.metalnessMap,
  ];

  for (const tex of srgbMaps) {
    if (tex) {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      tex.needsUpdate = true;
    }
  }
  for (const tex of linearMaps) {
    if (tex) {
      tex.anisotropy = maxAnisotropy;
      tex.needsUpdate = true;
    }
  }
}

/**
 * Formats loader/parse errors into actionable admin feedback, with a clear note
 * when a Draco-compressed `.glb` fails to decode offline.
 */
export function formatGLBLoadError(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Unable to parse 3D model file.';

  if (/draco|decoder|wasm/i.test(raw)) {
    return 'Draco decoder failed for this .glb. Ensure local /draco/ files are served or re-export without Draco compression.';
  }
  if (/404|not found|failed to fetch/i.test(raw)) {
    return '3D model file could not be fetched (404 or network error).';
  }
  return raw || 'Unable to parse 3D model file. Ensure it is a valid .glb/.gltf.';
}

/**
 * Loads and renders any uploaded `.glb` / `.gltf` 3D character model:
 * - Self-hosted offline Draco WASM + Meshopt decoding (zero external CDN fetches)
 * - Auto-normalizes scale & center via `Box3` (`min.y = 0`, `height ≈ 2.7u`, centered X/Z)
 * - Clones materials per instance and disposes them cleanly on unmount
 * - Applies anisotropic filtering & balanced PBR `envMapIntensity` for realistic skin/glasses
 * - Plays embedded idle animation clips via `useAnimations` when enabled
 */
export const GLBCharacterModel: React.FC<GLBCharacterModelProps> = ({
  url,
  config,
  enableShadows = true,
  reducedMotion = false,
  onLoaded,
}) => {
  const { gl } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const entranceRef = useRef(0);

  // Use local self-hosted Draco decoder + Meshopt so compressed GLBs work offline
  const gltf = useGLTF(url, DRACO_DECODER_PATH, true);

  const maxAnisotropy = useMemo(() => {
    try {
      return Math.min(gl.capabilities.getMaxAnisotropy() || 1, 8);
    } catch {
      return 4;
    }
  }, [gl]);

  // Clone scene graph, normalize bounding box, and clone/tune materials safely per instance
  const prepared = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const clonedMaterials: THREE.Material[] = [];
    let meshCount = 0;

    // Reset clone transform before measuring raw unscaled geometry bounds
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.set(1, 1, 1);
    clone.updateMatrixWorld(true);

    clone.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        meshCount += 1;
        mesh.castShadow = enableShadows;
        mesh.receiveShadow = enableShadows;

        const tuneClonedMaterial = (srcMat: THREE.Material): THREE.Material => {
          const mat = srcMat.clone();
          clonedMaterials.push(mat);

          if (
            mat instanceof THREE.MeshStandardMaterial ||
            mat instanceof THREE.MeshPhysicalMaterial
          ) {
            applyTextureSharpness(mat, maxAnisotropy);

            // Preserve natural authored skin/hair PBR balance; give glossy/metallic
            // lenses, rims, and eyes crisp specular reflection without blowing out skin.
            const metalness = typeof mat.metalness === 'number' ? mat.metalness : 0;
            const roughness = typeof mat.roughness === 'number' ? mat.roughness : 0.6;
            const isGlossyOrMetallic = metalness >= 0.35 || roughness <= 0.3;
            mat.envMapIntensity = isGlossyOrMetallic ? 1.2 : 0.85;
            mat.needsUpdate = true;
          }
          return mat;
        };

        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map(tuneClonedMaterial);
        } else if (mesh.material) {
          mesh.material = tuneClonedMaterial(mesh.material);
        }
      }
    });

    // Compute unscaled Box3 and normalize to TARGET_MODEL_HEIGHT with origin at base center
    const rawBox = new THREE.Box3().setFromObject(clone);
    const rawSize = new THREE.Vector3();
    const rawCenter = new THREE.Vector3();
    rawBox.getSize(rawSize);
    rawBox.getCenter(rawCenter);

    const hasValidBounds =
      !rawBox.isEmpty() &&
      Number.isFinite(rawSize.x) &&
      Number.isFinite(rawSize.y) &&
      Number.isFinite(rawSize.z) &&
      rawSize.y > 0.0001;

    let fitScale = 1;
    let normalizedHeight = rawSize.y;
    let centerOffset: [number, number, number] = [0, 0, 0];

    if (hasValidBounds) {
      const horizMax = Math.max(rawSize.x, rawSize.z, 0.0001);
      fitScale = Math.min(
        TARGET_MODEL_HEIGHT / rawSize.y,
        MAX_NORMALIZED_SPAN / horizMax
      );
      if (!Number.isFinite(fitScale) || fitScale <= 0) {
        fitScale = 1;
      }

      const ox = -rawCenter.x * fitScale;
      const oy = -rawBox.min.y * fitScale;
      const oz = -rawCenter.z * fitScale;

      clone.scale.setScalar(fitScale);
      clone.position.set(ox, oy, oz);
      normalizedHeight = rawSize.y * fitScale;
      centerOffset = [ox, oy, oz];
    }

    return {
      clone,
      clonedMaterials,
      meshCount,
      normalizedHeight,
      rawSize: [rawSize.x, rawSize.y, rawSize.z] as [number, number, number],
      centerOffset,
      autoFitted: hasValidBounds,
    };
  }, [gltf.scene, enableShadows, maxAnisotropy]);

  // Dispose per-instance cloned materials cleanly on unmount or URL change
  useEffect(() => {
    return () => {
      for (const mat of prepared.clonedMaterials) {
        mat.dispose();
      }
    };
  }, [prepared.clonedMaterials]);

  const { actions, names } = useAnimations(gltf.animations, rootRef);

  // Notify parent (e.g. Admin preview HUD) about loaded GLB metadata & auto-fit result
  useEffect(() => {
    onLoaded?.({
      animations: names,
      meshCount: prepared.meshCount,
      normalizedHeight: prepared.normalizedHeight,
      rawSize: prepared.rawSize,
      centerOffset: prepared.centerOffset,
      autoFitted: prepared.autoFitted,
    });
  }, [
    names,
    prepared.meshCount,
    prepared.normalizedHeight,
    prepared.rawSize,
    prepared.centerOffset,
    prepared.autoFitted,
    onLoaded,
  ]);

  // Reset smooth entrance when the asset URL changes
  useEffect(() => {
    entranceRef.current = reducedMotion ? 1 : 0.01;
  }, [url, reducedMotion]);

  // Play embedded idle animation clip when enabled
  useEffect(() => {
    if (!names.length || !actions) return;

    const preferredName =
      names.find((n) => /idle|breath|stand/i.test(n)) ?? names[0];
    const activeAction = actions[preferredName];
    if (!activeAction) return;

    if (config.enableIdleAnimation && !reducedMotion) {
      activeAction.reset().fadeIn(0.45).play();
    } else {
      activeAction.fadeOut(0.3).stop();
    }

    return () => {
      activeAction.fadeOut(0.25);
    };
  }, [actions, names, config.enableIdleAnimation, reducedMotion]);

  // Subtle breathing hover & smooth entrance scale-in
  useFrame((state, delta) => {
    if (!rootRef.current) return;
    const dt = Math.min(delta, 0.05);

    if (entranceRef.current < 1) {
      entranceRef.current = Math.min(1, entranceRef.current + dt * 2.4);
    }
    const easeOut = 1 - Math.pow(1 - entranceRef.current, 3);
    const targetScale = config.scale * (0.9 + 0.1 * easeOut);

    rootRef.current.scale.setScalar(targetScale);

    const hasEmbeddedClip = names.length > 0;
    const breatheOffset =
      config.enableIdleAnimation && !reducedMotion && !hasEmbeddedClip
        ? Math.sin(state.clock.getElapsedTime() * 1.1) * 0.022
        : 0;

    rootRef.current.position.set(
      config.positionX,
      config.positionY + breatheOffset,
      config.positionZ
    );
    rootRef.current.rotation.set(
      config.rotationX,
      config.rotationY,
      config.rotationZ
    );
  });

  return (
    <group ref={rootRef} name="glb-character-root">
      <primitive object={prepared.clone} />
    </group>
  );
};

/** Utility to clear cached GLTF assets when replacing/deleting models in Admin. */
export function clearGLBCache(url?: string): void {
  if (url) {
    useGLTF.clear(url);
  }
}

export default GLBCharacterModel;
