import { OutfitCombination, OutfitStyle, WardrobeItem } from '../types';

/**
 * Builds curated & dynamic outfit combinations from the user's own wardrobe & accessories.
 * Incorporates Tops+Bottoms looks as well as full-length traditional Dresses (saree, lehenga, anarkali).
 */
export function buildOutfitCombinations(
  wardrobe: WardrobeItem[],
  preferredStyles: OutfitStyle[],
  customOutfits: OutfitCombination[] = []
): OutfitCombination[] {
  const byId = new Map(wardrobe.map((w) => [w.id, w]));
  const tops = wardrobe.filter((w) => w.category === 'Tops');
  const bottoms = wardrobe.filter((w) => w.category === 'Bottoms');
  const dresses = wardrobe.filter((w) => w.category === 'Dresses');
  const shoes = wardrobe.filter((w) => w.category === 'Shoes');
  const accessories = wardrobe.filter((w) => w.category === 'Accessories');

  const pickFirst = (ids: string[], fallback?: WardrobeItem) =>
    ids.map((id) => byId.get(id)).find(Boolean) ?? fallback;

  const combos: OutfitCombination[] = [...customOutfits];

  // Traditional Dresses / Lehenga / Saree blueprints
  const traditionalBlueprints: Array<{
    id: string;
    title: string;
    style: OutfitStyle;
    note: string;
    dressId: string;
    shoeIds: string[];
    accIds: string[];
  }> = [
    {
      id: 'combo-festive-lehenga',
      title: 'Blush Lehenga Edit',
      style: 'Festive & Ethnic',
      note: 'Pastel blush gold lehenga styled with handcrafted zari juttis.',
      dressId: 'w-lehenga',
      shoeIds: ['w-juttis', 'w-sandals'],
      accIds: [],
    },
    {
      id: 'combo-banarasi-saree',
      title: 'Royal Banarasi Saree',
      style: 'Festive & Ethnic',
      note: 'Crimson Banarasi silk saree paired with golden juttis.',
      dressId: 'w-saree',
      shoeIds: ['w-juttis', 'w-sandals'],
      accIds: [],
    },
    {
      id: 'combo-anarkali-dress',
      title: 'Ivory Anarkali Grace',
      style: 'Festive & Ethnic',
      note: 'Chanderi flared Anarkali dress with handcrafted golden juttis.',
      dressId: 'w-anarkali',
      shoeIds: ['w-juttis', 'w-sandals'],
      accIds: [],
    },
  ];

  for (const tb of traditionalBlueprints) {
    const d = byId.get(tb.dressId);
    const s = pickFirst(tb.shoeIds, shoes[0]);
    const acc = tb.accIds.map((id) => byId.get(id)).filter((x): x is WardrobeItem => Boolean(x));
    if (d && s) {
      combos.push({
        id: tb.id,
        title: tb.title,
        style: tb.style,
        note: tb.note,
        itemIds: [d.id, s.id, ...acc.map((a) => a.id)],
      });
    }
  }

  const blueprints: Array<{
    id: string;
    title: string;
    style: OutfitStyle;
    note: string;
    topIds: string[];
    bottomIds: string[];
    shoeIds: string[];
    accIds: string[];
  }> = [
    {
      id: 'combo-work-oxford',
      title: 'Sharp Client Look',
      style: 'Work & Office',
      note: 'Crisp oxford paired with navy chinos, tan loafers, and a steel watch.',
      topIds: ['w-oxford'],
      bottomIds: ['w-navy-chinos'],
      shoeIds: ['w-loafers'],
      accIds: ['w-watch', 'w-belt'],
    },
    {
      id: 'combo-smart-overshirt',
      title: 'Layered Studio Edit',
      style: 'Smart Casual',
      note: 'Olive overshirt over ecru trousers with minimal sneakers and sunglasses.',
      topIds: ['w-overshirt'],
      bottomIds: ['w-ecru'],
      shoeIds: ['w-sneakers'],
      accIds: ['w-sunglasses', 'w-watch'],
    },
    {
      id: 'combo-festive-kurta',
      title: 'Evening Kurta Edit',
      style: 'Festive & Ethnic',
      note: 'Breathable indigo kurta balanced with warm ecru trousers and leather sandals.',
      topIds: ['w-kurta'],
      bottomIds: ['w-ecru'],
      shoeIds: ['w-sandals'],
      accIds: ['w-watch'],
    },
    {
      id: 'combo-dinner-denim',
      title: 'Evening Out',
      style: 'Evening & Dinner',
      note: 'Olive overshirt with mid-wash denim, loafers, and a cognac leather belt.',
      topIds: ['w-overshirt'],
      bottomIds: ['w-jeans'],
      shoeIds: ['w-loafers'],
      accIds: ['w-belt', 'w-watch'],
    },
    {
      id: 'combo-weekend-tee',
      title: 'Easy Weekend',
      style: 'Weekend & Travel',
      note: 'Soft grey crew tee with blue jeans, white sneakers, and tortoise frames.',
      topIds: ['w-tee'],
      bottomIds: ['w-jeans'],
      shoeIds: ['w-sneakers'],
      accIds: ['w-sunglasses'],
    },
    {
      id: 'combo-work-ecru',
      title: 'Summer Tailored',
      style: 'Work & Office',
      note: 'Lighter ecru trousers lift the white oxford for warm-weather meetings.',
      topIds: ['w-oxford'],
      bottomIds: ['w-ecru'],
      shoeIds: ['w-loafers'],
      accIds: ['w-belt', 'w-sunglasses'],
    },
  ];

  for (const bp of blueprints) {
    const t = pickFirst(bp.topIds, tops[0]);
    const b = pickFirst(bp.bottomIds, bottoms[0]);
    const s = pickFirst(bp.shoeIds, shoes[0]);
    const acc = bp.accIds.map((id) => byId.get(id)).filter((x): x is WardrobeItem => Boolean(x));
    if (acc.length === 0 && accessories[0]) acc.push(accessories[0]);

    if (t && b && s) {
      combos.push({
        id: bp.id,
        title: bp.title,
        style: bp.style,
        note: bp.note,
        itemIds: [t.id, b.id, s.id, ...acc.map((a) => a.id)],
      });
    }
  }

  // Dynamically generate combinations for any newly user-added pieces not in the base blueprints
  const usedIds = new Set(combos.flatMap((c) => c.itemIds));
  const extraPieces = wardrobe.filter((w) => !usedIds.has(w.id));
  extraPieces.forEach((piece, idx) => {
    const s = piece.category === 'Shoes' ? piece : shoes[idx % Math.max(1, shoes.length)];
    const a = piece.category === 'Accessories' ? piece : accessories[idx % Math.max(1, accessories.length)];

    if (piece.category === 'Dresses' && s) {
      combos.unshift({
        id: 'combo-dyn-' + piece.id,
        title: piece.name,
        style: 'Festive & Ethnic',
        note: `Traditional look centered on your ${piece.name.toLowerCase()}.`,
        itemIds: [piece.id, s.id],
      });
      return;
    }

    const t = piece.category === 'Tops' ? piece : tops[idx % Math.max(1, tops.length)];
    const b = piece.category === 'Bottoms' ? piece : bottoms[idx % Math.max(1, bottoms.length)];
    if (t && b && s) {
      const ids = [t.id, b.id, s.id];
      if (a) ids.push(a.id);
      combos.unshift({
        id: 'combo-dyn-' + piece.id,
        title: `Styled with ${piece.name}`,
        style: preferredStyles[0] ?? 'Smart Casual',
        note: `Built around your ${piece.name.toLowerCase()} from your wardrobe.`,
        itemIds: ids,
      });
    } else if (dresses[0] && s) {
      combos.unshift({
        id: 'combo-dyn-' + piece.id,
        title: `Styled with ${piece.name}`,
        style: 'Festive & Ethnic',
        note: `Paired with your ${piece.name.toLowerCase()}.`,
        itemIds: [dresses[0].id, s.id],
      });
    }
  });

  // Sort preferred onboarding styles first while preserving custom outfits at top
  return combos.sort((a, b) => {
    if (a.isCustom && !b.isCustom) return -1;
    if (!a.isCustom && b.isCustom) return 1;
    const aPref = preferredStyles.includes(a.style) ? 0 : 1;
    const bPref = preferredStyles.includes(b.style) ? 0 : 1;
    return aPref - bPref;
  });
}
