import React from 'react';
import { Environment, Lightformer } from '@react-three/drei';

export interface StudioLightingProps {
  /** Accent rim-light color matching the hero orange panel. */
  accentColor?: string;
  /** Secondary deep rim-light color for layered warm falloff. */
  secondaryColor?: string;
  /** Enable soft directional shadow casting (disable on low-power mobile if desired). */
  enableShadows?: boolean;
  /** Shadow map resolution (default 1024 on desktop, 512 on mobile). */
  shadowMapSize?: number;
  /** Slightly brighter balanced studio fill for the admin preview inspector. */
  previewMode?: boolean;
  /**
   * Skin-accurate balanced portrait PBR preset for real photo-reconstructed
   * `.glb` human models (avoids over-saturating authored skin/hair textures).
   * Defaults to `false` to preserve the dramatic orange noir rim on the stylized stand-in.
   */
  portraitMode?: boolean;
}

/**
 * Cinematic studio lighting rig tailored to the split orange/white hero composition:
 * - Stylized mode (`portraitMode=false`): fiery orange rim sculpting the dark obsidian stand-in
 * - Portrait mode (`portraitMode=true`): neutral warm key + balanced fill + restrained orange edge rim
 *   so real human facial skin tones, hair texture, and glasses look crisp and natural
 * - Pure procedural <Lightformer> Environment so zero external CDN HDR requests are made
 */
export const StudioLighting: React.FC<StudioLightingProps> = ({
  accentColor = '#FF5A1F',
  secondaryColor = '#E94B0B',
  enableShadows = true,
  shadowMapSize = 1024,
  previewMode = false,
  portraitMode = false,
}) => {
  const ambientIntensity = portraitMode
    ? previewMode
      ? 0.6
      : 0.48
    : previewMode
      ? 0.55
      : 0.28;

  const hemiIntensity = portraitMode ? (previewMode ? 0.95 : 0.85) : previewMode ? 0.8 : 0.55;

  const rimIntensity = portraitMode ? (previewMode ? 2.1 : 2.4) : previewMode ? 3.8 : 5.2;
  const kickerIntensity = portraitMode ? (previewMode ? 6.5 : 8) : previewMode ? 18 : 28;
  const bounceIntensity = portraitMode ? 4 : previewMode ? 6 : 11;
  const keyIntensity = portraitMode ? (previewMode ? 2.5 : 2.2) : previewMode ? 2.4 : 1.75;
  const fillIntensity = portraitMode ? (previewMode ? 1.45 : 1.35) : previewMode ? 1.1 : 0.9;
  const topRimIntensity = portraitMode ? 0.9 : previewMode ? 1.0 : 1.15;
  const envIntensity = portraitMode ? 0.68 : previewMode ? 0.95 : 0.85;

  return (
    <>
      <ambientLight
        intensity={ambientIntensity}
        color={portraitMode ? '#f7f4f1' : '#f5f0ec'}
      />

      <hemisphereLight
        args={[
          portraitMode ? '#fffaf6' : previewMode ? '#fff7f0' : '#ffece0',
          portraitMode ? '#242326' : previewMode ? '#22242a' : '#141110',
          hemiIntensity,
        ]}
      />

      {/* Primary orange rim light from behind-left (restrained in portraitMode for natural skin) */}
      <directionalLight
        position={[-4.5, 2.8, -2.4]}
        intensity={rimIntensity}
        color={accentColor}
      />

      {/* Side-edge kicker highlighting jawline, hair waves, and collar crease */}
      <spotLight
        position={[-3.8, 1.4, 1.1]}
        angle={0.58}
        penumbra={0.85}
        intensity={kickerIntensity}
        distance={12}
        decay={2}
        color={portraitMode ? '#ff8b57' : '#ff7433'}
      />

      {/* Subtle warm back-low bounce matching orange horizon glow */}
      <pointLight
        position={[-2.4, -0.8, -1.8]}
        intensity={bounceIntensity}
        distance={8}
        decay={2}
        color={secondaryColor}
      />

      {/* Soft portrait key from upper-front-right with crisp soft shadows */}
      <directionalLight
        position={[3.6, 4.2, 3.8]}
        intensity={keyIntensity}
        color={portraitMode ? '#fff8f2' : '#fff6ee'}
        castShadow={enableShadows}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={4}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
      />

      {/* Cool-white editorial card fill from right */}
      <directionalLight
        position={[4.8, 0.8, 0.6]}
        intensity={fillIntensity}
        color={portraitMode ? '#edf2ff' : '#e4ecff'}
      />

      {/* Subtle rim from top-right to separate dark hair/shoulders from the white card */}
      <directionalLight
        position={[1.8, 3.8, -3.6]}
        intensity={topRimIntensity}
        color={portraitMode ? '#fff0e6' : '#ffd2b8'}
      />

      {/* Offline-safe procedural studio reflections (no external HDR CDN fetch) */}
      <Environment resolution={256} frames={1} environmentIntensity={envIntensity}>
        {/* Orange left strip (tamed in portraitMode so skin isn't tinted harshly) */}
        <Lightformer
          form="rect"
          intensity={portraitMode ? 2.8 : 5.5}
          color={accentColor}
          position={[-6, 1.8, 1.5]}
          rotation={[0, Math.PI / 2.2, 0]}
          scale={[6, 4.5, 1]}
        />
        {/* Deep amber lower-left accent */}
        <Lightformer
          form="ring"
          intensity={portraitMode ? 1.8 : 3.2}
          color={secondaryColor}
          position={[-5, -1.5, 3]}
          rotation={[0, Math.PI / 3, 0]}
          scale={5}
        />
        {/* Warm golden highlight hotspot for eye/lens specular catchlights */}
        <Lightformer
          form="circle"
          intensity={portraitMode ? 2.8 : 4.5}
          color={portraitMode ? '#fff2e0' : '#ffb15c'}
          position={[-2.5, 3.5, 4.5]}
          rotation={[Math.PI / 5, Math.PI / 6, 0]}
          scale={2.4}
        />
        {/* Crisp white right studio panel reflecting the right UI card */}
        <Lightformer
          form="rect"
          intensity={portraitMode ? 2.6 : 2.4}
          color="#ffffff"
          position={[6, 1.2, 2]}
          rotation={[0, -Math.PI / 2.3, 0]}
          scale={[6, 6, 1]}
        />
        {/* Overhead softbox */}
        <Lightformer
          form="rect"
          intensity={portraitMode ? 1.8 : 1.5}
          color={portraitMode ? '#ffffff' : '#fff4eb'}
          position={[0, 7, 1]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 4, 1]}
        />
        {/* Subtle dark floor bounce */}
        <Lightformer
          form="rect"
          intensity={portraitMode ? 0.6 : 0.45}
          color={portraitMode ? '#222124' : '#1e1512'}
          position={[0, -5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[14, 14, 1]}
        />
      </Environment>
    </>
  );
};

export default StudioLighting;
