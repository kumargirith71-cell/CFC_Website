import React, {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { StudioLighting } from './StudioLighting';
import { FloatingParticles } from './FloatingParticles';
import {
  GLBCharacterModel,
  formatGLBLoadError,
  type GLBLoadedInfo,
} from './GLBCharacterModel';
import { ProceduralHeroCharacter } from './ProceduralHeroCharacter';
import {
  WebGLFallback,
  detectWebGLSupport,
  usePrefersReducedMotion,
} from './WebGLFallback';
import {
  resolveCharacterConfig,
  type CharacterPreviewCanvasProps,
} from './types';

export type { CharacterPreviewCanvasProps };

/* -------------------------------------------------------------------------- */
/* Error Boundary for invalid/corrupt GLB previews                            */
/* -------------------------------------------------------------------------- */

interface PreviewErrorBoundaryProps {
  resetKey: string;
  onError: (message: string) => void;
  fallback: React.ReactNode;
  children: React.ReactNode;
}

class PreviewErrorBoundary extends Component<
  PreviewErrorBoundaryProps,
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    this.props.onError(formatGLBLoadError(error));
  }

  componentDidUpdate(prevProps: PreviewErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

/* -------------------------------------------------------------------------- */
/* Camera sync controller (responds to admin sliders without fighting orbit)  */
/* -------------------------------------------------------------------------- */

interface CameraSyncProps {
  cameraX: number;
  cameraY: number;
  cameraZ: number;
  resetSignal: number;
}

const CameraSliderSync: React.FC<
  CameraSyncProps & { fov: number; exposure: number; targetY: number }
> = ({ cameraX, cameraY, cameraZ, resetSignal, fov, exposure, targetY }) => {
  const { camera, gl } = useThree();
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const lastApplied = useRef<{
    x: number;
    y: number;
    z: number;
    targetY: number;
    signal: number;
  }>({
    x: NaN,
    y: NaN,
    z: NaN,
    targetY: NaN,
    signal: -1,
  });

  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }, [camera, fov]);

  useEffect(() => {
    gl.toneMappingExposure = exposure;
  }, [gl, exposure]);

  useEffect(() => {
    const changed =
      lastApplied.current.x !== cameraX ||
      lastApplied.current.y !== cameraY ||
      lastApplied.current.z !== cameraZ ||
      lastApplied.current.targetY !== targetY ||
      lastApplied.current.signal !== resetSignal;

    if (!changed) return;

    camera.position.set(cameraX, cameraY, cameraZ);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, targetY, 0);
      controlsRef.current.update();
    } else {
      camera.lookAt(0, targetY, 0);
    }

    lastApplied.current = {
      x: cameraX,
      y: cameraY,
      z: cameraZ,
      targetY,
      signal: resetSignal,
    };
  }, [camera, cameraX, cameraY, cameraZ, targetY, resetSignal]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={1.1}
      maxDistance={12}
      maxPolarAngle={Math.PI * 0.62}
      target={[0, targetY, 0]}
    />
  );
};

/* -------------------------------------------------------------------------- */
/* CharacterPreviewCanvas                                                     */
/* -------------------------------------------------------------------------- */

