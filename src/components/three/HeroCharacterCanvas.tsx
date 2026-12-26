import React, {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { StudioLighting } from './StudioLighting';
import { FloatingParticles } from './FloatingParticles';
import { GLBCharacterModel } from './GLBCharacterModel';
import { ProceduralHeroCharacter } from './ProceduralHeroCharacter';
import {
  WebGLFallback,
  detectWebGLSupport,
  usePrefersReducedMotion,
} from './WebGLFallback';
import {
  DEFAULT_CHARACTER_CONFIG,
  resolveCharacterConfig,
  type CharacterConfig,
  type HeroCharacterCanvasProps,
  type CharacterPreviewCanvasProps,
} from './types';

// Re-export shared interface contract as required
export type {
  CharacterConfig,
  HeroCharacterCanvasProps,
  CharacterPreviewCanvasProps,
};
export { DEFAULT_CHARACTER_CONFIG };

/* -------------------------------------------------------------------------- */
/* Error boundaries                                                           */
/* -------------------------------------------------------------------------- */

interface ModelErrorBoundaryProps {
  resetKey: string;
  onError?: (error: Error) => void;
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ThreeErrorBoundary extends Component<
  ModelErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    this.props.onError?.(error);
  }

  componentDidUpdate(prevProps: ModelErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/* -------------------------------------------------------------------------- */
/* Camera Exposure & Portrait Lens Controller                                 */
/* -------------------------------------------------------------------------- */

const CameraLensController: React.FC<{
  fov: number;
  exposure: number;
}> = ({ fov, exposure }) => {
  const { camera, gl } = useThree();

  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }, [camera, fov]);

  useEffect(() => {
    gl.toneMappingExposure = exposure;
  }, [gl, exposure]);

  return null;
};

/* -------------------------------------------------------------------------- */
/* Camera & Parallax Rig                                                      */
/* -------------------------------------------------------------------------- */

interface HeroRigProps {
  config: CharacterConfig;
  scrollProgress: number;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
  lookAtY: number;
  children: React.ReactNode;
}

const HeroSceneRig: React.FC<HeroRigProps> = ({
  config,
  scrollProgress,
  mouseRef,
  reducedMotion,
  lookAtY,
  children,
}) => {
  const { camera } = useThree();
  const parallaxGroupRef = useRef<THREE.Group>(null);
  const smoothMouse = useRef({ x: 0, y: 0 });
  const smoothScroll = useRef(0);
  const targetLookAt = useMemo(() => new THREE.Vector3(0, lookAtY, 0), [lookAtY]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const lerpSpeed = Math.min(1, dt * 4.5);

    const mx = config.enableMouseParallax && !reducedMotion ? mouseRef.current.x : 0;
    const my = config.enableMouseParallax && !reducedMotion ? mouseRef.current.y : 0;
    smoothMouse.current.x = THREE.MathUtils.lerp(smoothMouse.current.x, mx, lerpSpeed);
    smoothMouse.current.y = THREE.MathUtils.lerp(smoothMouse.current.y, my, lerpSpeed);

    const sp =
      config.enableScrollMotion && !reducedMotion
        ? THREE.MathUtils.clamp(scrollProgress, 0, 1)
        : 0;
    smoothScroll.current = THREE.MathUtils.lerp(
      smoothScroll.current,
      sp,
      Math.min(1, dt * 5)
    );

    // Subtle parallax sway on the character stage
    if (parallaxGroupRef.current) {
      parallaxGroupRef.current.rotation.y =
        smoothMouse.current.x * 0.16 + smoothScroll.current * 0.34;
      parallaxGroupRef.current.rotation.x = -smoothMouse.current.y * 0.07;
      parallaxGroupRef.current.position.y = -smoothScroll.current * 0.32;
    }

    // Smooth cinematic camera glide linked to config, mouse, and scroll
    const targetCamX = config.cameraX + smoothMouse.current.x * 0.22;
    const targetCamY =
      config.cameraY + smoothMouse.current.y * 0.14 + smoothScroll.current * 0.18;
    const targetCamZ = config.cameraZ + smoothScroll.current * 0.65;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, lerpSpeed);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, lerpSpeed);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, lerpSpeed);

    targetLookAt.set(0, lookAtY - smoothScroll.current * 0.14, 0);
    camera.lookAt(targetLookAt);
  });

  return <group ref={parallaxGroupRef}>{children}</group>;
};

/* -------------------------------------------------------------------------- */
/* Loading Placeholder (minimal, non-blocking, inside canvas wrapper)         */
/* -------------------------------------------------------------------------- */

const CanvasLoadingOverlay: React.FC<{ accentColor: string }> = ({ accentColor }) => (
  <div
    aria-live="polite"
    className="pointer-events-none absolute inset-0 flex items-center justify-center"
  >
    <div className="flex flex-col items-center gap-3">
      <div
        className="h-10 w-10 animate-spin rounded-full border-2 border-white/15"
        style={{ borderTopColor: accentColor }}
      />
      <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/70">
        Loading 3D Stage
      </span>
    </div>
  </div>
);

/* -------------------------------------------------------------------------- */
/* Main HeroCharacterCanvas                                                   */
/* -------------------------------------------------------------------------- */

