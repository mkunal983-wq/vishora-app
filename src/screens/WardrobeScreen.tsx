import React, { useState } from 'react';
import { BottomNav } from '../components/BottomNav';
import { WardrobeAddModal } from '../components/WardrobeAddModal';
import { useApp } from '../context/AppContext';
import { WardrobeCategory, WardrobeItem } from '../types';
import { extractClothingOnHanger } from '../utils/bgRemover';

export const WardrobeScreen: React.FC = () => {
  const {
    state,
    navigate,
    toggleWardrobeReference,
    logWardrobeWear,
    updateWardrobeItem,
    deleteWardrobeItem,
    showToast,
  } = useApp();

  const [filter, setFilter] = useState<'All' | WardrobeCategory>('All');
  const [showAdd, setShowAdd] = useState(false);
  const [activeItem, setActiveItem] = useState<WardrobeItem | null>(null);

  // Detail modal background removal state
  const [processingItemBg, setProcessingItemBg] = useState(false);
  const [itemBgWarning, setItemBgWarning] = useState<string | undefined>(undefined);

  const items = state.wardrobe.filter((x) => filter === 'All' || x.category === filter);
  const countLabel = items.length + (items.length === 1 ? ' piece' : ' pieces');

  const currentActive = activeItem ? state.wardrobe.find((w) => w.id === activeItem.id) ?? null : null;

  const handleRemoveItemBg = async (item: WardrobeItem) => {
    if (processingItemBg) return;
    setProcessingItemBg(true);
    setItemBgWarning(undefined);
    try {
      const source = item.originalImg ?? item.img;
      const res = await extractClothingOnHanger(source, item.category);
      updateWardrobeItem(item.id, {
        originalImg: source,
        img: res.cutoutDataUrl,
        bgRemoved: true,
      });
      setItemBgWarning(res.warning);
      if (res.quality === 'clean') {
        showToast('Extracted cloth onto hanger');
      }
    } catch {
      showToast('Could not process photo');
    } finally {
      setProcessingItemBg(false);
    }
  };

  const handleUndoItemBg = (item: WardrobeItem) => {
    if (!item.originalImg) return;
    updateWardrobeItem(item.id, {
      img: item.originalImg,
      originalImg: undefined,
      bgRemoved: false,
    });
    setItemBgWarning(undefined);
    showToast('Original photo restored');
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#EFE7E0', color: '#201915' }}>
      <div
        className="screen-scroll"
        style={{
          paddingBottom: 104,
          background: 'linear-gradient(180deg, #261D19 0px, #261D19 120px, #4A3C34 190px, #EFE7E0 300px)',
          backgroundAttachment: 'local',
        }}
      >
        <header style={{ padding: '30px 20px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <h1 style={{ margin: 0, fontSize: 27, lineHeight: 1.2, fontWeight: 700, color: '#FFFFFF' }}>
              My Wardrobe
            </h1>
            <div style={{ fontSize: 14, color: '#E2D7CE' }}>{countLabel}</div>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            aria-label="Add an item"
            className="v-btn-champagne"
            style={{
              width: 48,
              height: 48,
              flexShrink: 0,
              borderRadius: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </header>

        <div
          className="v-card"
          style={{
            margin: '24px 20px 0',
            padding: 6,
            display: 'flex',
            gap: 4,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          {(['All', 'Tops', 'Bottoms', 'Dresses', 'Shoes', 'Accessories'] as const).map((label) => {
            const on = label === filter;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setFilter(label)}
                aria-pressed={on}
                className={on ? 'shine soft v-btn-dark' : undefined}
                style={{
                  flex: label === 'Accessories' ? '0 0 auto' : '1 0 auto',
                  padding: '0 12px',
                  minHeight: 42,
                  border: 'none',
                  borderRadius: 18,
                  background: on ? undefined : 'transparent',
                  color: on ? '#FFFFFF' : '#5A4C44',
                  fontSize: 12,
                  fontWeight: on ? 600 : 500,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div
          className="v-btn-champagne"
          style={{
            margin: '16px 20px 0',
            padding: '14px 16px',
            borderRadius: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.45, color: '#3A2E28' }}>
            Pieces marked <strong>Reference</strong> are used to size everything new.
          </p>
          <button
            type="button"
            onClick={() => navigate('profile')}
            style={{
              flexShrink: 0,
              border: 'none',
              background: 'transparent',
              fontSize: 13,
              fontWeight: 700,
              color: '#201915',
              padding: '12px 0',
              textDecoration: 'underline',
            }}
          >
            Manage
          </button>
        </div>

        <div style={{ margin: '18px 20px 0', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setItemBgWarning(undefined);
                setActiveItem(item);
              }}
              className="v-card-soft"
              style={{
                border: 'none',
                padding: 0,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                textAlign: 'left',
                color: '#201915',
              }}
            >
              <div
                style={{
                  position: 'relative',
                  height: 178,
                  width: '100%',
                  background: item.bgRemoved
                    ? 'radial-gradient(circle at 50% 45%, #FFFFFF 0%, #F4ECE4 100%)'
                    : '#ECE3DB',
                }}
              >
                <span className="pshine">
                  <img
                    src={item.img}
                    alt=""
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: item.bgRemoved ? 'contain' : 'cover',
                      padding: item.bgRemoved ? 10 : 0,
                      filter: item.bgRemoved ? 'drop-shadow(0 8px 14px rgba(38, 29, 25, 0.16))' : undefined,
                      display: 'block',
                    }}
                  />
                </span>
                {item.isReference && (
                  <div
                    className="v-btn-champagne"
                    style={{
                      position: 'absolute',
                      left: 10,
                      top: 10,
                      fontSize: 11,
                      fontWeight: 700,
                      borderRadius: 10,
                      padding: '4px 9px',
                      zIndex: 3,
                    }}
                  >
                    Reference
                  </div>
                )}
                {item.bgRemoved && (
                  <div
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: 10,
                      fontSize: 10,
                      fontWeight: 700,
                      color: '#5A4C44',
                      background: 'rgba(255, 255, 255, 0.85)',
                      borderRadius: 8,
                      padding: '3px 7px',
                      zIndex: 3,
                    }}
                  >
                    Cutout
                  </div>
                )}
              </div>
              <div style={{ padding: '10px 12px 13px', display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{item.name}</div>
                <div style={{ fontSize: 12, color: '#6F6158' }}>
                  Worn {item.wears} {item.wears === 1 ? 'time' : 'times'}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <BottomNav active="wardrobe" />

      {currentActive && (
        <div className="v-sheet-backdrop" onClick={() => setActiveItem(null)}>
          <div className="v-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>{currentActive.name}</h2>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="Close"
                style={{ border: 'none', background: '#EFE7E0', width: 34, height: 34, borderRadius: 17, fontWeight: 700 }}
              >
                ✕
              </button>
            </div>

            {/* Clean preview card + Remove background / Undo */}
            <div
              style={{
                borderRadius: 20,
                background: 'radial-gradient(circle at 50% 42%, #FFFFFF 0%, #EFE7E0 100%)',
                padding: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                marginBottom: 12,
                boxShadow: 'inset 0 1px 0 #FFFFFF',
              }}
            >
              <div
                style={{
                  width: 90,
                  height: 110,
                  borderRadius: 14,
                  background: '#FFFFFF',
                  overflow: 'hidden',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(38, 29, 25, 0.08)',
                }}
              >
                <img
                  src={currentActive.img}
                  alt={currentActive.name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: currentActive.bgRemoved ? 'contain' : 'cover',
                    padding: currentActive.bgRemoved ? 6 : 0,
                    filter: currentActive.bgRemoved ? 'drop-shadow(0 6px 10px rgba(38, 29, 25, 0.16))' : undefined,
                    display: 'block',
                  }}
                />
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 13, color: '#6F6158' }}>
                  Size {currentActive.size} · {currentActive.specs}
                </div>
                <div style={{ fontSize: 12, color: '#8C5B42', fontWeight: 600 }}>
                  Worn {currentActive.wears} times
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
                  {!currentActive.bgRemoved ? (
                    <button
                      type="button"
                      disabled={processingItemBg}
                      onClick={() => handleRemoveItemBg(currentActive)}
                      className="v-btn-champagne"
                      style={{
                        borderRadius: 14,
                        padding: '8px 12px',
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {processingItemBg ? 'Extracting…' : 'Remove bg & hang'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleUndoItemBg(currentActive)}
                      style={{
                        border: 'none',
                        borderRadius: 14,
                        padding: '8px 14px',
                        background: '#261D19',
                        color: '#FFFFFF',
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      Undo cutout
                    </button>
                  )}
                </div>
              </div>
            </div>

            {itemBgWarning && (
              <div
                style={{
                  marginBottom: 12,
                  borderRadius: 14,
                  background: '#F7E1D9',
                  color: '#8E3920',
                  padding: '10px 12px',
                  fontSize: 12,
                  lineHeight: 1.4,
                }}
              >
                {itemBgWarning}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                onClick={() => toggleWardrobeReference(currentActive.id)}
                className={currentActive.isReference ? 'v-btn-champagne' : 'shine v-btn-dark'}
                style={{ minHeight: 48, borderRadius: 24, fontSize: 14, fontWeight: 600 }}
              >
                {currentActive.isReference ? '✓ Reference piece (tap to remove)' : 'Mark as Reference piece'}
              </button>
              <button
                type="button"
                onClick={() => logWardrobeWear(currentActive.id)}
                style={{
                  minHeight: 48,
                  border: 'none',
                  borderRadius: 24,
                  background: '#EFE7E0',
                  color: '#201915',
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                Log wear (+1)
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteWardrobeItem(currentActive.id);
                  setActiveItem(null);
                }}
                style={{
                  minHeight: 44,
                  border: 'none',
                  borderRadius: 22,
                  background: '#F7E1D9',
                  color: '#8E3920',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                Remove from wardrobe
              </button>
            </div>
          </div>
        </div>
      )}

      <WardrobeAddModal open={showAdd} onClose={() => setShowAdd(false)} />
    </div>
  );
};
