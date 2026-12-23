import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_PLANNER_DAYS, INITIAL_WARDROBE, STORE_PRODUCTS, TODAY_LOOKS } from '../data/catalog';
import {
  ActiveOrder,
  AppNotification,
  BodyShape,
  CartItem,
  FitPreference,
  FitProfileState,
  OrderLineItem,
  OutfitCombination,
  OutfitStyle,
  PaymentMethod,
  ScreenId,
  StoreProduct,
  WardrobeCategory,
  WardrobeItem,
} from '../types';
import { evaluateProductFit } from '../utils/fitEngine';

interface PersistedState {
  screen: ScreenId;
  onboarded: boolean;
  profile: FitProfileState;
  wardrobe: WardrobeItem[];
  todayLookIndex: number;
  wornToday: boolean;
  plannerState: {
    selectedDay: number;
    planned: Record<number, boolean>;
    cleared: Record<number, boolean>;
    alt: Record<number, boolean>;
    assignedOutfits?: Record<number, { title: string; note: string; itemIds: string[] }>;
  };
  selectedProductId: string;
  selectedSizeByProduct: Record<string, string>;
  customProducts: StoreProduct[];
  customOutfits: OutfitCombination[];
  includeAccessories: boolean;
  likedProductIds: string[];
  traditionalSeeded?: boolean;
  shopOnlyFit: boolean;
  shopStoreFilter: 'All' | 'Kora Studio' | 'Loom & Lane';
  checkoutTryAtDoor: boolean;
  checkoutPayment: PaymentMethod;
  cart: CartItem[];
  activeOrder: ActiveOrder | null;
  orderHistory: ActiveOrder[];
  notifications: AppNotification[];
}

const STORAGE_KEY = 'vishora_app_state_v4';