export const HeroCharacterCanvas: React.FC<HeroCharacterCanvasProps> = ({
  config,
  scrollProgress = 0,
  referenceImageUrl = null,
  className = '',
}) => {
  const resolved = useMemo(() => resolveCharacterConfig(config), [config]);
  const reducedMotion = usePrefersReducedMotion();

  const [webglAvailable, setWebglAvailable] = useState<boolean>(true);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [canvasCrashed, setCanvasCrashed] = useState<boolean>(false);
  const [modelFailed, setModelFailed] = useState<boolean>(false);
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [showGLBSpinner, setShowGLBSpinner] = useState<boolean>(false);

  const mouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setWebglAvailable(detectWebGLSupport());
    const updateViewport = () => setIsMobile(window.innerWidth < 768);
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  // Reset GLB failure flag whenever admin publishes a different modelUrl
  useEffect(() => {
    setModelFailed(false);
    setShowGLBSpinner(Boolean(resolved.modelUrl));
  }, [resolved.modelUrl]);

  // Smooth window-level pointer tracking so parallax works seamlessly over hero copy
  useEffect(() => {
    if (!resolved.enableMouseParallax || reducedMotion) {
      mouseRef.current = { x: 0, y: 0 };
      return;
    }

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
      mouseRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      mouseRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };

    const handlePointerLeave = () => {
      mouseRef.current.x = 0;
      mouseRef.current.y = 0;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [resolved.enableMouseParallax, reducedMotion]);

  const handleGLBLoaded = useCallback(() => {
    setShowGLBSpinner(false);
  }, []);

  const handleGLBError = useCallback(() => {
    setModelFailed(true);
    setShowGLBSpinner(false);
  }, []);

  const accentColor = resolved.primaryColor || '#FF5A1F';
  const usingGLB = Boolean(resolved.modelUrl && !modelFailed);

  if (!webglAvailable || contextLost || canvasCrashed) {
    return (
      <WebGLFallback
        referenceImageUrl={referenceImageUrl}
        primaryColor={accentColor}
        reason={
          contextLost
            ? '3D graphics context paused'
            : 'Interactive 3D view unavailable on this device'
        }
        className={className}
      />
    );
  }

  const accessibleLabel = usingGLB
    ? `Interactive 3D character model: ${resolved.name || 'Girith Kumar'}`
    : 'Stylized 3D portrait bust stand-in — upload a custom GLB character in the Admin Dashboard';

  const targetFov = usingGLB ? (isMobile ? 38 : 32) : isMobile ? 42 : 36;
  const targetExposure = usingGLB ? 1.0 : 1.08;
  const targetLookAtY = usingGLB ? -0.18 : 0.32;

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={accessibleLabel}
      className={`group relative h-full w-full select-none ${className}`}
    >
      <ThreeErrorBoundary
        resetKey={resolved.modelUrl || 'canvas'}
        onError={() => setCanvasCrashed(true)}
        fallback={
          <WebGLFallback
            referenceImageUrl={referenceImageUrl}
            primaryColor={accentColor}
            className="h-full w-full"
          />
        }
      >
        <Canvas
          shadows={!isMobile}
          dpr={isMobile ? [1, 1.5] : [1, 1.75]}
          camera={{
            position: [resolved.cameraX, resolved.cameraY, resolved.cameraZ],
            fov: targetFov,
            near: 0.1,
            far: 45,
          }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: targetExposure,
          }}
          style={{ background: 'transparent' }}
          onCreated={({ gl }) => {
            const dom = gl.domElement;
            const onLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const onRestored = () => {
              setContextLost(false);
            };
            dom.addEventListener('webglcontextlost', onLost, false);
            dom.addEventListener('webglcontextrestored', onRestored, false);
          }}
        >
          <CameraLensController fov={targetFov} exposure={targetExposure} />

          <StudioLighting
            accentColor={accentColor}
            enableShadows={!isMobile}
            shadowMapSize={isMobile ? 512 : 1024}
            portraitMode={usingGLB}
          />

          <FloatingParticles
            count={isMobile ? 28 : 68}
            accentColor={accentColor}
            paused={reducedMotion || !resolved.enableIdleAnimation}
          />

          <HeroSceneRig
            config={resolved}
            scrollProgress={scrollProgress}
            mouseRef={mouseRef}
            reducedMotion={reducedMotion}
            lookAtY={targetLookAtY}
          >
            {usingGLB && resolved.modelUrl ? (
              <ThreeErrorBoundary
                resetKey={resolved.modelUrl}
                onError={handleGLBError}
                fallback={
                  <ProceduralHeroCharacter
                    config={resolved}
                    enableShadows={!isMobile}
                    reducedMotion={reducedMotion}
                  />
                }
              >
                <Suspense fallback={null}>
                  <GLBCharacterModel
                    url={resolved.modelUrl}
                    config={resolved}
                    enableShadows={!isMobile}
                    reducedMotion={reducedMotion}
                    onLoaded={handleGLBLoaded}
                  />
                </Suspense>
              </ThreeErrorBoundary>
            ) : (
              <ProceduralHeroCharacter
                config={resolved}
                enableShadows={!isMobile}
                reducedMotion={reducedMotion}
              />
            )}
          </HeroSceneRig>
        </Canvas>
      </ThreeErrorBoundary>

      {usingGLB && showGLBSpinner && (
        <CanvasLoadingOverlay accentColor={accentColor} />
      )}

      {/* Subtle, honest, unobtrusive stand-in notice (visible cleanly on hover/focus) */}
      {!usingGLB && (
        <div
          title="Stylized 3D stand-in until a reconstructed .glb character is uploaded via Admin Dashboard"
          className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/10 bg-black/45 px-3 py-1 text-[10px] font-medium tracking-wide text-white/65 opacity-0 backdrop-blur-md transition-opacity duration-300 group-hover:opacity-100"
        >
          Stylized 3D stand-in · Upload .glb in Admin
        </div>
      )}
    </div>
  );
};

export default HeroCharacterCanvas;
