import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { INITIAL_PLANNER_DAYS } from '../data/catalog';
import { DISCOVER_SHOWCASE_ITEMS } from '../data/discoverCollections';
import { WardrobeItem } from '../types';
import { computeBodyMeasurements } from '../utils/fitEngine';
import { resolveCutoutImage } from './OutfitFlatlayBoard';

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
  } = useApp();

  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    if (tryOnTarget && cameraOn) {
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
            setCameraError('Camera unavailable — showing studio body silhouette.');
            setCameraOn(false);
          });
      } else {
        setCameraError('Camera not supported in this browser.');
        setCameraOn(false);
      }
    }
    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [tryOnTarget, cameraOn]);

  useEffect(() => {
    if (!tryOnTarget) {
      setCameraOn(false);
      setCameraError(null);
    }
  }, [tryOnTarget]);

  const byId = new Map([...DISCOVER_SHOWCASE_ITEMS, ...state.wardrobe].map((w) => [w.id, w]));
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

    return (
      <div className="v-sheet-backdrop" onClick={closeTryOn}>
        <div className="v-sheet" style={{ maxHeight: '90%' }} onClick={(e) => e.stopPropagation()}>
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

          {/* Mode toggle: Studio Body Silhouette vs Live Camera Mirror */}
          <div
            style={{
              padding: 4,
              borderRadius: 16,
              background: '#EFE7E0',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 4,
              marginBottom: 12,
            }}
          >
            <button
              type="button"
              onClick={() => setCameraOn(false)}
              className={!cameraOn ? 'v-btn-dark' : undefined}
              style={{
                minHeight: 36,
                border: 'none',
                borderRadius: 12,
                background: !cameraOn ? undefined : 'transparent',
                color: !cameraOn ? '#FFFFFF' : '#5A4C44',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Body Silhouette
            </button>
            <button
              type="button"
              onClick={() => setCameraOn(true)}
              className={cameraOn ? 'v-btn-dark' : undefined}
              style={{
                minHeight: 36,
                border: 'none',
                borderRadius: 12,
                background: cameraOn ? undefined : 'transparent',
                color: cameraOn ? '#FFFFFF' : '#5A4C44',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Camera Mirror
            </button>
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
              height: 310,
              borderRadius: 22,
              overflow: 'hidden',
              background: cameraOn
                ? '#130E0B'
                : 'radial-gradient(circle at 50% 30%, #FFFFFF 0%, #F2E7DC 70%, #E5D4C5 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.8)',
              marginBottom: 12,
            }}
          >
            {cameraOn ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
              />
            ) : (
              /* Stylized anatomical mannequin outline scaled to user's body shape */
              <svg
                aria-hidden="true"
                viewBox="0 0 200 300"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  opacity: 0.22,
                  transform: `scaleX(${shoulderScale})`,
                }}
              >
                <circle cx="100" cy="30" r="16" fill="#5E4B40" />
                <path
                  d="M74 52 Q100 46 126 52 L142 128 L128 132 L122 86 L120 155 L124 275 L106 275 L100 175 L94 275 L76 275 L80 155 L78 86 L72 132 L58 128 Z"
                  fill="#5E4B40"
                />
              </svg>
            )}

            {/* Draped garments */}
            {dress && (
              <TryOnSprite
                item={dress}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 38,
                  width: Math.round(164 * shoulderScale),
                  height: 242,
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
                  top: 42,
                  width: Math.round(138 * shoulderScale),
                  height: 132,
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
                  top: 138,
                  width: 118,
                  height: 146,
                  transform: 'translateX(-50%)',
                  zIndex: 2,
                }}
              />
            )}
            {shoes && (
              <TryOnSprite
                item={shoes}
                style={{
                  position: 'absolute',
                  right: 16,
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
                  left: 16,
                  top: 76 + i * 74,
                  width: 58,
                  height: 58,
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
