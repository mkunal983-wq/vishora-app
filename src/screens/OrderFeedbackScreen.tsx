import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

export const OrderFeedbackScreen: React.FC = () => {
  const {
    state,
    allProducts,
    navigate,
    advanceOrderStep,
    swapOrderSize,
    returnOrder,
    submitOrderFitFeedback,
  } = useApp();

  const [showSwapModal, setShowSwapModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState('Fit wasn’t quite right');

  const order = state.activeOrder ?? {
    id: 'VSH-2041',
    productId: 'p-linen-shirt',
    productName: 'Linen shirt',
    store: 'Kora Studio',
    size: 'M',
    price: 1499,
    deliveryFee: 49,
    total: 1548,
    fitMatchScore: 91,
    tryAtDoor: true,
    paymentMethod: 'upi' as const,
    address: state.profile.address,
    step: 3 as const,
    etaMinutes: 35,
    distanceKm: 1.4,
  };

  const product = allProducts.find((p) => p.id === order.productId) ?? allProducts[0];
  const fit = order.feedback ?? '';

  const replies: Record<'Tight' | 'Perfect' | 'Loose', string> = {
    Tight: 'Noted. Your next shirts will have a little more room.',
    Perfect: `Lovely. This ${order.productName.toLowerCase()} is now one of your reference pieces.`,
    Loose: 'Noted. Your next shirts will be a closer cut.',
  };

  const renderStepMarker = (stepNum: number) => {
    if (order.step > stepNum || (order.step === 4 && stepNum === 4)) {
      return (
        <span
          className="v-btn-dark"
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12l5 5 9-10" />
          </svg>
        </span>
      );
    }
    if (order.step === stepNum) {
      return (
        <span
          className="v-btn-champagne"
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            border: '3px solid #261D19',
          }}
        />
      );
    }
    return (
      <span
        style={{
          width: 26,
          height: 26,
          borderRadius: 13,
          border: '2px solid #B8AA9F',
        }}
      />
    );
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#EFE7E0', color: '#201915' }}>
      <div
        className="screen-scroll"
        style={{
          paddingBottom: 110,
          background: 'linear-gradient(180deg, #261D19 0px, #261D19 150px, #4A3C34 220px, #EFE7E0 330px)',
          backgroundAttachment: 'local',
        }}
      >
        <header style={{ padding: '30px 20px 0', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 14, color: '#E2D7CE' }}>
            {order.productName} · {order.size} · {order.store}
          </div>
          <h1 style={{ margin: 0, fontSize: 30, lineHeight: 1.15, fontWeight: 700, color: '#FFFFFF' }}>
            {order.returned
              ? 'Return picked up'
              : order.step === 4
              ? 'Rider is at your door'
              : `Arriving in about ${order.etaMinutes} min`}
          </h1>
        </header>

        <section className="v-card" style={{ margin: '26px 20px 0', padding: '20px 18px' }}>
          <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column' }}>
            <li style={{ display: 'flex', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 26, flexShrink: 0 }}>
                {renderStepMarker(1)}
                <span style={{ width: 2, flex: 1, minHeight: 18, background: '#261D19' }} />
              </div>
              <div style={{ padding: '3px 0 16px', fontSize: 14, fontWeight: 500 }}>Order placed</div>
            </li>

            <li style={{ display: 'flex', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 26, flexShrink: 0 }}>
                {renderStepMarker(2)}
                <span style={{ width: 2, flex: 1, minHeight: 18, background: '#261D19' }} />
              </div>
              <div style={{ padding: '3px 0 16px', fontSize: 14, fontWeight: 500 }}>Packed at {order.store}</div>
            </li>

            <li aria-current={order.step === 3 ? 'step' : undefined} style={{ display: 'flex', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 26, flexShrink: 0 }}>
                {renderStepMarker(3)}
                <span style={{ width: 2, flex: 1, minHeight: 18, background: order.step >= 4 ? '#261D19' : '#E2D7CE' }} />
              </div>
              <div style={{ padding: '3px 0 16px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 14, fontWeight: order.step === 3 ? 700 : 500 }}>Rider on the way</span>
                <span style={{ fontSize: 12, color: '#6F6158' }}>
                  {order.step === 4 ? 'Arrived outside your building' : `${order.distanceKm} km from you`}
                </span>
              </div>
            </li>

            <li aria-current={order.step === 4 ? 'step' : undefined} style={{ display: 'flex', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 26, flexShrink: 0 }}>
                {renderStepMarker(4)}
              </div>
              <div style={{ paddingTop: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 14, fontWeight: order.step === 4 ? 700 : 400, color: order.step === 4 ? '#201915' : '#6F6158' }}>
                  {order.tryAtDoor ? 'Try at your door' : 'Handed over at door'}
                </span>
                <span style={{ fontSize: 12, color: '#6F6158' }}>
                  {order.tryAtDoor ? 'The rider waits 10 minutes' : 'Instant doorstep delivery'}
                </span>
              </div>
            </li>
          </ol>

          {order.step < 4 && !order.returned && (
            <button
              type="button"
              onClick={advanceOrderStep}
              style={{
                marginTop: 14,
                width: '100%',
                minHeight: 40,
                border: 'none',
                borderRadius: 20,
                background: '#EFE7E0',
                color: '#5A4C44',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Simulate rider arrival →
            </button>
          )}

          {order.statusNote && (
            <div className="v-btn-champagne" style={{ marginTop: 12, borderRadius: 14, padding: '10px 12px', fontSize: 12, fontWeight: 600 }}>
              {order.statusNote}
            </div>
          )}
        </section>

        <section className="v-card-soft" style={{ margin: '14px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>How did it fit?</h2>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: '#6F6158' }}>
              One tap after you try it. Every answer sharpens your next size.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
            {(['Tight', 'Perfect', 'Loose'] as const).map((label) => {
              const on = label === fit;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => submitOrderFitFeedback(label)}
                  aria-pressed={on}
                  className={on ? 'shine soft v-btn-dark' : undefined}
                  style={{
                    minHeight: 50,
                    border: 'none',
                    borderRadius: 18,
                    background: on ? undefined : '#EFE7E0',
                    color: on ? '#FFFFFF' : '#201915',
                    fontSize: 14,
                    fontWeight: on ? 600 : 500,
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {fit !== '' && (
            <div className="v-btn-champagne" style={{ borderRadius: 16, padding: '12px 14px', fontSize: 13, lineHeight: 1.45, color: '#201915' }}>
              {replies[fit]}
            </div>
          )}
        </section>

        {!order.returned && (
          <div style={{ margin: '14px 20px 0', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            <button
              type="button"
              onClick={() => setShowSwapModal(true)}
              className="v-card-soft"
              style={{ minHeight: 50, border: 'none', borderRadius: 25, color: '#201915', fontSize: 14, fontWeight: 600 }}
            >
              Swap size
            </button>
            <button
              type="button"
              onClick={() => setShowReturnModal(true)}
              className="v-card-soft"
              style={{ minHeight: 50, border: 'none', borderRadius: 25, color: '#201915', fontSize: 14, fontWeight: 600 }}
            >
              Return it
            </button>
          </div>
        )}
      </div>

      <div style={{ position: 'absolute', left: 16, right: 16, bottom: 16 }}>
        <button
          type="button"
          onClick={() => navigate('today')}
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
          Back to home
        </button>
      </div>

      {showSwapModal && (
        <div className="v-sheet-backdrop" onClick={() => setShowSwapModal(false)}>
          <div className="v-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Swap size at your door</h2>
              <button
                type="button"
                onClick={() => setShowSwapModal(false)}
                aria-label="Close"
                style={{ border: 'none', background: '#EFE7E0', width: 34, height: 34, borderRadius: 17, fontWeight: 700 }}
              >
                ✕
              </button>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: '#6F6158' }}>
              Currently ordered Size {order.size}. Pick another size from {order.store}:
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${product.sizes.length}, 1fr)`, gap: 8 }}>
              {product.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={s === order.size}
                  onClick={() => {
                    swapOrderSize(s);
                    setShowSwapModal(false);
                  }}
                  className={s === order.size ? undefined : 'v-btn-dark'}
                  style={{
                    minHeight: 48,
                    borderRadius: 16,
                    border: 'none',
                    background: s === order.size ? '#EFE7E0' : undefined,
                    color: s === order.size ? '#6F6158' : '#FFFFFF',
                    fontWeight: 600,
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showReturnModal && (
        <div className="v-sheet-backdrop" onClick={() => setShowReturnModal(false)}>
          <div className="v-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Return at door</h2>
              <button
                type="button"
                onClick={() => setShowReturnModal(false)}
                aria-label="Close"
                style={{ border: 'none', background: '#EFE7E0', width: 34, height: 34, borderRadius: 17, fontWeight: 700 }}
              >
                ✕
              </button>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 13, color: '#6F6158' }}>
              Hand the garment back to the rider. Instant refund of ₹{order.total.toLocaleString('en-IN')}.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
              {['Fit wasn’t quite right', 'Fabric / colour differed', 'Changed my mind'].map((r) => (
                <label key={r} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', fontSize: 14 }}>
                  <input type="radio" name="return-reason" checked={returnReason === r} onChange={() => setReturnReason(r)} />
                  {r}
                </label>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                returnOrder(returnReason);
                setShowReturnModal(false);
              }}
              style={{
                width: '100%',
                minHeight: 50,
                border: 'none',
                borderRadius: 25,
                background: '#8E3920',
                color: '#FFFFFF',
                fontSize: 15,
                fontWeight: 600,
              }}
            >
              Confirm doorstep return
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
