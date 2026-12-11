import React from 'react';

export interface ArtemisLogoProps {
  size?: number;
  variant?: 'inline' | 'badge' | 'mono';
  isDark?: boolean;
  className?: string;
}

/** Trazado vectorial oficial del monograma A con rayo integrado de Artemis Studio (viewBox 0 0 100 100). */
export const ARTEMIS_A_PATH =
  'M 44 10 H 56 L 92 90 H 77.5 L 71 76 H 52 L 57.8 66 H 69.5 L 50 23 L 30.5 66 H 44.6 L 42.4 76 H 26 L 22.5 90 H 8 Z';
export const ARTEMIS_BOLT_PATH =
  'M 53.5 36.5 L 37.5 62.5 H 48.2 L 44.2 82.5 L 61.2 55.5 H 50.2 Z';

export const ArtemisLogo: React.FC<ArtemisLogoProps> = ({
  size = 22,
  variant = 'inline',
  isDark = false,
  className = '',
}) => {
  if (variant === 'mono') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <path d={ARTEMIS_A_PATH} fill="currentColor" />
        <path d={ARTEMIS_BOLT_PATH} fill="currentColor" />
      </svg>
    );
  }

  if (variant === 'badge') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 128 128"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <rect width="128" height="128" rx="28" fill="#000000" />
        <rect
          x="1.5"
          y="1.5"
          width="125"
          height="125"
          rx="26.5"
          stroke={isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)'}
          strokeWidth="2"
        />
        <g transform="translate(24, 24) scale(0.8)">
          <path d={ARTEMIS_A_PATH} fill="#F5F3EC" />
          <path d={ARTEMIS_BOLT_PATH} fill="#F5F3EC" />
        </g>
      </svg>
    );
  }

  const fillColor = isDark ? '#F5F3EC' : '#111113';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path d={ARTEMIS_A_PATH} fill={fillColor} />
      <path d={ARTEMIS_BOLT_PATH} fill={fillColor} />
    </svg>
  );
};

/** Sello vectorial minimalista en coordenadas puras para incrustar en rótulos SVG IRAM. */
export const ArtemisIramSeal: React.FC<{ x: number; y: number; size?: number; color?: string }> = ({
  x,
  y,
  size = 18,
  color = '#0f172a',
}) => {
  const scale = size / 100;
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <path d={ARTEMIS_A_PATH} fill={color} />
      <path d={ARTEMIS_BOLT_PATH} fill={color} />
    </g>
  );
};