const DEFAULT_STATE: PersistedState = {
  screen: 'splash',
  onboarded: false,
  profile: {
    name: '',
    address: '14th Main, Indiranagar, Bengaluru',
    heightCm: 172,
    weightKg: 68,
    bodyShape: 'Balanced',
    usualTopSize: 'M',
    usualWaistSize: '32',
    preferredStyles: ['Work & Office', 'Smart Casual'],
    fitPref: 'Regular',
    scanned: false,
    easeOffsetCm: 0,
    feedbackHistory: [],
  },
  wardrobe: INITIAL_WARDROBE,
  todayLookIndex: 0,
  wornToday: false,
  plannerState: {
    selectedDay: 0,
    planned: { 3: false, 6: false },
    cleared: {},
    alt: {},
    assignedOutfits: {},
  },
  selectedProductId: 'p-linen-shirt',
  selectedSizeByProduct: {
    'p-linen-shirt': 'M',
    'p-tapered-chinos': '32',
    'p-denim-jacket': 'M',
    'p-cotton-kurta': 'L',
    'p-straight-trousers': '32',
    'p-camp-collar': 'M',
    'p-festive-lehenga': 'M',
    'p-banarasi-saree': 'M',
    'p-anarkali-dress': 'M',
  },
  customProducts: [],
  customOutfits: [],
  includeAccessories: true,
  likedProductIds: ['p-festive-lehenga', 'p-banarasi-saree', 'p-cotton-kurta', 'p-linen-shirt'],
  traditionalSeeded: true,
  shopOnlyFit: true,
  shopStoreFilter: 'All',
  checkoutTryAtDoor: true,
  checkoutPayment: 'upi',
  cart: [],
  activeOrder: null,
  orderHistory: [
    {
      id: 'VSH-4812',
      productId: 'p-linen-shirt',
      productName: 'Linen shirt + 1 more',
      store: 'Kora Studio',
      size: 'M',
      price: 3398,
      deliveryFee: 49,
      total: 3447,
      fitMatchScore: 94,
      tryAtDoor: true,
      paymentMethod: 'upi',
      address: '14th Main, Indiranagar, Bengaluru',
      step: 4,
      etaMinutes: 0,
      distanceKm: 0,
      placedAt: '18 Dec',
      feedback: 'Perfect',
      items: [
        {
          productId: 'p-linen-shirt',
          productName: 'Linen shirt',
          store: 'Kora Studio',
          size: 'M',
          qty: 1,
          price: 1499,
          img: '/assets/linen-shirt.jpg',
        },
        {
          productId: 'p-tapered-chinos',
          productName: 'Tapered chinos',
          store: 'Loom & Lane',
          size: '32',
          qty: 1,
          price: 1899,
          img: '/assets/tapered-chinos.jpg',
        },
      ],
    },
    {
      id: 'VSH-4509',
      productId: 'p-cotton-kurta',
      productName: 'Cotton long kurta',
      store: 'Loom & Lane',
      size: 'L',
      price: 1299,
      deliveryFee: 49,
      total: 1348,
      fitMatchScore: 91,
      tryAtDoor: true,
      paymentMethod: 'upi',
      address: '14th Main, Indiranagar, Bengaluru',
      step: 4,
      etaMinutes: 0,
      distanceKm: 0,
      placedAt: '09 Dec',
      items: [
        {
          productId: 'p-cotton-kurta',
          productName: 'Cotton long kurta',
          store: 'Loom & Lane',
          size: 'L',
          qty: 1,
          price: 1299,
          img: '/assets/cotton-long-kurta.jpg',
        },
      ],
    },
  ],
  notifications: [
    {
      id: 'n-1',
      title: 'Today’s look is ready',
      body: 'Picked for 24° and clear skies ahead of your 11 am client meeting.',
      time: '8:15 am',
      read: false,
      targetScreen: 'today',
    },
    {
      id: 'n-2',
      title: 'New outfit combinations ready',
      body: 'View paired tops, bottoms, shoes, and accessories from your wardrobe.',
      time: 'Yesterday',
      read: false,
      targetScreen: 'outfits',
    },
    {
      id: 'n-3',
      title: 'Mehendi outfit planned for Saturday',
      body: 'Indigo short kurta + Ecru trousers queued in Outfit Planner.',
      time: '2d ago',
      read: true,
      targetScreen: 'planner',
    },
  ],
};

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const existingWardrobe = parsed.wardrobe ?? INITIAL_WARDROBE;
    const existingIds = new Set(existingWardrobe.map((w) => w.id));
    const missingAccessories = INITIAL_WARDROBE.filter(
      (w) => w.category === 'Accessories' && !existingIds.has(w.id)
    );
    const missingTraditional = !parsed.traditionalSeeded
      ? INITIAL_WARDROBE.filter(
          (w) => (w.category === 'Dresses' || w.id === 'w-juttis') && !existingIds.has(w.id)
        )
      : [];
    return {
      ...DEFAULT_STATE,
      ...parsed,
      traditionalSeeded: true,
      wardrobe: [...existingWardrobe, ...missingAccessories, ...missingTraditional],
      orderHistory: parsed.orderHistory ?? DEFAULT_STATE.orderHistory,
      profile: { ...DEFAULT_STATE.profile, ...(parsed.profile ?? {}) },
      plannerState: { ...DEFAULT_STATE.plannerState, ...(parsed.plannerState ?? {}) },
      // Always start on splash on fresh reload only if not onboarded, otherwise respect saved screen or today
      screen: parsed.onboarded && parsed.screen && parsed.screen !== 'splash' ? parsed.screen : 'splash',
    };
  } catch {
    return DEFAULT_STATE;
  }
}

