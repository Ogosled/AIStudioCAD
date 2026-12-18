import React from 'react';
import artemisBadgeUrl from '../assets/brand/artemis-badge.webp';
import artemisMarkUrl from '../assets/brand/artemis-mark.webp';
import artemisMarkDarkUrl from '../assets/brand/artemis-mark-dark.webp';

export interface ArtemisLogoProps {
  size?: number;
  variant?: 'inline' | 'badge' | 'mono';
  isDark?: boolean;
  className?: string;
}

/** Logo oficial de Ártemis (ArtemiStudio) adaptado para cabeceras, insignias y tema claro/oscuro. */
export const ArtemisLogo: React.FC<ArtemisLogoProps> = ({
  size = 24,
  variant = 'inline',
  isDark = false,
  className = '',
}) => {
  if (variant === 'badge') {
    return (
      <img
        src={artemisBadgeUrl}
        alt="Logo Ártemis"
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={`object-contain rounded-lg select-none ${className}`}
      />
    );
  }

  return (
    <img
      src={isDark ? artemisMarkDarkUrl : artemisMarkUrl}
      alt="Logo Ártemis"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`object-contain select-none ${className}`}
    />
  );
};

/** Sello oficial de Ártemis para incrustar en rótulos SVG normalizados IRAM A3. */
export const ArtemisIramSeal: React.FC<{ x: number; y: number; size?: number; color?: string }> = ({
  x,
  y,
  size = 26,
}) => (
  <image
    href={artemisMarkUrl}
    x={x}
    y={y}
    width={size}
    height={size}
    preserveAspectRatio="xMidYMid meet"
  />
);
