import React, { useMemo, useState } from 'react';
import { BottomNav } from '../components/BottomNav';
import { OutfitFlatlayBoard } from '../components/OutfitFlatlayBoard';
import { useApp } from '../context/AppContext';
import { TODAY_LOOKS } from '../data/catalog';
import { WardrobeItem } from '../types';
import { recommendBestSize } from '../utils/fitEngine';
import { buildOutfitCombinations } from '../utils/outfitGenerator';

export const TodayScreen: React.FC = () => {
  const {
    state,
    allProducts,
    unreadNotifications,
    navigate,
    openProduct,
    shuffleTodayLook,
    setTodayLookIndex,
    toggleWearToday,
    markNotificationsRead,
    openTryOn,
    openAddToCalendar,
  } = useApp();

  const [showNotifs, setShowNotifs] = useState(false);
  const [showStylistSheet, setShowStylistSheet] = useState(false);
  const [stylistPrompt, setStylistPrompt] = useState('');

  const lookIdx = state.todayLookIndex % TODAY_LOOKS.length;
  const currentLook = TODAY_LOOKS[lookIdx];

  const todayFullItems: WardrobeItem[] = useMemo(() => {
    const base = currentLook.itemIds.map(
      (id) => state.wardrobe.find((w) => w.id === id) ?? state.wardrobe[0]
    );
    const hasDress = base.some((w) => w.category === 'Dresses');
    const watch = hasDress ? undefined : state.wardrobe.find((w) => w.category === 'Accessories');
    return watch ? [...base, watch] : base;
  }, [currentLook.itemIds, state.wardrobe]);

  const previewCombos = useMemo(() => {
    const byId = new Map(state.wardrobe.map((w) => [w.id, w]));
    return buildOutfitCombinations(
      state.wardrobe,
      state.profile.preferredStyles,
      state.customOutfits ?? []
    )
      .slice(0, 2)
      .map((combo) => ({
        combo,
        items: combo.itemIds
          .map((id) => byId.get(id))
          .filter((x): x is WardrobeItem => Boolean(x))
          .slice(0, 4),
      }));
  }, [state.wardrobe, state.profile.preferredStyles, state.customOutfits]);

  const nearYouProducts = useMemo(() => {
    const preferred = ['p-linen-shirt', 'p-tapered-chinos']
      .map((id) => allProducts.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    const items = preferred.length === 2 ? preferred : allProducts.slice(0, 2);
    return items.map((product) => ({
      product,
      rec: recommendBestSize(product, state.profile, state.wardrobe),
    }));
  }, [allProducts, state.profile, state.wardrobe]);

  const handleOpenNotifs = () => {
    setShowNotifs(true);
    markNotificationsRead();
  };

  const handlePickStylistOccasion = (idx: number) => {
    setTodayLookIndex(idx);
    setShowStylistSheet(false);
    document.getElementById('todays-look')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = stylistPrompt.toLowerCase();
    if (q.includes('festive') || q.includes('kurta') || q.includes('mehendi') || q.includes('dinner')) {
      handlePickStylistOccasion(1);
    } else if (q.includes('casual') || q.includes('evening') || q.includes('jacket') || q.includes('cool')) {
      handlePickStylistOccasion(2);
    } else {
      handlePickStylistOccasion(0);
    }
    setStylistPrompt('');
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#EFE7E0', color: '#201915' }}>
      <div
        className="screen-scroll"
        style={{
          paddingBottom: 104,
          background: 'linear-gradient(180deg, #261D19 0px, #261D19 250px, #4A3C34 330px, #EFE7E0 440px)',
          backgroundAttachment: 'local',
        }}
      >
        <header style={{ padding: '26px 20px 0', display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ width: 44 }} />
            <div
              className="foil"
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 32,
                fontWeight: 600,
                letterSpacing: '0.01em',
                color: '#FFFFFF',
              }}
            >
              Vishora
            </div>
            <button
              type="button"
              onClick={handleOpenNotifs}
              aria-label="Notifications"
              style={{
                position: 'relative',
                width: 44,
                height: 44,
                border: 'none',
                borderRadius: 22,
                background: 'transparent',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4" />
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
                    background: '#D9B08F',
                  }}
                />
              )}
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <h1 style={{ margin: 0, fontSize: 27, lineHeight: 1.2, fontWeight: 700, color: '#FFFFFF' }}>
              Hi, {state.profile.name || 'there'}
            </h1>
            <div style={{ fontSize: 14, color: '#E2D7CE' }}>24° and clear · your meeting is at 11</div>
            {state.profile.preferredStyles?.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                {state.profile.preferredStyles.map((style) => (
                  <span
                    key={style}
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#EAC7A6',
                      background: 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid rgba(234, 199, 166, 0.28)',
                      borderRadius: 10,
                      padding: '3px 9px',
                    }}
                  >
                    {style}
                  </span>
                ))}
              </div>
            )}
          </div>
        </header>

        {state.activeOrder && !state.activeOrder.returned && (
          <button
            type="button"
            onClick={() => navigate('order')}
            style={{
              margin: '16px 20px 0',
              width: 'calc(100% - 40px)',
              padding: '12px 16px',
              borderRadius: 20,
              border: '1px solid rgba(234, 199, 166, 0.4)',
              background: 'rgba(58, 42, 33, 0.85)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              textAlign: 'left',
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#EAC7A6' }}>
                {state.activeOrder.step === 4 ? 'Rider at your door' : `Arriving in ~${state.activeOrder.etaMinutes} min`}
              </div>
              <div style={{ fontSize: 12, color: '#E2D7CE' }}>
                {state.activeOrder.productName} · Size {state.activeOrder.size}
              </div>
            </div>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#EAC7A6' }}>Track →</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowStylistSheet(true)}
          className="gloss"
          style={{
            margin: '22px 20px 0',
            width: 'calc(100% - 40px)',
            height: 172,
            border: 'none',
            padding: 0,
            borderRadius: 26,
            background: '#E3CABB',
            display: 'flex',
            overflow: 'hidden',
            textAlign: 'left',
            color: '#201915',
            boxShadow: '0 14px 30px rgba(38, 29, 25, 0.25)',
          }}
        >
          <div style={{ flex: 1, padding: '24px 0 22px 22px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8 }}>
            <div style={{ fontSize: 22, lineHeight: 1.15, fontWeight: 700 }}>Your AI Stylist</div>
            <div style={{ fontSize: 14, lineHeight: 1.45, color: '#5E4D43' }}>
              Outfit ideas for any occasion, from your own wardrobe
            </div>
          </div>
          <div style={{ position: 'relative', width: 150, flexShrink: 0, height: '100%' }}>
            <span className="pshine">
              <img src="/assets/olive-overshirt.jpg" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </span>
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: 14,
                bottom: 14,
                width: 40,
                height: 40,
                borderRadius: 20,
                background: 'linear-gradient(135deg, #F8EEE6 0%, #E6D0C1 35%, #CFAE97 70%, #EEDDD0 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(38, 29, 25, 0.2)',
                zIndex: 3,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#201915" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </span>
          </div>
        </button>

        <div style={{ margin: '16px 20px 0', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
          <button
            type="button"
            onClick={() => navigate('wardrobe')}
            className="v-card-soft"
            style={{
              height: 104,
              border: 'none',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              color: '#201915',
            }}
          >
            <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 7a2 2 0 1 0-2-2M12 7v2l9 7a1 1 0 0 1-.6 1.8H3.6A1 1 0 0 1 3 16l9-7" />
            </svg>
            <span style={{ fontSize: 13, fontWeight: 600 }}>My Wardrobe</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('planner')}
            className="v-card-soft"
            style={{
              height: 104,
              border: 'none',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              color: '#201915',
            }}
          >
            <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="5" width="16" height="15" rx="2" />
              <path d="M4 10h16M9 3v4M15 3v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" />
            </svg>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Outfit Planner</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('fit-check')}
            className="v-card-soft"
            style={{
              height: 104,
              border: 'none',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              color: '#201915',
            }}
          >
            <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 3l1.9 5.6 5.6 1.9-5.6 1.9L11 18l-1.9-5.6-5.6-1.9 5.6-1.9zM19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7z" />
            </svg>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Fit Check</span>
          </button>
        </div>

        <section id="todays-look" style={{ margin: '30px 20px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Today's Look</h2>
            <button
              type="button"
              onClick={shuffleTodayLook}
              style={{
                minHeight: 44,
                padding: '0 4px',
                border: 'none',
                background: 'transparent',
                color: '#8C5B42',
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              Shuffle · {lookIdx + 1}/{TODAY_LOOKS.length}
            </button>
          </div>

          <div
            className="v-card"
            style={{
              padding: '12px 14px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <OutfitFlatlayBoard items={todayFullItems} onItemClick={() => navigate('wardrobe')} />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                paddingTop: 2,
              }}
            >
              <button
                type="button"
                onClick={() =>
                  openTryOn({
                    title: currentLook.occasion,
                    note: currentLook.reason,
                    itemIds: todayFullItems.map((i) => i.id),
                  })
                }
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#5A4C44',
                  fontSize: 13,
                  fontWeight: 600,
                  padding: '8px 4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 7a2 2 0 1 0-2-2M12 7v2l9 7a1 1 0 0 1-.6 1.8H3.6A1 1 0 0 1 3 16l9-7" />
                </svg>
                Try on
              </button>

              <button
                type="button"
                onClick={() =>
                  openAddToCalendar({
                    title: currentLook.occasion,
                    note: currentLook.reason,
                    itemIds: todayFullItems.map((i) => i.id),
                  })
                }
                style={{
                  border: 'none',
                  borderRadius: 20,
                  background: '#1E1815',
                  color: '#FFFFFF',
                  padding: '9px 16px',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                Add to calendar
              </button>
            </div>
          </div>

          <p
            style={{
              margin: 0,
              fontFamily: 'var(--font-serif)',
              fontStyle: 'italic',
              fontSize: 20,
              lineHeight: 1.3,
              color: '#3A2E28',
            }}
          >
            {currentLook.reason}
          </p>

          {!state.wornToday ? (
            <button
              type="button"
              onClick={toggleWearToday}
              className="shine v-btn-dark"
              style={{
                minHeight: 54,
                borderRadius: 27,
                fontSize: 15,
                fontWeight: 600,
              }}
            >
              Wear this today
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleWearToday}
              className="v-btn-champagne"
              style={{
                minHeight: 54,
                borderRadius: 27,
                fontSize: 15,
                fontWeight: 600,
              }}
            >
              Logged for today ✓
            </button>
          )}
        </section>

        <section style={{ margin: '30px 20px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Outfit combinations</h2>
            <button
              type="button"
              onClick={() => navigate('outfits')}
              style={{
                border: 'none',
                background: 'transparent',
                fontSize: 14,
                fontWeight: 600,
                padding: '12px 0',
                color: '#8C5B42',
              }}
            >
              See all
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            {previewCombos.slice(0, 2).map(({ combo, items }) => (
              <div
                key={combo.id}
                className="v-card"
                style={{
                  padding: '8px 8px 10px',
                  borderRadius: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <OutfitFlatlayBoard items={items} compact onItemClick={() => navigate('outfits')} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 2 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
                    <button
                      type="button"
                      onClick={() =>
                        openTryOn({
                          title: combo.title,
                          note: combo.note,
                          itemIds: items.map((i) => i.id),
                        })
                      }
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#5A4C44',
                        fontSize: 11.5,
                        fontWeight: 600,
                        padding: '4px 2px',
                      }}
                    >
                      Try on
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('outfits')}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#201915',
                        fontSize: 11.5,
                        fontWeight: 600,
                        padding: '4px 2px',
                      }}
                    >
                      Edit
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openAddToCalendar({
                        title: combo.title,
                        note: combo.note,
                        itemIds: items.map((i) => i.id),
                      })
                    }
                    style={{
                      width: '100%',
                      border: 'none',
                      borderRadius: 14,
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
              </div>
            ))}
          </div>
        </section>

        {/* Near you · 1–2 hrs (from Vishora prototype) */}
        <section style={{ margin: '28px 20px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Near you · 1–2 hrs</h2>
            <button
              type="button"
              onClick={() => navigate('shop')}
              style={{
                border: 'none',
                background: 'transparent',
                fontSize: 14,
                fontWeight: 600,
                padding: '8px 0',
                color: '#8C5B42',
              }}
            >
              See all
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
            {nearYouProducts.map(({ product, rec }) => (
              <button
                key={product.id}
                type="button"
                onClick={() => openProduct(product.id, rec.bestSize, 'product', 'today')}
                className="v-card-soft"
                style={{
                  border: 'none',
                  padding: 0,
                  borderRadius: 20,
                  overflow: 'hidden',
                  textAlign: 'left',
                  color: '#201915',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ width: '100%', height: 156, background: '#ECE3DB', overflow: 'hidden' }}>
                  <span className="pshine">
                    <img
                      src={product.img}
                      alt={product.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </span>
                </div>
                <div style={{ width: '100%', padding: '10px 12px 12px', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#201915' }}>{product.name}</div>
                  <div style={{ fontSize: 12, color: '#6F6158' }}>
                    ₹{product.price.toLocaleString('en-IN')} · {rec.fitsAny ? `Your size ${rec.bestSize}` : rec.fitLabel}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Discover Festive & Curated Section entry */}
        <section style={{ margin: '26px 20px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Discover</h2>
            <button
              type="button"
              onClick={() => navigate('discover')}
              style={{
                border: 'none',
                background: 'transparent',
                fontSize: 14,
                fontWeight: 600,
                padding: '8px 0',
                color: '#8C5B42',
              }}
            >
              Explore all
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('discover')}
            style={{
              position: 'relative',
              width: '100%',
              height: 164,
              borderRadius: 22,
              border: 'none',
              padding: 0,
              overflow: 'hidden',
              textAlign: 'left',
              background:
                'radial-gradient(circle at 26% 22%, rgba(212, 180, 118, 0.38) 0%, transparent 46%), radial-gradient(circle at 72% 16%, rgba(196, 162, 102, 0.32) 0%, transparent 42%), linear-gradient(122deg, #4E3E27 0%, #6D5636 46%, #886D45 100%)',
              boxShadow: '0 10px 24px rgba(38, 29, 25, 0.14)',
            }}
          >
            <img
              src="/assets/festive-girls-cutout.png"
              alt="Festive Collection"
              style={{
                position: 'absolute',
                right: 0,
                bottom: 0,
                height: '100%',
                width: 'auto',
                objectFit: 'contain',
                objectPosition: 'right bottom',
                filter: 'drop-shadow(-6px 4px 14px rgba(32, 22, 14, 0.24))',
                pointerEvents: 'none',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(95deg, rgba(46, 35, 22, 0.4) 0%, rgba(46, 35, 22, 0.1) 55%, rgba(46, 35, 22, 0) 100%)',
              }}
            />
            <div
              style={{
                position: 'relative',
                zIndex: 2,
                height: '100%',
                padding: '18px 18px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
              }}
            >
              <div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: 23, lineHeight: 1.1, fontWeight: 600, color: '#FFFFFF' }}>
                  Festive Collection
                </div>
                <div style={{ marginTop: 4, fontSize: 12.5, color: 'rgba(255, 248, 242, 0.88)' }}>
                  Tradition with a modern touch
                </div>
              </div>
              <span
                style={{
                  borderRadius: 16,
                  background: '#F4EAE0',
                  color: '#201915',
                  padding: '6px 14px',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                Explore →
              </span>
            </div>
          </button>
        </section>
      </div>

      <BottomNav active="today" />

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

      {showStylistSheet && (
        <div className="v-sheet-backdrop" onClick={() => setShowStylistSheet(false)}>
          <div className="v-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 26, fontWeight: 600 }}>
                Your AI Stylist
              </h2>
              <button
                type="button"
                onClick={() => setShowStylistSheet(false)}
                aria-label="Close stylist"
                style={{ border: 'none', background: '#EFE7E0', width: 34, height: 34, borderRadius: 17, fontWeight: 700 }}
              >
                ✕
              </button>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: '#6F6158' }}>
              Ask for an occasion or weather mood — styled from your {state.wardrobe.length} wardrobe pieces.
            </p>
            <form onSubmit={handlePromptSubmit} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <input
                type="text"
                placeholder="e.g. client meeting, festive dinner, evening..."
                value={stylistPrompt}
                onChange={(e) => setStylistPrompt(e.target.value)}
                style={{ flex: 1, height: 46, borderRadius: 14, border: 'none', background: '#EFE7E0', padding: '0 14px', fontSize: 14 }}
              />
              <button type="submit" className="shine v-btn-dark" style={{ borderRadius: 23, padding: '0 18px', fontSize: 13, fontWeight: 600 }}>
                Style
              </button>
            </form>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {TODAY_LOOKS.map((l, idx) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => handlePickStylistOccasion(idx)}
                  style={{
                    border: idx === lookIdx ? '1.5px solid #8C5B42' : 'none',
                    borderRadius: 16,
                    background: '#EFE7E0',
                    padding: '12px 14px',
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#201915' }}>{l.occasion}</div>
                  <div style={{ fontSize: 12, color: '#5A4C44' }}>{l.reason}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
