import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const SLIDES = [
  {
    img: '/assets/welcome-rail.jpg',
    alt: 'A camel shirt and an ivory shirt on a brass rail',
    h: 'Shop what fits, delivered in 1–2 hours',
    s: 'Pieces from stores near you, checked against your size before you buy.',
  },
  {
    img: '/assets/olive-overshirt.jpg',
    alt: 'Olive overshirt on a hanger',
    h: 'Your stylist, built on your wardrobe',
    s: 'Outfit ideas for every day and occasion, from clothes you already own.',
  },
  {
    img: '/assets/linen-shirt.jpg',
    alt: 'Blue linen shirt on a hanger',
    h: 'Know your size before it arrives',
    s: 'Try at your door, and every answer sharpens your next size.',
  },
];

export const WelcomeScreen: React.FC = () => {
  const { state, navigate, updateProfile, showToast } = useApp();
  const [index, setIndex] = useState(0);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [nameInput, setNameInput] = useState(state.profile.name);
  const [addressInput, setAddressInput] = useState(state.profile.address);

  const cur = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      showToast('Please enter your name');
      return;
    }
    updateProfile({
      name: trimmed,
      address: addressInput.trim() || state.profile.address,
    });
    setShowLoginModal(false);
    showToast(`Signed in as ${trimmed}`);
    navigate('onboarding');
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#261D19',
        color: '#201915',
      }}
    >
      <img
        src={cur.img}
        alt={cur.alt}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: '100%',
          height: 560,
          objectFit: 'cover',
          display: 'block',
          transition: 'opacity 0.25s ease',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 300,
          height: 262,
          background: 'linear-gradient(180deg, rgba(38, 29, 25, 0) 0%, rgba(38, 29, 25, 0.7) 50%, #261D19 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          padding: '18px 20px 0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: 24,
            fontWeight: 600,
            color: '#261D19',
          }}
        >
          Vishora
        </div>
        <button
          type="button"
          onClick={() => setShowLoginModal(true)}
          style={{
            minHeight: 44,
            padding: '0 16px',
            border: 'none',
            borderRadius: 22,
            background: 'rgba(250, 245, 240, 0.85)',
            color: '#201915',
            fontSize: 14,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          Skip
        </button>
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, top: 560, bottom: 0, background: '#261D19' }} />

      <section
        style={{
          position: 'absolute',
          left: 24,
          right: 24,
          top: 470,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <h1
          style={{
            margin: 0,
            fontFamily: 'var(--font-serif)',
            fontSize: 36,
            lineHeight: 1.1,
            fontWeight: 600,
            color: '#FFFFFF',
          }}
        >
          {cur.h}
        </h1>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: '#D6CBC0' }}>{cur.s}</p>
      </section>

      <div
        style={{
          position: 'absolute',
          left: 24,
          right: 24,
          bottom: 150,
          display: 'flex',
          gap: 4,
        }}
        role="group"
        aria-label="Choose a page"
      >
        {SLIDES.map((_, n) => {
          const on = n === index;
          return (
            <button
              key={n}
              type="button"
              onClick={() => setIndex(n)}
              aria-label={`Page ${n + 1} of ${SLIDES.length}`}
              aria-current={on ? 'true' : undefined}
              style={{
                width: on ? 44 : 24,
                height: 24,
                border: 'none',
                background: 'transparent',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <span
                style={{
                  width: on ? 28 : 6,
                  height: 6,
                  borderRadius: 3,
                  background: on
                    ? 'linear-gradient(90deg, #D6A47E, #FFF4E8, #D6A47E)'
                    : 'rgba(234, 223, 212, 0.35)',
                  transition: 'width 0.2s ease',
                }}
              />
            </button>
          );
        })}
      </div>

      <div style={{ position: 'absolute', left: 20, right: 20, bottom: 72 }}>
        {isLast ? (
          <button
            type="button"
            onClick={() => setShowLoginModal(true)}
            className="shine cta-light"
            style={{
              width: '100%',
              minHeight: 58,
              border: 'none',
              borderRadius: 29,
              background: 'linear-gradient(135deg, #F8EEE6 0%, #E6D0C1 45%, #CFAE97 100%)',
              boxShadow: 'inset 0 1px 0 #FFFFFF, 0 12px 28px rgba(0, 0, 0, 0.35)',
              color: '#201915',
              fontSize: 16,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
            }}
          >
            Get started
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIndex((i) => Math.min(i + 1, SLIDES.length - 1))}
            className="shine cta-light"
            style={{
              width: '100%',
              minHeight: 58,
              border: 'none',
              borderRadius: 29,
              background: 'linear-gradient(135deg, #F8EEE6 0%, #E6D0C1 45%, #CFAE97 70%)',
              boxShadow: 'inset 0 1px 0 #FFFFFF, 0 12px 28px rgba(0, 0, 0, 0.35)',
              color: '#201915',
              fontSize: 16,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
            }}
          >
            Next
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        )}
      </div>

      <p
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 18,
          margin: 0,
          textAlign: 'center',
          fontSize: 13,
          color: '#B8AA9F',
        }}
      >
        Already have an account?{' '}
        <button
          type="button"
          onClick={() => setShowLoginModal(true)}
          style={{
            border: 'none',
            background: 'transparent',
            color: '#EAC7A6',
            fontWeight: 700,
            padding: '12px 4px',
          }}
        >
          Log in
        </button>
      </p>

      {showLoginModal && (
        <div className="v-sheet-backdrop" onClick={() => setShowLoginModal(false)}>
          <div className="v-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 26, fontWeight: 600 }}>
                Sign in to Vishora
              </h2>
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                aria-label="Close"
                style={{ border: 'none', background: '#EFE7E0', width: 34, height: 34, borderRadius: 17, fontWeight: 700 }}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="login-name" style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>
                  Your name
                </label>
                <input
                  id="login-name"
                  type="text"
                  required
                  autoFocus
                  placeholder="Enter your name"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  style={{ width: '100%', minWidth: 0, height: 48, borderRadius: 14, border: 'none', background: '#EFE7E0', padding: '0 14px', fontSize: 15, fontWeight: 600 }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="login-addr" style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>
                  Delivery address
                </label>
                <input
                  id="login-addr"
                  type="text"
                  placeholder="Enter your delivery address"
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  style={{ width: '100%', minWidth: 0, height: 48, borderRadius: 14, border: 'none', background: '#EFE7E0', padding: '0 14px', fontSize: 14 }}
                />
              </div>
              <button
                type="submit"
                className="shine v-btn-dark"
                style={{ minHeight: 52, borderRadius: 26, fontSize: 15, fontWeight: 600, marginTop: 6 }}
              >
                {nameInput.trim() ? `Continue as ${nameInput.trim()}` : 'Continue'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
