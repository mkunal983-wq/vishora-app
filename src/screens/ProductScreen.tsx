import React, { useCallback, useState } from 'react';
import { AddToBagOverlay } from '../components/AddToBagOverlay';
import { useApp } from '../context/AppContext';
import { evaluateProductFit } from '../utils/fitEngine';

export const ProductScreen: React.FC = () => {
  const {
    state,
    selectedProduct,
    selectedSize,
    productReturnScreen,
    cartCount,
    navigate,
    setProductSize,
    addToCart,
  } = useApp();

  const [showBagAnim, setShowBagAnim] = useState(false);
  const [animRunId, setAnimRunId] = useState(0);

  const evaluation = evaluateProductFit(selectedProduct, selectedSize, state.profile, state.wardrobe);

  const handleAddToBag = () => {
    addToCart(selectedProduct.id, selectedSize);
    setAnimRunId((n) => n + 1);
    setShowBagAnim(true);
  };

  const handleGoToBag = useCallback(() => {
    setShowBagAnim(false);
    navigate('checkout');
  }, [navigate]);

  const handleCloseBagAnim = useCallback(() => {
    setShowBagAnim(false);
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#EFE7E0', color: '#201915' }}>
      <div
        className="screen-scroll"
        style={{
          paddingBottom: 110,
          background: 'linear-gradient(180deg, #261D19 0px, #261D19 150px, #4A3C34 260px, #EFE7E0 400px)',
          backgroundAttachment: 'local',
        }}
      >
        <header style={{ padding: '22px 20px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <button
            type="button"
            onClick={() => navigate(productReturnScreen || 'discover')}
            aria-label="Back"
            className="v-btn-champagne"
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <div className="foil" style={{ fontFamily: 'var(--font-serif)', fontSize: 26, fontWeight: 600, color: '#FFFFFF' }}>
            {selectedProduct.store}
          </div>
          <button
            type="button"
            onClick={() => navigate('checkout')}
            aria-label={`Shopping bag (${cartCount})`}
            className="v-btn-champagne"
            style={{
              position: 'relative',
              width: 44,
              height: 44,
              borderRadius: 22,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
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
                  minWidth: 19,
                  height: 19,
                  borderRadius: 10,
                  padding: '0 4px',
                  background: '#8E3920',
                  color: '#FFFFFF',
                  fontSize: 10.5,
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
        </header>

        <div style={{ margin: '20px 20px 0', height: 380, borderRadius: 28, overflow: 'hidden', boxShadow: '0 16px 34px rgba(38, 29, 25, 0.28)' }}>
          <span className="pshine">
            <img src={selectedProduct.img} alt={selectedProduct.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          </span>
        </div>

        <div style={{ margin: '20px 20px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <h1 style={{ margin: 0, fontSize: 24, lineHeight: 1.2, fontWeight: 700 }}>{selectedProduct.name}</h1>
            <div style={{ fontSize: 13, color: '#6F6158' }}>
              {selectedProduct.distanceKm} km away · {selectedProduct.fabric}
            </div>
          </div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>₹{selectedProduct.price.toLocaleString('en-IN')}</div>
        </div>

        <section className="v-card-soft" style={{ margin: '16px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Your size</h2>
            <button
              type="button"
              onClick={() => navigate('fit-check')}
              style={{ border: 'none', background: 'transparent', fontSize: 13, fontWeight: 600, color: '#8C5B42', padding: '12px 0' }}
            >
              Fit details
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${selectedProduct.sizes.length}, minmax(0, 1fr))`, gap: 8 }}>
            {selectedProduct.sizes.map((label) => {
              const on = label === selectedSize;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setProductSize(selectedProduct.id, label)}
                  aria-pressed={on}
                  className={on ? 'shine soft v-btn-dark' : undefined}
                  style={{
                    minHeight: 48,
                    border: 'none',
                    borderRadius: 16,
                    background: on ? undefined : '#EFE7E0',
                    color: on ? '#FFFFFF' : '#201915',
                    fontSize: 15,
                    fontWeight: on ? 600 : 500,
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {evaluation.good ? (
            <div className="v-btn-champagne" style={{ borderRadius: 16, padding: '12px 14px', fontSize: 13, lineHeight: 1.45, color: '#201915' }}>
              <strong>{evaluation.verdict}</strong> {evaluation.verdictNote}
            </div>
          ) : (
            <div style={{ borderRadius: 16, background: '#F7E1D9', padding: '12px 14px', fontSize: 13, lineHeight: 1.45, color: '#8E3920' }}>
              <strong>{evaluation.verdict}</strong> {evaluation.verdictNote}
            </div>
          )}
        </section>

        <section className="v-card-soft" style={{ margin: '14px 20px 0', padding: '6px 18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '12px 0', borderBottom: '1px solid #E8DED5', fontSize: 14 }}>
            <span style={{ color: '#6F6158' }}>Delivery</span>
            <span style={{ fontWeight: 600 }}>{selectedProduct.deliveryWindow}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '12px 0', borderBottom: '1px solid #E8DED5', fontSize: 14 }}>
            <span style={{ color: '#6F6158' }}>At your door</span>
            <span style={{ fontWeight: 600, textAlign: 'right' }}>Try on, swap or return</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '12px 0', fontSize: 14 }}>
            <span style={{ color: '#6F6158' }}>Fabric</span>
            <span style={{ fontWeight: 600 }}>{selectedProduct.stretch}</span>
          </div>
        </section>
      </div>

      <div style={{ position: 'absolute', left: 16, right: 16, bottom: 16 }}>
        <button
          type="button"
          onClick={handleAddToBag}
          className="shine v-btn-dark"
          style={{
            width: '100%',
            minHeight: 58,
            borderRadius: 29,
            fontSize: 16,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 12px 28px rgba(38, 29, 25, 0.3)',
          }}
        >
          Add to bag · Size {selectedSize}
        </button>
      </div>

      {showBagAnim && (
        <AddToBagOverlay
          key={animRunId}
          product={selectedProduct}
          size={selectedSize}
          onGoToBag={handleGoToBag}
          onClose={handleCloseBagAnim}
        />
      )}
    </div>
  );
};
