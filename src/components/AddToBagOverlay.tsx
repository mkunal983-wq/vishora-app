import React, { useEffect, useState } from 'react';
import { StoreProduct } from '../types';

function resolveProductVisual(img: string): string {
  const match = img.match(/^\/assets\/([^/.]+)\.(jpg|jpeg|png)$/i);
  if (match && match[1] !== 'splash-silk' && match[1] !== 'welcome-rail') {
    return `/assets/cutouts/${match[1]}.png`;
  }
  return img;
}

interface AddToBagOverlayProps {
  product: StoreProduct | null;
  size: string;
  onGoToBag: () => void;
  onClose: () => void;
}

/**
 * Animated Vishora luxury shopping bag overlay:
 * 1. The bag rises cleanly from the bottom while the shirt jumps independently in an arc
 *    straight off the product card above and plunges inside behind the front V panel.
 * 2. Stays settled for ~0.6s after landing, then glides down to open the cart items view.
 */
export const AddToBagOverlay: React.FC<AddToBagOverlayProps> = ({
  product,
  size,
  onGoToBag,
  onClose,
}) => {
  const [fallbackImg, setFallbackImg] = useState<string | null>(null);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!product) return;
    setExiting(false);
    // Shirt lands in bag at ~1200ms -> stay settled ~650ms -> exit smoothly to cart
    const exitTimer = setTimeout(() => setExiting(true), 1850);
    const doneTimer = setTimeout(() => onGoToBag(), 2200);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [product, onGoToBag]);

  if (!product) return null;

  const visualSrc = fallbackImg ?? resolveProductVisual(product.img);
  const bagMotionClass = exiting ? 'vbag-exit-wrap' : 'vbag-rise-wrap';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Added to shopping bag"
      onClick={onClose}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 55,
        background: 'rgba(20, 14, 11, 0.56)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 20px',
        animation: 'fadeInBackdrop 0.24s ease-out',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 18,
          width: '100%',
          maxWidth: 300,
        }}
      >
        {/* Static 228x296 stage so Back Bag (z1), Jumping Shirt (z2), and Front Bag (z3) move independently */}
        <div
          style={{
            position: 'relative',
            width: 228,
            height: 296,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          {/* LAYER 1: Back Bag Handle & Inner Dark Velvet Cavity */}
          <div
            className={bagMotionClass}
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 1,
              pointerEvents: 'none',
            }}
          >
            <div className="vbag-settle-box" style={{ position: 'relative', width: '100%', height: '100%' }}>
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 20,
                  transform: 'translateX(-50%)',
                  width: 96,
                  height: 62,
                  borderRadius: '48px 48px 0 0',
                  border: '4.5px solid #B68A65',
                  borderBottom: 'none',
                  opacity: 0.78,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 66,
                  transform: 'translateX(-50%)',
                  width: 196,
                  height: 36,
                  borderRadius: '10px 10px 0 0',
                  background: 'linear-gradient(180deg, #16100D 0%, #261B16 100%)',
                  borderTop: '1.5px solid rgba(234, 199, 166, 0.45)',
                  borderLeft: '1px solid rgba(234, 199, 166, 0.25)',
                  borderRight: '1px solid rgba(234, 199, 166, 0.25)',
                }}
              />
            </div>
          </div>

          {/* LAYER 2: Shirt jumping directly from the app photo in an arc down into the bag */}
          <img
            src={visualSrc}
            alt={product.name}
            onError={() => {
              if (visualSrc !== product.img) setFallbackImg(product.img);
            }}
            className="vdress-drop-img"
            style={{
              position: 'absolute',
              left: '50%',
              top: 78,
              width: 156,
              height: 180,
              objectFit: 'contain',
              zIndex: 2,
              filter: 'drop-shadow(0 16px 24px rgba(0, 0, 0, 0.36))',
              pointerEvents: 'none',
            }}
          />

          {/* LAYER 3: Front Handle, Rim Sparkles, Espresso Bag Body & V Logo */}
          <div
            className={bagMotionClass}
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 3,
              pointerEvents: 'none',
            }}
          >
            <div className="vbag-settle-box" style={{ position: 'relative', width: '100%', height: '100%' }}>
              {/* Sparkles */}
              <span
                className="vbag-sparkle"
                style={{ position: 'absolute', left: 22, top: 48, fontSize: 16, color: '#EAC7A6', zIndex: 4 }}
              >
                ✦
              </span>
              <span
                className="vbag-sparkle"
                style={{ position: 'absolute', right: 24, top: 42, fontSize: 20, color: '#FFF2E6', zIndex: 4 }}
              >
                ✦
              </span>

              {/* Front Handle */}
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 28,
                  transform: 'translateX(-50%)',
                  width: 96,
                  height: 60,
                  borderRadius: '48px 48px 0 0',
                  border: '5px solid #EAC7A6',
                  borderBottom: 'none',
                  boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.45)',
                  zIndex: 4,
                }}
              />

              {/* Front Espresso Bag Body with Champagne V Emblem */}
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 78,
                  transform: 'translateX(-50%)',
                  width: 214,
                  height: 212,
                  borderRadius: '8px 8px 22px 22px',
                  background:
                    'radial-gradient(120% 80% at 22% 10%, rgba(234, 199, 166, 0.16) 0%, transparent 55%), linear-gradient(160deg, #4B392F 0%, #2B201A 45%, #1A130F 100%)',
                  border: '1.5px solid rgba(234, 199, 166, 0.55)',
                  boxShadow:
                    'inset 0 2px 0 rgba(255, 240, 224, 0.28), inset -12px 0 20px rgba(0, 0, 0, 0.28), 0 24px 44px rgba(10, 6, 4, 0.55)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  overflow: 'hidden',
                }}
              >
                <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 14, background: 'linear-gradient(90deg, rgba(0,0,0,0.28), transparent)' }} />
                <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 14, background: 'linear-gradient(270deg, rgba(0,0,0,0.28), transparent)' }} />
                <div style={{ position: 'absolute', top: 10, left: 54, width: 10, height: 10, borderRadius: 5, background: 'linear-gradient(135deg, #FFF3E4, #C19168)', boxShadow: '0 1px 3px rgba(0,0,0,0.5)' }} />
                <div style={{ position: 'absolute', top: 10, right: 54, width: 10, height: 10, borderRadius: 5, background: 'linear-gradient(135deg, #FFF3E4, #C19168)', boxShadow: '0 1px 3px rgba(0,0,0,0.5)' }} />

                <div
                  style={{
                    width: 82,
                    height: 82,
                    borderRadius: 41,
                    border: '1.5px solid rgba(234, 199, 166, 0.65)',
                    background: 'radial-gradient(circle at 35% 30%, rgba(234, 199, 166, 0.2), rgba(26, 19, 15, 0.65))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 1px 6px rgba(234, 199, 166, 0.25), 0 8px 20px rgba(0, 0, 0, 0.35)',
                  }}
                >
                  <span
                    className="foil"
                    style={{
                      fontFamily: 'var(--font-serif)',
                      fontStyle: 'italic',
                      fontSize: 50,
                      lineHeight: 1,
                      fontWeight: 600,
                      paddingRight: 4,
                    }}
                  >
                    V
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: '0.26em',
                    color: '#EAC7A6',
                    opacity: 0.9,
                  }}
                >
                  VISHORA
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Confirmation caption */}
        <div
          className="vbag-actions-reveal"
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            textAlign: 'center',
            opacity: exiting ? 0 : undefined,
            transition: 'opacity 0.25s ease-out',
          }}
        >
          <div style={{ fontSize: 16, fontWeight: 700, color: '#FAF5F0' }}>
            Added to your bag
          </div>
          <div style={{ fontSize: 12.5, color: '#E2D7CE' }}>
            {product.name} · Size {size}
          </div>
        </div>
      </div>
    </div>
  );
};
