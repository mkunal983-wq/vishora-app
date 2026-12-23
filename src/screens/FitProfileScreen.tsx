import React, { useEffect, useMemo, useState } from 'react';
import { BottomNav } from '../components/BottomNav';
import { OutfitFlatlayBoard } from '../components/OutfitFlatlayBoard';
import { useApp } from '../context/AppContext';
import { ActiveOrder, BodyShape, FitPreference, OrderLineItem, WardrobeItem } from '../types';
import { computeBodyMeasurements } from '../utils/fitEngine';
import { buildOutfitCombinations } from '../utils/outfitGenerator';

type ProfileSection = 'menu' | 'basics' | 'measurements' | 'look' | 'orders' | 'subscription' | 'settings';
type SubscriptionTier = 'free' | 'plus' | 'atelier';
type BillingCycle = 'monthly' | 'annual';

interface ProfilePrefs {
  plan: SubscriptionTier;
  billing: BillingCycle;
  unitSystem: 'metric' | 'imperial';
  dailyLookAlerts: boolean;
  deliveryAlerts: boolean;
  seasonalDropAlerts: boolean;
  keepPhotosLocalOnly: boolean;
}

const PREFS_STORAGE_KEY = 'vishora_profile_prefs_v1';
const CUSTOM_TRYON_PHOTO_KEY = 'vishora_tryon_photo_v1';

const DEFAULT_PREFS: ProfilePrefs = {
  plan: 'plus',
  billing: 'monthly',
  unitSystem: 'metric',
  dailyLookAlerts: true,
  deliveryAlerts: true,
  seasonalDropAlerts: false,
  keepPhotosLocalOnly: true,
};

function loadPrefs(): ProfilePrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<ProfilePrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

const PLAN_DETAILS: Array<{
  id: SubscriptionTier;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  features: string[];
}> = [
  {
    id: 'free',
    name: 'Vishora Free',
    tagline: 'Essential wardrobe & fit sizing',
    monthlyPrice: 0,
    annualPrice: 0,
    features: ['Up to 30 wardrobe items', 'Basic fit score check', 'Standard outfit combinations'],
  },
  {
    id: 'plus',
    name: 'Vishora Plus',
    tagline: 'Smart daily styling & studio try-on',
    monthlyPrice: 299,
    annualPrice: 239,
    features: [
      'Unlimited AI wardrobe & outfit combos',
      'Real-photo & custom selfie Virtual Try-On',
      'Receipt, mirror selfie & full-look AI scanner',
      'Priority 60-min Try-at-Door delivery',
    ],
  },
  {
    id: 'atelier',
    name: 'Atelier Pro',
    tagline: 'Personal stylist & concierge alterations',
    monthlyPrice: 799,
    annualPrice: 639,
    features: [
      'Everything in Vishora Plus',
      'Complimentary doorstep tailoring & fit swap',
      'Early access to Festive & Designer drops',
      'Calendar trip packing & weather stylist',
    ],
  },
];

const SECTION_SEQUENCE: Array<{ id: Exclude<ProfileSection, 'menu'>; num: string; label: string }> = [
  { id: 'basics', num: '01', label: 'Basic Details' },
  { id: 'measurements', num: '02', label: 'Measurements' },
  { id: 'look', num: '03', label: 'My Look' },
  { id: 'orders', num: '04', label: 'My Orders' },
  { id: 'subscription', num: '05', label: 'Subscription' },
  { id: 'settings', num: '06', label: 'Settings' },
];

