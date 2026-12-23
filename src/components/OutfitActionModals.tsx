import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { INITIAL_PLANNER_DAYS } from '../data/catalog';
import { DISCOVER_COLLECTIONS, DISCOVER_SHOWCASE_ITEMS } from '../data/discoverCollections';
import { WardrobeItem } from '../types';
import { removeBackgroundFromImage } from '../utils/bgRemover';
import { buildOutfitCombinations } from '../utils/outfitGenerator';
import { resolveCutoutImage } from './OutfitFlatlayBoard';

type TryOnBackdropMode = 'lookbook' | 'custom' | 'camera';

const CUSTOM_TRYON_PHOTO_KEY = 'vishora_tryon_photo_v1';

interface TryOnSlide {
  id: string;
  title: string;
  categoryLabel: string;
  note: string;
  itemIds: string[];
  modelPhoto: string | null; // Full-body worn editorial lookbook photo when available
  isFemaleLook: boolean;
}

const FEMALE_OUTFIT_ITEM_IDS = new Set([
  'w-saree',
  'w-lehenga',
  'w-anarkali',
  'w-juttis',
  'd-camel-coat',
  'd-leather-jacket',
  'd-chelsea-boots',
]);

function isFemaleOutfit(itemIds: string[], items: WardrobeItem[], title: string): boolean {
  if (/women|high-waist|breezy linen|moto jacket & blue/i.test(title)) {
    return true;
  }
  if (/camel overcoat & charcoal|moto leather & boots|terracotta|riviera|sandstone|selvedge weekend/i.test(title)) {
    return false;
  }
  if (items.some((i) => i.category === 'Dresses' || FEMALE_OUTFIT_ITEM_IDS.has(i.id))) {
    return true;
  }
  if (itemIds.some((id) => FEMALE_OUTFIT_ITEM_IDS.has(id))) return true;
  return /saree|lehenga|anarkali|festive|girl|women|winter/i.test(title);
}

