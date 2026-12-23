import React, { useMemo } from 'react';
import { BottomNav } from '../components/BottomNav';
import { useApp } from '../context/AppContext';
import { recommendBestSize } from '../utils/fitEngine';

const NEARBY_STORES: Array<{
  name: 'Kora Studio' | 'Loom & Lane';
  distance: string;
  eta: string;
}> = [
  { name: 'Kora Studio', distance: '2.1 km away', eta: '60–90 min' },
  { name: 'Loom & Lane', distance: '3.4 km away', eta: '75–110 min' },
];

export const ShopNearbyScreen: React.FC = () => {
  const {
    state,
    allProducts,
    navigate,
    openProduct,
    setShopOnlyFit,
    setShopStoreFilter,
  } = useApp();

  const evaluatedProducts = useMemo(() => {
    return allProducts.map((product) => {
      const rec = recommendBestSize(product, state.profile, state.wardrobe);
      return {
        product,
        rec,
        meta: `₹${product.price.toLocaleString('en-IN')} · ${product.store}`,
      };
    });
  }, [allProducts, state.profile, state.wardrobe]);

  const storeFiltered = useMemo(() => {
    if (state.shopStoreFilter === 'All') return evaluatedProducts;
    return evaluatedProducts.filter((e) => e.product.store === state.shopStoreFilter);
  }, [evaluatedProducts, state.shopStoreFilter]);

  const visibleProducts = useMemo(() => {
    if (!state.shopOnlyFit) return storeFiltered;
    return storeFiltered.filter((e) => e.rec.fitsAny);
  }, [storeFiltered, state.shopOnlyFit]);

  const fittingCount = storeFiltered.filter((e) => e.rec.fitsAny).length;
  const countLabel = state.shopOnlyFit
    ? `Showing ${visibleProducts.length} of ${storeFiltered.length} pieces that fit you`
    : `${fittingCount} of ${storeFiltered.length} pieces fit your profile`;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#EFE7E0', color: '#201915' }}>
      <div
        className="screen-scroll"
        style={{
          paddingBottom: 108,
          background: 'linear-gradient(180deg, #261D19 0px, #261D19 135px, #4A3C34 205px, #EFE7E0 315px)',
          backgroundAttachment: 'local',
        }}
      >
        <header
          style={{
            padding: '26px 20px 0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <h1 style={{ margin: 0, fontSize: 27, lineHeight: 1.2, fontWeight: 700, color: '#FFFFFF' }}>
              Shop nearby
            </h1>
            <div style={{ fontSize: 14, color: '#E2D7CE' }}>At your door in 1–2 hours</div>
          </div>

          <button
            type="button"
            onClick={() => navigate('discover')}
            style={{
              border: '1px solid rgba(234, 199, 166, 0.35)',
              background: 'rgba(255, 255, 255, 0.1)',
              color: '#FAF5F0',
              fontSize: 12,
              fontWeight: 600,
              borderRadius: 18,
              padding: '8px 13px',
              flexShrink: 0,
            }}
          >
            Discover
          </button>
        </header>

        {/* Nearby Store Filter Cards */}
        <div
          role="group"
          aria-label="Filter by nearby store"
          style={{ margin: '24px 20px 0', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}
        >
          {NEARBY_STORES.map((store) => {
            const active = state.shopStoreFilter === store.name;
            return (
              <button
                key={store.name}
                type="button"
                aria-pressed={active}
                onClick={() => setShopStoreFilter(active ? 'All' : store.name)}
                className="v-card"
                style={{
                  padding: 16,
                  borderRadius: 22,
                  border: active ? '2px solid #8C5B42' : '2px solid transparent',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 6,
                  textAlign: 'left',
                  color: '#201915',
                }}
              >
                <div
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: 22,
                    fontWeight: 600,
                    lineHeight: 1.1,
                  }}
                >
                  {store.name}
                </div>
                <div style={{ fontSize: 12, color: '#6F6158' }}>{store.distance}</div>
                <div
                  className={active ? 'v-btn-dark' : 'v-btn-champagne'}
                  style={{
                    alignSelf: 'flex-start',
                    fontSize: 12,
                    fontWeight: 700,
                    borderRadius: 10,
                    padding: '4px 9px',
                    color: active ? '#FFFFFF' : '#201915',
                  }}
                >
                  {store.eta}
                </div>
              </button>
            );
          })}
        </div>

        {/* Fit Filter Toggle Card */}
        <div
          className="v-card-soft"
          style={{
            margin: '14px 20px 0',
            padding: '12px 16px',
            borderRadius: 22,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div id="shop-fit-label" style={{ fontSize: 14, fontWeight: 700 }}>
              Only show what fits me
            </div>
            <div style={{ fontSize: 12, color: '#6F6158' }}>{countLabel}</div>
          </div>
          <button
            type="button"
            onClick={() => setShopOnlyFit(!state.shopOnlyFit)}
            role="switch"
            aria-checked={state.shopOnlyFit}
            aria-labelledby="shop-fit-label"
            style={{
              width: 56,
              height: 44,
              flexShrink: 0,
              border: 'none',
              background: 'transparent',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {state.shopOnlyFit ? (
              <span
                className="v-btn-dark"
                style={{
                  width: 56,
                  height: 32,
                  borderRadius: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  padding: '0 4px',
                }}
              >
                <span className="v-btn-champagne" style={{ width: 24, height: 24, borderRadius: 12 }} />
              </span>
            ) : (
              <span
                style={{
                  width: 56,
                  height: 32,
                  borderRadius: 16,
                  background: '#D6CBC0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  padding: '0 4px',
                }}
              >
                <span style={{ width: 24, height: 24, borderRadius: 12, background: '#FFFFFF' }} />
              </span>
            )}
          </button>
        </div>

        {/* Active store filter reset chip */}
        {state.shopStoreFilter !== 'All' && (
          <div style={{ margin: '10px 20px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => setShopStoreFilter('All')}
              style={{
                border: 'none',
                borderRadius: 16,
                background: '#261D19',
                color: '#FAF5F0',
                padding: '6px 12px',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {state.shopStoreFilter} ✕
            </button>
          </div>
        )}

        {/* Product Grid */}
        {visibleProducts.length === 0 ? (
          <div
            className="v-card-soft"
            style={{
              margin: '18px 20px 0',
              padding: 24,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              alignItems: 'center',
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 700 }}>No matching pieces</div>
            <div style={{ fontSize: 13, color: '#6F6158' }}>
              Turn off the fit filter or clear the store selection to browse all pieces.
            </div>
            <button
              type="button"
              onClick={() => {
                setShopOnlyFit(false);
                setShopStoreFilter('All');
              }}
              className="v-btn-dark"
              style={{ borderRadius: 20, padding: '10px 18px', fontSize: 13, fontWeight: 600 }}
            >
              Show all nearby pieces
            </button>
          </div>
        ) : (
          <div
            style={{
              margin: '18px 20px 0',
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 14,
            }}
          >
            {visibleProducts.map(({ product, rec, meta }) => (
              <button
                key={product.id}
                type="button"
                onClick={() => openProduct(product.id, rec.bestSize, 'product', 'shop')}
                className="v-card-soft"
                style={{
                  border: 'none',
                  padding: 0,
                  borderRadius: 22,
                  overflow: 'hidden',
                  textAlign: 'left',
                  color: '#201915',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ width: '100%', height: 190, background: '#ECE3DB', overflow: 'hidden' }}>
                  <span className="pshine">
                    <img
                      src={product.img}
                      alt={product.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </span>
                </div>
                <div style={{ width: '100%', padding: '10px 12px 13px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#201915' }}>{product.name}</div>
                  <div style={{ fontSize: 12, color: '#6F6158' }}>{meta}</div>
                  {rec.fitsAny ? (
                    <div
                      className="v-btn-champagne"
                      style={{
                        alignSelf: 'flex-start',
                        fontSize: 11,
                        fontWeight: 700,
                        color: '#201915',
                        borderRadius: 10,
                        padding: '3px 9px',
                        marginTop: 2,
                      }}
                    >
                      {rec.fitLabel}
                    </div>
                  ) : (
                    <div
                      style={{
                        alignSelf: 'flex-start',
                        fontSize: 11,
                        fontWeight: 700,
                        color: '#8E3920',
                        background: '#F7E1D9',
                        borderRadius: 10,
                        padding: '3px 9px',
                        marginTop: 2,
                      }}
                    >
                      {rec.fitLabel}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <BottomNav active="discover" />
    </div>
  );
};
