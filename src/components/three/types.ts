/**
 * Shared TypeScript contracts for the portfolio's 3D hero character pipeline
 * and Admin 3D model preview canvas.
 *
 * Coordinate & unit conventions:
 * - Right-handed coordinate system: +Y up, +Z toward viewer (front of model).
 * - `positionX/Y/Z` and `cameraX/Y/Z` are in world units (meters).
 * - `rotationX/Y/Z` are Euler angles in radians (default 0, 0, 0).
 * - `scale` is a uniform positive multiplier (default 1.0).
 */

export interface CharacterConfig {
  id?: number;
  name?: string;
  modelUrl?: string | null;
  scale: number;
  positionX: number;
  positionY: number;
  positionZ: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  cameraX: number;
  cameraY: number;
  cameraZ: number;
  enableIdleAnimation: boolean;
  enableMouseParallax: boolean;
  enableScrollMotion: boolean;
  primaryColor?: string;
}

export interface HeroCharacterCanvasProps {
  config?: CharacterConfig | null;
  scrollProgress?: number;
  referenceImageUrl?: string | null;
  className?: string;
}

export interface CharacterPreviewCanvasProps {
  config: CharacterConfig;
  previewFileUrl?: string | null;
  className?: string;
}

export const DEFAULT_CHARACTER_CONFIG: CharacterConfig = {
  name: 'Default Interactive Hero Stage',
  modelUrl: null,
  scale: 1,
  positionX: 0,
  positionY: -1.35,
  positionZ: 0,
  rotationX: 0,
  rotationY: 0,
  rotationZ: 0,
  cameraX: 0,
  cameraY: 0.35,
  cameraZ: 4.8,
  enableIdleAnimation: true,
  enableMouseParallax: true,
  enableScrollMotion: true,
  primaryColor: '#FF5A1F',
};

/**
 * Safely merges a potentially partial or null CharacterConfig from the API
 * with DEFAULT_CHARACTER_CONFIG, guarding against NaN/null numeric values.
 */
export function resolveCharacterConfig(
  config?: Partial<CharacterConfig> | null
): CharacterConfig {
  const num = (value: unknown, fallback: number): number =>
    typeof value === 'number' && Number.isFinite(value) ? value : fallback;

  return {
    id: config?.id,
    name: config?.name ?? DEFAULT_CHARACTER_CONFIG.name,
    modelUrl:
      typeof config?.modelUrl === 'string' && config.modelUrl.trim().length > 0
        ? config.modelUrl.trim()
        : null,
    scale: Math.max(0.05, num(config?.scale, DEFAULT_CHARACTER_CONFIG.scale)),
    positionX: num(config?.positionX, DEFAULT_CHARACTER_CONFIG.positionX),
    positionY: num(config?.positionY, DEFAULT_CHARACTER_CONFIG.positionY),
    positionZ: num(config?.positionZ, DEFAULT_CHARACTER_CONFIG.positionZ),
    rotationX: num(config?.rotationX, DEFAULT_CHARACTER_CONFIG.rotationX),
    rotationY: num(config?.rotationY, DEFAULT_CHARACTER_CONFIG.rotationY),
    rotationZ: num(config?.rotationZ, DEFAULT_CHARACTER_CONFIG.rotationZ),
    cameraX: num(config?.cameraX, DEFAULT_CHARACTER_CONFIG.cameraX),
    cameraY: num(config?.cameraY, DEFAULT_CHARACTER_CONFIG.cameraY),
    cameraZ: Math.max(1.2, num(config?.cameraZ, DEFAULT_CHARACTER_CONFIG.cameraZ)),
    enableIdleAnimation:
      typeof config?.enableIdleAnimation === 'boolean'
        ? config.enableIdleAnimation
        : DEFAULT_CHARACTER_CONFIG.enableIdleAnimation,
    enableMouseParallax:
      typeof config?.enableMouseParallax === 'boolean'
        ? config.enableMouseParallax
        : DEFAULT_CHARACTER_CONFIG.enableMouseParallax,
    enableScrollMotion:
      typeof config?.enableScrollMotion === 'boolean'
        ? config.enableScrollMotion
        : DEFAULT_CHARACTER_CONFIG.enableScrollMotion,
    primaryColor:
      typeof config?.primaryColor === 'string' && config.primaryColor.trim().length > 0
        ? config.primaryColor.trim()
        : DEFAULT_CHARACTER_CONFIG.primaryColor,
  };
}
