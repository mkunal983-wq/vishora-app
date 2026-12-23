import { WardrobeCategory } from '../types';

export interface BgRemovalResult {
  cutoutDataUrl: string;
  originalUrl: string;
  quality: 'clean' | 'low-contrast';
  warning?: string;
  foregroundRatio: number;
  extractedPersonCloth?: boolean;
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
  return Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11) * 1.73;
}

/**
 * YCbCr + RGB heuristic tuned across light-to-deep skin tones to detect exposed face/neck/arms/legs.
 */
function isSkinTone(r: number, g: number, b: number): boolean {
  if (r < 68 || g < 36 || b < 20) return false;
  if (!(r > g && r > b)) return false;
  if (r - Math.min(g, b) < 14) return false;
  if (Math.abs(r - g) < 8) return false;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return cb >= 76 && cb <= 129 && cr >= 132 && cr <= 176;
}

interface SegmentedCanvas {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  imageData: ImageData;
  isBg: Uint8Array;
  w: number;
  h: number;
  bgR: number;
  bgG: number;
  bgB: number;
  bgLuma: number;
}

async function segmentForegroundFromBackground(src: string): Promise<SegmentedCanvas> {
  const img = await loadImage(src);

  const maxDim = 440;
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

  const isRailRow = new Uint8Array(h);
  const topLimit = Math.floor(h * 0.085);
  for (let y = 0; y < topLimit; y++) {
    let darkCount = 0;
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const luma = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (luma < 85) darkCount++;
    }
    if (darkCount > w * 0.72) isRailRow[y] = 1;
  }

  const total = w * h;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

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

  for (let y = 0; y < topLimit + 2; y++) {
    for (let x = 0; x < w; x++) {
      if (isRailRow[y]) isBg[y * w + x] = 1;
    }
  }

  return { canvas, ctx, imageData, isBg, w, h, bgR, bgG, bgB, bgLuma };
}

function finalizeAlphaAndBounds(seg: SegmentedCanvas): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  fgCount: number;
  avgFgDist: number;
} {
  const { ctx, imageData, isBg, w, h, bgR, bgG, bgB } = seg;
  const data = imageData.data;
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
        let bgNeighbors = 0;
        if (x > 0 && isBg[p - 1]) bgNeighbors++;
        if (x < w - 1 && isBg[p + 1]) bgNeighbors++;
        if (y > 0 && isBg[p - w]) bgNeighbors++;
        if (y < h - 1 && isBg[p + w]) bgNeighbors++;
        data[idx + 3] = bgNeighbors >= 2 ? 150 : bgNeighbors === 1 ? 225 : 255;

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
  return {
    minX,
    minY,
    maxX,
    maxY,
    fgCount,
    avgFgDist: fgCount > 0 ? fgDistSum / fgCount : 0,
  };
}

/**
 * Standard background removal keeping full subject (used for Virtual Try-On person photos).
 */
