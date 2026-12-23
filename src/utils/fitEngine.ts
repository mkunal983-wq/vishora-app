import {
  BodyMeasurements,
  FitEvaluation,
  FitProfileState,
  FitZoneResult,
  ProductRecommendation,
  StoreProduct,
  WardrobeItem,
} from '../types';

/**
 * Estimates body measurements from height (cm), weight (kg), and any manual/scan overrides.
 * At default 172 cm / 68 kg, produces exact baseline:
 * Chest 96 cm, Shoulder 44 cm, Waist 82 cm, Hip 97 cm, Inseam 78 cm.
 */
export function computeBodyMeasurements(profile: FitProfileState): BodyMeasurements {
  const h = Math.max(140, Math.min(210, profile.heightCm || 172));
  const w = Math.max(40, Math.min(140, profile.weightKg || 68));

  // Body shape proportion offsets (Balanced = 0 baseline)
  const shapeAdjustments: Record<
    FitProfileState['bodyShape'],
    { chest: number; shoulder: number; waist: number; hip: number }
  > = {
    Lean: { chest: -3, shoulder: -1, waist: -3, hip: -2 },
    Athletic: { chest: 3, shoulder: 2, waist: -2, hip: 0 },
    Balanced: { chest: 0, shoulder: 0, waist: 0, hip: 0 },
    Broad: { chest: 4, shoulder: 1, waist: 4, hip: 3 },
  };
  const adj = shapeAdjustments[profile.bodyShape ?? 'Balanced'];

  const chest = Math.round(96 + (w - 68) * 0.72 + (h - 172) * 0.14 + adj.chest);
  const shoulder = Math.round(44 + (w - 68) * 0.16 + (h - 172) * 0.14 + adj.shoulder);
  const waist = Math.round(82 + (w - 68) * 0.78 - (h - 172) * 0.08 + adj.waist);
  const hip = Math.round(97 + (w - 68) * 0.62 + (h - 172) * 0.1 + adj.hip);
  const inseam = Math.round(78 + (h - 172) * 0.46);

  return {
    chest: profile.manualOverrides?.chest ?? chest,
    shoulder: profile.manualOverrides?.shoulder ?? shoulder,
    waist: profile.manualOverrides?.waist ?? waist,
    hip: profile.manualOverrides?.hip ?? hip,
    inseam: profile.manualOverrides?.inseam ?? inseam,
  };
}

/**
 * Evaluates how a specific size of a StoreProduct fits the user's FitProfile and Reference pieces.
 */
