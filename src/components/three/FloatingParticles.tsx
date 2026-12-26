import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface FloatingParticlesProps {
  /** Number of atmospheric embers/dust particles (scale down on mobile). */
  count?: number;
  /** Primary accent ember tint. */
  accentColor?: string;
  /** Disable drift animation when user prefers reduced motion. */
  paused?: boolean;
  /** Spatial spread radius around the stage. */
  spread?: number;
}

/**
 * Generates a soft circular radial sprite texture on an offscreen canvas so
 * particles render as crisp glowing embers rather than hard square pixels.
 */
function createParticleTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.65, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Low-draw-call atmospheric ember & dust field rendered via a single <points>
 * BufferGeometry draw call.
 */
export const FloatingParticles: React.FC<FloatingParticlesProps> = ({
  count = 64,
  accentColor = '#FF5A1F',
  paused = false,
  spread = 4.6,
}) => {
  const pointsRef = useRef<THREE.Points>(null);

  const texture = useMemo(() => createParticleTexture(), []);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  const { geometry, basePositions, phases, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const base = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const phaseArr = new Float32Array(count);
    const speedArr = new Float32Array(count);

    const orange = new THREE.Color(accentColor);
    const ember = new THREE.Color('#ff9d5c');
    const softWhite = new THREE.Color('#fff4ec');
    const temp = new THREE.Color();

    // Deterministic pseudo-random distribution for clean, jitter-free hydration
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      // Bias slightly toward the center-left warm seam
      const angle = rand() * Math.PI * 2;
      const radius = 0.75 + rand() * (spread * 0.58);
      const x = Math.cos(angle) * radius * 0.85 - 0.15;
      const y = (rand() - 0.45) * 4.2;
      const z = Math.sin(angle) * radius * 0.65 - 0.35;

      const i3 = i * 3;
      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;
      base[i3] = x;
      base[i3 + 1] = y;
      base[i3 + 2] = z;

      const colorRoll = rand();
      if (colorRoll < 0.48) {
        temp.copy(orange);
      } else if (colorRoll < 0.78) {
        temp.copy(ember);
      } else {
        temp.copy(softWhite);
      }
      colors[i3] = temp.r;
      colors[i3 + 1] = temp.g;
      colors[i3 + 2] = temp.b;

      phaseArr[i] = rand() * Math.PI * 2;
      speedArr[i] = 0.25 + rand() * 0.55;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    return {
      geometry: geo,
      basePositions: base,
      phases: phaseArr,
      speeds: speedArr,
    };
  }, [count, accentColor, spread]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state, delta) => {
    if (paused || !pointsRef.current) return;
    const t = state.clock.getElapsedTime();
    const posAttr = pointsRef.current.geometry.getAttribute(
      'position'
    ) as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const p = phases[i];
      const s = speeds[i];
      arr[i3] = basePositions[i3] + Math.sin(t * s * 0.55 + p) * 0.14;
      arr[i3 + 1] =
        basePositions[i3 + 1] +
        ((Math.sin(t * s * 0.38 + p * 1.7) * 0.22) + Math.cos(t * 0.12 + p) * 0.08);
      arr[i3 + 2] = basePositions[i3 + 2] + Math.cos(t * s * 0.42 + p) * 0.1;
    }
    posAttr.needsUpdate = true;

    pointsRef.current.rotation.y += Math.min(delta, 0.05) * 0.018;
  });

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        size={0.058}
        map={texture ?? undefined}
        vertexColors
        transparent
        opacity={0.78}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
};

export default FloatingParticles;
