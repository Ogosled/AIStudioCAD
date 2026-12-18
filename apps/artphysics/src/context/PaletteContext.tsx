import React, { createContext, useContext, useEffect, useState } from 'react';

export type PaletteId = 'emerald' | 'graphite' | 'amber' | 'crimson';

export interface PaletteMeta {
  id: PaletteId;
  label: string;
  swatchLight: string;
  swatchDark: string;
  hex3DLight: number;
  hex3DDark: number;
}

export const PALETTES: PaletteMeta[] = [
  {
    id: 'emerald',
    label: 'Esmeralda',
    swatchLight: '#0D7A6F',
    swatchDark: '#2DD4BF',
    hex3DLight: 0x0d7a6f,
    hex3DDark: 0x2dd4bf,
  },
  {
    id: 'graphite',
    label: 'Grafito',
    swatchLight: '#18181B',
    swatchDark: '#E4E4E7',
    hex3DLight: 0x27272a,
    hex3DDark: 0xe4e4e7,
  },
  {
    id: 'amber',
    label: 'Ámbar',
    swatchLight: '#B45309',
    swatchDark: '#F59E0B',
    hex3DLight: 0xb45309,
    hex3DDark: 0xf59e0b,
  },
  {
    id: 'crimson',
    label: 'Carmesí',
    swatchLight: '#BE123C',
    swatchDark: '#FB7185',
    hex3DLight: 0xbe123c,
    hex3DDark: 0xfb7185,
  },
];

interface PaletteContextValue {
  palette: PaletteId;
  setPalette: (id: PaletteId) => void;
  paletteMeta: PaletteMeta;
}

const PaletteContext = createContext<PaletteContextValue>({
  palette: 'emerald',
  setPalette: () => {},
  paletteMeta: PALETTES[0],
});

export const PaletteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [palette, setPalette] = useState<PaletteId>('emerald');

  useEffect(() => {
    const root = document.documentElement;
    if (palette === 'emerald') {
      root.removeAttribute('data-palette');
    } else {
      root.setAttribute('data-palette', palette);
    }
  }, [palette]);

  const paletteMeta = PALETTES.find((p) => p.id === palette) ?? PALETTES[0];

  return (
    <PaletteContext.Provider value={{ palette, setPalette, paletteMeta }}>
      {children}
    </PaletteContext.Provider>
  );
};

export function usePalette(): PaletteContextValue {
  return useContext(PaletteContext);
}
