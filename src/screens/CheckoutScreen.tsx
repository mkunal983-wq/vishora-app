import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { evaluateProductFit } from '../utils/fitEngine';

export const CheckoutScreen: React.FC = () => {
  const {
    state,
    allProducts,
    selectedProduct,
    selectedSize,
    navigate,
    updateProfile,
    setCheckoutTryAtDoor,
    setCheckoutPayment,
    removeFromCart,
    placeOrder,
  } = useApp();

  const [editingAddress, setEditingAddress] = useState(false);

  const bagItems =
    state.cart && state.cart.length > 0
      ? state.cart
      : [{ productId: selectedProduct.id, size: selectedSize, qty: 1 }];
  const resolvedItems = bagItems
    .map((c) => {
      const product = allProducts.find((p) => p.id === c.productId) ?? selectedProduct;
      const evaluation = evaluateProductFit(product, c.size, state.profile, state.wardrobe);
      return { ...c, product, evaluation };
    });

  const itemsTotal = resolvedItems.reduce((sum, entry) => sum + entry.product.price * entry.qty, 0);
  const deliveryFee = 49;
  const total = itemsTotal + deliveryFee;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#EFE7E0', color: '#201915' }}>
      <div
        className="screen-scroll"
        style={{
          paddingBottom: 110,
          background: 'linear-gradient(180deg, #261D19 0px, #261D19 120px, #4A3C34 190px, #EFE7E0 300px)',
          backgroundAttachment: 'local',
        }}
      >
        <header style={{ padding: '22px 20px 0', display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            type="button"
            onClick={() => navigate('product')}
            aria-label="Back to product"
            className="v-btn-champagne"
            style={{
              width: 44,
              height: 44,
              flexShrink: 0,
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
          <h1 style={{ margin: 0, fontSize: 27, lineHeight: 1.2, fontWeight: 700, color: '#FFFFFF' }}>Checkout</h1>
        </header>

        <div style={{ margin: '26px 20px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {resolvedItems.map((entry) => (
            <section
              key={`${entry.productId}-${entry.size}`}
              className="v-card"
              style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 14 }}
            >
              <div style={{ width: 64, height: 78, borderRadius: 14, overflow: 'hidden', flexShrink: 0 }}>
                <span className="pshine">
                  <img src={entry.product.img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </span>
              </div>
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ fontSize: 15, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {entry.product.name}
                </div>
                <div style={{ fontSize: 12, color: '#6F6158' }}>
                  {entry.product.store} · Size {entry.size}
                  {entry.qty > 1 ? ` × ${entry.qty}` : ''}
                </div>
                <div className="v-btn-champagne" style={{ alignSelf: 'flex-start', fontSize: 11, fontWeight: 700, borderRadius: 10, padding: '3px 9px' }}>
                  {entry.evaluation.score}% fit match
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                <div style={{ fontSize: 15, fontWeight: 700 }}>
                  ₹{(entry.product.price * entry.qty).toLocaleString('en-IN')}
                </div>
                {state.cart && state.cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => removeFromCart(entry.productId, entry.size)}
                    aria-label={`Remove ${entry.product.name}`}
                    style={{ border: 'none', background: 'transparent', color: '#8E3920', fontSize: 11.5, fontWeight: 600, padding: '2px 0' }}
                  >
                    Remove
                  </button>
                )}
              </div>
            </section>
          ))}
        </div>

        <section className="v-card-soft" style={{ margin: '14px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Delivery</h2>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 14 }}>
            <span style={{ color: '#6F6158' }}>Arrives in</span>
            <span style={{ fontWeight: 600 }}>{selectedProduct.deliveryWindow}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, fontSize: 14 }}>
            <span style={{ color: '#6F6158', flexShrink: 0 }}>Deliver to</span>
            {editingAddress ? (
              <div style={{ display: 'flex', gap: 6, flex: 1, justifyContent: 'flex-end' }}>
                <input
                  type="text"
                  value={state.profile.address}
                  onChange={(e) => updateProfile({ address: e.target.value })}
                  style={{ flex: 1, minWidth: 0, height: 34, borderRadius: 10, border: 'none', background: '#EFE7E0', padding: '0 10px', fontSize: 13 }}
                />
                <button
                  type="button"
                  onClick={() => setEditingAddress(false)}
                  className="v-btn-dark"
                  style={{ borderRadius: 10, padding: '0 10px', fontSize: 12, fontWeight: 600 }}
                >
                  Save
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditingAddress(true)}
                style={{ border: 'none', background: 'transparent', fontWeight: 600, color: '#201915', textAlign: 'right', padding: 0 }}
              >
                {state.profile.address} <span style={{ color: '#8C5B42', fontSize: 12 }}>Edit</span>
              </button>
            )}
          </div>

          <div
            style={{
              marginTop: 2,
              padding: 14,
              borderRadius: 18,
              background: '#EFE7E0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div id="co-try-label" style={{ fontSize: 14, fontWeight: 700 }}>
                Try at your door
              </div>
              <div style={{ fontSize: 12, lineHeight: 1.45, color: '#6F6158' }}>
                The rider waits 10 minutes. Swap or return on the spot, free.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCheckoutTryAtDoor(!state.checkoutTryAtDoor)}
              role="switch"
              aria-checked={state.checkoutTryAtDoor}
              aria-labelledby="co-try-label"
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
              {state.checkoutTryAtDoor ? (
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
        </section>

        <fieldset
          className="v-card-soft"
          style={{ margin: '14px 20px 0', padding: 18, border: 'none', display: 'flex', flexDirection: 'column', gap: 4 }}
        >
          <legend style={{ float: 'left', width: '100%', padding: 0, margin: '0 0 6px', fontSize: 17, fontWeight: 700 }}>
            Pay with
          </legend>
          {(
            [
              { val: 'upi', label: 'UPI' },
              { val: 'card', label: 'Credit or debit card' },
              { val: 'cod', label: 'Pay on delivery' },
            ] as const
          ).map((opt) => (
            <label key={opt.val} style={{ minHeight: 48, display: 'flex', alignItems: 'center', gap: 14, fontSize: 14, fontWeight: 500, cursor: 'pointer' }}>
              <input
                type="radio"
                name="pay"
                value={opt.val}
                checked={state.checkoutPayment === opt.val}
                onChange={() => setCheckoutPayment(opt.val)}
              />
              {opt.label}
            </label>
          ))}
        </fieldset>

        <section className="v-card-soft" style={{ margin: '14px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
            <span style={{ color: '#6F6158' }}>
              {resolvedItems.length > 1 ? `Items (${resolvedItems.reduce((s, e) => s + e.qty, 0)})` : 'Item'}
            </span>
            <span>₹{itemsTotal.toLocaleString('en-IN')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
            <span style={{ color: '#6F6158' }}>Delivery</span>
            <span>₹{deliveryFee}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
            <span style={{ color: '#6F6158' }}>Try at your door</span>
            <span>{state.checkoutTryAtDoor ? 'Free' : 'Not added'}</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              paddingTop: 10,
              borderTop: '1px solid #E8DED5',
              fontSize: 17,
              fontWeight: 700,
            }}
          >
            <span>Total</span>
            <span>₹{total.toLocaleString('en-IN')}</span>
          </div>
        </section>
      </div>

      <div style={{ position: 'absolute', left: 16, right: 16, bottom: 16 }}>
        <button
          type="button"
          onClick={placeOrder}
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
          Place order · ₹{total.toLocaleString('en-IN')}
        </button>
      </div>
    </div>
  );
};
