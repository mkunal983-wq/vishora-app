import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';

export const SplashScreen: React.FC = () => {
  const { state, navigate } = useApp();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate(state.onboarded ? 'today' : 'welcome');
    }, 2600);
    return () => clearTimeout(timer);
  }, [navigate, state.onboarded]);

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
      <button
        type="button"
        onClick={() => navigate(state.onboarded ? 'today' : 'welcome')}
        aria-label="Vishora. Tap to continue"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          border: 'none',
          padding: 0,
          background: 'transparent',
          display: 'block',
          textAlign: 'left',
          color: '#FFFFFF',
        }}
      >
        <img
          src="/assets/splash-silk.jpg"
          alt=""
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(70% 45% at 50% 46%, rgba(38, 29, 25, 0.15) 0%, rgba(38, 29, 25, 0.55) 70%, rgba(19, 14, 11, 0.85) 100%)',
          }}
        />
        <div
          className="vfade"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 290,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: 84,
              height: 84,
              borderRadius: 42,
              border: '1px solid rgba(234, 199, 166, 0.55)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(38, 29, 25, 0.35)',
              boxShadow: '0 0 30px rgba(214, 164, 126, 0.25)',
            }}
          >
            <span
              className="foil"
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 54,
                fontWeight: 500,
                lineHeight: 1,
                marginTop: -4,
              }}
            >
              V
            </span>
          </div>
          <h1
            className="foil"
            style={{
              margin: '6px 0 0',
              fontFamily: 'var(--font-serif)',
              fontSize: 50,
              lineHeight: 1.05,
              fontWeight: 600,
              letterSpacing: '0.01em',
            }}
          >
            Vishora
          </h1>
          <p style={{ margin: 0, fontSize: 14, letterSpacing: '0.08em', color: '#EADFD4' }}>
            Fit. Style. Delivered.
          </p>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 44,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div
            style={{
              position: 'relative',
              width: 116,
              height: 3,
              borderRadius: 2,
              background: 'rgba(234, 223, 212, 0.25)',
              overflow: 'hidden',
            }}
          >
            <span className="vbar" />
          </div>
          <span style={{ fontSize: 12, letterSpacing: '0.06em', color: 'rgba(234, 223, 212, 0.75)' }}>
            Tap to continue
          </span>
        </div>
      </button>
    </div>
  );
};
