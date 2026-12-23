import { WardrobeItem } from '../types';

export type DiscoverCollectionId =
  | 'festive'
  | 'winter'
  | 'trek'
  | 'casual'
  | 'concert';

export interface DiscoverArrangedOutfit {
  id: string;
  title: string;
  subtitle: string;
  wornPhoto: string;
  itemIds: string[];
}

export interface DiscoverCollectionSpec {
  id: DiscoverCollectionId;
  pillLabel: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  img: string;
  isCutout?: boolean;
  bgStyle: string;
  imgPosition: string;
  cta: string;
  outfits: DiscoverArrangedOutfit[];
}

/**
 * Virtual lookbook garments used inside Discover editorial outfits (resolvable in Flatlay, Try-On, and Calendar).
 */
export const DISCOVER_SHOWCASE_ITEMS: WardrobeItem[] = [
  {
    id: 'd-camel-coat',
    name: 'Camel wool coat',
    category: 'Tops',
    img: '/assets/camel-wool-coat.jpg',
    wears: 0,
    lastWornDaysAgo: 0,
    isReference: false,
    size: 'M',
    specs: 'Wool blend · Tailored overcoat',
    chestCm: 108,
    lengthCm: 96,
    colorTone: 'Camel tan',
    occasions: ['Winter', 'Evening'],
  },
  {
    id: 'd-trek-cargos',
    name: 'Khaki trek cargos',
    category: 'Bottoms',
    img: '/assets/khaki-trek-cargos.jpg',
    wears: 0,
    lastWornDaysAgo: 0,
    isReference: false,
    size: '32',
    specs: 'Ripstop cotton · Utility pockets',
    waistCm: 84,
    lengthCm: 80,
    colorTone: 'Olive khaki',
    occasions: ['Trek', 'Travel', 'Outdoor'],
  },
  {
    id: 'd-leather-jacket',
    name: 'Black leather jacket',
    category: 'Tops',
    img: '/assets/black-leather-jacket.jpg',
    wears: 0,
    lastWornDaysAgo: 0,
    isReference: false,
    size: 'M',
    specs: 'Full-grain leather · Moto cut',
    chestCm: 106,
    lengthCm: 64,
    colorTone: 'Jet black',
    occasions: ['Concerts', 'Night out'],
  },
  {
    id: 'd-chelsea-boots',
    name: 'Dark brown Chelsea boots',
    category: 'Shoes',
    img: '/assets/chelsea-boots.jpg',
    wears: 0,
    lastWornDaysAgo: 0,
    isReference: false,
    size: 'UK 9',
    specs: 'Leather · Ankle pull-on boots',
    colorTone: 'Espresso brown',
    occasions: ['Winter', 'Concerts', 'Evening'],
  },
  {
    id: 'd-linen-shirt',
    name: 'Cream linen shirt',
    category: 'Tops',
    img: '/assets/linen-shirt.jpg',
    wears: 0,
    lastWornDaysAgo: 0,
    isReference: false,
    size: 'M',
    specs: '100% linen · Breathable weave',
    chestCm: 104,
    lengthCm: 74,
    colorTone: 'Warm ivory',
    occasions: ['Casual', 'Brunch'],
  },
  {
    id: 'd-camp-collar',
    name: 'Terracotta camp shirt',
    category: 'Tops',
    img: '/assets/camp-collar-shirt.jpg',
    wears: 0,
    lastWornDaysAgo: 0,
    isReference: false,
    size: 'M',
    specs: 'Textured cotton · Relaxed collar',
    chestCm: 105,
    lengthCm: 73,
    colorTone: 'Warm terracotta',
    occasions: ['Casual', 'Travel'],
  },
  {
    id: 'd-tapered-chinos',
    name: 'Charcoal tapered chinos',
    category: 'Bottoms',
    img: '/assets/tapered-chinos.jpg',
    wears: 0,
    lastWornDaysAgo: 0,
    isReference: false,
    size: '32',
    specs: 'Stretch twill · Clean taper',
    waistCm: 84,
    lengthCm: 78,
    colorTone: 'Charcoal',
    occasions: ['Casual', 'Concerts'],
  },
  {
    id: 'd-denim-jacket',
    name: 'Selvedge denim jacket',
    category: 'Tops',
    img: '/assets/denim-jacket.jpg',
    wears: 0,
    lastWornDaysAgo: 0,
    isReference: false,
    size: 'M',
    specs: 'Rigid selvedge denim · Trucker cut',
    chestCm: 104,
    lengthCm: 64,
    colorTone: 'Indigo denim',
    occasions: ['Weekend', 'Casual', 'Travel'],
  },
  {
    id: 'd-straight-trousers',
    name: 'Wool-linen tailored trousers',
    category: 'Bottoms',
    img: '/assets/straight-trousers.jpg',
    wears: 0,
    lastWornDaysAgo: 0,
    isReference: false,
    size: '32',
    specs: 'Wool-linen blend · Straight pleat',
    waistCm: 82,
    lengthCm: 79,
    colorTone: 'Warm charcoal',
    occasions: ['Work', 'Festive', 'Evening'],
  },
  {
    id: 'd-long-kurta',
    name: 'Handloom long kurta',
    category: 'Tops',
    img: '/assets/cotton-long-kurta.jpg',
    wears: 0,
    lastWornDaysAgo: 0,
    isReference: false,
    size: 'L',
    specs: '100% handloom cotton · Long silhouette',
    chestCm: 106,
    lengthCm: 100,
    colorTone: 'Sandstone cream',
    occasions: ['Festive', 'Wedding'],
  },
];

