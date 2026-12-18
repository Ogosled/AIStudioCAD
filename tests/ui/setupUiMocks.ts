import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
  if (typeof localStorage !== 'undefined') {
    localStorage.clear();
  }
});

if (typeof window !== 'undefined') {
  if (typeof window.ResizeObserver === 'undefined') {
    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    window.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver;
  }

  if (typeof window.requestAnimationFrame === 'undefined') {
    window.requestAnimationFrame = (cb: FrameRequestCallback) =>
      window.setTimeout(() => cb(Date.now()), 0);
    window.cancelAnimationFrame = (id: number) => window.clearTimeout(id);
  }

  if (typeof HTMLCanvasElement !== 'undefined') {
    const noop = () => {};
    const gradientMock = { addColorStop: noop };
    const ctxMock = {
      save: noop,
      restore: noop,
      scale: noop,
      translate: noop,
      rotate: noop,
      setTransform: noop,
      clearRect: noop,
      fillRect: noop,
      strokeRect: noop,
      beginPath: noop,
      closePath: noop,
      moveTo: noop,
      lineTo: noop,
      arc: noop,
      ellipse: noop,
      roundRect: noop,
      fill: noop,
      stroke: noop,
      clip: noop,
      rect: noop,
      drawImage: noop,
      quadraticCurveTo: noop,
      bezierCurveTo: noop,
      setLineDash: noop,
      fillText: noop,
      strokeText: noop,
      createLinearGradient: () => gradientMock,
      createRadialGradient: () => gradientMock,
      measureText: (txt: string) => ({ width: (txt || '').length * 6 }),
      fillStyle: '#000',
      strokeStyle: '#000',
      lineWidth: 1,
      font: '12px sans-serif',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      globalAlpha: 1,
      globalCompositeOperation: 'source-over',
      filter: 'none',
    };

    HTMLCanvasElement.prototype.getContext = (() =>
      ctxMock) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  }
}
