export interface BgRemovalResult {
  cutoutDataUrl: string;
  originalUrl: string;
  quality: 'clean' | 'low-contrast';
  warning?: string;
  foregroundRatio: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image'));
    img.src = src;
  });
}

function colorDist(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  // Weighted perceptual RGB distance (slightly higher weight on chroma difference vs pure luma shadow)
  return Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11) * 1.73;
}

/**
 * Performs on-device background removal via HTML5 Canvas:
 * 1. Estimates background color from image borders/corners.
 * 2. Runs a border-seeded region-growing flood-fill with gradient edge stopping.
 * 3. Removes thin top studio rail artifacts and applies 1px alpha feathering.
 * 4. Checks foreground/background contrast (flags white-on-white / light-on-light).
 */
export async function removeBackgroundFromImage(src: string): Promise<BgRemovalResult> {
  const img = await loadImage(src);

  const maxDim = 420;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 400, img.naturalHeight || 500));
  const w = Math.max(60, Math.round((img.naturalWidth || 400) * scale));
  const h = Math.max(60, Math.round((img.naturalHeight || 500) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // 1. Sample background pixels from left/right/bottom margins (skipping top 9% where horizontal rail can appear)
  const samplesR: number[] = [];
  const samplesG: number[] = [];
  const samplesB: number[] = [];

  const samplePixel = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    samplesR.push(data[idx]);
    samplesG.push(data[idx + 1]);
    samplesB.push(data[idx + 2]);
  };

  const marginYStart = Math.floor(h * 0.1);
  for (let y = marginYStart; y < h; y += 2) {
    samplePixel(2, y);
    samplePixel(Math.min(w - 1, 6), y);
    samplePixel(w - 3, y);
    samplePixel(Math.max(0, w - 7), y);
  }
  for (let x = 0; x < w; x += 2) {
    samplePixel(x, h - 3);
    samplePixel(x, Math.max(0, h - 7));
  }

  samplesR.sort((a, b) => a - b);
  samplesG.sort((a, b) => a - b);
  samplesB.sort((a, b) => a - b);

  const mid = Math.floor(samplesR.length / 2);
  const bgR = samplesR[mid] ?? 225;
  const bgG = samplesG[mid] ?? 220;
  const bgB = samplesB[mid] ?? 212;

  const q1 = Math.floor(samplesR.length * 0.25);
  const q3 = Math.floor(samplesR.length * 0.75);
  const bgSpread =
    ((samplesR[q3] - samplesR[q1]) + (samplesG[q3] - samplesG[q1]) + (samplesB[q3] - samplesB[q1])) / 3;

  const bgLuma = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;

  // 2. Detect thin horizontal studio rail in top 8% of frame so flood-fill can pass cleanly
  const isRailRow = new Uint8Array(h);
  const topLimit = Math.floor(h * 0.085);
  for (let y = 0; y < topLimit; y++) {
    let darkCount = 0;
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const luma = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (luma < 85) darkCount++;
    }
    if (darkCount > w * 0.72) {
      isRailRow[y] = 1;
    }
  }

  // 3. Border-seeded BFS segmentation
  const total = w * h;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  // Tighter threshold for light-on-light images, generous enough for studio wall shadows
  const maxBgDist = Math.max(26, Math.min(46, 28 + bgSpread * 1.15));
  const maxStepDist = 17;

  const trySeed = (x: number, y: number) => {
    const p = y * w + x;
    if (visited[p]) return;
    const idx = p * 4;
    const d = colorDist(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB);
    if (d <= maxBgDist * 1.15 || isRailRow[y]) {
      visited[p] = 1;
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x, 0);
    trySeed(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    trySeed(0, y);
    trySeed(w - 1, y);
    // Also seed just below top rail so top background clears cleanly
    if (y === topLimit) {
      for (let x = 0; x < w; x += 4) trySeed(x, y);
    }
  }

  const dx = [1, -1, 0, 0];
  const dy = [0, 0, 1, -1];

  while (head < tail) {
    const p = queue[head++];
    const px = p % w;
    const py = (p - px) / w;
    const pidx = p * 4;
    const pr = data[pidx];
    const pg = data[pidx + 1];
    const pb = data[pidx + 2];

    for (let k = 0; k < 4; k++) {
      const nx = px + dx[k];
      const ny = py + dy[k];
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const np = ny * w + nx;
      if (visited[np]) continue;

      const nidx = np * 4;
      const nr = data[nidx];
      const ng = data[nidx + 1];
      const nb = data[nidx + 2];

      if (isRailRow[ny]) {
        visited[np] = 1;
        isBg[np] = 1;
        queue[tail++] = np;
        continue;
      }

      const dBg = colorDist(nr, ng, nb, bgR, bgG, bgB);
      const dStep = colorDist(nr, ng, nb, pr, pg, pb);

      // Also check chroma similarity for wall shadows (neutral grey/beige shading)
      const chromaBg = Math.max(Math.abs(nr - ng), Math.abs(ng - nb), Math.abs(nr - nb));
      const bgChroma = Math.max(Math.abs(bgR - bgG), Math.abs(bgG - bgB), Math.abs(bgR - bgB));
      const shadowOk = dBg <= maxBgDist * 1.25 && Math.abs(chromaBg - bgChroma) < 14;

      if ((dBg <= maxBgDist || shadowOk) && (dStep <= maxStepDist || isRailRow[py])) {
        visited[np] = 1;
        isBg[np] = 1;
        queue[tail++] = np;
      }
    }
  }

  // Clear isolated top rail hook pixels above the rail row
  for (let y = 0; y < topLimit + 2; y++) {
    for (let x = 0; x < w; x++) {
      if (isRailRow[y]) {
        isBg[y * w + x] = 1;
      }
    }
  }

  // 4. Write alpha channel with 1px edge feathering and gather foreground contrast stats
  let fgCount = 0;
  let fgDistSum = 0;
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const idx = p * 4;
      if (isBg[p]) {
        data[idx + 3] = 0;
      } else {
        // Count how many 4-neighbors are background for soft anti-aliased edge
        let bgNeighbors = 0;
        if (x > 0 && isBg[p - 1]) bgNeighbors++;
        if (x < w - 1 && isBg[p + 1]) bgNeighbors++;
        if (y > 0 && isBg[p - w]) bgNeighbors++;
        if (y < h - 1 && isBg[p + w]) bgNeighbors++;

        const alpha = bgNeighbors >= 2 ? 150 : bgNeighbors === 1 ? 225 : 255;
        data[idx + 3] = alpha;

        fgCount++;
        fgDistSum += colorDist(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  const foregroundRatio = fgCount / total;
  const avgFgDist = fgCount > 0 ? fgDistSum / fgCount : 0;

  // Detect white/light garment on white/light background or failed separation
  const isLightOnLight = bgLuma > 195 && avgFgDist < 42;
  const isBrokenMask = foregroundRatio < 0.06 || foregroundRatio > 0.88;
  const quality: BgRemovalResult['quality'] =
    isLightOnLight || isBrokenMask ? 'low-contrast' : 'clean';

  // 5. Render centered cutout onto a clean transparent PNG canvas
  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  if (outCtx && maxX > minX && maxY > minY) {
    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const pad = 0.08;
    const availW = w * (1 - pad * 2);
    const availH = h * (1 - pad * 2);
    const fitScale = Math.min(availW / bw, availH / bh);
    const dw = Math.round(bw * fitScale);
    const dh = Math.round(bh * fitScale);
    const dxPos = Math.round((w - dw) / 2);
    const dyPos = Math.round((h - dh) / 2);
    outCtx.drawImage(canvas, minX, minY, bw, bh, dxPos, dyPos, dw, dh);
  } else if (outCtx) {
    outCtx.drawImage(canvas, 0, 0);
  }

  return {
    cutoutDataUrl: outCanvas.toDataURL('image/png'),
    originalUrl: src,
    quality,
    foregroundRatio,
    warning:
      quality === 'low-contrast'
        ? 'Light garment on a light background can blend together — check the cutout or tap Undo.'
        : undefined,
  };
}
