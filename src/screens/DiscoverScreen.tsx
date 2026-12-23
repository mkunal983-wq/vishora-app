import React, { useMemo, useState } from 'react';
import { BottomNav } from '../components/BottomNav';
import { OutfitFlatlayBoard } from '../components/OutfitFlatlayBoard';
import { useApp } from '../context/AppContext';
import {
  DISCOVER_COLLECTIONS,
  DISCOVER_SHOWCASE_ITEMS,
  DiscoverCollectionId,
  DiscoverCollectionSpec,
} from '../data/discoverCollections';
import { StoreProduct, WardrobeItem } from '../types';
import { recommendBestSize } from '../utils/fitEngine';

type DiscoverFilter = 'All' | DiscoverCollectionId;

const COLLECTION_PRODUCT_FILTERS: Record<DiscoverFilter, string[]> = {
  All: [
    'p-festive-lehenga',
    'p-banarasi-saree',
    'p-anarkali-dress',
    'p-linen-shirt',
    'p-denim-jacket',
    'p-straight-trousers',
  ],
  festive: ['p-festive-lehenga', 'p-banarasi-saree', 'p-anarkali-dress', 'p-cotton-kurta'],
  winter: ['p-straight-trousers', 'p-denim-jacket', 'p-linen-shirt', 'p-tapered-chinos'],
  trek: ['p-denim-jacket', 'p-camp-collar', 'p-tapered-chinos', 'p-linen-shirt'],
  casual: ['p-linen-shirt', 'p-camp-collar', 'p-tapered-chinos', 'p-straight-trousers'],
  concert: ['p-denim-jacket', 'p-tapered-chinos', 'p-camp-collar', 'p-straight-trousers'],
};

/**
 * Real worn-outfit photos showing people wearing each style for Discover cards.
 */
const PRODUCT_WORN_PHOTO: Record<string, string> = {
  'p-festive-lehenga': '/assets/discover/festive-1.jpg',
  'p-banarasi-saree': '/assets/discover/festive-3.jpg',
  'p-anarkali-dress': '/assets/discover/festive-2.jpg',
  'p-cotton-kurta': '/assets/discover/festive-2.jpg',
  'p-linen-shirt': '/assets/discover/casual-1.jpg',
  'p-camp-collar': '/assets/discover/casual-2.jpg',
  'p-tapered-chinos': '/assets/discover/casual-4.jpg',
  'p-denim-jacket': '/assets/discover/concert-1.jpg',
  'p-straight-trousers': '/assets/discover/winter-1.jpg',
};

