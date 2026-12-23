import { useEffect, useState } from 'react';
import { removeBackgroundFromImage } from './bgRemover';

interface CachedCutout {
  src: string;
  isCutout: boolean;
}

const cache = new Map<string, CachedCutout>();
const pending = new Map<string, Promise<CachedCutout>>();

export function getCutoutForImage(originalSrc: string, alreadyCutout?: boolean): Promise<CachedCutout> {
  if (alreadyCutout || originalSrc.startsWith('data:image/png')) {
    return Promise.resolve({ src: originalSrc, isCutout: true });
  }
  const hit = cache.get(originalSrc);
  if (hit) return Promise.resolve(hit);

  const inflight = pending.get(originalSrc);
  if (inflight) return inflight;

  const p = removeBackgroundFromImage(originalSrc)
    .then((res) => {
      // Only use transparent PNG when separation is clean and garment wasn't eroded
      const useCutout = res.quality === 'clean' && res.foregroundRatio > 0.08 && res.foregroundRatio < 0.85;
      const entry: CachedCutout = useCutout
        ? { src: res.cutoutDataUrl, isCutout: true }
        : { src: originalSrc, isCutout: false };
      cache.set(originalSrc, entry);
      pending.delete(originalSrc);
      return entry;
    })
    .catch(() => {
      const entry: CachedCutout = { src: originalSrc, isCutout: false };
      cache.set(originalSrc, entry);
      pending.delete(originalSrc);
      return entry;
    });

  pending.set(originalSrc, p);
  return p;
}

export function useCutoutImage(src: string, alreadyCutout?: boolean): CachedCutout {
  const [result, setResult] = useState<CachedCutout>(() => {
    if (alreadyCutout || src.startsWith('data:image/png')) {
      return { src, isCutout: true };
    }
    return cache.get(src) ?? { src, isCutout: false };
  });

  useEffect(() => {
    let active = true;
    getCutoutForImage(src, alreadyCutout).then((res) => {
      if (active) setResult(res);
    });
    return () => {
      active = false;
    };
  }, [src, alreadyCutout]);

  return result;
}
