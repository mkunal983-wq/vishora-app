import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { INITIAL_PLANNER_DAYS } from '../data/catalog';
import { DISCOVER_SHOWCASE_ITEMS } from '../data/discoverCollections';
import { WardrobeItem } from '../types';
import { computeBodyMeasurements } from '../utils/fitEngine';
import { resolveCutoutImage } from './OutfitFlatlayBoard';

type TryOnBackdropMode = 'male' | 'female' | 'custom' | 'camera';

const CUSTOM_TRYON_PHOTO_KEY = 'vishora_tryon_photo_v1';

const FEMALE_OUTFIT_ITEM_IDS = new Set([
  'w-saree',
  'w-lehenga',
  'w-anarkali',
  'w-juttis',
  'd-camel-coat',
  'd-leather-jacket',
  'd-chelsea-boots',
]);

function inferDefaultModelMode(items: WardrobeItem[], title: string): 'male' | 'female' {
  if (items.some((i) => i.category === 'Dresses' || FEMALE_OUTFIT_ITEM_IDS.has(i.id))) {
    return 'female';
  }
  if (/saree|lehenga|anarkali|festive|girl|women|winter/i.test(title)) {
    return 'female';
  }
  return 'male';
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

  const [tryOnMode, setTryOnMode] = useState<TryOnBackdropMode>('male');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [customPhoto, setCustomPhoto] = useState<string | null>(() => {
    try {
      return localStorage.getItem(CUSTOM_TRYON_PHOTO_KEY);
    } catch {
      return null;
    }
  });
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const byId = new Map([...DISCOVER_SHOWCASE_ITEMS, ...state.wardrobe].map((w) => [w.id, w]));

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
            setCameraError('Camera unavailable — showing studio model photo.');
            setTryOnMode('male');
          });
      } else {
        setCameraError('Camera not supported in this browser.');
        setTryOnMode('male');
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
      return;
    }
    const items = tryOnTarget.itemIds
      .map((id) => byId.get(id))
      .filter((x): x is WardrobeItem => Boolean(x));
    setTryOnMode(inferDefaultModelMode(items, tryOnTarget.title));
  }, [tryOnTarget]);

  const handleUploadCustomPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) return;
      setCustomPhoto(dataUrl);
      try {
        localStorage.setItem(CUSTOM_TRYON_PHOTO_KEY, dataUrl);
      } catch {
        // Ignore storage quota issues for large custom portraits
      }
      setTryOnMode('custom');
      showToast('Your photo is ready for try-on');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const body = computeBodyMeasurements(state.profile);

  const renderTryOn = () => {
    if (!tryOnTarget) return null;
    const items = tryOnTarget.itemIds
      .map((id) => byId.get(id))
      .filter((x): x is WardrobeItem => Boolean(x));
    const dress = items.find((i) => i.category === 'Dresses');
    const top = dress ? undefined : items.find((i) => i.category === 'Tops');
    const bottom = dress ? undefined : items.find((i) => i.category === 'Bottoms');
    const shoes = items.find((i) => i.category === 'Shoes');
    const accessories = items.filter((i) => i.category === 'Accessories');

    const shoulderScale =
      state.profile.bodyShape === 'Athletic'
        ? 1.07
        : state.profile.bodyShape === 'Broad'
        ? 1.1
        : state.profile.bodyShape === 'Lean'
        ? 0.93
        : 1;

    const studioModelSrc =
      tryOnMode === 'female' ? '/assets/tryon-model-female.jpg' : '/assets/tryon-model-male.jpg';

    const modeTabs: Array<{ id: TryOnBackdropMode; label: string }> = [
      { id: 'male', label: 'Man' },
      { id: 'female', label: 'Woman' },
      { id: 'custom', label: 'My Photo' },
      { id: 'camera', label: 'Camera' },
    ];

    const garmentOverlays = (
      <>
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
      </>
    );

    return (
      <div className="v-sheet-backdrop" onClick={closeTryOn}>
        <div className="v-sheet" style={{ maxHeight: '92%' }} onClick={(e) => e.stopPropagation()}>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            onChange={handleUploadCustomPhoto}
            style={{ display: 'none' }}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 25, fontWeight: 600 }}>
                Virtual Try-On
              </h2>
              <div style={{ fontSize: 12, color: '#6F6158' }}>
                {tryOnTarget.title} · {state.profile.heightCm} cm · {state.profile.bodyShape} ({state.profile.fitPref})
              </div>
            </div>
            <button
              type="button"
              onClick={closeTryOn}
              aria-label="Close try on"
              style={{ border: 'none', background: '#EFE7E0', width: 34, height: 34, borderRadius: 17, fontWeight: 700 }}
            >
              ✕
            </button>
          </div>

          {/* Model & Photo switcher: Man, Woman, My Photo, Camera */}
          <div
            style={{
              padding: 4,
              borderRadius: 16,
              background: '#EFE7E0',
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 4,
              marginBottom: 12,
            }}
          >
            {modeTabs.map((tab) => {
              const active = tryOnMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (tab.id === 'custom' && !customPhoto) {
                      photoInputRef.current?.click();
                      return;
                    }
                    setTryOnMode(tab.id);
                  }}
                  className={active ? 'v-btn-dark' : undefined}
                  style={{
                    minHeight: 34,
                    border: 'none',
                    borderRadius: 12,
                    background: active ? undefined : 'transparent',
                    color: active ? '#FFFFFF' : '#5A4C44',
                    fontSize: 11.5,
                    fontWeight: 600,
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {cameraError && (
            <div style={{ marginBottom: 10, borderRadius: 12, background: '#F7E1D9', color: '#8E3920', padding: '8px 12px', fontSize: 12 }}>
              {cameraError}
            </div>
          )}

          {/* Try-on canvas */}
          <div
            style={{
              position: 'relative',
              height: 360,
              borderRadius: 22,
              overflow: 'hidden',
              background: tryOnMode === 'camera' ? '#130E0B' : '#EFE3D6',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.75)',
              marginBottom: 12,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            {tryOnMode === 'camera' ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
                />
                <div style={{ position: 'relative', width: 270, height: '100%', zIndex: 2 }}>
                  {garmentOverlays}
                </div>
              </>
            ) : tryOnMode === 'custom' && customPhoto ? (
              <>
                <img
                  src={customPhoto}
                  alt="Your try-on photo"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center top',
                  }}
                />
                <div style={{ position: 'relative', width: 270, height: '100%', zIndex: 2 }}>
                  {garmentOverlays}
                </div>
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  style={{
                    position: 'absolute',
                    top: 10,
                    right: 10,
                    zIndex: 6,
                    border: 'none',
                    borderRadius: 14,
                    background: 'rgba(38, 29, 25, 0.78)',
                    color: '#FAF5F0',
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '6px 10px',
                  }}
                >
                  Change photo
                </button>
              </>
            ) : (
              /* Real studio model photo with centered 3:4 proportions for accurate garment draping */
              <div
                style={{
                  position: 'relative',
                  height: '100%',
                  width: 270,
                  flexShrink: 0,
                }}
              >
                <img
                  src={studioModelSrc}
                  alt={tryOnMode === 'female' ? 'Female try-on studio model' : 'Male try-on studio model'}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center center',
                    display: 'block',
                  }}
                />
                {garmentOverlays}
              </div>
            )}

            {/* Footwear & accessories neatly arranged on studio side margins */}
            {shoes && (
              <TryOnSprite
                item={shoes}
                style={{
                  position: 'absolute',
                  right: 12,
                  bottom: 14,
                  width: 72,
                  height: 62,
                  zIndex: 4,
                }}
              />
            )}
            {accessories.slice(0, 2).map((acc, i) => (
              <TryOnSprite
                key={acc.id}
                item={acc}
                style={{
                  position: 'absolute',
                  left: 12,
                  top: 72 + i * 74,
                  width: 56,
                  height: 56,
                  zIndex: 4,
                }}
              />
            ))}

            <div
              style={{
                position: 'absolute',
                left: 12,
                bottom: 12,
                background: 'rgba(38, 29, 25, 0.78)',
                color: '#FAF5F0',
                fontSize: 11,
                fontWeight: 600,
                padding: '5px 10px',
                borderRadius: 12,
                zIndex: 5,
              }}
            >
              Chest {body.chest} cm · Waist {body.waist} cm · Inseam {body.inseam} cm
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <button
              type="button"
              onClick={() => {
                wearOutfitCombo(tryOnTarget.itemIds, tryOnTarget.title);
                closeTryOn();
              }}
              className="shine v-btn-dark"
              style={{ minHeight: 48, borderRadius: 24, fontSize: 14, fontWeight: 600 }}
            >
              Wear today
            </button>
            <button
              type="button"
              onClick={() => {
                const target = tryOnTarget;
                closeTryOn();
                openAddToCalendar(target);
              }}
              className="v-btn-champagne"
              style={{ minHeight: 48, borderRadius: 24, fontSize: 14, fontWeight: 600 }}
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