export async function removeBackgroundFromImage(src: string): Promise<BgRemovalResult> {
  const seg = await segmentForegroundFromBackground(src);
  const { minX, minY, maxX, maxY, fgCount, avgFgDist } = finalizeAlphaAndBounds(seg);
  const { canvas, w, h, bgLuma } = seg;

  const foregroundRatio = fgCount / (w * h);
  const isLightOnLight = bgLuma > 195 && avgFgDist < 42;
  const isBrokenMask = foregroundRatio < 0.06 || foregroundRatio > 0.88;
  const quality: BgRemovalResult['quality'] = isLightOnLight || isBrokenMask ? 'low-contrast' : 'clean';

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
    outCtx.drawImage(canvas, minX, minY, bw, bh, Math.round((w - dw) / 2), Math.round((h - dh) / 2), dw, dh);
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

/**
 * Draws a warm oak wooden garment hanger with brushed brass hook.
 */
function drawWoodenTopHanger(ctx: CanvasRenderingContext2D, w: number, topY: number, spanW: number) {
  const cx = w / 2;
  const hookTop = Math.max(10, topY - 40);
  const shoulderHalf = Math.min(w * 0.34, Math.max(66, spanW * 0.42));

  ctx.save();
  // Brushed brass hook
  ctx.strokeStyle = '#9E7D4F';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, hookTop + 13, 11, Math.PI * 0.92, Math.PI * 2.18, false);
  ctx.lineTo(cx, topY + 2);
  ctx.stroke();

  // Warm oak wooden hanger shoulders behind garment collar
  const woodGrad = ctx.createLinearGradient(cx - shoulderHalf, topY, cx + shoulderHalf, topY + 34);
  woodGrad.addColorStop(0, '#9B6F46');
  woodGrad.addColorStop(0.5, '#C49566');
  woodGrad.addColorStop(1, '#8A5F39');

  ctx.fillStyle = woodGrad;
  ctx.shadowColor = 'rgba(28, 19, 13, 0.24)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;

  ctx.beginPath();
  ctx.moveTo(cx, topY - 2);
  ctx.quadraticCurveTo(cx + shoulderHalf * 0.55, topY + 10, cx + shoulderHalf, topY + 36);
  ctx.quadraticCurveTo(cx + shoulderHalf + 5, topY + 45, cx + shoulderHalf - 8, topY + 48);
  ctx.quadraticCurveTo(cx + shoulderHalf * 0.45, topY + 24, cx, topY + 16);
  ctx.quadraticCurveTo(cx - shoulderHalf * 0.45, topY + 24, cx - shoulderHalf + 8, topY + 48);
  ctx.quadraticCurveTo(cx - shoulderHalf - 5, topY + 45, cx - shoulderHalf, topY + 36);
  ctx.quadraticCurveTo(cx - shoulderHalf * 0.55, topY + 10, cx, topY - 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a warm oak clip hanger for trousers / jeans / skirts.
 */
function drawWoodenTrouserClipHanger(ctx: CanvasRenderingContext2D, w: number, barY: number, waistW: number) {
  const cx = w / 2;
  const barHalf = Math.min(w * 0.36, Math.max(76, waistW * 0.56));
  const hookTop = Math.max(10, barY - 38);

  ctx.save();
  ctx.strokeStyle = '#9E7D4F';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, hookTop + 12, 10, Math.PI * 0.92, Math.PI * 2.18, false);
  ctx.lineTo(cx, barY);
  ctx.stroke();

  const woodGrad = ctx.createLinearGradient(cx - barHalf, barY, cx + barHalf, barY + 12);
  woodGrad.addColorStop(0, '#9B6F46');
  woodGrad.addColorStop(0.5, '#C49566');
  woodGrad.addColorStop(1, '#8A5F39');

  ctx.fillStyle = woodGrad;
  ctx.shadowColor = 'rgba(28, 19, 13, 0.2)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.beginPath();
  ctx.roundRect(cx - barHalf, barY, barHalf * 2, 13, 6);
  ctx.fill();

  // Left & right brass trouser clips
  const clipOffset = Math.max(36, waistW * 0.36);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#B89668';
  ctx.fillRect(cx - clipOffset - 5, barY + 10, 10, 18);
  ctx.fillRect(cx + clipOffset - 5, barY + 10, 10, 18);
  ctx.restore();
}

/**
 * Removes background around a person, strips exposed skin/head/limbs to extract the worn garment,
 * and mounts the extracted cloth onto a studio wooden hanger card.
 */
export async function extractClothingOnHanger(
  src: string,
  category: WardrobeCategory = 'Tops'
): Promise<BgRemovalResult> {
  const seg = await segmentForegroundFromBackground(src);
  const { canvas, imageData, isBg, w, h, bgLuma } = seg;
  const data = imageData.data;

  // Measure foreground row widths and skin-tone presence to detect a person wearing clothes
  let fgTotal = 0;
  let skinTotal = 0;
  let rawMinY = h;
  let rawMaxY = 0;
  const rowWidth = new Int32Array(h);
  const rowSkin = new Int32Array(h);

  for (let y = 0; y < h; y++) {
    let minRowX = w;
    let maxRowX = -1;
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (isBg[p]) continue;
      fgTotal++;
      if (x < minRowX) minRowX = x;
      if (x > maxRowX) maxRowX = x;
      const idx = p * 4;
      if (isSkinTone(data[idx], data[idx + 1], data[idx + 2])) {
        skinTotal++;
        rowSkin[y]++;
      }
    }
    if (maxRowX >= minRowX) {
      rowWidth[y] = maxRowX - minRowX + 1;
      if (y < rawMinY) rawMinY = y;
      if (y > rawMaxY) rawMaxY = y;
    }
  }

  const personSpanH = Math.max(1, rawMaxY - rawMinY);
  const skinRatio = fgTotal > 0 ? skinTotal / fgTotal : 0;
  const topSkinPresent = rowSkin
    .slice(rawMinY, Math.min(h, rawMinY + Math.floor(personSpanH * 0.34)))
    .reduce((a, b) => a + b, 0);
  const looksLikePerson = skinRatio > 0.032 || topSkinPresent > fgTotal * 0.018;

  if (looksLikePerson) {
    // 1. Detect shoulder widening below head/neck in upper 12%..38% of person span
    const scanStart = rawMinY + Math.floor(personSpanH * 0.12);
    const scanEnd = rawMinY + Math.floor(personSpanH * 0.4);
    let minNeckW = w;
    let neckY = scanStart;
    for (let y = scanStart; y < scanEnd; y++) {
      if (rowWidth[y] > 12 && rowWidth[y] < minNeckW) {
        minNeckW = rowWidth[y];
        neckY = y;
      }
    }
    let shoulderY = rawMinY + Math.floor(personSpanH * 0.2);
    for (let y = neckY; y < Math.min(h, rawMinY + Math.floor(personSpanH * 0.45)); y++) {
      if (rowWidth[y] >= minNeckW * 1.42) {
        shoulderY = Math.max(rawMinY, y - 3);
        break;
      }
    }

    // 2. Crop vertical zone by category when full-body person photo is uploaded
    let cropTop = category === 'Bottoms' ? rawMinY + Math.floor(personSpanH * 0.45) : shoulderY;
    let cropBottom =
      category === 'Tops' && personSpanH > h * 0.58
        ? rawMinY + Math.floor(personSpanH * 0.58)
        : rawMaxY - Math.floor(personSpanH * 0.05);

    if (category === 'Bottoms') {
      cropBottom = rawMaxY - Math.floor(personSpanH * 0.07);
    }
    if (cropBottom <= cropTop + 20) {
      cropTop = rawMinY;
      cropBottom = rawMaxY;
    }

    // 3. Remove head/neck above cropTop, shoes below cropBottom, and exposed skin pixels
    const skinMask = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        if (isBg[p]) continue;
        if (y < cropTop || y > cropBottom) {
          isBg[p] = 1;
          continue;
        }
        const idx = p * 4;
        if (isSkinTone(data[idx], data[idx + 1], data[idx + 2])) {
          skinMask[p] = 1;
        }
      }
    }

    // Dilate skin mask by 1px to clean warm skin halos along sleeves/collar
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (
          skinMask[p] ||
          skinMask[p - 1] ||
          skinMask[p + 1] ||
          skinMask[p - w] ||
          skinMask[p + w]
        ) {
          isBg[p] = 1;
        }
      }
    }
  }

  const { minX, minY, maxX, maxY, fgCount, avgFgDist } = finalizeAlphaAndBounds(seg);
  const foregroundRatio = fgCount / (w * h);
  const isLightOnLight = bgLuma > 195 && avgFgDist < 42;
  const isBrokenMask = foregroundRatio < 0.04 || foregroundRatio > 0.9;
  const quality: BgRemovalResult['quality'] = isLightOnLight || isBrokenMask ? 'low-contrast' : 'clean';

  // Mount onto crisp 420x520 transparent studio hanger card
  const outW = 420;
  const outH = 520;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');

  if (outCtx && maxX > minX && maxY > minY) {
    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const useHanger = category !== 'Shoes' && category !== 'Accessories';
    const topSpace = useHanger ? 76 : 36;
    const bottomSpace = 28;
    const availW = outW * 0.84;
    const availH = outH - topSpace - bottomSpace;
    const fitScale = Math.min(availW / bw, availH / bh);
    const dw = Math.round(bw * fitScale);
    const dh = Math.round(bh * fitScale);
    const dxPos = Math.round((outW - dw) / 2);
    const dyPos = useHanger ? topSpace : Math.round((outH - dh) / 2);

    if (category === 'Bottoms') {
      drawWoodenTrouserClipHanger(outCtx, outW, dyPos - 14, dw);
    } else if (useHanger) {
      drawWoodenTopHanger(outCtx, outW, dyPos - 8, dw);
    }

    outCtx.save();
    outCtx.shadowColor = 'rgba(28, 19, 13, 0.16)';
    outCtx.shadowBlur = 12;
    outCtx.shadowOffsetY = 6;
    outCtx.drawImage(canvas, minX, minY, bw, bh, dxPos, dyPos, dw, dh);
    outCtx.restore();
  } else if (outCtx) {
    outCtx.drawImage(canvas, 0, 0, outW, outH);
  }

  return {
    cutoutDataUrl: outCanvas.toDataURL('image/png'),
    originalUrl: src,
    quality,
    foregroundRatio,
    extractedPersonCloth: looksLikePerson,
    warning:
      quality === 'low-contrast'
        ? 'Light garment on a light background can blend together — check the hanger cutout or tap Undo.'
        : undefined,
  };
}