export const FitProfileScreen: React.FC = () => {
  const {
    state,
    allProducts,
    cartCount,
    unreadNotifications,
    navigate,
    openProduct,
    addToCart,
    openTryOn,
    openAddToCalendar,
    updateProfile,
    setFitPreference,
    applyBodyScan,
    toggleWardrobeReference,
    resetDemo,
    showToast,
  } = useApp();

  const [activeSection, setActiveSection] = useState<ProfileSection>('menu');
  const [showScanner, setShowScanner] = useState(false);
  const [scanStage, setScanStage] = useState<'front' | 'side' | 'processing' | 'done'>('front');
  const [editingMeasurements, setEditingMeasurements] = useState(false);
  const [prefs, setPrefs] = useState<ProfilePrefs>(loadPrefs);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore quota errors
    }
  }, [prefs]);

  const resolveOrderItems = (order: ActiveOrder): OrderLineItem[] => {
    if (order.items && order.items.length > 0) return order.items;
    const prod = allProducts.find((p) => p.id === order.productId);
    return [
      {
        productId: order.productId,
        productName: order.productName,
        store: order.store,
        size: order.size,
        qty: 1,
        price: order.price,
        img: prod?.img ?? '/assets/linen-shirt.jpg',
      },
    ];
  };

  const getOrderStatusLabel = (order: ActiveOrder): string => {
    if (order.returned) return 'Returned';
    if (order.step === 4) return order.placedAt && order.placedAt !== 'Today' ? 'Delivered' : 'At your door';
    if (order.step === 3) return `Arriving in ~${order.etaMinutes} min`;
    if (order.step === 2) return 'Packed at store';
    return 'Order placed';
  };

  const currentOrderItems = state.activeOrder ? resolveOrderItems(state.activeOrder) : [];
  const pastOrders = state.orderHistory ?? [];

  const body = computeBodyMeasurements(state.profile);
  const referencePieces = state.wardrobe.filter((w) => w.isReference);
  const activePlan = PLAN_DETAILS.find((p) => p.id === prefs.plan) ?? PLAN_DETAILS[1];
  const byId = useMemo(() => new Map(state.wardrobe.map((w) => [w.id, w])), [state.wardrobe]);
  const myLooks = useMemo(
    () => buildOutfitCombinations(state.wardrobe, state.profile.preferredStyles, state.customOutfits ?? []),
    [state.wardrobe, state.profile.preferredStyles, state.customOutfits]
  );

  const formatLength = (cm: number) => {
    if (prefs.unitSystem === 'imperial') {
      return `${(cm / 2.54).toFixed(1)} in`;
    }
    return `${cm} cm`;
  };

  const formatHeightDisplay = (cm: number) => {
    if (prefs.unitSystem === 'imperial') {
      const totalIn = Math.round(cm / 2.54);
      return `${Math.floor(totalIn / 12)}'${totalIn % 12}"`;
    }
    return `${cm} cm`;
  };

  const formatWeightDisplay = (kg: number) => {
    if (prefs.unitSystem === 'imperial') {
      return `${Math.round(kg * 2.2046)} lbs`;
    }
    return `${kg} kg`;
  };

  const handleHeightChange = (val: string) => {
    const n = Number(val);
    if (!Number.isNaN(n)) {
      updateProfile({ heightCm: n, manualOverrides: undefined, scanned: false });
    }
  };

  const handleWeightChange = (val: string) => {
    const n = Number(val);
    if (!Number.isNaN(n)) {
      updateProfile({ weightKg: n, manualOverrides: undefined, scanned: false });
    }
  };

  const runScanCapture = () => {
    if (scanStage === 'front') {
      setScanStage('side');
    } else if (scanStage === 'side') {
      setScanStage('processing');
      setTimeout(() => {
        const computed = computeBodyMeasurements({ ...state.profile, manualOverrides: undefined });
        applyBodyScan({
          chest: computed.chest,
          shoulder: computed.shoulder,
          waist: computed.waist - 1,
          hip: computed.hip,
          inseam: computed.inseam,
        });
        setScanStage('done');
      }, 1100);
    }
  };

  const renderSectionIcon = (id: Exclude<ProfileSection, 'menu'>) => {
    const common = {
      width: 18,
      height: 18,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.8,
      strokeLinecap: 'round' as const,
      strokeLinejoin: 'round' as const,
    };
    if (id === 'basics') {
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20c1.5-3.5 4.2-5 7-5s5.5 1.5 7 5" />
        </svg>
      );
    }
    if (id === 'measurements') {
      return (
        <svg {...common}>
          <path d="M3 8h18v8H3z" />
          <path d="M7 8v3M11 8v4M15 8v3M19 8v4" />
        </svg>
      );
    }
    if (id === 'look') {
      return (
        <svg {...common}>
          <path d="M12 3a2 2 0 0 1 2 2c0 .9-.6 1.6-1.4 1.9L12 8l8.5 5.3a1 1 0 0 1-.5 1.9H4a1 1 0 0 1-.5-1.9L12 8" />
          <path d="M6 15.2V19h12v-3.8" />
        </svg>
      );
    }
    if (id === 'subscription') {
      return (
        <svg {...common}>
          <path d="M12 3l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.1l5.8-.8z" />
        </svg>
      );
    }
    if (id === 'orders') {
      return (
        <svg {...common}>
          <path d="M6 7h12l1 13H5L6 7z" />
          <path d="M9 7a3 3 0 0 1 6 0" />
        </svg>
      );
    }
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.41 1.09H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    );
  };

  const menuGroups: Array<{
    groupLabel: string;
    items: Array<{
      id: Exclude<ProfileSection, 'menu'>;
      title: string;
      badge?: string;
    }>;
  }> = [
    {
      groupLabel: 'Fit & Identity',
      items: [
        {
          id: 'basics',
          title: 'Basic Details',
        },
        {
          id: 'measurements',
          title: 'Body Measurements',
          badge: state.profile.scanned ? 'Scanned' : 'Estimated',
        },
        {
          id: 'look',
          title: 'My Look',
        },
      ],
    },
    {
      groupLabel: 'Shopping & Membership',
      items: [
        {
          id: 'orders',
          title: 'My Orders',
          badge: state.activeOrder ? 'Live order' : cartCount > 0 ? `${cartCount} in bag` : undefined,
        },
        {
          id: 'subscription',
          title: 'Subscription & Plans',
          badge: prefs.plan === 'free' ? 'Upgrade' : 'Active',
        },
      ],
    },
    {
      groupLabel: 'Preferences',
      items: [
        {
          id: 'settings',
          title: 'Settings & Privacy',
        },
      ],
    },
  ];

  const currentIdx = SECTION_SEQUENCE.findIndex((s) => s.id === activeSection);
  const currentMeta = currentIdx >= 0 ? SECTION_SEQUENCE[currentIdx] : null;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#EFE7E0', color: '#201915' }}>
      <div
        className="screen-scroll"
        style={{
          paddingBottom: 104,
          background: 'linear-gradient(180deg, #261D19 0px, #261D19 138px, #4A3C34 205px, #EFE7E0 300px)',
          backgroundAttachment: 'local',
        }}
      >
        {/* Clean Compact Header */}
        <header style={{ padding: '26px 20px 0', display: 'flex', alignItems: 'center', gap: 14 }}>
          {activeSection !== 'menu' ? (
            <button
              type="button"
              onClick={() => setActiveSection('menu')}
              aria-label="Back to Profile menu"
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                border: '1px solid rgba(234, 199, 166, 0.35)',
                background: 'rgba(255,255,255,0.1)',
                color: '#FFFFFF',
                fontSize: 18,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              ←
            </button>
          ) : (
            <div
              aria-hidden="true"
              className="v-btn-champagne"
              style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-serif)',
                fontSize: 24,
                fontWeight: 600,
                flexShrink: 0,
              }}
            >
              {(state.profile.name[0] || 'V').toUpperCase()}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1, minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: 24, lineHeight: 1.2, fontWeight: 700, color: '#FFFFFF' }}>
              {currentMeta ? currentMeta.label : state.profile.name || 'Your Profile'}
            </h1>
            <div style={{ fontSize: 13, color: '#E2D7CE', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentMeta
                ? `Step ${currentMeta.num} of 06 · Profile`
                : `${formatHeightDisplay(state.profile.heightCm)} · ${state.profile.bodyShape} · ${state.profile.fitPref} fit`}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveSection('subscription')}
            className="v-btn-champagne"
            style={{
              border: 'none',
              borderRadius: 14,
              padding: '6px 11px',
              fontSize: 11,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {activePlan.id === 'atelier' ? 'Atelier' : activePlan.id === 'plus' ? 'Plus' : 'Free'}
          </button>
        </header>

        {/* Sequence pill strip when viewing a sub-section */}
        {activeSection !== 'menu' && (
          <div
            style={{
              margin: '16px 20px 0',
              display: 'flex',
              gap: 6,
              overflowX: 'auto',
              paddingBottom: 2,
            }}
          >
            {SECTION_SEQUENCE.map((sec) => {
              const on = sec.id === activeSection;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  style={{
                    border: 'none',
                    borderRadius: 14,
                    padding: '7px 11px',
                    fontSize: 11.5,
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    background: on ? '#EAC7A6' : 'rgba(255,255,255,0.12)',
                    color: on ? '#201915' : '#EFE7E0',
                    flexShrink: 0,
                  }}
                >
                  {sec.num} · {sec.label}
                </button>
              );
            })}
          </div>
        )}

        {/* PROFILE MENU HUB (Luxury Grouped Sections) */}
        {activeSection === 'menu' && (
          <>
            {/* Clean Unified Stat Strip */}
            <section
              className="v-card"
              style={{
                margin: '18px 20px 0',
                padding: '14px 4px',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                textAlign: 'center',
              }}
            >
              <button
                type="button"
                onClick={() => navigate('wardrobe')}
                style={{
                  border: 'none',
                  borderRight: '1px solid #EAE0D6',
                  background: 'transparent',
                  padding: '4px 6px',
                  color: '#201915',
                }}
              >
                <div style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.2 }}>{state.wardrobe.length}</div>
                <div style={{ fontSize: 11, color: '#6F6158', fontWeight: 500, marginTop: 2 }}>Wardrobe</div>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('measurements')}
                style={{
                  border: 'none',
                  borderRight: '1px solid #EAE0D6',
                  background: 'transparent',
                  padding: '4px 6px',
                  color: '#201915',
                }}
              >
                <div style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.2 }}>{body.chest} / {body.waist}</div>
                <div style={{ fontSize: 11, color: '#6F6158', fontWeight: 500, marginTop: 2 }}>Chest / Waist</div>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('look')}
                style={{
                  border: 'none',
                  background: 'transparent',
                  padding: '4px 6px',
                  color: '#201915',
                }}
              >
                <div style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.2 }}>{myLooks.length}</div>
                <div style={{ fontSize: 11, color: '#6F6158', fontWeight: 500, marginTop: 2 }}>My Looks</div>
              </button>
            </section>

            {/* Professionally Grouped Menu Cards */}
            <div style={{ margin: '18px 20px 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
              {menuGroups.map((group) => (
                <div key={group.groupLabel} style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <div
                    style={{
                      paddingLeft: 6,
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: '0.09em',
                      textTransform: 'uppercase',
                      color: '#7A685D',
                    }}
                  >
                    {group.groupLabel}
                  </div>
                  <div
                    className="v-card-soft"
                    style={{
                      padding: 0,
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    {group.items.map((item, idx) => (
                      <React.Fragment key={item.id}>
                        <button
                          type="button"
                          onClick={() => setActiveSection(item.id)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            padding: '14px 16px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 13,
                            textAlign: 'left',
                            color: '#201915',
                            width: '100%',
                          }}
                        >
                          <div
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: 11,
                              background: '#EFE7E0',
                              color: '#3D2F27',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {renderSectionIcon(item.id)}
                          </div>

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: 15,
                                fontWeight: 600,
                                letterSpacing: '-0.01em',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {item.title}
                            </div>
                          </div>

                          {item.badge && (
                            <span
                              className="v-btn-champagne"
                              style={{
                                fontSize: 10.5,
                                fontWeight: 700,
                                borderRadius: 10,
                                padding: '4px 9px',
                                flexShrink: 0,
                              }}
                            >
                              {item.badge}
                            </span>
                          )}

                          <svg
                            aria-hidden="true"
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#9B897E"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            style={{ flexShrink: 0 }}
                          >
                            <path d="M9 18l6-6-6-6" />
                          </svg>
                        </button>
                        {idx < group.items.length - 1 && (
                          <div style={{ height: 1, background: '#ECE2D8', marginLeft: 65 }} />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <p style={{ margin: '14px 24px 0', fontSize: 11.5, lineHeight: 1.5, color: '#7A685D', textAlign: 'center' }}>
              Body scans &amp; Try-On photos stay private on your device.
            </p>
          </>
        )}

        {/* SECTION 01: BASIC DETAILS */}
        {activeSection === 'basics' && (
          <section className="v-card" style={{ margin: '18px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 15 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Basic details</h2>
              <button
                type="button"
                onClick={() => navigate('onboarding')}
                style={{ border: 'none', background: 'transparent', fontSize: 12, fontWeight: 700, color: '#8C5B42' }}
              >
                Retake quiz
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="fp-name" style={{ fontSize: 12, fontWeight: 500, color: '#6F6158' }}>
                Your name
              </label>
              <input
                id="fp-name"
                type="text"
                placeholder="Enter your name"
                value={state.profile.name}
                onChange={(e) => updateProfile({ name: e.target.value })}
                style={{
                  width: '100%',
                  minWidth: 0,
                  height: 46,
                  padding: '0 14px',
                  border: 'none',
                  borderRadius: 14,
                  background: '#EFE7E0',
                  color: '#201915',
                  fontSize: 15,
                  fontWeight: 600,
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="fp-height" style={{ fontSize: 12, fontWeight: 500, color: '#6F6158' }}>
                  Height (cm) {prefs.unitSystem === 'imperial' ? `· ${formatHeightDisplay(state.profile.heightCm)}` : ''}
                </label>
                <input
                  id="fp-height"
                  type="number"
                  inputMode="numeric"
                  value={state.profile.heightCm}
                  onChange={(e) => handleHeightChange(e.target.value)}
                  style={{
                    width: '100%',
                    height: 48,
                    padding: '0 14px',
                    border: 'none',
                    borderRadius: 15,
                    background: '#EFE7E0',
                    color: '#201915',
                    fontSize: 17,
                    fontWeight: 700,
                  }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="fp-weight" style={{ fontSize: 12, fontWeight: 500, color: '#6F6158' }}>
                  Weight (kg) {prefs.unitSystem === 'imperial' ? `· ${formatWeightDisplay(state.profile.weightKg)}` : ''}
                </label>
                <input
                  id="fp-weight"
                  type="number"
                  inputMode="numeric"
                  value={state.profile.weightKg}
                  onChange={(e) => handleWeightChange(e.target.value)}
                  style={{
                    width: '100%',
                    height: 48,
                    padding: '0 14px',
                    border: 'none',
                    borderRadius: 15,
                    background: '#EFE7E0',
                    color: '#201915',
                    fontSize: 17,
                    fontWeight: 700,
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 500, color: '#6F6158' }}>Usual top size</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, background: '#EFE7E0', padding: 4, borderRadius: 14 }}>
                  {['S', 'M', 'L', 'XL'].map((sz) => {
                    const on = sz === state.profile.usualTopSize;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => updateProfile({ usualTopSize: sz })}
                        className={on ? 'v-btn-dark' : undefined}
                        style={{
                          minHeight: 34,
                          border: 'none',
                          borderRadius: 10,
                          background: on ? undefined : 'transparent',
                          color: on ? '#FFFFFF' : '#5A4C44',
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 500, color: '#6F6158' }}>Usual waist</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, background: '#EFE7E0', padding: 4, borderRadius: 14 }}>
                  {['28', '30', '32', '34'].map((w) => {
                    const on = w === state.profile.usualWaistSize;
                    return (
                      <button
                        key={w}
                        type="button"
                        onClick={() => updateProfile({ usualWaistSize: w })}
                        className={on ? 'v-btn-dark' : undefined}
                        style={{
                          minHeight: 34,
                          border: 'none',
                          borderRadius: 10,
                          background: on ? undefined : 'transparent',
                          color: on ? '#FFFFFF' : '#5A4C44',
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {w}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: '#6F6158' }}>Body shape</div>
              <div style={{ padding: 5, borderRadius: 18, background: '#EFE7E0', display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 4 }}>
                {(['Lean', 'Athletic', 'Balanced', 'Broad'] as BodyShape[]).map((shape) => {
                  const on = shape === (state.profile.bodyShape ?? 'Balanced');
                  return (
                    <button
                      key={shape}
                      type="button"
                      onClick={() => updateProfile({ bodyShape: shape, manualOverrides: undefined })}
                      aria-pressed={on}
                      className={on ? 'shine soft v-btn-dark' : undefined}
                      style={{
                        minHeight: 40,
                        border: 'none',
                        borderRadius: 14,
                        background: on ? undefined : 'transparent',
                        color: on ? '#FFFFFF' : '#5A4C44',
                        fontSize: 12,
                        fontWeight: on ? 600 : 500,
                      }}
                    >
                      {shape}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: '#6F6158' }}>How you like clothes to fit</div>
              <div style={{ padding: 5, borderRadius: 18, background: '#EFE7E0', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 4 }}>
                {(['Slim', 'Regular', 'Relaxed'] as FitPreference[]).map((label) => {
                  const on = label === state.profile.fitPref;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setFitPreference(label)}
                      aria-pressed={on}
                      className={on ? 'shine soft v-btn-dark' : undefined}
                      style={{
                        minHeight: 42,
                        border: 'none',
                        borderRadius: 14,
                        background: on ? undefined : 'transparent',
                        color: on ? '#FFFFFF' : '#5A4C44',
                        fontSize: 13.5,
                        fontWeight: on ? 600 : 500,
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ fontSize: 12, color: '#6F6158', paddingTop: 4, borderTop: '1px solid #E8DED5' }}>
              Preferred styles: <strong style={{ color: '#201915' }}>{(state.profile.preferredStyles ?? ['Work & Office']).join(', ')}</strong>
            </div>

            <button
              type="button"
              onClick={() => setActiveSection('measurements')}
              className="shine v-btn-dark"
              style={{ minHeight: 48, borderRadius: 24, fontSize: 14, fontWeight: 600 }}
            >
              Next: Measurements &amp; Scan →
            </button>
          </section>
        )}

        {/* SECTION 02: MEASUREMENTS, BODY SCAN & REFERENCE PIECES */}
        {activeSection === 'measurements' && (
          <>
            <section className="v-card-soft" style={{ margin: '18px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Body measurements</h2>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setEditingMeasurements((v) => !v)}
                    style={{ border: 'none', background: 'transparent', fontSize: 12, fontWeight: 600, color: '#8C5B42' }}
                  >
                    {editingMeasurements ? 'Done' : 'Edit'}
                  </button>
                  <div
                    className="v-btn-champagne"
                    style={{ fontSize: 12, fontWeight: 600, borderRadius: 10, padding: '4px 10px' }}
                  >
                    {state.profile.scanned ? 'Scanned' : 'Estimated'}
                  </div>
                </div>
              </div>

              {([
                ['chest', 'Chest', body.chest],
                ['shoulder', 'Shoulder', body.shoulder],
                ['waist', 'Waist', body.waist],
                ['hip', 'Hip', body.hip],
                ['inseam', 'Inseam', body.inseam],
              ] as const).map(([key, label, val], idx, arr) => (
                <div
                  key={key}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 0',
                    borderBottom: idx < arr.length - 1 ? '1px solid #E8DED5' : 'none',
                    fontSize: 14,
                  }}
                >
                  <span>{label}</span>
                  {editingMeasurements ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="number"
                        value={val}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          if (!Number.isNaN(n)) {
                            updateProfile({
                              manualOverrides: { ...(state.profile.manualOverrides ?? {}), [key]: n },
                            });
                          }
                        }}
                        style={{
                          width: 64,
                          height: 32,
                          borderRadius: 8,
                          border: 'none',
                          background: '#EFE7E0',
                          textAlign: 'right',
                          padding: '0 8px',
                          fontWeight: 700,
                        }}
                      />
                      <span style={{ fontSize: 12, color: '#6F6158' }}>cm</span>
                    </div>
                  ) : (
                    <span style={{ fontWeight: 700 }}>{formatLength(val)}</span>
                  )}
                </div>
              ))}

              <p style={{ margin: '4px 0 10px', fontSize: 12.5, lineHeight: 1.5, color: '#6F6158' }}>
                {state.profile.scanned
                  ? 'Calibrated from your two-photo scan. Accurate to within a few centimetres.'
                  : 'Estimated from your height and weight. A two-photo scan refines these values locally.'}
              </p>

              <button
                type="button"
                onClick={() => {
                  setScanStage('front');
                  setShowScanner(true);
                }}
                className="shine v-btn-dark"
                style={{
                  minHeight: 50,
                  borderRadius: 25,
                  fontSize: 14.5,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                }}
              >
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
                {state.profile.scanned ? 'Rescan with camera' : 'Scan with camera'}
              </button>
            </section>

            <section className="v-card-soft" style={{ margin: '14px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Reference pieces</h2>
              {referencePieces.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: '#6F6158' }}>
                  No reference pieces selected yet. Pick well-fitting garments from your wardrobe.
                </p>
              ) : (
                referencePieces.map((item) => (
                  <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 54, height: 64, borderRadius: 12, overflow: 'hidden', flexShrink: 0 }}>
                      <img src={item.img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </div>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>
                        {item.name} · {item.size}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#6F6158' }}>{item.specs}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        toggleWardrobeReference(item.id);
                        showToast(`Removed ${item.name} from reference pieces`);
                      }}
                      style={{ border: 'none', background: '#EFE7E0', borderRadius: 12, padding: '6px 10px', fontSize: 11, fontWeight: 600, color: '#5A4C44' }}
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
              <button
                type="button"
                onClick={() => navigate('wardrobe')}
                className="v-btn-champagne"
                style={{ minHeight: 44, borderRadius: 22, fontSize: 13.5, fontWeight: 600 }}
              >
                Manage in Wardrobe
              </button>
            </section>

            {state.profile.feedbackHistory.length > 0 && (
              <section className="v-card-soft" style={{ margin: '14px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Fit learning</h2>
                {state.profile.feedbackHistory.map((f) => (
                  <div key={f.productId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span>
                      {f.productName} ({f.size})
                    </span>
                    <span style={{ fontWeight: 700, color: '#8C5B42' }}>{f.feedback}</span>
                  </div>
                ))}
              </section>
            )}
          </>
        )}

        {/* SECTION 03: SUBSCRIPTION & MEMBERSHIP PLANS */}
        {activeSection === 'subscription' && (
          <div style={{ margin: '18px 20px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <section
              style={{
                borderRadius: 22,
                padding: '18px',
                background: 'linear-gradient(135deg, #2C211C 0%, #4A382F 100%)',
                color: '#FFFFFF',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                boxShadow: '0 10px 26px rgba(24, 18, 14, 0.2)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#EAC7A6', fontWeight: 700 }}>
                  Current Membership
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    background: 'rgba(234, 199, 166, 0.2)',
                    color: '#EAC7A6',
                    padding: '4px 10px',
                    borderRadius: 10,
                  }}
                >
                  Active
                </span>
              </div>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: 26, fontWeight: 600 }}>
                {activePlan.name}
              </div>
              <div style={{ fontSize: 12.5, color: '#E2D7CE' }}>{activePlan.tagline}</div>
            </section>

            {/* Billing Cycle Switch */}
            <div style={{ padding: 4, borderRadius: 16, background: '#E4D8CC', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
              {(['monthly', 'annual'] as BillingCycle[]).map((cycle) => {
                const on = prefs.billing === cycle;
                return (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() => setPrefs((prev) => ({ ...prev, billing: cycle }))}
                    className={on ? 'v-btn-dark' : undefined}
                    style={{
                      minHeight: 38,
                      border: 'none',
                      borderRadius: 12,
                      background: on ? undefined : 'transparent',
                      color: on ? '#FFFFFF' : '#4A3C34',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {cycle === 'monthly' ? 'Monthly billing' : 'Annual (Save 20%)'}
                  </button>
                );
              })}
            </div>

            {PLAN_DETAILS.map((plan) => {
              const isCurrent = prefs.plan === plan.id;
              const price = prefs.billing === 'annual' ? plan.annualPrice : plan.monthlyPrice;
              return (
                <section
                  key={plan.id}
                  className="v-card-soft"
                  style={{
                    padding: 16,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    border: isCurrent ? '2px solid #2C211C' : '1px solid rgba(32, 25, 21, 0.06)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700 }}>{plan.name}</div>
                      <div style={{ fontSize: 12, color: '#6F6158' }}>{plan.tagline}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 18, fontWeight: 700 }}>
                        {price === 0 ? 'Free' : `₹${price}`}
                      </div>
                      {price > 0 && <div style={{ fontSize: 10.5, color: '#6F6158' }}>per month</div>}
                    </div>
                  </div>

                  <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5, color: '#4A3C34' }}>
                    {plan.features.map((feat) => (
                      <li key={feat}>{feat}</li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => {
                      setPrefs((prev) => ({ ...prev, plan: plan.id }));
                      showToast(`Switched to ${plan.name}`);
                    }}
                    className={isCurrent ? 'v-btn-champagne' : 'shine v-btn-dark'}
                    style={{
                      minHeight: 42,
                      borderRadius: 21,
                      fontSize: 13,
                      fontWeight: 700,
                      opacity: isCurrent ? 0.92 : 1,
                    }}
                  >
                    {isCurrent ? '✓ Current plan' : `Switch to ${plan.name}`}
                  </button>
                </section>
              );
            })}
          </div>
        )}

        {/* SECTION 03: MY LOOK */}
        {activeSection === 'look' && (
          <div style={{ margin: '18px 20px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <section className="v-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Style signature</h2>
                <button
                  type="button"
                  onClick={() => navigate('onboarding')}
                  style={{ border: 'none', background: 'transparent', fontSize: 12, fontWeight: 700, color: '#8C5B42' }}
                >
                  Edit styles
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {(state.profile.preferredStyles ?? ['Smart Casual']).map((st) => (
                  <span
                    key={st}
                    className="v-btn-champagne"
                    style={{ fontSize: 11.5, fontWeight: 600, borderRadius: 12, padding: '5px 10px' }}
                  >
                    {st}
                  </span>
                ))}
              </div>
            </section>

            {myLooks.slice(0, 2).map((combo) => {
              const comboItems = combo.itemIds
                .map((id) => byId.get(id))
                .filter((x): x is WardrobeItem => Boolean(x));
              return (
                <section key={combo.id} className="v-card-soft" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: 14.5, fontWeight: 700 }}>{combo.title}</div>
                    <span style={{ fontSize: 11, fontWeight: 600, color: '#8C5B42' }}>{combo.style}</span>
                  </div>
                  <OutfitFlatlayBoard items={comboItems} compact />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => openTryOn({ title: combo.title, note: combo.note, itemIds: combo.itemIds })}
                      className="v-btn-dark"
                      style={{ minHeight: 38, borderRadius: 19, fontSize: 12.5, fontWeight: 600 }}
                    >
                      Try on
                    </button>
                    <button
                      type="button"
                      onClick={() => openAddToCalendar({ title: combo.title, note: combo.note, itemIds: combo.itemIds })}
                      className="v-btn-champagne"
                      style={{ minHeight: 38, borderRadius: 19, fontSize: 12.5, fontWeight: 600 }}
                    >
                      Add to calendar
                    </button>
                  </div>
                </section>
              );
            })}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                onClick={() => navigate('outfits')}
                className="shine v-btn-dark"
                style={{ minHeight: 46, borderRadius: 23, fontSize: 13.5, fontWeight: 600 }}
              >
                All Looks ({myLooks.length})
              </button>
              <button
                type="button"
                onClick={() => navigate('planner')}
                className="v-btn-champagne"
                style={{ minHeight: 46, borderRadius: 23, fontSize: 13.5, fontWeight: 600 }}
              >
                Outfit Calendar
              </button>
            </div>
          </div>
        )}

        {/* SECTION 04: MY ORDERS & DELIVERY ADDRESS */}
        {activeSection === 'orders' && (
          <div style={{ margin: '18px 20px 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* 1. Current Active Order */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div
                style={{
                  paddingLeft: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.09em',
                  textTransform: 'uppercase',
                  color: '#7A685D',
                }}
              >
                Current Order
              </div>

              {state.activeOrder ? (
                <section className="v-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 14.5, fontWeight: 700 }}>{state.activeOrder.id}</div>
                      <div style={{ fontSize: 11.5, color: '#6F6158' }}>
                        {state.activeOrder.placedAt ?? 'Today'} · {state.activeOrder.tryAtDoor ? 'Try-at-Door' : 'Standard'}
                      </div>
                    </div>
                    <span
                      className={state.activeOrder.returned ? undefined : 'v-btn-champagne'}
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        borderRadius: 10,
                        padding: '5px 10px',
                        background: state.activeOrder.returned ? '#F7E1D9' : undefined,
                        color: state.activeOrder.returned ? '#8E3920' : '#201915',
                      }}
                    >
                      {getOrderStatusLabel(state.activeOrder)}
                    </span>
                  </div>

                  {/* Step progress bar */}
                  {!state.activeOrder.returned && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
                      {[1, 2, 3, 4].map((s) => (
                        <div
                          key={s}
                          style={{
                            height: 4,
                            borderRadius: 2,
                            background: s <= (state.activeOrder?.step ?? 1) ? '#261D19' : '#E5D8CC',
                          }}
                        />
                      ))}
                    </div>
                  )}

                  {/* Items inside current order */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {currentOrderItems.map((item, idx) => (
                      <div
                        key={`${item.productId}-${item.size}-${idx}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                          paddingTop: idx > 0 ? 10 : 0,
                          borderTop: idx > 0 ? '1px solid #ECE2D8' : 'none',
                        }}
                      >
                        <img
                          src={item.img}
                          alt={item.productName}
                          style={{ width: 52, height: 64, borderRadius: 12, objectFit: 'cover', flexShrink: 0 }}
                        />
                        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <div style={{ fontSize: 14, fontWeight: 700 }}>{item.productName}</div>
                          <div style={{ fontSize: 12, color: '#6F6158' }}>
                            {item.store} · Size {item.size} · Qty {item.qty}
                          </div>
                        </div>
                        <div style={{ fontSize: 14, fontWeight: 700, flexShrink: 0 }}>
                          ₹{(item.price * item.qty).toLocaleString('en-IN')}
                        </div>
                      </div>
                    ))}
                  </div>

                  {state.activeOrder.statusNote && (
                    <div style={{ fontSize: 12, color: '#8C5B42', background: '#F6ECE2', padding: '8px 10px', borderRadius: 10 }}>
                      {state.activeOrder.statusNote}
                    </div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: 10,
                      borderTop: '1px solid #ECE2D8',
                    }}
                  >
                    <div style={{ fontSize: 13, color: '#6F6158' }}>
                      Total paid: <strong style={{ color: '#201915' }}>₹{state.activeOrder.total.toLocaleString('en-IN')}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('order')}
                      className="shine v-btn-dark"
                      style={{ minHeight: 38, padding: '0 16px', borderRadius: 19, fontSize: 12.5, fontWeight: 600 }}
                    >
                      Track order
                    </button>
                  </div>
                </section>
              ) : (
                <section className="v-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>No active delivery right now</div>
                  <div style={{ fontSize: 12.5, color: '#6F6158' }}>
                    {cartCount > 0
                      ? `You have ${cartCount} item(s) ready in your bag.`
                      : 'Order from local stores with 60–90 min Try-at-Door delivery.'}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: cartCount > 0 ? '1fr 1fr' : '1fr', gap: 8 }}>
                    {cartCount > 0 && (
                      <button
                        type="button"
                        onClick={() => navigate('checkout')}
                        className="shine v-btn-dark"
                        style={{ minHeight: 42, borderRadius: 21, fontSize: 13, fontWeight: 600 }}
                      >
                        Checkout Bag ({cartCount})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate('shop')}
                      className={cartCount > 0 ? 'v-btn-champagne' : 'shine v-btn-dark'}
                      style={{ minHeight: 42, borderRadius: 21, fontSize: 13, fontWeight: 600 }}
                    >
                      Browse Store
                    </button>
                  </div>
                </section>
              )}
            </div>

            {/* 2. What You Have Ordered (Past Orders) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div
                style={{
                  paddingLeft: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.09em',
                  textTransform: 'uppercase',
                  color: '#7A685D',
                }}
              >
                Previously Ordered ({pastOrders.length})
              </div>

              {pastOrders.map((ord) => {
                const items = resolveOrderItems(ord);
                return (
                  <section key={ord.id} className="v-card-soft" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 11 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 700 }}>{ord.id}</div>
                        <div style={{ fontSize: 11.5, color: '#6F6158' }}>
                          {ord.placedAt ?? 'Earlier'} · Total ₹{ord.total.toLocaleString('en-IN')}
                        </div>
                      </div>
                      <span
                        className="v-btn-champagne"
                        style={{ fontSize: 10.5, fontWeight: 700, borderRadius: 10, padding: '4px 9px' }}
                      >
                        {getOrderStatusLabel(ord)}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {items.map((item, idx) => (
                        <div
                          key={`${ord.id}-${item.productId}-${item.size}-${idx}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 11,
                            paddingTop: idx > 0 ? 10 : 0,
                            borderTop: idx > 0 ? '1px solid #ECE2D8' : 'none',
                          }}
                        >
                          <img
                            src={item.img}
                            alt={item.productName}
                            style={{ width: 48, height: 58, borderRadius: 11, objectFit: 'cover', flexShrink: 0 }}
                          />
                          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <div style={{ fontSize: 13.5, fontWeight: 600 }}>{item.productName}</div>
                            <div style={{ fontSize: 11.5, color: '#6F6158' }}>
                              Size {item.size} · Qty {item.qty} · ₹{item.price.toLocaleString('en-IN')}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                            <button
                              type="button"
                              onClick={() => openProduct(item.productId, item.size, 'product', 'profile')}
                              style={{
                                border: 'none',
                                background: '#EFE7E0',
                                color: '#201915',
                                borderRadius: 12,
                                padding: '6px 10px',
                                fontSize: 11.5,
                                fontWeight: 600,
                              }}
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                addToCart(item.productId, item.size);
                                showToast(`Added ${item.productName} (${item.size}) to bag`);
                              }}
                              className="v-btn-dark"
                              style={{
                                border: 'none',
                                borderRadius: 12,
                                padding: '6px 10px',
                                fontSize: 11.5,
                                fontWeight: 600,
                              }}
                            >
                              Reorder
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>

            {/* 3. Delivery Address */}
            <section className="v-card-soft" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Delivery address</h2>
              <textarea
                rows={2}
                value={state.profile.address}
                onChange={(e) => updateProfile({ address: e.target.value })}
                placeholder="Enter your delivery address"
                style={{
                  width: '100%',
                  borderRadius: 12,
                  border: 'none',
                  background: '#EFE7E0',
                  padding: '9px 12px',
                  fontSize: 13,
                  color: '#201915',
                  fontFamily: 'inherit',
                  resize: 'none',
                }}
              />
            </section>
          </div>
        )}

        {/* SECTION 05: SETTINGS & PRIVACY */}
        {activeSection === 'settings' && (
          <div style={{ margin: '18px 20px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <section className="v-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Measurement units</h2>
              <div style={{ padding: 4, borderRadius: 16, background: '#EFE7E0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                {([
                  ['metric', 'Metric (cm / kg)'],
                  ['imperial', 'Imperial (in / lbs)'],
                ] as const).map(([val, label]) => {
                  const on = prefs.unitSystem === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setPrefs((prev) => ({ ...prev, unitSystem: val }));
                        showToast(`Units set to ${label}`);
                      }}
                      className={on ? 'v-btn-dark' : undefined}
                      style={{
                        minHeight: 40,
                        border: 'none',
                        borderRadius: 12,
                        background: on ? undefined : 'transparent',
                        color: on ? '#FFFFFF' : '#5A4C44',
                        fontSize: 12.5,
                        fontWeight: 600,
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="v-card-soft" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Notifications ({unreadNotifications} unread)</h2>
              {([
                ['dailyLookAlerts', 'Morning outfit suggestion', 'Daily look matched to your calendar & weather'],
                ['deliveryAlerts', 'Try-at-Door courier alerts', 'Live rider tracking & doorstep swap reminders'],
                ['seasonalDropAlerts', 'Discover collection drops', 'Festive, Winter & Trek editorial lookbooks'],
              ] as const).map(([key, title, desc]) => {
                const enabled = prefs[key];
                return (
                  <div
                    key={key}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      paddingBottom: 10,
                      borderBottom: '1px solid #E8DED5',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>{title}</div>
                      <div style={{ fontSize: 11.5, color: '#6F6158' }}>{desc}</div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => setPrefs((prev) => ({ ...prev, [key]: !prev[key] }))}
                      style={{
                        width: 46,
                        height: 26,
                        borderRadius: 13,
                        border: 'none',
                        padding: 3,
                        background: enabled ? '#261D19' : '#D5C7BA',
                        display: 'flex',
                        justifyContent: enabled ? 'flex-end' : 'flex-start',
                        alignItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <span style={{ width: 20, height: 20, borderRadius: 10, background: '#FFFFFF', display: 'block' }} />
                    </button>
                  </div>
                );
              })}
            </section>

            <section className="v-card-soft" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Privacy &amp; account</h2>
              <div style={{ fontSize: 12.5, lineHeight: 1.5, color: '#6F6158' }}>
                Body scan images and custom Try-On photos stay strictly on this device.
              </div>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem(CUSTOM_TRYON_PHOTO_KEY);
                  } catch {
                    // ignore
                  }
                  showToast('Cleared saved Try-On photo');
                }}
                className="v-btn-champagne"
                style={{ minHeight: 42, borderRadius: 21, fontSize: 13, fontWeight: 600 }}
              >
                Clear saved Try-On photo
              </button>
              <button
                type="button"
                onClick={() => navigate('onboarding')}
                className="v-btn-champagne"
                style={{ minHeight: 42, borderRadius: 21, fontSize: 13, fontWeight: 600 }}
              >
                Retake onboarding quiz
              </button>
              <button
                type="button"
                onClick={resetDemo}
                style={{
                  minHeight: 42,
                  borderRadius: 21,
                  border: '1px solid #D9B4A6',
                  background: '#F7E1D9',
                  color: '#8E3920',
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                Reset all demo data
              </button>
              <div style={{ textAlign: 'center', fontSize: 11, color: '#8C7A6E', marginTop: 4 }}>
                Vishora App · Version 2.4
              </div>
            </section>
          </div>
        )}
      </div>

      <BottomNav active="profile" />

      {showScanner && (
        <div className="v-sheet-backdrop" onClick={() => setShowScanner(false)}>
          <div className="v-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Two-photo body scan</h2>
              <button
                type="button"
                onClick={() => setShowScanner(false)}
                aria-label="Close scanner"
                style={{ border: 'none', background: '#EFE7E0', width: 34, height: 34, borderRadius: 17, fontWeight: 700 }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                borderRadius: 22,
                background: '#261D19',
                color: '#FFFFFF',
                padding: '24px 18px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 14,
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: 110,
                  height: 150,
                  borderRadius: 18,
                  border: '1.5px dashed rgba(234, 199, 166, 0.7)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#EAC7A6',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {scanStage === 'front' && 'Front silhouette'}
                {scanStage === 'side' && 'Side profile'}
                {scanStage === 'processing' && 'Measuring...'}
                {scanStage === 'done' && '✓ Calibrated'}
              </div>

              <div style={{ fontSize: 14, color: '#E2D7CE', lineHeight: 1.45 }}>
                {scanStage === 'front' && 'Stand 2 metres from camera in fitted clothes, arms slightly away from sides.'}
                {scanStage === 'side' && 'Photo 1 captured. Now turn 90° for a quick side profile.'}
                {scanStage === 'processing' && 'Extracting shoulder width, chest arc, waist and inseam...'}
                {scanStage === 'done' && 'Your measurements are updated and saved locally on this device.'}
              </div>

              {scanStage === 'front' || scanStage === 'side' ? (
                <button
                  type="button"
                  onClick={runScanCapture}
                  className="shine v-btn-champagne"
                  style={{ width: '100%', minHeight: 50, borderRadius: 25, fontSize: 15, fontWeight: 700 }}
                >
                  {scanStage === 'front' ? 'Capture photo 1 of 2' : 'Capture photo 2 of 2'}
                </button>
              ) : scanStage === 'done' ? (
                <button
                  type="button"
                  onClick={() => setShowScanner(false)}
                  className="shine v-btn-champagne"
                  style={{ width: '100%', minHeight: 50, borderRadius: 25, fontSize: 15, fontWeight: 700 }}
                >
                  Done
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