interface AppContextValue {
  state: PersistedState;
  allProducts: StoreProduct[];
  selectedProduct: StoreProduct;
  selectedSize: string;
  productReturnScreen: ScreenId;
  cartCount: number;
  unreadNotifications: number;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  navigate: (screen: ScreenId) => void;
  completeOnboarding: (target?: ScreenId) => void;
  saveOnboardingQuiz: (answers: {
    name: string;
    heightCm: number;
    weightKg: number;
    bodyShape: BodyShape;
    usualTopSize: string;
    usualWaistSize: string;
    fitPref: FitPreference;
    preferredStyles: OutfitStyle[];
  }) => void;
  openProduct: (productId: string, size?: string, target?: 'product' | 'fit-check', returnTo?: ScreenId) => void;
  toggleLikeProduct: (productId: string) => void;
  setProductSize: (productId: string, size: string) => void;
  shuffleTodayLook: () => void;
  setTodayLookIndex: (idx: number) => void;
  toggleWearToday: () => void;
  setShopOnlyFit: (val: boolean) => void;
  setShopStoreFilter: (val: 'All' | 'Kora Studio' | 'Loom & Lane') => void;
  setIncludeAccessories: (val: boolean) => void;
  saveCustomOutfit: (outfit: Omit<OutfitCombination, 'id'>) => void;
  deleteCustomOutfit: (id: string) => void;
  wearOutfitCombo: (itemIds: string[], title: string) => void;
  addWardrobeItem: (item: {
    name: string;
    category: WardrobeCategory;
    size: string;
    img: string;
    originalImg?: string;
    bgRemoved?: boolean;
    isReference: boolean;
    chestOrWaist?: number;
    length?: number;
    colorTone?: string;
  }) => void;
  addWardrobeItems: (
    items: Array<{
      name: string;
      category: WardrobeCategory;
      size: string;
      img: string;
      originalImg?: string;
      bgRemoved?: boolean;
      isReference?: boolean;
      chestOrWaist?: number;
      length?: number;
      colorTone?: string;
    }>
  ) => void;
  toggleWardrobeReference: (id: string) => void;
  logWardrobeWear: (id: string) => void;
  updateWardrobeItem: (id: string, patch: Partial<WardrobeItem>) => void;
  deleteWardrobeItem: (id: string) => void;
  updateProfile: (patch: Partial<FitProfileState>) => void;
  setFitPreference: (pref: FitPreference) => void;
  applyBodyScan: (measurements: { chest: number; shoulder: number; waist: number; hip: number; inseam: number }) => void;
  selectPlannerDay: (dayIdx: number) => void;
  restylePlannerDay: (dayIdx: number) => void;
  clearPlannerDay: (dayIdx: number) => void;
  planPlannerDay: (dayIdx: number) => void;
  assignOutfitToDay: (dayIdx: number, outfit: { title: string; note: string; itemIds: string[] }) => void;
  tryOnTarget: { title: string; note: string; itemIds: string[] } | null;
  calendarTarget: { title: string; note: string; itemIds: string[] } | null;
  openTryOn: (outfit: { title: string; note: string; itemIds: string[] }) => void;
  closeTryOn: () => void;
  openAddToCalendar: (outfit: { title: string; note: string; itemIds: string[] }) => void;
  closeAddToCalendar: () => void;
  addCustomCheckProduct: (product: StoreProduct) => void;
  setCheckoutTryAtDoor: (val: boolean) => void;
  setCheckoutPayment: (method: PaymentMethod) => void;
  addToCart: (productId: string, size: string) => void;
  removeFromCart: (productId: string, size: string) => void;
  placeOrder: () => void;
  advanceOrderStep: () => void;
  swapOrderSize: (newSize: string) => void;
  returnOrder: (reason: string) => void;
  submitOrderFitFeedback: (feedback: 'Tight' | 'Perfect' | 'Loose') => void;
  markNotificationsRead: () => void;
  resetDemo: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadState);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [tryOnTarget, setTryOnTarget] = useState<{ title: string; note: string; itemIds: string[] } | null>(null);
  const [calendarTarget, setCalendarTarget] = useState<{ title: string; note: string; itemIds: string[] } | null>(null);
  const [productReturnScreen, setProductReturnScreen] = useState<ScreenId>('discover');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const allProducts = useMemo(
    () => [...STORE_PRODUCTS, ...state.customProducts],
    [state.customProducts]
  );

  const selectedProduct = useMemo(
    () => allProducts.find((p) => p.id === state.selectedProductId) ?? allProducts[0],
    [allProducts, state.selectedProductId]
  );

  const selectedSize =
    state.selectedSizeByProduct[selectedProduct.id] ?? selectedProduct.sizes[1] ?? selectedProduct.sizes[0];

  const unreadNotifications = state.notifications.filter((n) => !n.read).length;
  const cartCount = (state.cart ?? []).reduce((sum, item) => sum + item.qty, 0);

  const navigate = (screen: ScreenId) => {
    setState((prev) => ({ ...prev, screen }));
  };

  const completeOnboarding = (target: ScreenId = 'today') => {
    setState((prev) => ({ ...prev, onboarded: true, screen: target }));
  };

  const saveOnboardingQuiz: AppContextValue['saveOnboardingQuiz'] = (answers) => {
    const styles = answers.preferredStyles;
    let initialLookIdx = 0;
    if (styles.includes('Festive & Ethnic') && !styles.includes('Work & Office')) {
      initialLookIdx = 1;
    } else if (
      (styles.includes('Evening & Dinner') || styles.includes('Weekend & Travel')) &&
      !styles.includes('Work & Office')
    ) {
      initialLookIdx = 2;
    }

    setState((prev) => ({
      ...prev,
      onboarded: true,
      todayLookIndex: initialLookIdx,
      profile: {
        ...prev.profile,
        name: answers.name.trim() || prev.profile.name,
        heightCm: answers.heightCm,
        weightKg: answers.weightKg,
        bodyShape: answers.bodyShape,
        usualTopSize: answers.usualTopSize,
        usualWaistSize: answers.usualWaistSize,
        fitPref: answers.fitPref,
        preferredStyles: styles.length > 0 ? styles : ['Work & Office'],
        manualOverrides: undefined,
      },
      screen: 'today',
    }));
    showToast('Fit & style profile saved');
  };

  const openProduct = (
    productId: string,
    size?: string,
    target: 'product' | 'fit-check' = 'product',
    returnTo?: ScreenId
  ) => {
    setProductReturnScreen(
      returnTo ??
        (state.screen === 'discover' || state.screen === 'shop' || state.screen === 'today'
          ? state.screen
          : 'fit-check')
    );
    setState((prev) => ({
      ...prev,
      selectedProductId: productId,
      selectedSizeByProduct: size
        ? { ...prev.selectedSizeByProduct, [productId]: size }
        : prev.selectedSizeByProduct,
      screen: target,
    }));
  };

  const toggleLikeProduct = (productId: string) => {
    setState((prev) => {
      const exists = prev.likedProductIds.includes(productId);
      const next = exists
        ? prev.likedProductIds.filter((id) => id !== productId)
        : [productId, ...prev.likedProductIds];
      showToast(exists ? 'Removed from saved' : 'Saved to your wishlist');
      return { ...prev, likedProductIds: next };
    });
  };

  const setProductSize = (productId: string, size: string) => {
    setState((prev) => ({
      ...prev,
      selectedSizeByProduct: { ...prev.selectedSizeByProduct, [productId]: size },
    }));
  };

  const shuffleTodayLook = () => {
    setState((prev) => ({
      ...prev,
      todayLookIndex: (prev.todayLookIndex + 1) % TODAY_LOOKS.length,
      wornToday: false,
    }));
  };

  const setTodayLookIndex = (idx: number) => {
    setState((prev) => ({
      ...prev,
      todayLookIndex: idx % TODAY_LOOKS.length,
      wornToday: false,
    }));
  };

  const toggleWearToday = () => {
    setState((prev) => {
      const look = TODAY_LOOKS[prev.todayLookIndex % TODAY_LOOKS.length];
      const nextWorn = !prev.wornToday;
      const wardrobe = prev.wardrobe.map((item) => {
        if (!look.itemIds.includes(item.id)) return item;
        return {
          ...item,
          wears: Math.max(0, item.wears + (nextWorn ? 1 : -1)),
          lastWornDaysAgo: nextWorn ? 0 : Math.max(1, item.lastWornDaysAgo),
        };
      });
      return { ...prev, wornToday: nextWorn, wardrobe };
    });
  };

  const setShopOnlyFit = (val: boolean) => {
    setState((prev) => ({ ...prev, shopOnlyFit: val }));
  };

  const setShopStoreFilter = (val: 'All' | 'Kora Studio' | 'Loom & Lane') => {
    setState((prev) => ({ ...prev, shopStoreFilter: val }));
  };

  const setIncludeAccessories = (val: boolean) => {
    setState((prev) => ({ ...prev, includeAccessories: val }));
  };

  const saveCustomOutfit = (outfit: Omit<OutfitCombination, 'id'>) => {
    const newOutfit: OutfitCombination = {
      ...outfit,
      id: 'combo-custom-' + Date.now(),
      isCustom: true,
    };
    setState((prev) => ({
      ...prev,
      customOutfits: [newOutfit, ...(prev.customOutfits ?? [])],
    }));
    showToast(`Saved "${newOutfit.title}"`);
  };

  const deleteCustomOutfit = (id: string) => {
    setState((prev) => ({
      ...prev,
      customOutfits: (prev.customOutfits ?? []).filter((o) => o.id !== id),
    }));
    showToast('Outfit removed');
  };

  const wearOutfitCombo = (itemIds: string[], title: string) => {
    setState((prev) => ({
      ...prev,
      wardrobe: prev.wardrobe.map((item) =>
        itemIds.includes(item.id)
          ? { ...item, wears: item.wears + 1, lastWornDaysAgo: 0 }
          : item
      ),
    }));
    showToast(`Logged "${title}" for today`);
  };

  const addWardrobeItems: AppContextValue['addWardrobeItems'] = (inputs) => {
    if (inputs.length === 0) return;
    const baseTs = Date.now();
    const created: WardrobeItem[] = inputs.map((input, idx) => ({
      id: `w-${baseTs}-${idx}`,
      name: input.name.trim() || `Wardrobe item ${idx + 1}`,
      category: input.category,
      img: input.img,
      originalImg: input.originalImg,
      bgRemoved: input.bgRemoved,
      wears: 0,
      lastWornDaysAgo: 0,
      isReference: Boolean(input.isReference),
      size: input.size,
      specs:
        input.category === 'Tops'
          ? `Chest ${input.chestOrWaist ?? 104} cm · Length ${input.length ?? 74} cm`
          : input.category === 'Bottoms'
          ? `Waist ${input.chestOrWaist ?? 84} cm · Inseam ${input.length ?? 78} cm`
          : input.category === 'Dresses'
          ? `Bust ${input.chestOrWaist ?? 94} cm · Length ${input.length ?? 134} cm`
          : input.category === 'Accessories'
          ? `${input.size} · Accessory`
          : `${input.size} · Footwear`,
      chestCm:
        input.category === 'Tops' || input.category === 'Dresses'
          ? input.chestOrWaist ?? (input.category === 'Dresses' ? 94 : 104)
          : undefined,
      waistCm: input.category === 'Bottoms' ? input.chestOrWaist ?? 84 : undefined,
      lengthCm: input.length,
      colorTone: input.colorTone || 'Neutral',
      occasions: ['Everyday'],
    }));
    setState((prev) => ({
      ...prev,
      wardrobe: [...created, ...prev.wardrobe],
    }));
    showToast(
      created.length === 1
        ? `Added "${created[0].name}" to your wardrobe`
        : `Added ${created.length} pieces to your wardrobe`
    );
  };

  const addWardrobeItem: AppContextValue['addWardrobeItem'] = (input) => {
    addWardrobeItems([input]);
  };

  const toggleWardrobeReference = (id: string) => {
    setState((prev) => ({
      ...prev,
      wardrobe: prev.wardrobe.map((item) =>
        item.id === id ? { ...item, isReference: !item.isReference } : item
      ),
    }));
  };

  const logWardrobeWear = (id: string) => {
    setState((prev) => ({
      ...prev,
      wardrobe: prev.wardrobe.map((item) =>
        item.id === id ? { ...item, wears: item.wears + 1, lastWornDaysAgo: 0 } : item
      ),
    }));
    showToast('Wear logged');
  };

  const updateWardrobeItem = (id: string, patch: Partial<WardrobeItem>) => {
    setState((prev) => ({
      ...prev,
      wardrobe: prev.wardrobe.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const deleteWardrobeItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      wardrobe: prev.wardrobe.filter((item) => item.id !== id),
    }));
    showToast('Removed from wardrobe');
  };

  const updateProfile = (patch: Partial<FitProfileState>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  };

  const setFitPreference = (pref: FitPreference) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, fitPref: pref },
    }));
  };

  const applyBodyScan: AppContextValue['applyBodyScan'] = (measurements) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        scanned: true,
        scannedAt: 'Just now',
        manualOverrides: measurements,
      },
    }));
    showToast('Body scan measurements saved');
  };

  const selectPlannerDay = (dayIdx: number) => {
    setState((prev) => ({
      ...prev,
      plannerState: { ...prev.plannerState, selectedDay: dayIdx },
    }));
  };

  const restylePlannerDay = (dayIdx: number) => {
    setState((prev) => {
      const nextAssigned = { ...(prev.plannerState.assignedOutfits ?? {}) };
      delete nextAssigned[dayIdx];
      return {
        ...prev,
        plannerState: {
          ...prev.plannerState,
          assignedOutfits: nextAssigned,
          alt: { ...prev.plannerState.alt, [dayIdx]: !prev.plannerState.alt[dayIdx] },
        },
      };
    });
  };

  const clearPlannerDay = (dayIdx: number) => {
    setState((prev) => {
      const nextAssigned = { ...(prev.plannerState.assignedOutfits ?? {}) };
      delete nextAssigned[dayIdx];
      return {
        ...prev,
        plannerState: {
          ...prev.plannerState,
          assignedOutfits: nextAssigned,
          cleared: { ...prev.plannerState.cleared, [dayIdx]: true },
          planned: { ...prev.plannerState.planned, [dayIdx]: false },
        },
      };
    });
  };

  const planPlannerDay = (dayIdx: number) => {
    setState((prev) => ({
      ...prev,
      plannerState: {
        ...prev.plannerState,
        planned: { ...prev.plannerState.planned, [dayIdx]: true },
        cleared: { ...prev.plannerState.cleared, [dayIdx]: false },
      },
    }));
    showToast(`Planned ${INITIAL_PLANNER_DAYS[dayIdx].label} with AI Stylist`);
  };

  const assignOutfitToDay = (dayIdx: number, outfit: { title: string; note: string; itemIds: string[] }) => {
    setState((prev) => ({
      ...prev,
      plannerState: {
        ...prev.plannerState,
        selectedDay: dayIdx,
        planned: { ...prev.plannerState.planned, [dayIdx]: true },
        cleared: { ...prev.plannerState.cleared, [dayIdx]: false },
        assignedOutfits: {
          ...(prev.plannerState.assignedOutfits ?? {}),
          [dayIdx]: outfit,
        },
      },
    }));
    showToast(`Added "${outfit.title}" to ${INITIAL_PLANNER_DAYS[dayIdx].label}`);
  };

  const addCustomCheckProduct = (product: StoreProduct) => {
    setState((prev) => ({
      ...prev,
      customProducts: [product, ...prev.customProducts.filter((p) => p.id !== product.id)],
      selectedProductId: product.id,
      selectedSizeByProduct: {
        ...prev.selectedSizeByProduct,
        [product.id]: product.sizes[1] ?? product.sizes[0],
      },
      screen: 'fit-check',
    }));
  };

  const setCheckoutTryAtDoor = (val: boolean) => {
    setState((prev) => ({ ...prev, checkoutTryAtDoor: val }));
  };

  const setCheckoutPayment = (method: PaymentMethod) => {
    setState((prev) => ({ ...prev, checkoutPayment: method }));
  };

  const addToCart = (productId: string, size: string) => {
    setState((prev) => {
      const current = prev.cart ?? [];
      const existing = current.find((c) => c.productId === productId && c.size === size);
      const nextCart = existing
        ? current.map((c) => (c.productId === productId && c.size === size ? { ...c, qty: c.qty + 1 } : c))
        : [...current, { productId, size, qty: 1 }];
      return { ...prev, cart: nextCart };
    });
  };

  const removeFromCart = (productId: string, size: string) => {
    setState((prev) => ({
      ...prev,
      cart: (prev.cart ?? []).filter((c) => !(c.productId === productId && c.size === size)),
    }));
  };

  const placeOrder = () => {
    const bagItems =
      state.cart && state.cart.length > 0
        ? state.cart
        : [{ productId: selectedProduct.id, size: selectedSize, qty: 1 }];
    const lineItems: OrderLineItem[] = bagItems.map((c) => {
      const prod = allProducts.find((p) => p.id === c.productId) ?? selectedProduct;
      return {
        productId: prod.id,
        productName: prod.name,
        store: prod.store,
        size: c.size,
        qty: c.qty,
        price: prod.price,
        img: prod.img,
      };
    });
    const primaryItem = bagItems[0];
    const primaryProduct = allProducts.find((p) => p.id === primaryItem.productId) ?? selectedProduct;
    const evalRes = evaluateProductFit(primaryProduct, primaryItem.size, state.profile, state.wardrobe);
    const itemsTotal = bagItems.reduce((sum, c) => {
      const prod = allProducts.find((p) => p.id === c.productId);
      return sum + (prod?.price ?? 0) * c.qty;
    }, 0);
    const deliveryFee = 49;
    const total = itemsTotal + deliveryFee;
    const summaryName =
      bagItems.length > 1 ? `${primaryProduct.name} + ${bagItems.length - 1} more` : primaryProduct.name;
    const order: ActiveOrder = {
      id: 'VSH-' + Math.floor(1000 + Math.random() * 9000),
      productId: primaryProduct.id,
      productName: summaryName,
      store: primaryProduct.store,
      size: primaryItem.size,
      price: itemsTotal,
      deliveryFee,
      total,
      fitMatchScore: evalRes.score,
      tryAtDoor: state.checkoutTryAtDoor,
      paymentMethod: state.checkoutPayment,
      address: state.profile.address,
      step: 3, // Starts at "Rider on the way" matching prototype while allowing simulation!
      etaMinutes: 35,
      distanceKm: 1.4,
      placedAt: 'Today',
      items: lineItems,
    };
    const newNotif: AppNotification = {
      id: 'n-' + Date.now(),
      title: `Order ${order.id} is on the way`,
      body: `${order.productName} (${order.size}) from ${order.store} · Arriving in ~35 min.`,
      time: 'Just now',
      read: false,
      targetScreen: 'order',
    };
    setState((prev) => ({
      ...prev,
      cart: [],
      activeOrder: order,
      orderHistory: prev.activeOrder
        ? [{ ...prev.activeOrder, step: 4, etaMinutes: 0, distanceKm: 0 }, ...(prev.orderHistory ?? [])]
        : prev.orderHistory ?? [],
      notifications: [newNotif, ...prev.notifications],
      screen: 'order',
    }));
  };

  const advanceOrderStep = () => {
    setState((prev) => {
      if (!prev.activeOrder) return prev;
      const nextStep = Math.min(4, prev.activeOrder.step + 1) as 1 | 2 | 3 | 4;
      return {
        ...prev,
        activeOrder: {
          ...prev.activeOrder,
          step: nextStep,
          etaMinutes: nextStep === 4 ? 0 : Math.max(5, prev.activeOrder.etaMinutes - 15),
          distanceKm: nextStep === 4 ? 0 : 0.4,
        },
      };
    });
  };

  const swapOrderSize = (newSize: string) => {
    setState((prev) => {
      if (!prev.activeOrder) return prev;
      return {
        ...prev,
        activeOrder: {
          ...prev.activeOrder,
          size: newSize,
          statusNote: `Rider is bringing Size ${newSize} for doorstep swap.`,
        },
      };
    });
    showToast(`Swap requested for Size ${newSize}`);
  };

  const returnOrder = (reason: string) => {
    setState((prev) => {
      if (!prev.activeOrder) return prev;
      return {
        ...prev,
        activeOrder: {
          ...prev.activeOrder,
          returned: true,
          statusNote: `Returned at door (${reason}). Full refund of ₹${prev.activeOrder.total.toLocaleString('en-IN')} initiated.`,
        },
      };
    });
    showToast('Doorstep return confirmed');
  };

  const submitOrderFitFeedback = (feedback: 'Tight' | 'Perfect' | 'Loose') => {
    setState((prev) => {
      if (!prev.activeOrder) return prev;
      const order = prev.activeOrder;
      const prod = allProducts.find((p) => p.id === order.productId);
      let nextWardrobe = prev.wardrobe;
      let nextEaseOffset = prev.profile.easeOffsetCm;

      if (feedback === 'Tight') {
        nextEaseOffset = Math.min(6, Number((prev.profile.easeOffsetCm + 1.5).toFixed(1)));
      } else if (feedback === 'Loose') {
        nextEaseOffset = Math.max(-6, Number((prev.profile.easeOffsetCm - 1.5).toFixed(1)));
      } else if (feedback === 'Perfect' && prod) {
        const exists = prev.wardrobe.some(
          (w) => w.name.toLowerCase() === prod.name.toLowerCase() && w.size === order.size
        );
        if (!exists) {
          const spec = prod.sizeChart[order.size];
          const newItem: WardrobeItem = {
            id: 'w-order-' + order.id,
            name: prod.name,
            category: prod.garmentType === 'bottom' ? 'Bottoms' : 'Tops',
            img: prod.img,
            wears: 1,
            lastWornDaysAgo: 0,
            isReference: true,
            size: order.size,
            specs:
              prod.garmentType === 'bottom'
                ? `Waist ${spec?.primary ?? 84} cm · Inseam ${spec?.length ?? 78} cm`
                : `Chest ${spec?.primary ?? 104} cm · Length ${spec?.length ?? 74} cm`,
            chestCm: prod.garmentType !== 'bottom' ? spec?.primary : undefined,
            waistCm: prod.garmentType === 'bottom' ? spec?.primary : undefined,
            lengthCm: spec?.length,
            colorTone: prod.fabric,
            occasions: ['Everyday'],
          };
          nextWardrobe = [newItem, ...prev.wardrobe];
        } else {
          nextWardrobe = prev.wardrobe.map((w) =>
            w.name.toLowerCase() === prod.name.toLowerCase() ? { ...w, isReference: true } : w
          );
        }
      }

      const historyEntry = {
        productId: order.productId,
        productName: order.productName,
        size: order.size,
        feedback,
        date: 'Today',
      };

      return {
        ...prev,
        wardrobe: nextWardrobe,
        activeOrder: { ...order, feedback },
        profile: {
          ...prev.profile,
          easeOffsetCm: nextEaseOffset,
          feedbackHistory: [
            historyEntry,
            ...prev.profile.feedbackHistory.filter((f) => f.productId !== order.productId),
          ],
        },
      };
    });
  };

  const markNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const resetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
    showToast('App reset to initial state');
  };

  return (
    <AppContext.Provider
      value={{
        state,
        allProducts,
        selectedProduct,
        selectedSize,
        productReturnScreen,
        cartCount,
        unreadNotifications,
        toastMessage,
        showToast,
        navigate,
        completeOnboarding,
        saveOnboardingQuiz,
        openProduct,
        toggleLikeProduct,
        setProductSize,
        shuffleTodayLook,
        setTodayLookIndex,
        toggleWearToday,
        setShopOnlyFit,
        setShopStoreFilter,
        setIncludeAccessories,
        saveCustomOutfit,
        deleteCustomOutfit,
        wearOutfitCombo,
        addWardrobeItem,
        addWardrobeItems,
        toggleWardrobeReference,
        logWardrobeWear,
        updateWardrobeItem,
        deleteWardrobeItem,
        updateProfile,
        setFitPreference,
        applyBodyScan,
        selectPlannerDay,
        restylePlannerDay,
        clearPlannerDay,
        planPlannerDay,
        assignOutfitToDay,
        tryOnTarget,
        calendarTarget,
        openTryOn: (outfit) => setTryOnTarget(outfit),
        closeTryOn: () => setTryOnTarget(null),
        openAddToCalendar: (outfit) => setCalendarTarget(outfit),
        closeAddToCalendar: () => setCalendarTarget(null),
        addCustomCheckProduct,
        setCheckoutTryAtDoor,
        setCheckoutPayment,
        addToCart,
        removeFromCart,
        placeOrder,
        advanceOrderStep,
        swapOrderSize,
        returnOrder,
        submitOrderFitFeedback,
        markNotificationsRead,
        resetDemo,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
