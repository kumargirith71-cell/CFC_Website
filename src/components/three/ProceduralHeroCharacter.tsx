import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharacterConfig } from './types';

export interface ProceduralHeroCharacterProps {
  config: CharacterConfig;
  enableShadows?: boolean;
  reducedMotion?: boolean;
}

/**
 * Generates a fiery orange-to-amber sunset gradient reflection texture for the
 * sunglasses lenses, echoing the signature mirror-lens look of the hero design.
 */
function createLensReflectionTexture(accentColor: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 12, 256, 244);
  grad.addColorStop(0, '#ffe08a');
  grad.addColorStop(0.24, '#ff9c38');
  grad.addColorStop(0.56, accentColor);
  grad.addColorStop(0.84, '#b82a05');
  grad.addColorStop(1, '#2a0902');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle curved studio softbox reflection across upper-left quadrant
  ctx.save();
  ctx.translate(76, 68);
  ctx.rotate(-0.48);
  const glint = ctx.createRadialGradient(0, 0, 2, 0, 0, 76);
  glint.addColorStop(0, 'rgba(255, 250, 232, 0.9)');
  glint.addColorStop(0.4, 'rgba(255, 205, 130, 0.3)');
  glint.addColorStop(1, 'rgba(255, 160, 80, 0)');
  ctx.fillStyle = glint;
  ctx.beginPath();
  ctx.ellipse(0, 0, 78, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Secondary sharp lower horizon band for rich metallic depth
  ctx.save();
  const band = ctx.createLinearGradient(0, 165, 0, 230);
  band.addColorStop(0, 'rgba(255, 180, 110, 0)');
  band.addColorStop(0.5, 'rgba(255, 195, 135, 0.22)');
  band.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 165, 256, 65);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a soft warm radial rim-glow billboard placed behind the left shoulder
 * to visually bridge the 3D silhouette into the hero's orange background panel.
 */
function createRimAuraTexture(accentColor: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const base = new THREE.Color(accentColor);
  const r = Math.round(base.r * 255);
  const g = Math.round(base.g * 255);
  const b = Math.round(base.b * 255);

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.56)`);
  grad.addColorStop(0.42, `rgba(${r}, ${g}, ${b}, 0.18)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Averages vertex normals across the phi=0 / phi=2*PI wrap seam of closed
 * cylindrical/lofted BufferGeometries so there is zero harsh vertical shading crease.
 */
function smoothWrapSeamNormals(geometry: THREE.BufferGeometry, radialSegs: number): void {
  geometry.computeVertexNormals();
  const normals = geometry.getAttribute('normal') as THREE.BufferAttribute;
  const stride = radialSegs + 1;
  const rows = Math.floor(normals.count / stride);
  const n0 = new THREE.Vector3();
  const n1 = new THREE.Vector3();

  for (let r = 0; r < rows; r++) {
    const i0 = r * stride;
    const i1 = i0 + radialSegs;
    n0.fromBufferAttribute(normals, i0);
    n1.fromBufferAttribute(normals, i1);
    n0.add(n1).normalize();
    normals.setXYZ(i0, n0.x, n0.y, n0.z);
    normals.setXYZ(i1, n0.x, n0.y, n0.z);
  }
  normals.needsUpdate = true;
}

/**
 * Builds a sleek, seamless sculpted athletic bust torso (broad structured shoulders
 * tapering smoothly into a tailored chest and clean waist pedestal edge).
 */