export const DISCOVER_COLLECTIONS: DiscoverCollectionSpec[] = [
  {
    id: 'festive',
    pillLabel: 'Festive',
    titleLine1: 'Festive',
    titleLine2: 'Collection',
    subtitle: 'Tradition with a modern touch',
    img: '/assets/festive-girls-cutout.png',
    isCutout: true,
    bgStyle:
      'radial-gradient(circle at 26% 22%, rgba(212, 180, 118, 0.38) 0%, transparent 46%), radial-gradient(circle at 72% 16%, rgba(196, 162, 102, 0.32) 0%, transparent 42%), linear-gradient(122deg, #4E3E27 0%, #6D5636 46%, #886D45 100%)',
    imgPosition: 'right bottom',
    cta: 'Explore',
    outfits: [
      {
        id: 'col-fest-1',
        title: 'Blush Lehenga Edit',
        subtitle: 'Pastel gold embroidered lehenga with sheer scalloped dupatta.',
        wornPhoto: '/assets/discover/festive-1.jpg',
        itemIds: ['w-lehenga', 'w-juttis'],
      },
      {
        id: 'col-fest-2',
        title: 'Sage & Rose Lehenga',
        subtitle: 'Pink zari choli styled with sage embroidered skirt & contrast drape.',
        wornPhoto: '/assets/discover/festive-2.jpg',
        itemIds: ['w-lehenga', 'w-juttis'],
      },
      {
        id: 'col-fest-3',
        title: 'Embroidered Silk Saree',
        subtitle: 'Graceful sequined drape styled for wedding & evening receptions.',
        wornPhoto: '/assets/discover/festive-3.jpg',
        itemIds: ['w-saree', 'w-juttis'],
      },
    ],
  },
  {
    id: 'winter',
    pillLabel: 'Winter Fashion',
    titleLine1: 'Winter',
    titleLine2: 'Fashion',
    subtitle: 'Quarter-zips, suede jackets, ribbed knits & wool coats',
    img: '/assets/discover/winter-tobacco-suede.jpg',
    bgStyle: '#3A2C21',
    imgPosition: '70% 18%',
    cta: 'View outfits',
    outfits: [
      {
        id: 'col-win-burgundy-polo',
        title: 'Burgundy Knit & Black Trousers',
        subtitle: 'Deep burgundy ribbed knit polo tucked cleanly into tailored black trousers with leather belt.',
        wornPhoto: '/assets/discover/winter-burgundy-polo.jpg',
        itemIds: ['w-overshirt', 'w-navy-chinos', 'w-belt', 'w-watch'],
      },
      {
        id: 'col-win-tobacco-suede',
        title: 'Tobacco Suede & Turtleneck',
        subtitle: 'Warm brown suede trucker jacket layered over a black fitted turtleneck & relaxed dark trousers.',
        wornPhoto: '/assets/discover/winter-tobacco-suede.jpg',
        itemIds: ['d-camel-coat', 'w-navy-chinos', 'd-chelsea-boots', 'w-belt'],
      },
      {
        id: 'col-win-navy-qzip',
        title: 'Navy Quarter-Zip Street Layer',
        subtitle: 'Deep navy quarter-zip sweatshirt over crisp white tee, wide black trousers & white sneakers.',
        wornPhoto: '/assets/discover/winter-navy-qzip.jpg',
        itemIds: ['w-oxford', 'd-tapered-chinos', 'w-sneakers', 'w-watch'],
      },
      {
        id: 'col-win-burgundy-cream',
        title: 'Burgundy Knit & Cream Wide Pants',
        subtitle: 'Maroon quarter-zip winter knit styled cleanly with relaxed cream trousers & white sneakers.',
        wornPhoto: '/assets/discover/winter-burgundy-cream.jpg',
        itemIds: ['w-kurta', 'w-ecru', 'w-sneakers'],
      },
      {
        id: 'col-win-black-cream',
        title: 'Black Quarter-Zip & Ecru Pleats',
        subtitle: 'Ribbed black half-zip pullover paired with relaxed off-white trousers and clean white trainers.',
        wornPhoto: '/assets/discover/winter-black-cream.jpg',
        itemIds: ['d-leather-jacket', 'w-ecru', 'w-sneakers', 'w-watch'],
      },
      {
        id: 'col-win-burgundy-jacket',
        title: 'Burgundy Jacket & Dress Loafers',
        subtitle: 'Structured wine-red winter zip jacket over black mock-neck, tailored trousers & polished loafers.',
        wornPhoto: '/assets/discover/winter-burgundy-jacket.jpg',
        itemIds: ['w-overshirt', 'w-navy-chinos', 'w-loafers', 'w-belt'],
      },
      {
        id: 'col-win-1',
        title: 'Camel Coat & Suede Boots',
        subtitle: 'Tailored camel overcoat over all-black knitwear and tan Chelsea boots.',
        wornPhoto: '/assets/discover/winter-1.jpg',
        itemIds: ['d-camel-coat', 'w-navy-chinos', 'd-chelsea-boots', 'w-watch'],
      },
      {
        id: 'col-win-2',
        title: 'Ribbed Knit & Wool Coat',
        subtitle: 'Cozy cream turtleneck sweater layered cleanly beneath a structured coat.',
        wornPhoto: '/assets/winter-banner.jpg',
        itemIds: ['d-camel-coat', 'w-ecru', 'd-chelsea-boots', 'w-belt'],
      },
    ],
  },
  {
    id: 'trek',
    pillLabel: 'Trip & Trek',
    titleLine1: 'Trip & Trek',
    titleLine2: 'Dressing',
    subtitle: 'Utility layers, cargos & trail footwear',
    img: '/assets/trek-banner.jpg',
    bgStyle: '#2C3026',
    imgPosition: '76% 18%',
    cta: 'View outfits',
    outfits: [
      {
        id: 'col-trek-1',
        title: 'Mountain Ridge Utility',
        subtitle: 'Olive pocketed field jacket over cream fleece for crisp trail winds.',
        wornPhoto: '/assets/trek-banner.jpg',
        itemIds: ['w-overshirt', 'd-trek-cargos', 'd-chelsea-boots', 'w-sunglasses'],
      },
      {
        id: 'col-trek-2',
        title: 'Olive Cargo & Trail Boots',
        subtitle: 'Relaxed olive trek cargos paired with black lace boots & white jacket.',
        wornPhoto: '/assets/discover/casual-3.jpg',
        itemIds: ['w-overshirt', 'd-trek-cargos', 'd-chelsea-boots', 'w-sunglasses'],
      },
      {
        id: 'col-trek-3',
        title: 'Alpine Ridge Trek Kit',
        subtitle: 'Trail backpacks, breathable shorts/layers & rugged boots for day treks.',
        wornPhoto: '/assets/discover/trek-1.jpg',
        itemIds: ['w-tee', 'd-trek-cargos', 'w-sneakers'],
      },
    ],
  },
  {
    id: 'casual',
    pillLabel: 'Casual Events',
    titleLine1: 'Casual',
    titleLine2: 'Events',
    subtitle: 'Brunches, gallery visits & relaxed dates',
    img: '/assets/welcome-rail.jpg',
    bgStyle: '#46382E',
    imgPosition: '72% 24%',
    cta: 'View outfits',
    outfits: [
      {
        id: 'col-cas-1',
        title: 'Weekend White Tee & Denim',
        subtitle: 'Relaxed boxy white tee paired with rolled straight jeans & white sneakers.',
        wornPhoto: '/assets/discover/casual-1.jpg',
        itemIds: ['d-linen-shirt', 'w-jeans', 'w-sneakers', 'w-sunglasses'],
      },
      {
        id: 'col-cas-2',
        title: 'Camel Blouson & Dark Pleats',
        subtitle: 'Warm tan cropped jacket styled with relaxed black pleated trousers.',
        wornPhoto: '/assets/discover/casual-2.jpg',
        itemIds: ['d-camp-collar', 'd-tapered-chinos', 'w-loafers', 'w-sunglasses'],
      },
      {
        id: 'col-cas-3',
        title: 'Denim Layer & Brown Chinos',
        subtitle: 'Hybrid denim-fleece jacket over crisp tee, brown trousers & sneakers.',
        wornPhoto: '/assets/discover/casual-4.jpg',
        itemIds: ['w-oxford', 'd-tapered-chinos', 'w-sneakers', 'w-watch'],
      },
    ],
  },
  {
    id: 'concert',
    pillLabel: 'Concerts',
    titleLine1: 'Concerts &',
    titleLine2: 'Night Out',
    subtitle: 'Statement leather, dark denim & boots',
    img: '/assets/concert-banner.jpg',
    bgStyle: '#1C1613',
    imgPosition: '76% 18%',
    cta: 'View outfits',
    outfits: [
      {
        id: 'col-con-1',
        title: 'Amber Stage Leather Look',
        subtitle: 'Classic black biker jacket layered over dark tee under concert lights.',
        wornPhoto: '/assets/concert-banner.jpg',
        itemIds: ['d-leather-jacket', 'w-jeans', 'd-chelsea-boots', 'w-watch'],
      },
      {
        id: 'col-con-2',
        title: 'Silver-Zip Moto Layer',
        subtitle: 'Asymmetrical black leather biker jacket styled for late-night shows.',
        wornPhoto: '/assets/discover/concert-1.jpg',
        itemIds: ['d-leather-jacket', 'd-tapered-chinos', 'd-chelsea-boots'],
      },
      {
        id: 'col-con-3',
        title: 'Dusk Concert Leather Fit',
        subtitle: 'Faux-leather evening statement mini worn with sleek ankle boots.',
        wornPhoto: '/assets/discover/concert-2.jpg',
        itemIds: ['d-leather-jacket', 'd-chelsea-boots'],
      },
      {
        id: 'col-con-4',
        title: 'Quilted Biker & Steel Watch',
        subtitle: 'Ribbed shoulder moto jacket paired cleanly with a brushed steel watch.',
        wornPhoto: '/assets/discover/concert-4.jpg',
        itemIds: ['d-leather-jacket', 'w-jeans', 'w-watch', 'd-chelsea-boots'],
      },
    ],
  },
];
