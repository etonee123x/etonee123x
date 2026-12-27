import { useSyncExternalStore } from 'react';
import { noop } from '../utils/noop';

// React requires the same snapshot reference until a viewport value changes.
let snapshot: Readonly<{
  width: number;
  height: number;
  offsetLeft: number;
  offsetTop: number;
  pageLeft: number;
  pageTop: number;
  scale: number;
}> | null = null;

/** Subscribes to changes in the visual viewport and removes listeners on cleanup. */
const subscribe = (onChange: () => void) => {
  const viewport = window.visualViewport;
  if (!viewport) {
    return noop;
  }

  viewport.addEventListener('resize', onChange);
  viewport.addEventListener('scroll', onChange, { passive: true });
  // Layout scrolling changes pageTop/pageLeft even when the visual viewport does not move within it.
  window.addEventListener('scroll', onChange, { passive: true });

  return () => {
    viewport.removeEventListener('resize', onChange);
    viewport.removeEventListener('scroll', onChange);
    window.removeEventListener('scroll', onChange);
  };
};

/** Reads the current viewport without exposing the browser's mutable object. */
const getSnapshot = () => {
  const viewport = window.visualViewport;
  if (!viewport) {
    return null;
  }

  if (
    !snapshot ||
    snapshot.width !== viewport.width ||
    snapshot.height !== viewport.height ||
    snapshot.offsetLeft !== viewport.offsetLeft ||
    snapshot.offsetTop !== viewport.offsetTop ||
    snapshot.pageLeft !== viewport.pageLeft ||
    snapshot.pageTop !== viewport.pageTop ||
    snapshot.scale !== viewport.scale
  ) {
    snapshot = {
      width: viewport.width,
      height: viewport.height,
      offsetLeft: viewport.offsetLeft,
      offsetTop: viewport.offsetTop,
      pageLeft: viewport.pageLeft,
      pageTop: viewport.pageTop,
      scale: viewport.scale,
    };
  }

  return snapshot;
};

/** Returns null during server rendering and hydration. */
const getServerSnapshot = () => {
  return null;
};

/** Tracks the visual viewport while mounted; returns null when unavailable. */
export const useVisualViewport = () => {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
};