export function evaluateProductFit(
  product: StoreProduct,
  size: string,
  profile: FitProfileState,
  wardrobe: WardrobeItem[]
): FitEvaluation {
  const body = computeBodyMeasurements(profile);
  const spec = product.sizeChart[size] ?? Object.values(product.sizeChart)[0];
  const prefShift = profile.fitPref === 'Slim' ? -2 : profile.fitPref === 'Relaxed' ? 3 : 0;
  const learnedShift = profile.easeOffsetCm || 0;

  const refItems = wardrobe.filter((w) => w.isReference);
  const refTop = refItems.find((w) => w.category === 'Tops');
  const refBottom = refItems.find((w) => w.category === 'Bottoms');

  if (product.garmentType === 'bottom') {
    const targetWaist = body.waist + 2 + (prefShift * 0.5) + (learnedShift * 0.5);
    const waistDiff = Math.round(spec.primary - targetWaist);
    const hipRoom = Math.round(spec.secondary - body.hip);
    const inseamDiff = Math.round(spec.length - body.inseam);
    const thighRoom = Math.round(spec.sleeveOrThigh - (54 + (body.hip - 97) * 0.4));

    const zones: FitZoneResult[] = [
      {
        label: 'Waist',
        detail:
          waistDiff < -2
            ? `${Math.abs(waistDiff)} cm tighter than your fit`
            : waistDiff > 4
            ? `${waistDiff} cm extra at waist`
            : waistDiff >= 0
            ? `${waistDiff + 2} cm of comfort`
            : `Snug by ${Math.abs(waistDiff)} cm`,
        status: waistDiff < -2 ? 'Tight' : waistDiff > 4 ? 'Loose' : 'Comfortable',
        ok: waistDiff >= -1 && waistDiff <= 4,
      },
      {
        label: 'Hip & seat',
        detail: hipRoom >= 1 ? `${hipRoom} cm of room` : `${Math.abs(hipRoom)} cm narrow`,
        status: hipRoom < 0 ? 'Tight' : hipRoom > 7 ? 'Loose' : 'Good',
        ok: hipRoom >= 0 && hipRoom <= 7,
      },
      {
        label: 'Inseam',
        detail: `${spec.length} cm (${inseamDiff === 0 ? 'exact break' : inseamDiff > 0 ? `+${inseamDiff} cm` : `${inseamDiff} cm`})`,
        status: Math.abs(inseamDiff) <= 2 ? 'Good' : inseamDiff < -2 ? 'Short' : 'Long',
        ok: Math.abs(inseamDiff) <= 2,
      },
      {
        label: 'Thigh',
        detail: thighRoom >= 3 ? `${thighRoom} cm ease` : 'Close cut at thigh',
        status: thighRoom < 2 ? 'Snug' : thighRoom > 9 ? 'Wide' : 'Balanced',
        ok: thighRoom >= 2 && thighRoom <= 9,
      },
    ];

    const penalty =
      Math.abs(waistDiff) * 7 +
      (hipRoom < 0 ? Math.abs(hipRoom) * 10 : Math.max(0, hipRoom - 5) * 3) +
      Math.abs(inseamDiff) * 3;
    const score = Math.max(42, Math.min(97, Math.round(95 - penalty)));
    const good = waistDiff >= -1 && waistDiff <= 3 && hipRoom >= 0 && score >= 82;

    const refNote = refBottom
      ? `based on your profile and your ${refBottom.name.toLowerCase()}.`
      : 'based on your body measurements.';

    let verdict = `${size} is your size`;
    let verdictNote = `${score}% match, ${refNote}`;

    if (!good) {
      if (waistDiff < -1 || hipRoom < 0) {
        verdict = waistDiff <= -4 ? 'Too tight for you' : 'Tight at the waist';
        verdictNote = `Runs ${Math.abs(waistDiff)} cm snugger than your target ${profile.fitPref.toLowerCase()} waist.`;
      } else if (waistDiff > 3) {
        verdict = waistDiff >= 6 ? 'Too big for you' : 'Runs loose at waist';
        verdictNote = `You will likely need a belt; ${Math.round(waistDiff)} cm extra room.`;
      } else {
        verdict = 'Proportion mismatch';
        verdictNote = 'Waist and hip taper does not align cleanly with your measurements.';
      }
    }

    return { size, good, score, verdict, verdictNote, zones };
  }

  // Tops / Kurtas / Outerwear / Traditional Dresses
  const isDress = product.garmentType === 'dress';
  const targetEase = (isDress ? 6 : 8) + prefShift + learnedShift;
  const chestEase = Math.round(spec.primary - body.chest);
  const easeDelta = chestEase - targetEase;
  const shoulderDiff = Number((spec.secondary - body.shoulder).toFixed(1));
  const idealLength = isDress
    ? 134
    : product.garmentType === 'kurta'
    ? 99
    : product.garmentType === 'outerwear'
    ? 65
    : 74;
  const lengthDiff = Math.round(spec.length - idealLength);
  const idealSleeve = product.garmentType === 'top' ? 24 : 63;
  const sleeveDiff = Math.round(spec.sleeveOrThigh - idealSleeve);

  const zones: FitZoneResult[] = [
    {
      label: isDress ? 'Bust / waist ease' : 'Chest',
      detail: `${chestEase} cm of room`,
      status:
        chestEase < 4
          ? 'Tight'
          : chestEase > targetEase + 9
          ? 'Very loose'
          : chestEase > targetEase + 4
          ? 'Loose'
          : 'Comfortable',
      ok: Math.abs(easeDelta) <= 3,
    },
    {
      label: 'Shoulders',
      detail:
        Math.abs(shoulderDiff) <= 0.6
          ? 'On your shoulder line'
          : shoulderDiff < 0
          ? `${Math.abs(shoulderDiff)} cm narrower than yours`
          : `${shoulderDiff} cm wider than yours`,
      status: shoulderDiff < -0.6 ? 'Tight' : shoulderDiff > 1.2 ? 'Wide' : 'Good',
      ok: shoulderDiff >= -0.6 && shoulderDiff <= 1.2,
    },
    {
      label: 'Length',
      detail: `${spec.length} cm`,
      status: lengthDiff < -3 ? 'Cropped' : lengthDiff > 2 ? 'Long' : 'Good',
      ok: lengthDiff >= -3 && lengthDiff <= 2,
    },
    {
      label: isDress ? 'Waist / flare' : 'Sleeves',
      detail: isDress
        ? `${spec.sleeveOrThigh} cm tailored waist ease`
        : sleeveDiff === 0
        ? 'Hits right at wrist/bicep'
        : sleeveDiff < 0
        ? `${Math.abs(sleeveDiff)} cm short`
        : `${sleeveDiff} cm long`,
      status: isDress
        ? 'Flared fit'
        : sleeveDiff < -1
        ? 'Short'
        : sleeveDiff === 1
        ? 'Slightly long'
        : sleeveDiff > 1
        ? 'Long'
        : 'Good',
      ok: isDress ? true : sleeveDiff >= -1 && sleeveDiff <= 0,
    },
  ];

  const penalty =
    Math.abs(easeDelta) * 4.2 +
    Math.abs(shoulderDiff) * 5 +
    Math.max(0, Math.abs(lengthDiff) - 1) * (isDress ? 1.2 : 2.5) +
    (isDress ? 0 : Math.max(0, Math.abs(sleeveDiff)) * 2);
  const score = Math.max(40, Math.min(98, Math.round(95 - penalty)));
  const good = Math.abs(easeDelta) <= 3 && shoulderDiff >= -0.6 && shoulderDiff <= 1.4 && score >= 82;

  const refNote = refTop
    ? `based on your profile and your ${refTop.name.toLowerCase()}.`
    : 'based on your body measurements.';

  let verdict = `${size} is your size`;
  let verdictNote = `${score}% match, ${refNote}`;

  if (!good) {
    if (easeDelta < -3 || shoulderDiff < -0.6) {
      verdict = 'Too small for you';
      verdictNote = 'Tight across the chest and shoulders. Not recommended.';
    } else if (easeDelta >= 9) {
      verdict = 'Too big for you';
      verdictNote = 'Loose everywhere. Not recommended.';
    } else if (easeDelta > 3) {
      verdict = 'Runs big on you';
      verdictNote = `Choose ${size} only for an oversized look.`;
    } else {
      verdict = 'Not an ideal cut';
      verdictNote = 'Length or shoulder line is off for your proportions.';
    }
  }

  return { size, good, score, verdict, verdictNote, zones };
}

/**
 * Finds the best fitting size for a product across all its available sizes.
 */
export function recommendBestSize(
  product: StoreProduct,
  profile: FitProfileState,
  wardrobe: WardrobeItem[]
): ProductRecommendation {
  const evals = product.sizes.map((s) => evaluateProductFit(product, s, profile, wardrobe));
  evals.sort((a, b) => b.score - a.score);
  const top = evals[0];
  if (top.good) {
    return {
      fitsAny: true,
      bestSize: top.size,
      bestScore: top.score,
      fitLabel: `Fits you in ${top.size}`,
    };
  }
  const reason =
    product.garmentType === 'bottom' && top.verdict.toLowerCase().includes('tight')
      ? 'Tight at the waist'
      : 'No size fits well';
  return {
    fitsAny: false,
    bestSize: top.size,
    bestScore: top.score,
    fitLabel: reason,
  };
}
