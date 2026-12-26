import React, { useEffect, useState } from 'react';

/**
 * Checks whether WebGL2 or WebGL1 is available in the current browser context.
 * Returns `false` safely during SSR or when hardware/software WebGL is disabled.
 */
export function detectWebGLSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const ctx =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(ctx);
  } catch {
    return false;
  }
}

/**
 * Tracks the user's `prefers-reduced-motion` OS/browser accessibility setting.
 */
export function usePrefersReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setPrefersReduced(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return prefersReduced;
}

export interface WebGLFallbackProps {
  /** Optional portrait reference URL displayed subtly inside the architectural frame. */
  referenceImageUrl?: string | null;
  /** Primary brand accent hex color (default `#FF5A1F`). */
  primaryColor?: string;
  /** Concise status caption (e.g. when WebGL context is lost or unavailable). */
  reason?: string;
  className?: string;
}

/**
 * Graceful non-WebGL / context-lost fallback keeping the hero visual balanced,
 * architectural, and responsive without breaking layout or showing blank space.
 */
export const WebGLFallback: React.FC<WebGLFallbackProps> = ({
  referenceImageUrl,
  primaryColor = '#FF5A1F',
  reason = 'Interactive 3D view unavailable on this device',
  className = '',
}) => {
  return (
    <div
      role="img"
      aria-label="Stylized portfolio hero visual fallback"
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}
    >
      {/* Subtle architectural dark frame */}
      <div
        className="relative flex h-[78%] w-[78%] max-w-[360px] flex-col items-center justify-center rounded-[2rem] border border-white/15 bg-[#111111]/90 p-6 shadow-2xl backdrop-blur-md"
        style={{
          boxShadow: `0 25px 60px -15px rgba(0,0,0,0.65), 0 0 0 1px ${primaryColor}33, inset 0 1px 0 rgba(255,255,255,0.08)`,
        }}
      >
        {/* Warm radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-12 -top-12 h-48 w-48 rounded-full opacity-35 blur-3xl"
          style={{ backgroundColor: primaryColor }}
        />

        {referenceImageUrl ? (
          <div className="relative h-48 w-48 overflow-hidden rounded-full border-2 border-white/15 shadow-xl">
            <img
              src={referenceImageUrl}
              alt="Girith Kumar portrait reference"
              className="h-full w-full object-cover object-top"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `linear-gradient(125deg, ${primaryColor}40 0%, transparent 45%, rgba(17,17,17,0.45) 100%)`,
              }}
            />
          </div>
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 200 220"
            className="h-52 w-52 drop-shadow-[0_12px_28px_rgba(255,90,31,0.35)]"
            fill="none"
          >
            <circle
              cx="100"
              cy="96"
              r="78"
              stroke={primaryColor}
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />
            {/* Minimal geometric bust outline */}
            <path
              d="M42 204 C44 156 68 136 100 136 C132 136 156 156 158 204 Z"
              fill="#191616"
              stroke={primaryColor}
              strokeOpacity="0.6"
              strokeWidth="1.5"
            />
            <circle cx="100" cy="84" r="34" fill="#1e1817" stroke="#ffffff26" strokeWidth="1.2" />
            <circle cx="88" cy="84" r="9" fill={primaryColor} fillOpacity="0.85" />
            <circle cx="112" cy="84" r="9" fill={primaryColor} fillOpacity="0.85" />
            <line x1="97" y1="84" x2="103" y2="84" stroke="#111" strokeWidth="2.5" />
          </svg>
        )}

        <div className="relative mt-5 flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-white/75">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: primaryColor }}
          />
          <span>{reason}</span>
        </div>
      </div>
    </div>
  );
};

export default WebGLFallback;
