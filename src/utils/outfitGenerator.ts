import { DISCOVER_SHOWCASE_ITEMS } from '../data/discoverCollections';
import { OutfitCombination, OutfitStyle, WardrobeItem } from '../types';

/**
 * Builds rich, realistic editorial flat-lay combinations for both Men and Women
 * using the user's wardrobe plus curated showcase studio pieces.
 */
export function buildOutfitCombinations(
  wardrobe: WardrobeItem[],
  preferredStyles: OutfitStyle[],
  customOutfits: OutfitCombination[] = []
): OutfitCombination[] {
  const combinedPool = [...DISCOVER_SHOWCASE_ITEMS, ...wardrobe];
  const byId = new Map(combinedPool.map((w) => [w.id, w]));
  const tops = combinedPool.filter((w) => w.category === 'Tops');
  const bottoms = combinedPool.filter((w) => w.category === 'Bottoms');
  const dresses = combinedPool.filter((w) => w.category === 'Dresses');
  const shoes = combinedPool.filter((w) => w.category === 'Shoes');
  const accessories = combinedPool.filter((w) => w.category === 'Accessories');

  const pickFirst = (ids: string[], fallback?: WardrobeItem) =>
    ids.map((id) => byId.get(id)).find(Boolean) ?? fallback;

  const combos: OutfitCombination[] = [...customOutfits];

  // Women's Festive & Traditional Dresses (Lehenga, Saree, Anarkali)
  const womenDressBlueprints: Array<{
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

  for (const tb of womenDressBlueprints) {
    const d = byId.get(tb.dressId);
    const s = pickFirst(tb.shoeIds, shoes[0]);
    const acc = tb.accIds.map((id) => byId.get(id)).filter((x): x is WardrobeItem => Boolean(x));
    if (d && s) {
      combos.push({
        id: tb.id,
        title: tb.title,
        style: tb.style,
        gender: 'Women',
        note: tb.note,
        itemIds: [d.id, s.id, ...acc.map((a) => a.id)],
      });
    }
  }

  // Real Flat-Lay Blueprints for Men & Women
  const blueprints: Array<{
    id: string;
    title: string;
    style: OutfitStyle;
    gender: 'Men' | 'Women';
    note: string;
    topIds: string[];
    bottomIds: string[];
    shoeIds: string[];
    accIds: string[];
  }> = [
    // Men's Editorial Combinations
    {
      id: 'combo-men-old-money-ecru',
      title: 'Terracotta Knit & Pleated Ecru',
      style: 'Smart Casual',
      gender: 'Men',
      note: 'Warm earth-tone knit polo tucked over tailored cream trousers with loafers, frames & watch.',
      topIds: ['d-camp-collar'],
      bottomIds: ['w-ecru'],
      shoeIds: ['w-loafers'],
      accIds: ['w-sunglasses', 'w-watch'],
    },
    {
      id: 'combo-work-oxford',
      title: 'Sharp Client Look',
      style: 'Work & Office',
      gender: 'Men',
      note: 'Crisp oxford paired with navy chinos, tan loafers, and a steel watch.',
      topIds: ['w-oxford'],
      bottomIds: ['w-navy-chinos'],
      shoeIds: ['w-loafers'],
      accIds: ['w-watch', 'w-belt'],
    },
    {
      id: 'combo-men-linen-ecru',
      title: 'Riviera Linen & Ecru',
      style: 'Smart Casual',
      gender: 'Men',
      note: 'Breathable ivory linen shirt with warm pleated ecru trousers, tan loafers & tortoise sunglasses.',
      topIds: ['d-linen-shirt'],
      bottomIds: ['w-ecru'],
      shoeIds: ['w-loafers'],
      accIds: ['w-sunglasses', 'w-watch'],
    },
    {
      id: 'combo-men-camel-winter',
      title: 'Camel Overcoat & Charcoal',
      style: 'Work & Office',
      gender: 'Men',
      note: 'Structured camel wool overcoat layered over dark tapered chinos and Chelsea boots.',
      topIds: ['d-camel-coat'],
      bottomIds: ['d-tapered-chinos'],
      shoeIds: ['d-chelsea-boots'],
      accIds: ['w-watch', 'w-sunglasses'],
    },
    {
      id: 'combo-smart-overshirt',
      title: 'Layered Studio Edit',
      style: 'Smart Casual',
      gender: 'Men',
      note: 'Olive overshirt over ecru trousers with minimal white sneakers and sunglasses.',
      topIds: ['w-overshirt'],
      bottomIds: ['w-ecru'],
      shoeIds: ['w-sneakers'],
      accIds: ['w-sunglasses', 'w-watch'],
    },
    {
      id: 'combo-festive-kurta',
      title: 'Evening Kurta Edit',
      style: 'Festive & Ethnic',
      gender: 'Men',
      note: 'Breathable indigo kurta balanced with warm ecru trousers and leather sandals.',
      topIds: ['w-kurta'],
      bottomIds: ['w-ecru'],
      shoeIds: ['w-sandals'],
      accIds: ['w-watch'],
    },
    {
      id: 'combo-men-long-kurta',
      title: 'Sandstone Kurta Tailoring',
      style: 'Festive & Ethnic',
      gender: 'Men',
      note: 'Handloom cotton long kurta over dark tailored trousers and brown sandals.',
      topIds: ['d-long-kurta'],
      bottomIds: ['d-straight-trousers'],
      shoeIds: ['w-sandals'],
      accIds: ['w-watch'],
    },
    {
      id: 'combo-men-moto-night',
      title: 'Moto Leather & Boots',
      style: 'Evening & Dinner',
      gender: 'Men',
      note: 'Black full-grain moto jacket with charcoal chinos, Chelsea boots & brushed steel watch.',
      topIds: ['d-leather-jacket'],
      bottomIds: ['d-tapered-chinos'],
      shoeIds: ['d-chelsea-boots'],
      accIds: ['w-watch'],
    },
    {
      id: 'combo-dinner-denim',
      title: 'Evening Out',
      style: 'Evening & Dinner',
      gender: 'Men',
      note: 'Olive overshirt with mid-wash denim, loafers, and a cognac leather belt.',
      topIds: ['w-overshirt'],
      bottomIds: ['w-jeans'],
      shoeIds: ['w-loafers'],
      accIds: ['w-belt', 'w-watch'],
    },
    {
      id: 'combo-men-denim-trucker',
      title: 'Selvedge Weekend Trucker',
      style: 'Weekend & Travel',
      gender: 'Men',
      note: 'Rigid selvedge denim jacket over navy chinos with crisp sneakers and sunglasses.',
      topIds: ['d-denim-jacket'],
      bottomIds: ['w-navy-chinos'],
      shoeIds: ['w-sneakers'],
      accIds: ['w-sunglasses', 'w-watch'],
    },
    {
      id: 'combo-weekend-tee',
      title: 'Easy Weekend',
      style: 'Weekend & Travel',
      gender: 'Men',
      note: 'Soft grey crew tee with blue jeans, white sneakers, and tortoise frames.',
      topIds: ['w-tee'],
      bottomIds: ['w-jeans'],
      shoeIds: ['w-sneakers'],
      accIds: ['w-sunglasses'],
    },

    // Women's Editorial Separates Combinations
    {
      id: 'combo-women-camel-ecru',
      title: 'Women Camel Coat & Ecru',
      style: 'Work & Office',
      gender: 'Women',
      note: 'Tailored camel wool coat draped over high-waist ecru trousers with Chelsea boots & frames.',
      topIds: ['d-camel-coat'],
      bottomIds: ['w-ecru'],
      shoeIds: ['d-chelsea-boots'],
      accIds: ['w-sunglasses', 'w-watch'],
    },
    {
      id: 'combo-women-oxford-ecru',
      title: 'Crisp Oxford & High-Waist Ecru',
      style: 'Work & Office',
      gender: 'Women',
      note: 'Relaxed white oxford shirt paired with cream pleated trousers, tan loafers & belt.',
      topIds: ['w-oxford'],
      bottomIds: ['w-ecru'],
      shoeIds: ['w-loafers'],
      accIds: ['w-sunglasses', 'w-belt'],
    },
    {
      id: 'combo-women-linen-denim',
      title: 'Breezy Linen & Indigo Denim',
      style: 'Smart Casual',
      gender: 'Women',
      note: 'Relaxed cream linen shirt worn casually with mid-wash jeans, white sneakers & sunglasses.',
      topIds: ['d-linen-shirt'],
      bottomIds: ['w-jeans'],
      shoeIds: ['w-sneakers'],
      accIds: ['w-sunglasses'],
    },
    {
      id: 'combo-women-leather-night',
      title: 'Moto Jacket & Blue Denim',
      style: 'Evening & Dinner',
      gender: 'Women',
      note: 'Cropped black leather biker jacket styled with straight denim & dark Chelsea boots.',
      topIds: ['d-leather-jacket'],
      bottomIds: ['w-jeans'],
      shoeIds: ['d-chelsea-boots'],
      accIds: ['w-sunglasses'],
    },
    {
      id: 'combo-women-denim-travel',
      title: 'Denim Layer & Utility Cargo',
      style: 'Weekend & Travel',
      gender: 'Women',
      note: 'Cropped denim trucker jacket paired with khaki utility cargos, white sneakers & frames.',
      topIds: ['d-denim-jacket'],
      bottomIds: ['d-trek-cargos'],
      shoeIds: ['w-sneakers'],
      accIds: ['w-sunglasses'],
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
        gender: bp.gender,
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
        gender: 'Women',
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
        gender: 'Women',
        note: `Paired with your ${piece.name.toLowerCase()}.`,
        itemIds: [dresses[0].id, s.id],
      });
    }
  });

  // Sort custom outfits first, then preferred onboarding styles while keeping curated balance
  return combos.sort((a, b) => {
    if (a.isCustom && !b.isCustom) return -1;
    if (!a.isCustom && b.isCustom) return 1;
    const aPref = preferredStyles.includes(a.style) ? 0 : 1;
    const bPref = preferredStyles.includes(b.style) ? 0 : 1;
    return aPref - bPref;
  });
}