export const CharacterPreviewCanvas: React.FC<CharacterPreviewCanvasProps> = ({
  config,
  previewFileUrl = null,
  className = '',
}) => {
  const resolved = useMemo(() => resolveCharacterConfig(config), [config]);
  const reducedMotion = usePrefersReducedMotion();
  const activeUrl =
    typeof previewFileUrl === 'string' && previewFileUrl.trim().length > 0
      ? previewFileUrl.trim()
      : resolved.modelUrl;

  const [webglAvailable, setWebglAvailable] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modelMeta, setModelMeta] = useState<GLBLoadedInfo | null>(null);
  const [resetSignal, setResetSignal] = useState<number>(0);

  useEffect(() => {
    setWebglAvailable(detectWebGLSupport());
  }, []);

  useEffect(() => {
    setLoadError(null);
    setModelMeta(null);
  }, [activeUrl]);

  const handleLoaded = useCallback((info: GLBLoadedInfo) => {
    setModelMeta(info);
  }, []);

  const handleModelError = useCallback((message: string) => {
    setLoadError(message);
  }, []);

  const accentColor = resolved.primaryColor || '#FF5A1F';
  const usingGLB = Boolean(activeUrl && !loadError);
  const targetFov = usingGLB ? 32 : 38;
  const targetExposure = usingGLB ? 1.0 : 1.1;
  const targetLookAtY = usingGLB ? -0.18 : 0.35;

  if (!webglAvailable) {
    return (
      <div className={`h-full min-h-[360px] w-full rounded-2xl bg-[#111111] ${className}`}>
        <WebGLFallback
          primaryColor={accentColor}
          reason="WebGL unavailable — preview requires hardware/software WebGL"
        />
      </div>
    );
  }

  const modeBadge = previewFileUrl
    ? 'Unsaved File Preview'
    : activeUrl
      ? 'Active GLB Model'
      : 'Stylized Stand-In';

  return (
    <div
      className={`relative h-full min-h-[360px] w-full overflow-hidden rounded-2xl border border-neutral-800 bg-[#101012] ${className}`}
    >
      {/* Subtle studio radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 24% 48%, ${accentColor}26 0%, rgba(16,16,18,0.92) 48%, #0b0b0d 100%)`,
        }}
      />

      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{
          position: [resolved.cameraX, resolved.cameraY, resolved.cameraZ],
          fov: targetFov,
          near: 0.1,
          far: 60,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: targetExposure,
        }}
      >
        <color attach="background" args={['#101012']} />

        <StudioLighting
          accentColor={accentColor}
          enableShadows
          shadowMapSize={1024}
          previewMode
          portraitMode={usingGLB}
        />

        <FloatingParticles
          count={36}
          accentColor={accentColor}
          paused={reducedMotion || !resolved.enableIdleAnimation}
          spread={5.2}
        />

        {/* Studio measurement grid floor aligned beneath default stand-in pedestal */}
        <Grid
          position={[0, -1.35, 0]}
          args={[14, 14]}
          cellSize={0.5}
          cellThickness={0.5}
          cellColor="#26262b"
          sectionSize={2}
          sectionThickness={1}
          sectionColor={accentColor}
          fadeDistance={13}
          fadeStrength={1.6}
          infiniteGrid
        />

        <CameraSliderSync
          cameraX={resolved.cameraX}
          cameraY={resolved.cameraY}
          cameraZ={resolved.cameraZ}
          resetSignal={resetSignal}
          fov={targetFov}
          exposure={targetExposure}
          targetY={targetLookAtY}
        />

        {activeUrl && !loadError ? (
          <PreviewErrorBoundary
            resetKey={activeUrl}
            onError={handleModelError}
            fallback={
              <ProceduralHeroCharacter
                config={resolved}
                enableShadows
                reducedMotion={reducedMotion}
              />
            }
          >
            <Suspense fallback={null}>
              <GLBCharacterModel
                url={activeUrl}
                config={resolved}
                enableShadows
                reducedMotion={reducedMotion}
                onLoaded={handleLoaded}
              />
            </Suspense>
          </PreviewErrorBoundary>
        ) : (
          <ProceduralHeroCharacter
            config={resolved}
            enableShadows
            reducedMotion={reducedMotion}
          />
        )}
      </Canvas>

      {/* Top HUD status bar */}
      <div className="pointer-events-none absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/60 px-3 py-1 text-[11px] font-medium text-white/85 backdrop-blur-md">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: loadError
                ? '#ef4444'
                : previewFileUrl
                  ? '#f59e0b'
                  : accentColor,
            }}
          />
          <span>{loadError ? 'Load Error (showing stand-in)' : modeBadge}</span>
        </div>

        <button
          type="button"
          onClick={() => setResetSignal((s) => s + 1)}
          className="pointer-events-auto rounded-full border border-white/15 bg-black/65 px-3 py-1 text-[11px] font-medium text-white/85 backdrop-blur-md transition hover:border-white/35 hover:text-white"
        >
          Reset Camera
        </button>
      </div>

      {/* Inline error notification if picked file fails to parse */}
      {loadError && (
        <div className="absolute bottom-11 left-3 right-3 rounded-xl border border-red-500/35 bg-red-950/75 px-3.5 py-2 text-xs text-red-100 backdrop-blur-md">
          {loadError}
        </div>
      )}

      {/* Bottom inspection readout */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-white/60">
        <span>Drag to orbit · Scroll to zoom · Right-drag to pan</span>
        {modelMeta ? (
          <span>
            {modelMeta.meshCount} meshes · {modelMeta.animations.length}{' '}
            {modelMeta.animations.length === 1 ? 'clip' : 'clips'}
            {modelMeta.autoFitted && modelMeta.normalizedHeight
              ? ` · fit ${modelMeta.normalizedHeight.toFixed(2)}u`
              : ''}
            {modelMeta.autoFitted && modelMeta.rawSize
              ? ` (raw ${modelMeta.rawSize[1].toFixed(2)}u)`
              : ''}
          </span>
        ) : (
          <span>
            scale {resolved.scale.toFixed(2)} · pos ({resolved.positionX.toFixed(2)},{' '}
            {resolved.positionY.toFixed(2)}, {resolved.positionZ.toFixed(2)})
          </span>
        )}
      </div>
    </div>
  );
};

export default CharacterPreviewCanvas;