export const DiscoverScreen: React.FC = () => {
  const {
    state,
    allProducts,
    cartCount,
    unreadNotifications,
    navigate,
    openProduct,
    toggleLikeProduct,
    markNotificationsRead,
    openTryOn,
    openAddToCalendar,
  } = useApp();

  const [activeFilter, setActiveFilter] = useState<DiscoverFilter>('All');
  const [openedCollection, setOpenedCollection] = useState<DiscoverCollectionSpec | null>(null);
  const [showBoardIds, setShowBoardIds] = useState<Record<string, boolean>>({});
  const [showNotifs, setShowNotifs] = useState(false);

  const itemById = useMemo(
    () => new Map([...DISCOVER_SHOWCASE_ITEMS, ...state.wardrobe].map((w) => [w.id, w])),
    [state.wardrobe]
  );

  const visibleBanners = useMemo(() => {
    if (activeFilter === 'All') return DISCOVER_COLLECTIONS;
    return DISCOVER_COLLECTIONS.filter((c) => c.id === activeFilter);
  }, [activeFilter]);

  const filteredProducts = useMemo(() => {
    const preferredIds = COLLECTION_PRODUCT_FILTERS[activeFilter];
    const picked = preferredIds
      .map((id) => allProducts.find((p) => p.id === id))
      .filter((p): p is StoreProduct => Boolean(p));
    if (activeFilter === 'All') {
      const rest = allProducts.filter((p) => !preferredIds.includes(p.id));
      return [...picked, ...rest];
    }
    return picked.length > 0 ? picked : allProducts;
  }, [allProducts, activeFilter]);

  const handleOpenProduct = (p: StoreProduct) => {
    const rec = recommendBestSize(p, state.profile, state.wardrobe);
    openProduct(p.id, rec.bestSize, 'product', 'discover');
  };

  // Sub-view: Real Pinterest / lookbook photos of people wearing outfits for the pressed banner
  if (openedCollection) {
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#EFE7E0', color: '#201915' }}>
        <div
          className="screen-scroll"
          style={{
            paddingBottom: 108,
            background: 'linear-gradient(180deg, #261D19 0px, #261D19 145px, #4A3C34 215px, #EFE7E0 320px)',
            backgroundAttachment: 'local',
          }}
        >
          <header style={{ padding: '22px 18px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button
                type="button"
                onClick={() => setOpenedCollection(null)}
                aria-label="Back to Discover"
                className="v-btn-champagne"
                style={{
                  width: 42,
                  height: 42,
                  flexShrink: 0,
                  borderRadius: 21,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
              <div>
                <h1 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 27, lineHeight: 1.1, fontWeight: 600, color: '#FFFFFF' }}>
                  {openedCollection.titleLine1} {openedCollection.titleLine2}
                </h1>
                <div style={{ marginTop: 2, fontSize: 12.5, color: '#E2D7CE' }}>
                  {openedCollection.outfits.length} real lookbook outfits · {openedCollection.subtitle}
                </div>
              </div>
            </div>
          </header>

          {/* 2-column grid of real worn-outfit lookbook photos + flatlay piece toggle */}
          <div
            style={{
              margin: '20px 14px 0',
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 10,
            }}
          >
            {openedCollection.outfits.map((look) => {
              const items = look.itemIds
                .map((id) => itemById.get(id))
                .filter((x): x is WardrobeItem => Boolean(x));
              const showingPieces = Boolean(showBoardIds[look.id]);

              return (
                <section
                  key={look.id}
                  className="v-card"
                  style={{
                    padding: '8px 8px 10px',
                    borderRadius: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  {showingPieces ? (
                    <OutfitFlatlayBoard
                      items={items}
                      compact
                      onItemClick={() =>
                        openTryOn({
                          title: look.title,
                          note: look.subtitle,
                          itemIds: look.itemIds,
                        })
                      }
                    />
                  ) : (
                    <div
                      onClick={() =>
                        openTryOn({
                          title: look.title,
                          note: look.subtitle,
                          itemIds: look.itemIds,
                        })
                      }
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: 214,
                        borderRadius: 14,
                        overflow: 'hidden',
                        background: '#DCD0C4',
                        cursor: 'pointer',
                      }}
                    >
                      <img
                        src={look.wornPhoto}
                        alt={look.title}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          objectPosition: 'center top',
                          display: 'block',
                        }}
                      />
                    </div>
                  )}

                  <div style={{ padding: '0 2px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: '#201915',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {look.title}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5, paddingTop: 1 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                      <button
                        type="button"
                        onClick={() =>
                          openTryOn({
                            title: look.title,
                            note: look.subtitle,
                            itemIds: look.itemIds,
                          })
                        }
                        style={{
                          border: 'none',
                          borderRadius: 11,
                          background: '#EFE7E0',
                          color: '#201915',
                          padding: '6px 4px',
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      >
                        Try on
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setShowBoardIds((prev) => ({
                            ...prev,
                            [look.id]: !prev[look.id],
                          }))
                        }
                        style={{
                          border: 'none',
                          borderRadius: 11,
                          background: showingPieces ? '#261D19' : '#EFE7E0',
                          color: showingPieces ? '#FFFFFF' : '#5A4C44',
                          padding: '6px 4px',
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      >
                        {showingPieces ? 'Photo' : 'Pieces'}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        openAddToCalendar({
                          title: look.title,
                          note: look.subtitle,
                          itemIds: look.itemIds,
                        })
                      }
                      style={{
                        width: '100%',
                        border: 'none',
                        borderRadius: 13,
                        background: '#1E1815',
                        color: '#FFFFFF',
                        padding: '7px 8px',
                        fontSize: 11.5,
                        fontWeight: 600,
                      }}
                    >
                      Add to calendar
                    </button>
                  </div>
                </section>
              );
            })}
          </div>
        </div>

        <BottomNav active="discover" />
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#EFE7E0', color: '#201915' }}>
      <div className="screen-scroll" style={{ paddingBottom: 108 }}>
        {/* Header */}
        <header
          style={{
            padding: '22px 18px 0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--font-serif)',
              fontSize: 32,
              lineHeight: 1.1,
              fontWeight: 700,
              color: '#201915',
              letterSpacing: '-0.02em',
            }}
          >
            Discover
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => navigate('shop')}
              style={{
                border: '1px solid rgba(111, 97, 88, 0.16)',
                borderRadius: 19,
                padding: '8px 12px',
                background: '#261D19',
                color: '#FAF5F0',
                fontSize: 12,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                boxShadow: '0 4px 10px rgba(38, 29, 25, 0.14)',
              }}
            >
              Shop nearby
            </button>

            <button
              type="button"
              onClick={() => navigate('checkout')}
              aria-label={`Shopping bag (${cartCount})`}
              style={{
                position: 'relative',
                width: 40,
                height: 40,
                borderRadius: 20,
                border: '1px solid rgba(111, 97, 88, 0.14)',
                background: '#FAF5F0',
                color: '#201915',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 10px rgba(38, 29, 25, 0.06)',
              }}
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 7h12l1 13H5L6 7z" />
                <path d="M9 7a3 3 0 0 1 6 0" />
              </svg>
              {cartCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: -2,
                    right: -2,
                    minWidth: 18,
                    height: 18,
                    borderRadius: 9,
                    padding: '0 4px',
                    background: '#261D19',
                    color: '#FFFFFF',
                    fontSize: 10,
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1.5px solid #FAF5F0',
                  }}
                >
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                markNotificationsRead();
                setShowNotifs(true);
              }}
              aria-label="Notifications"
              style={{
                position: 'relative',
                width: 42,
                height: 42,
                borderRadius: 21,
                border: '1px solid rgba(111, 97, 88, 0.14)',
                background: '#FAF5F0',
                color: '#201915',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 10px rgba(38, 29, 25, 0.06)',
              }}
            >
              <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              {unreadNotifications > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: 9,
                    right: 10,
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    background: '#9E3E26',
                    border: '1.5px solid #FAF5F0',
                  }}
                />
              )}
            </button>
          </div>
        </header>

        {/* Collection Filter Pills */}
        <div
          style={{
            margin: '14px 18px 0',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            overflowX: 'auto',
            scrollbarWidth: 'none',
            paddingBottom: 2,
          }}
        >
          {(
            [
              { id: 'All', label: 'All' },
              ...DISCOVER_COLLECTIONS.map((c) => ({ id: c.id, label: c.pillLabel })),
            ] as Array<{ id: DiscoverFilter; label: string }>
          ).map((pill) => {
            const on = activeFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setActiveFilter(pill.id)}
                style={{
                  flex: '0 0 auto',
                  border: on ? 'none' : '1px solid rgba(111, 97, 88, 0.14)',
                  borderRadius: 20,
                  padding: '8px 15px',
                  fontSize: 12.5,
                  fontWeight: 600,
                  background: on ? '#261D19' : '#FAF5F0',
                  color: on ? '#FFFFFF' : '#4A3C34',
                  boxShadow: on ? '0 6px 14px rgba(38, 29, 25, 0.2)' : 'none',
                }}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        {/* Editorial Collection Banners */}
        <div style={{ margin: '16px 18px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {visibleBanners.map((col, idx) => {
            const isHero = idx === 0 && activeFilter === 'All';
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => setOpenedCollection(col)}
                style={{
                  position: 'relative',
                  width: '100%',
                  height: isHero || activeFilter !== 'All' ? 228 : 178,
                  borderRadius: 24,
                  border: 'none',
                  padding: 0,
                  overflow: 'hidden',
                  textAlign: 'left',
                  background: col.bgStyle,
                  boxShadow: '0 14px 28px rgba(38, 29, 25, 0.16)',
                  cursor: 'pointer',
                }}
              >
                <img
                  src={col.img}
                  alt={`${col.titleLine1} ${col.titleLine2}`}
                  style={
                    col.isCutout
                      ? {
                          position: 'absolute',
                          right: -4,
                          bottom: 0,
                          height: '100%',
                          width: 'auto',
                          objectFit: 'contain',
                          objectPosition: 'right bottom',
                          display: 'block',
                          filter: 'drop-shadow(-6px 4px 16px rgba(32, 22, 14, 0.25))',
                          pointerEvents: 'none',
                        }
                      : {
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          objectPosition: col.imgPosition,
                          display: 'block',
                        }
                  }
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: col.isCutout
                      ? 'linear-gradient(95deg, rgba(46, 35, 22, 0.42) 0%, rgba(46, 35, 22, 0.12) 55%, rgba(46, 35, 22, 0) 100%)'
                      : 'linear-gradient(95deg, rgba(24, 18, 15, 0.88) 0%, rgba(36, 27, 22, 0.64) 48%, rgba(36, 27, 22, 0.1) 100%)',
                  }}
                />
                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    height: '100%',
                    padding: isHero || activeFilter !== 'All' ? '22px 20px' : '18px 18px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    maxWidth: '66%',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <h2
                      style={{
                        margin: 0,
                        fontFamily: 'var(--font-serif)',
                        fontSize: isHero || activeFilter !== 'All' ? 30 : 25,
                        lineHeight: 1.05,
                        fontWeight: 600,
                        color: '#FFFFFF',
                      }}
                    >
                      {col.titleLine1}
                      <br />
                      {col.titleLine2}
                    </h2>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 12.5,
                        lineHeight: 1.35,
                        color: 'rgba(255, 248, 242, 0.9)',
                      }}
                    >
                      {col.subtitle}
                    </p>
                  </div>

                  <span
                    style={{
                      borderRadius: 20,
                      background: '#F4EAE0',
                      color: '#201915',
                      padding: '8px 16px',
                      fontSize: 12.5,
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      boxShadow: '0 6px 14px rgba(0, 0, 0, 0.18)',
                    }}
                  >
                    {col.cta} · {col.outfits.length} looks →
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Recommended for You — Real Worn Outfit Photos */}
        <section style={{ margin: '22px 18px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, color: '#201915' }}>
              Recommended for You
            </h2>
            <span style={{ fontSize: 12, color: '#6F6158' }}>
              Matched to Size {state.profile.usualTopSize}
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 12,
            }}
          >
            {filteredProducts.map((product) => {
              const isLiked = state.likedProductIds.includes(product.id);
              const rec = recommendBestSize(product, state.profile, state.wardrobe);
              const wornPhoto = PRODUCT_WORN_PHOTO[product.id] ?? product.img;

              return (
                <article
                  key={product.id}
                  className="v-card"
                  onClick={() => handleOpenProduct(product)}
                  style={{
                    padding: '8px 8px 11px',
                    borderRadius: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      position: 'relative',
                      height: 182,
                      borderRadius: 14,
                      background: '#DCD0C4',
                      overflow: 'hidden',
                    }}
                  >
                    <img
                      src={wornPhoto}
                      alt={product.name}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        objectPosition: 'center top',
                        display: 'block',
                      }}
                    />

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLikeProduct(product.id);
                      }}
                      aria-label={isLiked ? `Remove ${product.name} from saved` : `Save ${product.name}`}
                      aria-pressed={isLiked}
                      style={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        width: 30,
                        height: 30,
                        borderRadius: 15,
                        border: 'none',
                        background: 'rgba(250, 245, 240, 0.9)',
                        color: isLiked ? '#9E3E26' : '#5A4C44',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <svg
                        aria-hidden="true"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill={isLiked ? 'currentColor' : 'none'}
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                      </svg>
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3, padding: '0 2px' }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: '#201915',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {product.name}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: '#201915' }}>
                        ₹{product.price.toLocaleString('en-IN')}
                      </span>
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 600,
                          color: rec.fitsAny ? '#2E6648' : '#8C5B42',
                        }}
                      >
                        {rec.fitsAny ? `Size ${rec.bestSize} fit` : `Try ${rec.bestSize}`}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      <BottomNav active="discover" />

      {showNotifs && (
        <div className="v-sheet-backdrop" onClick={() => setShowNotifs(false)}>
          <div className="v-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Notifications</h2>
              <button
                type="button"
                onClick={() => setShowNotifs(false)}
                aria-label="Close notifications"
                style={{ border: 'none', background: '#EFE7E0', width: 34, height: 34, borderRadius: 17, fontWeight: 700 }}
              >
                ✕
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {state.notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setShowNotifs(false);
                    if (n.targetScreen) navigate(n.targetScreen);
                  }}
                  style={{
                    border: 'none',
                    borderRadius: 18,
                    background: '#EFE7E0',
                    padding: '12px 14px',
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#201915' }}>{n.title}</span>
                    <span style={{ fontSize: 11, color: '#6F6158' }}>{n.time}</span>
                  </div>
                  <div style={{ fontSize: 13, lineHeight: 1.4, color: '#5A4C44' }}>{n.body}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
