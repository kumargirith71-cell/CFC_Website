export {
  DEFAULT_CHARACTER_CONFIG,
  resolveCharacterConfig,
  type CharacterConfig,
  type HeroCharacterCanvasProps,
  type CharacterPreviewCanvasProps,
} from './types';

export { StudioLighting, type StudioLightingProps } from './StudioLighting';
export { FloatingParticles, type FloatingParticlesProps } from './FloatingParticles';
export {
  GLBCharacterModel,
  clearGLBCache,
  formatGLBLoadError,
  DRACO_DECODER_PATH,
  TARGET_MODEL_HEIGHT,
  type GLBCharacterModelProps,
  type GLBLoadedInfo,
} from './GLBCharacterModel';
export {
  ProceduralHeroCharacter,
  type ProceduralHeroCharacterProps,
} from './ProceduralHeroCharacter';
export {
  WebGLFallback,
  detectWebGLSupport,
  usePrefersReducedMotion,
  type WebGLFallbackProps,
} from './WebGLFallback';
export {
  HeroCharacterCanvas,
  default as HeroCharacterCanvasDefault,
} from './HeroCharacterCanvas';
export {
  CharacterPreviewCanvas,
  default as CharacterPreviewCanvasDefault,
} from './CharacterPreviewCanvas';
