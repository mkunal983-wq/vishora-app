export type ScreenId =
  | 'splash'
  | 'welcome'
  | 'onboarding'
  | 'today'
  | 'wardrobe'
  | 'fit-check'
  | 'planner'
  | 'outfits'
  | 'discover'
  | 'shop'
  | 'product'
  | 'checkout'
  | 'order'
  | 'profile';

export type FitPreference = 'Slim' | 'Regular' | 'Relaxed';

export type BodyShape = 'Lean' | 'Athletic' | 'Balanced' | 'Broad';

export type OutfitStyle =
  | 'Work & Office'
  | 'Smart Casual'
  | 'Festive & Ethnic'
  | 'Evening & Dinner'
  | 'Weekend & Travel';

export type WardrobeCategory = 'Tops' | 'Bottoms' | 'Dresses' | 'Shoes' | 'Accessories';

export interface OutfitCombination {
  id: string;
  title: string;
  style: OutfitStyle;
  gender?: 'Men' | 'Women';
  note: string;
  itemIds: string[]; // [topId, bottomId, shoesId, ...accessoryIds]
  isCustom?: boolean;
}

export type GarmentType = 'top' | 'bottom' | 'kurta' | 'outerwear' | 'dress';

export interface BodyMeasurements {
  chest: number;
  shoulder: number;
  waist: number;
  hip: number;
  inseam: number;
}

export interface FitProfileState {
  name: string;
  address: string;
  heightCm: number;
  weightKg: number;
  bodyShape: BodyShape;
  usualTopSize: string;
  usualWaistSize: string;
  preferredStyles: OutfitStyle[];
  fitPref: FitPreference;
  scanned: boolean;
  scannedAt?: string;
  manualOverrides?: Partial<BodyMeasurements>;
  easeOffsetCm: number; // learned from order feedback ('Tight' -> +1.5, 'Loose' -> -1.5)
  feedbackHistory: Array<{
    productId: string;
    productName: string;
    size: string;
    feedback: 'Tight' | 'Perfect' | 'Loose';
    date: string;
  }>;
}

export interface WardrobeItem {
  id: string;
  name: string;
  category: WardrobeCategory;
  img: string;
  originalImg?: string;
  bgRemoved?: boolean;
  wears: number;
  lastWornDaysAgo: number;
  isReference: boolean;
  size: string;
  specs: string; // e.g. "Chest 104 cm · Length 74 cm"
  chestCm?: number;
  waistCm?: number;
  lengthCm?: number;
  colorTone: string;
  occasions: string[];
}

export interface GarmentSizeChart {
  [size: string]: {
    primary: number; // Chest (tops) or Waist (bottoms) garment measurement in cm
    secondary: number; // Shoulder (tops) or Hip (bottoms) in cm
    length: number; // Length (tops) or Inseam (bottoms) in cm
    sleeveOrThigh: number; // Sleeve (tops) or Thigh/Hem (bottoms) in cm
  };
}

export interface StoreProduct {
  id: string;
  name: string;
  store: 'Kora Studio' | 'Loom & Lane';
  distanceKm: number;
  deliveryWindow: string;
  price: number;
  fabric: string;
  stretch: 'No stretch' | 'Slight stretch' | 'Natural weave';
  garmentType: GarmentType;
  img: string;
  sizes: string[];
  sizeChart: GarmentSizeChart;
  externalUrl?: string;
}

export interface FitZoneResult {
  label: string;
  detail: string;
  status: string;
  ok: boolean;
}

export interface FitEvaluation {
  size: string;
  good: boolean;
  score: number;
  verdict: string;
  verdictNote: string;
  zones: FitZoneResult[];
}

export interface ProductRecommendation {
  fitsAny: boolean;
  bestSize: string;
  bestScore: number;
  fitLabel: string;
}

export interface PlannerDay {
  dow: string;
  date: string;
  label: string;
  title: string;
  when: string;
  weather: string;
  defaultPlanned: boolean;
  plans: Array<{
    itemIds: [string, string, string];
    note: string;
  }>;
}

export interface CartItem {
  productId: string;
  size: string;
  qty: number;
}

export type PaymentMethod = 'upi' | 'card' | 'cod';

export interface OrderLineItem {
  productId: string;
  productName: string;
  store: string;
  size: string;
  qty: number;
  price: number;
  img: string;
}

export interface ActiveOrder {
  id: string;
  productId: string;
  productName: string;
  store: string;
  size: string;
  price: number;
  deliveryFee: number;
  total: number;
  fitMatchScore: number;
  tryAtDoor: boolean;
  paymentMethod: PaymentMethod;
  address: string;
  step: 1 | 2 | 3 | 4; // 1: Placed, 2: Packed, 3: Rider on the way, 4: Arrived / Try at your door
  etaMinutes: number;
  distanceKm: number;
  placedAt?: string;
  items?: OrderLineItem[];
  feedback?: 'Tight' | 'Perfect' | 'Loose';
  statusNote?: string;
  returned?: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  targetScreen?: ScreenId;
}