function resolveWornLookbookPhoto(
  title: string,
  itemIds: string[]
): { photo: string | null; categoryLabel: string } {
  // 1. Exact Discover collection match
  for (const col of DISCOVER_COLLECTIONS) {
    const match = col.outfits.find(
      (o) =>
        o.title.toLowerCase() === title.toLowerCase() ||
        (o.itemIds.length > 0 &&
          o.itemIds.every((id) => itemIds.includes(id)) &&
          itemIds.length === o.itemIds.length)
    );
    if (match) {
      return { photo: match.wornPhoto, categoryLabel: col.pillLabel.toUpperCase() };
    }
  }

  // 2. Curated Outfits screen titles
  if (/women camel coat/i.test(title)) {
    return { photo: '/assets/winter-banner.jpg', categoryLabel: 'WORK & OFFICE' };
  }
  if (/moto jacket & blue denim/i.test(title)) {
    return { photo: '/assets/discover/concert-2.jpg', categoryLabel: 'EVENING & DINNER' };
  }
  if (/breezy linen/i.test(title)) {
    return { photo: '/assets/discover/casual-1.jpg', categoryLabel: 'SMART CASUAL' };
  }
  if (/terracotta knit/i.test(title)) {
    return { photo: '/assets/discover/casual-2.jpg', categoryLabel: 'SMART CASUAL' };
  }
  if (/riviera linen/i.test(title)) {
    return { photo: '/assets/discover/casual-1.jpg', categoryLabel: 'SMART CASUAL' };
  }
  if (/camel overcoat & charcoal/i.test(title)) {
    return { photo: '/assets/discover/winter-1.jpg', categoryLabel: 'WORK & OFFICE' };
  }
  if (/sandstone kurta/i.test(title)) {
    return { photo: '/assets/tryon-evening-kurta.jpg', categoryLabel: 'FESTIVE & ETHNIC' };
  }
  if (/moto leather & boots/i.test(title)) {
    return { photo: '/assets/discover/concert-1.jpg', categoryLabel: 'EVENING & DINNER' };
  }
  if (/selvedge weekend/i.test(title)) {
    return { photo: '/assets/discover/casual-4.jpg', categoryLabel: 'WEEKEND & TRAVEL' };
  }

  // 3. Traditional & curated wardrobe looks
  const idSet = new Set(itemIds);
  if (idSet.has('w-lehenga') || /lehenga/i.test(title)) {
    return { photo: '/assets/tryon-blush-lehenga.jpg', categoryLabel: 'FESTIVE & ETHNIC' };
  }
  if (idSet.has('w-saree') || /saree/i.test(title)) {
    return { photo: '/assets/tryon-banarasi-saree.jpg', categoryLabel: 'FESTIVE & ETHNIC' };
  }
  if (idSet.has('w-anarkali') || /anarkali/i.test(title)) {
    return { photo: '/assets/tryon-anarkali-dress.jpg', categoryLabel: 'FESTIVE & ETHNIC' };
  }
  if (idSet.has('w-kurta') || /kurta/i.test(title)) {
    return { photo: '/assets/tryon-evening-kurta.jpg', categoryLabel: 'FESTIVE & ETHNIC' };
  }
  if (idSet.has('w-overshirt') && idSet.has('w-jeans')) {
    return { photo: '/assets/tryon-evening-denim.jpg', categoryLabel: 'EVENING & DINNER' };
  }
  if (idSet.has('w-overshirt')) {
    return { photo: '/assets/tryon-smart-overshirt.jpg', categoryLabel: 'SMART CASUAL' };
  }
  if (idSet.has('w-tee')) {
    return { photo: '/assets/tryon-weekend-tee.jpg', categoryLabel: 'CASUAL' };
  }
  if (idSet.has('w-oxford')) {
    return { photo: '/assets/tryon-work-oxford.jpg', categoryLabel: 'WORK & OFFICE' };
  }
  if (idSet.has('d-camel-coat')) {
    return { photo: '/assets/discover/winter-1.jpg', categoryLabel: 'WINTER FASHION' };
  }
  if (idSet.has('d-trek-cargos')) {
    return { photo: '/assets/discover/casual-3.jpg', categoryLabel: 'TRIP & TREK' };
  }
  if (idSet.has('d-leather-jacket')) {
    return { photo: '/assets/concert-banner.jpg', categoryLabel: 'CONCERTS & NIGHT' };
  }
  return { photo: null, categoryLabel: 'STYLED FOR YOU' };
}

const TryOnSprite: React.FC<{
  item: WardrobeItem;
  style: React.CSSProperties;
}> = ({ item, style }) => {
  const resolved = resolveCutoutImage(item);
  const [fallbackSrc, setFallbackSrc] = useState<string | null>(null);
  const src = fallbackSrc ?? resolved.src;
  const isTransparentCutout = fallbackSrc ? Boolean(item.bgRemoved) : resolved.isCutout;
  return (
    <img
      src={src}
      alt={item.name}
      onError={() => {
        if (src !== item.img) setFallbackSrc(item.img);
      }}
      style={{
        objectFit: 'contain',
        mixBlendMode: isTransparentCutout ? 'normal' : 'multiply',
        filter: isTransparentCutout ? 'drop-shadow(0 6px 14px rgba(24, 18, 14, 0.22))' : undefined,
        ...style,
      }}
    />
  );
};