function createTailoredBustGeometry(): THREE.BufferGeometry {
  const stacks = 44;
  const radial = 72;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Smooth profile height t in [0..1] from base (y=0) to neck collar base (y=1.34)
  for (let i = 0; i <= stacks; i++) {
    const t = i / stacks;
    const y = t * 1.34;

    // Half-width (X): tailored waist -> strong broad athletic shoulder curve -> smooth trapezius taper
    let rx: number;
    if (t < 0.62) {
      // Smooth athletic V-taper expanding steadily toward chest & shoulders
      const u = t / 0.62;
      rx = THREE.MathUtils.lerp(0.46, 0.78, Math.pow(u, 0.72));
    } else if (t < 0.80) {
      // Rounded crisp shoulder shelf
      const u = (t - 0.62) / 0.18;
      rx = 0.78 - 0.16 * u * u;
    } else {
      // Smooth trapezius slope into neck collar base
      const u = (t - 0.80) / 0.20;
      const eased = u * u * (3 - 2 * u);
      rx = THREE.MathUtils.lerp(0.62, 0.225, eased);
    }

    // Half-depth (Z): flatter sculptural chest/back depth for tailored editorial silhouette
    let rz: number;
    if (t < 0.68) {
      const u = t / 0.68;
      rz = THREE.MathUtils.lerp(0.28, 0.36, Math.sin(u * Math.PI * 0.62));
    } else {
      const u = (t - 0.68) / 0.32;
      const eased = u * u * (3 - 2 * u);
      rz = THREE.MathUtils.lerp(0.35, 0.20, eased);
    }

    // Subtle chest forward swell & natural shoulder/spine posture
    const zOffset = Math.sin(t * Math.PI) * 0.045;
    // Slight superellipse squaring around shoulders for tailored jacket structure
    const squaring = t > 0.45 && t < 0.86 ? 0.14 * Math.sin(((t - 0.45) / 0.41) * Math.PI) : 0;

    for (let j = 0; j <= radial; j++) {
      const v = j / radial;
      const phi = v * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const xShape = Math.sign(cosP) * Math.pow(Math.abs(cosP), 1 - squaring);
      const zShape = Math.sign(sinP) * Math.pow(Math.abs(sinP), 1 - squaring * 0.45);

      const x = xShape * rx;
      // Subtle broad shoulder ridge slightly back so chest reads clean & heroic
      const pectoral =
        sinP > 0 && t > 0.36 && t < 0.78
          ? 0.042 * Math.sin(((t - 0.36) / 0.42) * Math.PI) * Math.pow(sinP, 1.8)
          : 0;
      const clavicleDip =
        sinP > 0.4 && t > 0.82
          ? -0.025 * Math.pow(sinP, 2) * ((t - 0.82) / 0.18)
          : 0;
      const z = zShape * rz + zOffset + pectoral + clavicleDip;

      positions.push(x, y, z);
      uvs.push(v, t);
    }
  }

  const stride = radial + 1;
  for (let i = 0; i < stacks; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  smoothWrapSeamNormals(geo, radial);
  return geo;
}

/**
 * Builds a continuous, seamless minimalist sculpted portrait head with soft
 * jawline, cheekbones, brow plane, and subtle integrated nose contour — zero
 * pasted-on primitive lips/brow bars/cone noses!
 */
function createSculptedHeadGeometry(): THREE.BufferGeometry {
  const stacks = 56;
  const radial = 72;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= stacks; i++) {
    const u = i / stacks; // 0 = chin apex, 1 = crown apex
    const theta = u * Math.PI; // 0..PI from bottom to top
    const sinT = Math.sin(theta);
    const cosT = -Math.cos(theta); // -1 at chin -> +1 at crown

    // Base smooth oval vertical axis
    const y = cosT * 0.445 + 0.05;

    // Refined anatomical width taper: slim chin -> sculpted jaw -> temples -> rounded crown
    let rx = 0.285 * sinT;
    let rz = 0.34 * sinT;

    if (cosT < 0) {
      // Lower face narrows sharply & cleanly toward chin (no bulbous round sphere)
      const jawFactor = Math.abs(cosT); // 0 at cheekbones, 1 at chin
      rx *= THREE.MathUtils.lerp(1.06, 0.56, Math.pow(jawFactor, 0.88));
      rz *= THREE.MathUtils.lerp(1.02, 0.72, Math.pow(jawFactor, 0.95));
    } else {
      // Upper cranium fullness
      const topFactor = cosT;
      rx *= THREE.MathUtils.lerp(1.06, 1.02, topFactor);
      rz *= THREE.MathUtils.lerp(1.04, 1.08, topFactor);
    }

    for (let j = 0; j <= radial; j++) {
      const v = j / radial;
      const phi = v * Math.PI * 2;
      const sinP = Math.sin(phi); // +1 = front (+Z face), -1 = back (-Z skull)
      const cosP = Math.cos(phi); // +/-1 = sides (+/-X ears)

      // Smooth forward chin projection & recessed under-jawline
      const chinProj =
        sinP > 0 && cosT < -0.45
          ? 0.055 * Math.pow(sinP, 2.6) * Math.exp(-Math.pow((cosT + 0.82) / 0.26, 2))
          : 0;

      // Subtle sculpted nose bridge & tip integrated seamlessly into the mesh
      const noseCenterFalloff = Math.exp(-Math.pow(cosP / 0.22, 2));
      const noseVert =
        cosT > -0.34 && cosT < 0.22
          ? Math.exp(-Math.pow((cosT + 0.14) / 0.20, 2)) *
            (0.65 + 0.35 * THREE.MathUtils.clamp((0.05 - cosT) / 0.25, 0, 1))
          : 0;
      const noseProj = sinP > 0.65 ? 0.088 * noseCenterFalloff * noseVert * Math.pow(sinP, 3) : 0;

      // Subtle soft brow contour just above sunglasses line
      const browProj =
        sinP > 0.35
          ? 0.018 *
            Math.exp(-Math.pow((cosT - 0.18) / 0.11, 2)) *
            Math.exp(-Math.pow(cosP / 0.62, 2)) *
            Math.pow(sinP, 2)
          : 0;

      // Gentle cheekbone sculpt catching orange left rim light
      const cheekSide = Math.exp(-Math.pow((Math.abs(cosP) - 0.56) / 0.28, 2));
      const cheekVert = Math.exp(-Math.pow((cosT + 0.08) / 0.24, 2));
      const cheekProj = sinP > 0.1 ? 0.024 * cheekSide * cheekVert * Math.sin(Math.max(0, sinP) * Math.PI * 0.5) : 0;

      // Minimal smooth philtrum / upper-lip contour integrated naturally
      const lipVert = Math.exp(-Math.pow((cosT + 0.48) / 0.10, 2));
      const lipWidth = Math.exp(-Math.pow(cosP / 0.34, 2));
      const lipProj = sinP > 0.5 ? 0.018 * lipVert * lipWidth * Math.pow(sinP, 2.5) : 0;

      // Occipital skull roundness at the back
      const backProj =
        sinP < -0.1 && cosT > -0.25 && cosT < 0.72
          ? -0.032 * Math.pow(-sinP, 1.5) * Math.sin(((cosT + 0.25) / 0.97) * Math.PI)
          : 0;

      const x = cosP * (rx + cheekProj * 0.7);
      const z = sinP * rz + chinProj + noseProj + browProj + cheekProj * 0.5 + lipProj + backProj;

      positions.push(x, y, z);
      uvs.push(v, u);
    }
  }

  const stride = radial + 1;
  for (let i = 0; i < stacks; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  smoothWrapSeamNormals(geo, radial);
  return geo;
}

/**
 * Builds a sleek, seamless sculpted neck with gentle throat taper.
 */
function createSeamlessNeckGeometry(): THREE.BufferGeometry {
  const stacks = 16;
  const radial = 48;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= stacks; i++) {
    const t = i / stacks;
    const y = t * 0.56;
    const rBase = THREE.MathUtils.lerp(0.185, 0.162, Math.sin(t * Math.PI * 0.78));
    const rx = rBase * 0.96;
    const rz = rBase * 1.02;
    const zShift = t * 0.032; // natural slight forward poise

    for (let j = 0; j <= radial; j++) {
      const v = j / radial;
      const phi = v * Math.PI * 2;
      positions.push(Math.cos(phi) * rx, y, Math.sin(phi) * rz + zShift);
      uvs.push(v, t);
    }
  }

  const stride = radial + 1;
  for (let i = 0; i < stacks; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  smoothWrapSeamNormals(geo, radial);
  return geo;
}

/**
 * ProceduralHeroCharacter
 * -----------------------------------------------------------------------------
 * NOTE: This is an artistic, stylized minimalist 3D portrait bust STAND-IN —
 * NOT a photorealistic reconstruction of Girith Kumar's face.
 *
 * Designed as a sleek gallery sculpture inspired by:
 * - Dramatic orange rim-lit side/three-quarter profile composition
 * - Seamless sculpted head, jawline, nose bridge, neck, and athletic tailored bust
 * - Cohesive swept-forward wavy dark hair silhouette (tightly contoured, never puffy)
 * - Sleek round dark sunglasses with fiery orange mirrored lenses
 * - Concentric floating architectural halo rings
 *
 * Upload Girith Kumar's reconstructed `.glb` / `.gltf` 3D character via
 * `/admin/dashboard` -> 3D Character Management to automatically replace this
 * stand-in with zero code changes.
 */
export const ProceduralHeroCharacter: React.FC<ProceduralHeroCharacterProps> = ({
  config,
  enableShadows = true,
  reducedMotion = false,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);

  const accentColor = config.primaryColor || '#FF5A1F';

  const lensTexture = useMemo(() => createLensReflectionTexture(accentColor), [accentColor]);
  const auraTexture = useMemo(() => createRimAuraTexture(accentColor), [accentColor]);

  // Cohesive seamless sculpted geometries
  const geometries = useMemo(() => {
    const torsoGeo = createTailoredBustGeometry();
    const neckGeo = createSeamlessNeckGeometry();
    const headGeo = createSculptedHeadGeometry();

    // Sleek sculpted base collar band wrapping seamlessly around neck base
    const collarRingGeo = new THREE.TorusGeometry(0.205, 0.042, 24, 64);
    collarRingGeo.scale(1.04, 0.88, 1.0);

    // Subtle open mock-neck stand collar rising behind the neck
    const backCollarGeo = new THREE.CylinderGeometry(0.245, 0.258, 0.16, 48, 1, true, Math.PI * 0.22, Math.PI * 1.56);

    // Minimalist beveled pedestal plinth
    const baseGeo = new THREE.CylinderGeometry(0.49, 0.56, 0.075, 64);

    // Smooth close-fitting sculpted hair cap base (hugged cleanly over skull crown, zero poke-through)
    const hairCapGeo = new THREE.SphereGeometry(0.34, 48, 36, 0, Math.PI * 2, 0, Math.PI * 0.58);
    hairCapGeo.scale(0.95, 0.96, 1.12);

    return { torsoGeo, neckGeo, headGeo, collarRingGeo, backCollarGeo, baseGeo, hairCapGeo };
  }, []);

  // Rich tactile dark materials engineered to catch fiery orange rim light
  const materials = useMemo(() => {
    const jacketMat = new THREE.MeshPhysicalMaterial({
      color: '#141315',
      roughness: 0.62,
      metalness: 0.14,
      sheen: 0.35,
      sheenColor: new THREE.Color('#ff6a2b'),
      sheenRoughness: 0.72,
      envMapIntensity: 1.05,
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: '#1d1919',
      roughness: 0.48,
      metalness: 0.24,
      side: THREE.DoubleSide,
      envMapIntensity: 1.25,
    });
    const skinMat = new THREE.MeshPhysicalMaterial({
      color: '#2d201b',
      roughness: 0.34,
      metalness: 0.08,
      clearcoat: 0.28,
      clearcoatRoughness: 0.38,
      sheen: 0.55,
      sheenColor: new THREE.Color('#ff7236'),
      sheenRoughness: 0.52,
      envMapIntensity: 1.35,
    });
    const hairMat = new THREE.MeshPhysicalMaterial({
      color: '#0f0d0f',
      roughness: 0.42,
      metalness: 0.22,
      sheen: 0.6,
      sheenColor: new THREE.Color('#ff6b2f'),
      sheenRoughness: 0.48,
      envMapIntensity: 1.45,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#0e0e10',
      roughness: 0.18,
      metalness: 0.95,
      envMapIntensity: 1.9,
    });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: '#ff6a22',
      map: lensTexture ?? undefined,
      emissive: new THREE.Color(accentColor),
      emissiveIntensity: 0.44,
      roughness: 0.05,
      metalness: 0.9,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.3,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: new THREE.Color(accentColor),
      emissiveIntensity: 0.72,
      roughness: 0.24,
      metalness: 0.85,
    });
    const subtleRingMat = new THREE.MeshStandardMaterial({
      color: '#312622',
      roughness: 0.35,
      metalness: 0.8,
      transparent: true,
      opacity: 0.58,
    });
    const chainMat = new THREE.MeshStandardMaterial({
      color: '#e2e5ea',
      roughness: 0.18,
      metalness: 0.96,
    });

    return {
      jacketMat,
      collarMat,
      skinMat,
      hairMat,
      frameMat,
      lensMat,
      ringMat,
      subtleRingMat,
      chainMat,
    };
  }, [accentColor, lensTexture]);

  useEffect(() => {
    return () => {
      lensTexture?.dispose();
      auraTexture?.dispose();
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [lensTexture, auraTexture, geometries, materials]);

  // Sleek elongated swept-forward hair wave ribbons hugged tightly along the cap
  // (avoids bulbous cartoon spheres while echoing Girith's wavy swept-forward hair)
  const hairWaves = useMemo(
    () => [
      // Swept-forward crown wave flowing smoothly across top-right forehead
      { pos: [0.02, 0.41, 0.06] as [number, number, number], scale: [0.225, 0.115, 0.295] as [number, number, number], rot: [0.22, 0.14, -0.06] as [number, number, number] },
      { pos: [-0.11, 0.39, 0.10] as [number, number, number], scale: [0.165, 0.105, 0.265] as [number, number, number], rot: [0.26, 0.24, 0.18] as [number, number, number] },
      { pos: [0.12, 0.38, 0.11] as [number, number, number], scale: [0.165, 0.095, 0.255] as [number, number, number], rot: [0.28, -0.18, -0.16] as [number, number, number] },
      // Sleek forward fringe crest catching warm key highlight
      { pos: [-0.03, 0.35, 0.26] as [number, number, number], scale: [0.22, 0.088, 0.145] as [number, number, number], rot: [0.35, 0.1, 0.05] as [number, number, number] },
      { pos: [0.09, 0.33, 0.25] as [number, number, number], scale: [0.145, 0.078, 0.135] as [number, number, number], rot: [0.38, -0.25, -0.12] as [number, number, number] },
      // Smooth tapered side contours (clean barber fade vibe matching photo)
      { pos: [-0.245, 0.24, 0.03] as [number, number, number], scale: [0.082, 0.18, 0.225] as [number, number, number], rot: [0.12, 0.08, 0.22] as [number, number, number] },
      { pos: [0.245, 0.24, 0.03] as [number, number, number], scale: [0.082, 0.18, 0.225] as [number, number, number], rot: [0.12, -0.08, -0.22] as [number, number, number] },
      // Back crown contour bridging smoothly down to nape
      { pos: [0.0, 0.24, -0.19] as [number, number, number], scale: [0.275, 0.24, 0.185] as [number, number, number], rot: [-0.22, 0, 0] as [number, number, number] },
      { pos: [0.0, 0.09, -0.25] as [number, number, number], scale: [0.22, 0.185, 0.125] as [number, number, number], rot: [-0.35, 0, 0] as [number, number, number] },
    ],
    []
  );

  // Subtle idle breathing, gentle head poise, and orbital halo rotation
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const shouldAnimate = config.enableIdleAnimation && !reducedMotion;

    if (rootRef.current) {
      const breatheY = shouldAnimate ? Math.sin(t * 1.1) * 0.022 : 0;
      rootRef.current.position.set(
        config.positionX,
        config.positionY + breatheY,
        config.positionZ
      );
      rootRef.current.rotation.set(
        config.rotationX,
        config.rotationY,
        config.rotationZ
      );
      rootRef.current.scale.setScalar(config.scale);
    }

    if (headGroupRef.current) {
      if (shouldAnimate) {
        // Confident slight upward tilt & subtle breathing sway
        headGroupRef.current.rotation.x = -0.12 + Math.sin(t * 0.8) * 0.018;
        headGroupRef.current.rotation.y = Math.sin(t * 0.48) * 0.04;
        headGroupRef.current.rotation.z = 0.015 + Math.cos(t * 0.56) * 0.012;
      } else {
        headGroupRef.current.rotation.set(-0.12, 0, 0.015);
      }
    }

    if (shouldAnimate) {
      if (outerRingRef.current) {
        outerRingRef.current.rotation.z += dt * 0.13;
      }
      if (innerRingRef.current) {
        innerRingRef.current.rotation.z -= dt * 0.19;
      }
    }
  });

  return (
    <group
      ref={rootRef}
      name="procedural-hero-bust-standin"
      position={[config.positionX, config.positionY, config.positionZ]}
    >
      {/* Back-left glowing orange rim halo sprite bridging character into orange canvas */}
      {auraTexture && (
        <sprite position={[-0.48, 1.56, -0.95]} scale={[3.2, 3.2, 1]}>
          <spriteMaterial
            map={auraTexture}
            transparent
            opacity={0.78}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      )}

      {/* Subtle architectural floating orbital halo rings */}
      <group position={[0, 1.52, -0.52]} rotation={[0.16, -0.32, 0.1]}>
        <mesh ref={outerRingRef} material={materials.ringMat}>
          <torusGeometry args={[1.32, 0.011, 16, 128]} />
        </mesh>
        <mesh
          ref={innerRingRef}
          position={[0, 0, -0.08]}
          rotation={[0.32, 0.18, 0]}
          material={materials.subtleRingMat}
        >
          <torusGeometry args={[1.06, 0.007, 12, 96]} />
        </mesh>
        {/* Minimal glowing accent node on outer ring */}
        <mesh position={[1.32, 0, 0]}>
          <sphereGeometry args={[0.036, 16, 16]} />
          <meshBasicMaterial color="#ffb15c" />
        </mesh>
      </group>

      {/* Main figure turned in classic editorial three-quarter profile toward right white card */}
      <group rotation={[0, 0.52, 0]}>
        {/* Grounded minimalist pedestal plinth */}
        <mesh
          geometry={geometries.baseGeo}
          material={materials.jacketMat}
          position={[0, 0.038, 0]}
          receiveShadow={enableShadows}
        />
        <mesh position={[0, 0.078, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.ringMat}>
          <torusGeometry args={[0.495, 0.008, 12, 72]} />
        </mesh>

        {/* Seamless athletic tailored jacket bust (no detached shoulder capsules!) */}
        <mesh
          geometry={geometries.torsoGeo}
          material={materials.jacketMat}
          position={[0, 0.06, 0]}
          castShadow={enableShadows}
          receiveShadow={enableShadows}
        />

        {/* Sleek rolled turtleneck / collar base cradling the neck */}
        <mesh
          geometry={geometries.collarRingGeo}
          material={materials.collarMat}
          position={[0, 1.33, 0.02]}
          rotation={[Math.PI / 2 + 0.08, 0, 0]}
          castShadow={enableShadows}
          receiveShadow={enableShadows}
        />

        {/* Minimalist open high jacket collar rising smoothly around back/sides, open in front */}
        <mesh
          geometry={geometries.backCollarGeo}
          material={materials.collarMat}
          position={[0, 1.40, -0.01]}
          rotation={[0.08, 0, 0]}
          castShadow={enableShadows}
          receiveShadow={enableShadows}
        />

        {/* Subtle silver neck chain accent echoing Girith's real reference photo */}
        <mesh
          position={[0, 1.35, 0.055]}
          rotation={[Math.PI / 2 + 0.36, 0, 0]}
          material={materials.chainMat}
        >
          <torusGeometry args={[0.215, 0.007, 10, 48, Math.PI * 1.25]} />
        </mesh>

        {/* Seamless sculpted neck */}
        <mesh
          geometry={geometries.neckGeo}
          material={materials.skinMat}
          position={[0, 1.28, -0.01]}
          rotation={[0.05, 0, 0]}
          castShadow={enableShadows}
          receiveShadow={enableShadows}
        />

        {/* Continuous sculpted portrait head group */}
        <group ref={headGroupRef} position={[0, 1.98, 0.04]}>
          {/* Unified seamless head with subtle chin, cheekbones, brow & integrated nose */}
          <mesh
            geometry={geometries.headGeo}
            material={materials.skinMat}
            castShadow={enableShadows}
            receiveShadow={enableShadows}
          />

          {/* Refined low-profile sculpted ears catching fiery orange rim light */}
          <mesh
            position={[-0.275, 0.03, -0.02]}
            rotation={[0.04, -0.18, 0.14]}
            scale={[0.3, 0.92, 0.56]}
            material={materials.skinMat}
            castShadow={enableShadows}
          >
            <sphereGeometry args={[0.095, 20, 16]} />
          </mesh>
          <mesh
            position={[0.275, 0.03, -0.02]}
            rotation={[0.04, 0.18, -0.14]}
            scale={[0.3, 0.92, 0.56]}
            material={materials.skinMat}
            castShadow={enableShadows}
          >
            <sphereGeometry args={[0.095, 20, 16]} />
          </mesh>

          {/* Cohesive close-fitting sculpted hair cap + sleek swept-forward wave ribbons */}
          <group name="stylized-hair-volume">
            <mesh
              geometry={geometries.hairCapGeo}
              material={materials.hairMat}
              position={[0, 0.22, -0.025]}
              rotation={[-0.16, 0, 0]}
              castShadow={enableShadows}
              receiveShadow={enableShadows}
            />
            {hairWaves.map((wave, idx) => (
              <mesh
                key={idx}
                position={wave.pos}
                rotation={wave.rot}
                scale={wave.scale}
                material={materials.hairMat}
                castShadow={enableShadows}
                receiveShadow={enableShadows}
              >
                <sphereGeometry args={[1, 24, 18]} />
              </mesh>
            ))}
          </group>

          {/* Signature sleek round sunglasses with fiery orange mirrored lenses */}
          <group name="reflective-sunglasses" position={[0, 0.085, 0.368]}>
            {/* Left rim & mirrored lens */}
            <group position={[-0.128, 0, -0.012]} rotation={[0.03, -0.22, 0]}>
              <mesh material={materials.frameMat} castShadow={enableShadows}>
                <torusGeometry args={[0.092, 0.011, 16, 48]} />
              </mesh>
              <mesh position={[0, 0, 0.003]} material={materials.lensMat}>
                <circleGeometry args={[0.086, 48]} />
              </mesh>
            </group>

            {/* Right rim & mirrored lens */}
            <group position={[0.128, 0, -0.012]} rotation={[0.03, 0.22, 0]}>
              <mesh material={materials.frameMat} castShadow={enableShadows}>
                <torusGeometry args={[0.092, 0.011, 16, 48]} />
              </mesh>
              <mesh position={[0, 0, 0.003]} material={materials.lensMat}>
                <circleGeometry args={[0.086, 48]} />
              </mesh>
            </group>

            {/* Slim sculpted nose bridge resting cleanly over integrated ridge */}
            <mesh position={[0, 0.016, 0.028]} material={materials.frameMat}>
              <boxGeometry args={[0.076, 0.01, 0.012]} />
            </mesh>

            {/* Sleek thin temple arms hugging gently back toward the ears */}
            <mesh
              position={[-0.245, 0.014, -0.175]}
              rotation={[0.04, 0.16, 0]}
              material={materials.frameMat}
            >
              <boxGeometry args={[0.01, 0.012, 0.36]} />
            </mesh>
            <mesh
              position={[0.245, 0.014, -0.175]}
              rotation={[0.04, -0.16, 0]}
              material={materials.frameMat}
            >
              <boxGeometry args={[0.01, 0.012, 0.36]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
};

export default ProceduralHeroCharacter;