export const OutfitActionModals: React.FC = () => {
  const {
    state,
    navigate,
    tryOnTarget,
    calendarTarget,
    closeTryOn,
    closeAddToCalendar,
    openAddToCalendar,
    assignOutfitToDay,
    wearOutfitCombo,
    showToast,
  } = useApp();

  const [tryOnMode, setTryOnMode] = useState<TryOnBackdropMode>('lookbook');
  const [showModeMenu, setShowModeMenu] = useState(false);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [customOriginalPhoto, setCustomOriginalPhoto] = useState<string | null>(null);
  const [customBgRemoved, setCustomBgRemoved] = useState(false);
  const [processingCustomBg, setProcessingCustomBg] = useState(false);
  const [customPhoto, setCustomPhoto] = useState<string | null>(() => {
    try {
      return localStorage.getItem(CUSTOM_TRYON_PHOTO_KEY);
    } catch {
      return null;
    }
  });
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const byId = useMemo(
    () => new Map([...DISCOVER_SHOWCASE_ITEMS, ...state.wardrobe].map((w) => [w.id, w])),
    [state.wardrobe]
  );

  const allCombos = useMemo(
    () => buildOutfitCombinations(state.wardrobe, state.profile.preferredStyles, state.customOutfits ?? []),
    [state.wardrobe, state.profile.preferredStyles, state.customOutfits]
  );

  const slides: TryOnSlide[] = useMemo(() => {
    if (!tryOnTarget) return [];
    const primaryItems = tryOnTarget.itemIds
      .map((id) => byId.get(id))
      .filter((x): x is WardrobeItem => Boolean(x));
    const primaryResolved = resolveWornLookbookPhoto(tryOnTarget.title, tryOnTarget.itemIds);
    const primaryFemale = isFemaleOutfit(tryOnTarget.itemIds, primaryItems, tryOnTarget.title);

    const primarySlide: TryOnSlide = {
      id: 'primary-look',
      title: tryOnTarget.title,
      categoryLabel: primaryResolved.categoryLabel,
      note:
        tryOnTarget.note ||
        `Balances structured lines with relaxed ease for your ${state.profile.bodyShape.toLowerCase()} frame and ${state.profile.fitPref.toLowerCase()} fit.`,
      itemIds: tryOnTarget.itemIds,
      modelPhoto: primaryResolved.photo,
      isFemaleLook: primaryFemale,
    };

    const peerSlides: TryOnSlide[] = allCombos
      .filter((c) => c.title.toLowerCase() !== tryOnTarget.title.toLowerCase())
      .filter((c) => {
        const items = c.itemIds.map((id) => byId.get(id)).filter((x): x is WardrobeItem => Boolean(x));
        return isFemaleOutfit(c.itemIds, items, c.title) === primaryFemale;
      })
      .slice(0, 3)
      .map((c) => {
        const items = c.itemIds.map((id) => byId.get(id)).filter((x): x is WardrobeItem => Boolean(x));
        const res = resolveWornLookbookPhoto(c.title, c.itemIds);
        return {
          id: c.id,
          title: c.title,
          categoryLabel: c.style.toUpperCase(),
          note: c.note,
          itemIds: c.itemIds,
          modelPhoto: res.photo,
          isFemaleLook: isFemaleOutfit(c.itemIds, items, c.title),
        };
      });

    return [primarySlide, ...peerSlides];
  }, [tryOnTarget, allCombos, byId, state.profile.bodyShape, state.profile.fitPref]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    if (tryOnTarget && tryOnMode === 'camera') {
      setCameraError(null);
      if (navigator.mediaDevices?.getUserMedia) {
        navigator.mediaDevices
          .getUserMedia({ video: { facingMode: 'user' }, audio: false })
          .then((s) => {
            stream = s;
            if (videoRef.current) {
              videoRef.current.srcObject = s;
            }
          })
          .catch(() => {
            setCameraError('Camera unavailable — showing studio lookbook.');
            setTryOnMode('lookbook');
          });
      } else {
        setCameraError('Camera not supported in this browser.');
        setTryOnMode('lookbook');
      }
    }
    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [tryOnTarget, tryOnMode]);

  useEffect(() => {
    if (!tryOnTarget) {
      setCameraError(null);
      setShowModeMenu(false);
      setActiveSlideIdx(0);
      setTryOnMode('lookbook');
      return;
    }
    setActiveSlideIdx(0);
    setShowModeMenu(false);
    setTryOnMode('lookbook');
    if (carouselRef.current) {
      carouselRef.current.scrollTo({ left: 0 });
    }
  }, [tryOnTarget]);

  const handleUploadCustomPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) return;
      setCustomOriginalPhoto(dataUrl);
      setCustomPhoto(dataUrl);
      setCustomBgRemoved(false);
      setTryOnMode('custom');
      setShowModeMenu(false);
      setProcessingCustomBg(true);
      try {
        const res = await removeBackgroundFromImage(dataUrl);
        setCustomPhoto(res.cutoutDataUrl);
        setCustomBgRemoved(true);
        try {
          localStorage.setItem(CUSTOM_TRYON_PHOTO_KEY, res.cutoutDataUrl);
        } catch {
          // Ignore storage quota issues
        }
        showToast(res.quality === 'clean' ? 'Photo uploaded & background removed' : 'Photo ready (low contrast edge)');
      } catch {
        try {
          localStorage.setItem(CUSTOM_TRYON_PHOTO_KEY, dataUrl);
        } catch {
          // Ignore storage quota issues
        }
        showToast('Your photo is loaded in Try On');
      } finally {
        setProcessingCustomBg(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleToggleCustomBg = async () => {
    if (processingCustomBg) return;
    if (customBgRemoved && customOriginalPhoto) {
      setCustomPhoto(customOriginalPhoto);
      setCustomBgRemoved(false);
      try {
        localStorage.setItem(CUSTOM_TRYON_PHOTO_KEY, customOriginalPhoto);
      } catch {
        // ignore
      }
      showToast('Original background restored');
      return;
    }
    const source = customOriginalPhoto ?? customPhoto;
    if (!source) return;
    setProcessingCustomBg(true);
    try {
      const res = await removeBackgroundFromImage(source);
      setCustomOriginalPhoto(res.originalUrl);
      setCustomPhoto(res.cutoutDataUrl);
      setCustomBgRemoved(true);
      try {
        localStorage.setItem(CUSTOM_TRYON_PHOTO_KEY, res.cutoutDataUrl);
      } catch {
        // ignore
      }
      showToast('Background removed');
    } catch {
      showToast('Could not remove background on this photo');
    } finally {
      setProcessingCustomBg(false);
    }
  };

  const renderCompositeOverlay = (slide: TryOnSlide, backdropImg: string | null) => {
    const items = slide.itemIds
      .map((id) => byId.get(id))
      .filter((x): x is WardrobeItem => Boolean(x));
    const dress = items.find((i) => i.category === 'Dresses');
    const top = dress ? undefined : items.find((i) => i.category === 'Tops');
    const bottom = dress ? undefined : items.find((i) => i.category === 'Bottoms');

    const shoulderScale =
      state.profile.bodyShape === 'Athletic'
        ? 1.07
        : state.profile.bodyShape === 'Broad'
        ? 1.1
        : state.profile.bodyShape === 'Lean'
        ? 0.93
        : 1;

    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', background: '#F4ECE2', display: 'flex', justifyContent: 'center' }}>
        {backdropImg && (
          <img
            src={backdropImg}
            alt="Try-on model"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }}
          />
        )}
        <div style={{ position: 'relative', width: 270, height: '100%', zIndex: 2 }}>
          {dress && (
            <TryOnSprite
              item={dress}
              style={{
                position: 'absolute',
                left: '50%',
                top: '21%',
                width: `${Math.round(52 * shoulderScale)}%`,
                height: '68%',
                transform: 'translateX(-50%)',
                zIndex: 3,
              }}
            />
          )}
          {top && (
            <TryOnSprite
              item={top}
              style={{
                position: 'absolute',
                left: '50%',
                top: '20.5%',
                width: `${Math.round(45 * shoulderScale)}%`,
                height: '33%',
                transform: 'translateX(-50%)',
                zIndex: 3,
              }}
            />
          )}
          {bottom && (
            <TryOnSprite
              item={bottom}
              style={{
                position: 'absolute',
                left: '50%',
                top: '48.5%',
                width: `${Math.round(35 * shoulderScale)}%`,
                height: '40%',
                transform: 'translateX(-50%)',
                zIndex: 2,
              }}
            />
          )}
        </div>
      </div>
    );
  };

  const renderTryOn = () => {
    if (!tryOnTarget || slides.length === 0) return null;
    const currentSlide = slides[activeSlideIdx] ?? slides[0];

    const handleCarouselScroll = () => {
      const el = carouselRef.current;
      if (!el) return;
      const cardWidth = el.clientWidth - 44;
      if (cardWidth <= 0) return;
      const idx = Math.round(el.scrollLeft / (cardWidth + 12));
      const clamped = Math.max(0, Math.min(slides.length - 1, idx));
      if (clamped !== activeSlideIdx) setActiveSlideIdx(clamped);
    };

    const jumpToSlide = (idx: number) => {
      setActiveSlideIdx(idx);
      const el = carouselRef.current;
      if (!el) return;
      const cardWidth = el.clientWidth - 44;
      el.scrollTo({ left: idx * (cardWidth + 12), behavior: 'smooth' });
    };

    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 45,
          background: '#FAF5F0',
          display: 'flex',
          flexDirection: 'column',
          animation: 'fadeInBackdrop 0.2s ease-out',
        }}
      >
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          onChange={handleUploadCustomPhoto}
          style={{ display: 'none' }}
        />

        {/* Top Header Bar: ✕ | Try On | Options */}
        <header
          style={{
            padding: '18px 18px 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <button
            type="button"
            onClick={closeTryOn}
            aria-label="Close try on"
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              border: 'none',
              background: '#EFE7E0',
              color: '#201915',
              fontSize: 16,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ✕
          </button>

          <h2
            style={{
              margin: 0,
              fontFamily: 'var(--font-serif)',
              fontSize: 22,
              fontWeight: 500,
              color: '#201915',
            }}
          >
            Try On
          </h2>

          <button
            type="button"
            onClick={() => setShowModeMenu((v) => !v)}
            aria-label="Try On photo options"
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              border: 'none',
              background: showModeMenu ? '#261D19' : '#EFE7E0',
              color: showModeMenu ? '#FFFFFF' : '#201915',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg
              aria-hidden="true"
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.41 1.09H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>
        </header>

        {/* Optional quick mode bar toggled from top-right gear */}
        {showModeMenu && (
          <div
            style={{
              margin: '0 18px 10px',
              padding: 4,
              borderRadius: 14,
              background: '#EFE7E0',
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 4,
            }}
          >
            {([
              ['lookbook', 'Studio Model'],
              ['custom', customPhoto ? 'My Photo' : 'Upload Photo'],
              ['camera', 'Camera'],
            ] as const).map(([modeId, label]) => {
              const on = tryOnMode === modeId;
              return (
                <button
                  key={modeId}
                  type="button"
                  onClick={() => {
                    if (modeId === 'custom') {
                      if (!customPhoto) {
                        photoInputRef.current?.click();
                        return;
                      }
                      setTryOnMode('custom');
                      return;
                    }
                    setTryOnMode(modeId);
                  }}
                  className={on ? 'v-btn-dark' : undefined}
                  style={{
                    minHeight: 34,
                    border: 'none',
                    borderRadius: 10,
                    background: on ? undefined : 'transparent',
                    color: on ? '#FFFFFF' : '#5A4C44',
                    fontSize: 11.5,
                    fontWeight: 600,
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}

        {cameraError && (
          <div style={{ margin: '0 18px 8px', borderRadius: 12, background: '#F7E1D9', color: '#8E3920', padding: '7px 12px', fontSize: 12 }}>
            {cameraError}
          </div>
        )}

        {/* Main Scrollable Content */}
        <div className="screen-scroll" style={{ flex: 1, paddingBottom: 16 }}>
          {tryOnMode === 'camera' ? (
            <div style={{ padding: '0 18px' }}>
              <div
                style={{
                  position: 'relative',
                  height: 440,
                  borderRadius: 22,
                  overflow: 'hidden',
                  background: '#130E0B',
                  boxShadow: '0 10px 26px rgba(32, 25, 21, 0.14)',
                }}
              >
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
                />
                <div style={{ position: 'relative', height: '100%', zIndex: 2 }}>
                  {renderCompositeOverlay(currentSlide, null)}
                </div>
              </div>
            </div>
          ) : (
            /* Editorial Horizontal Lookbook Carousel with Peeking Next Card */
            <div
              ref={carouselRef}
              onScroll={handleCarouselScroll}
              style={{
                display: 'flex',
                gap: 12,
                overflowX: 'auto',
                scrollSnapType: 'x mandatory',
                padding: '4px 18px 6px',
                scrollbarWidth: 'none',
              }}
            >
              {slides.map((slide) => {
                const showCustom = tryOnMode === 'custom' && customPhoto;
                const studioFallback = slide.isFemaleLook
                  ? '/assets/tryon-model-female.jpg'
                  : '/assets/tryon-model-male.jpg';

                return (
                  <div
                    key={slide.id}
                    style={{
                      width: slides.length > 1 ? 'calc(100% - 34px)' : '100%',
                      flexShrink: 0,
                      scrollSnapAlign: 'start',
                      borderRadius: 22,
                      background: '#FFFFFF',
                      overflow: 'hidden',
                      boxShadow: '0 8px 24px rgba(32, 25, 21, 0.08)',
                    }}
                  >
                    <div style={{ position: 'relative', height: 392, background: '#F4ECE2', overflow: 'hidden' }}>
                      {showCustom ? (
                        <>
                          {renderCompositeOverlay(slide, customPhoto)}
                          <div
                            style={{
                              position: 'absolute',
                              top: 10,
                              right: 10,
                              zIndex: 5,
                              display: 'flex',
                              gap: 6,
                            }}
                          >
                            <button
                              type="button"
                              disabled={processingCustomBg}
                              onClick={handleToggleCustomBg}
                              style={{
                                border: 'none',
                                borderRadius: 12,
                                background: customBgRemoved ? '#FAF5F0' : 'rgba(38, 29, 25, 0.78)',
                                color: customBgRemoved ? '#201915' : '#FAF5F0',
                                fontSize: 11,
                                fontWeight: 600,
                                padding: '5px 9px',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.16)',
                              }}
                            >
                              {processingCustomBg
                                ? 'Removing bg…'
                                : customBgRemoved && customOriginalPhoto
                                ? 'Undo bg'
                                : 'Remove bg'}
                            </button>
                            <button
                              type="button"
                              onClick={() => photoInputRef.current?.click()}
                              style={{
                                border: 'none',
                                borderRadius: 12,
                                background: 'rgba(38, 29, 25, 0.78)',
                                color: '#FAF5F0',
                                fontSize: 11,
                                fontWeight: 600,
                                padding: '5px 9px',
                              }}
                            >
                              Change photo
                            </button>
                          </div>
                        </>
                      ) : slide.modelPhoto ? (
                        <img
                          src={slide.modelPhoto}
                          alt={slide.title}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            objectPosition: 'center top',
                            display: 'block',
                          }}
                        />
                      ) : (
                        renderCompositeOverlay(slide, studioFallback)
                      )}
                    </div>

                    <div style={{ padding: '12px 16px 14px', background: '#FFFFFF' }}>
                      <div
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          letterSpacing: '0.09em',
                          textTransform: 'uppercase',
                          color: '#8C5B42',
                        }}
                      >
                        {slide.categoryLabel}
                      </div>
                      <div
                        style={{
                          marginTop: 2,
                          fontFamily: 'var(--font-serif)',
                          fontSize: 22,
                          lineHeight: 1.2,
                          fontWeight: 500,
                          color: '#201915',
                        }}
                      >
                        {slide.title}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Dots */}
          {tryOnMode !== 'camera' && slides.length > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6, margin: '10px 0 12px' }}>
              {slides.map((s, idx) => {
                const active = idx === activeSlideIdx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`View outfit ${idx + 1}`}
                    onClick={() => jumpToSlide(idx)}
                    style={{
                      border: 'none',
                      padding: 0,
                      width: active ? 18 : 6,
                      height: 6,
                      borderRadius: 3,
                      background: active ? '#201915' : '#D3C5B8',
                      transition: 'width 0.2s ease',
                    }}
                  />
                );
              })}
            </div>
          )}

          {/* Warm Stylist Note Box matching reference card */}
          <div
            style={{
              margin: '6px 18px 14px',
              borderRadius: 16,
              background: '#F4E3D6',
              padding: '13px 15px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
            }}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#8C5B42"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ flexShrink: 0, marginTop: 2 }}
            >
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <div style={{ fontSize: 12.5, lineHeight: 1.5, color: '#3A2E28' }}>
              {currentSlide.note} Tailored to your {state.profile.heightCm} cm · {state.profile.bodyShape} ({state.profile.fitPref} fit) profile.
            </div>
          </div>

          {/* Primary Actions */}
          <div style={{ margin: '0 18px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <button
              type="button"
              onClick={() => {
                wearOutfitCombo(currentSlide.itemIds, currentSlide.title);
                closeTryOn();
              }}
              className="shine v-btn-dark"
              style={{ minHeight: 46, borderRadius: 23, fontSize: 13.5, fontWeight: 600 }}
            >
              Wear today
            </button>
            <button
              type="button"
              onClick={() => {
                const target = {
                  title: currentSlide.title,
                  note: currentSlide.note,
                  itemIds: currentSlide.itemIds,
                };
                closeTryOn();
                openAddToCalendar(target);
              }}
              className="v-btn-champagne"
              style={{ minHeight: 46, borderRadius: 23, fontSize: 13.5, fontWeight: 600 }}
            >
              Add to calendar
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderCalendarPicker = () => {
    if (!calendarTarget) return null;
    const { planned, cleared } = state.plannerState;

    const isPlanned = (idx: number) => {
      if (cleared[idx]) return false;
      if (!INITIAL_PLANNER_DAYS[idx].defaultPlanned) return !!planned[idx];
      return true;
    };

    return (
      <div className="v-sheet-backdrop" onClick={closeAddToCalendar}>
        <div className="v-sheet" onClick={(e) => e.stopPropagation()}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 25, fontWeight: 600 }}>
                Add to calendar
              </h2>
              <div style={{ fontSize: 12, color: '#6F6158' }}>
                Assign “{calendarTarget.title}” to a day this week
              </div>
            </div>
            <button
              type="button"
              onClick={closeAddToCalendar}
              aria-label="Close calendar picker"
              style={{ border: 'none', background: '#EFE7E0', width: 34, height: 34, borderRadius: 17, fontWeight: 700 }}
            >
              ✕
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {INITIAL_PLANNER_DAYS.map((day, idx) => {
              const has = isPlanned(idx);
              return (
                <button
                  key={day.dow}
                  type="button"
                  onClick={() => {
                    assignOutfitToDay(idx, calendarTarget);
                    closeAddToCalendar();
                    navigate('planner');
                  }}
                  style={{
                    border: 'none',
                    borderRadius: 16,
                    background: '#EFE7E0',
                    padding: '12px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    textAlign: 'left',
                    color: '#201915',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>
                      {day.label} · {day.dow} {day.date} Dec
                    </div>
                    <div style={{ fontSize: 12, color: '#6F6158' }}>
                      {day.title} · {day.weather}
                    </div>
                  </div>
                  <span
                    className={has ? 'v-btn-champagne' : 'v-btn-dark'}
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      borderRadius: 12,
                      padding: '5px 10px',
                      flexShrink: 0,
                    }}
                  >
                    {has ? 'Replace' : 'Add'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {renderTryOn()}
      {renderCalendarPicker()}
    </>
  );
};
