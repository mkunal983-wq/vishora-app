import React, { useState } from 'react';
import { BottomNav } from '../components/BottomNav';
import { useApp } from '../context/AppContext';
import { BodyShape, FitPreference } from '../types';
import { computeBodyMeasurements } from '../utils/fitEngine';

export const FitProfileScreen: React.FC = () => {
  const {
    state,
    navigate,
    updateProfile,
    setFitPreference,
    applyBodyScan,
    toggleWardrobeReference,
    resetDemo,
    showToast,
  } = useApp();

  const [showScanner, setShowScanner] = useState(false);
  const [scanStage, setScanStage] = useState<'front' | 'side' | 'processing' | 'done'>('front');
  const [editingMeasurements, setEditingMeasurements] = useState(false);

  const body = computeBodyMeasurements(state.profile);
  const referencePieces = state.wardrobe.filter((w) => w.isReference);

  const handleHeightChange = (val: string) => {
    const n = Number(val);
    if (!Number.isNaN(n)) {
      updateProfile({ heightCm: n, manualOverrides: undefined, scanned: false });
    }
  };

  const handleWeightChange = (val: string) => {
    const n = Number(val);
    if (!Number.isNaN(n)) {
      updateProfile({ weightKg: n, manualOverrides: undefined, scanned: false });
    }
  };

  const runScanCapture = () => {
    if (scanStage === 'front') {
      setScanStage('side');
    } else if (scanStage === 'side') {
      setScanStage('processing');
      setTimeout(() => {
        const computed = computeBodyMeasurements({ ...state.profile, manualOverrides: undefined });
        // Slight precision refinement from simulated optical scan
        applyBodyScan({
          chest: computed.chest,
          shoulder: computed.shoulder,
          waist: computed.waist - 1,
          hip: computed.hip,
          inseam: computed.inseam,
        });
        setScanStage('done');
      }, 1100);
    }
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
        <header style={{ padding: '30px 20px 0', display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            aria-hidden="true"
            className="v-btn-champagne"
            style={{
              width: 52,
              height: 52,
              borderRadius: 26,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--font-serif)',
              fontSize: 24,
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            {(state.profile.name[0] || 'V').toUpperCase()}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: 27, lineHeight: 1.2, fontWeight: 700, color: '#FFFFFF' }}>
              Fit profile
            </h1>
            <div style={{ fontSize: 14, color: '#E2D7CE' }}>Your body, saved once</div>
          </div>
          <button
            type="button"
            onClick={resetDemo}
            style={{
              border: '1px solid rgba(234, 199, 166, 0.35)',
              background: 'rgba(255,255,255,0.08)',
              color: '#E2D7CE',
              fontSize: 11,
              fontWeight: 600,
              borderRadius: 14,
              padding: '6px 10px',
            }}
          >
            Reset
          </button>
        </header>

        <section className="v-card" style={{ margin: '24px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Basics</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label htmlFor="fp-name" style={{ fontSize: 12, fontWeight: 500, color: '#6F6158' }}>
              Your name
            </label>
            <input
              id="fp-name"
              type="text"
              placeholder="Enter your name"
              value={state.profile.name}
              onChange={(e) => updateProfile({ name: e.target.value })}
              style={{
                width: '100%',
                minWidth: 0,
                height: 46,
                padding: '0 14px',
                border: 'none',
                borderRadius: 14,
                background: '#EFE7E0',
                color: '#201915',
                fontSize: 15,
                fontWeight: 600,
              }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="fp-height" style={{ fontSize: 12, fontWeight: 500, color: '#6F6158' }}>
                Height (cm)
              </label>
              <input
                id="fp-height"
                type="number"
                inputMode="numeric"
                value={state.profile.heightCm}
                onChange={(e) => handleHeightChange(e.target.value)}
                style={{
                  width: '100%',
                  height: 50,
                  padding: '0 16px',
                  border: 'none',
                  borderRadius: 16,
                  background: '#EFE7E0',
                  color: '#201915',
                  fontSize: 18,
                  fontWeight: 700,
                }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="fp-weight" style={{ fontSize: 12, fontWeight: 500, color: '#6F6158' }}>
                Weight (kg)
              </label>
              <input
                id="fp-weight"
                type="number"
                inputMode="numeric"
                value={state.profile.weightKg}
                onChange={(e) => handleWeightChange(e.target.value)}
                style={{
                  width: '100%',
                  height: 50,
                  padding: '0 16px',
                  border: 'none',
                  borderRadius: 16,
                  background: '#EFE7E0',
                  color: '#201915',
                  fontSize: 18,
                  fontWeight: 700,
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: '#6F6158' }}>Body shape</div>
            <div style={{ padding: 5, borderRadius: 20, background: '#EFE7E0', display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 4 }}>
              {(['Lean', 'Athletic', 'Balanced', 'Broad'] as BodyShape[]).map((shape) => {
                const on = shape === (state.profile.bodyShape ?? 'Balanced');
                return (
                  <button
                    key={shape}
                    type="button"
                    onClick={() => updateProfile({ bodyShape: shape, manualOverrides: undefined })}
                    aria-pressed={on}
                    className={on ? 'shine soft v-btn-dark' : undefined}
                    style={{
                      minHeight: 42,
                      border: 'none',
                      borderRadius: 15,
                      background: on ? undefined : 'transparent',
                      color: on ? '#FFFFFF' : '#5A4C44',
                      fontSize: 12,
                      fontWeight: on ? 600 : 500,
                    }}
                  >
                    {shape}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: '#6F6158' }}>How you like clothes to fit</div>
            <div style={{ padding: 5, borderRadius: 20, background: '#EFE7E0', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 4 }}>
              {(['Slim', 'Regular', 'Relaxed'] as FitPreference[]).map((label) => {
                const on = label === state.profile.fitPref;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setFitPreference(label)}
                    aria-pressed={on}
                    className={on ? 'shine soft v-btn-dark' : undefined}
                    style={{
                      minHeight: 44,
                      border: 'none',
                      borderRadius: 16,
                      background: on ? undefined : 'transparent',
                      color: on ? '#FFFFFF' : '#5A4C44',
                      fontSize: 14,
                      fontWeight: on ? 600 : 500,
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 4, borderTop: '1px solid #E8DED5' }}>
            <div style={{ fontSize: 12, color: '#6F6158' }}>
              Styles: <strong style={{ color: '#201915' }}>{(state.profile.preferredStyles ?? ['Work & Office']).join(', ')}</strong>
            </div>
            <button
              type="button"
              onClick={() => navigate('onboarding')}
              style={{ border: 'none', background: 'transparent', fontSize: 12, fontWeight: 700, color: '#8C5B42', flexShrink: 0 }}
            >
              Retake quiz
            </button>
          </div>
        </section>

        <section className="v-card-soft" style={{ margin: '16px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Measurements</h2>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => setEditingMeasurements((v) => !v)}
                style={{ border: 'none', background: 'transparent', fontSize: 12, fontWeight: 600, color: '#8C5B42' }}
              >
                {editingMeasurements ? 'Done' : 'Edit'}
              </button>
              <div
                className="v-btn-champagne"
                style={{ fontSize: 12, fontWeight: 600, borderRadius: 10, padding: '4px 10px' }}
              >
                {state.profile.scanned ? 'Scanned' : 'Estimated'}
              </div>
            </div>
          </div>

          {([
            ['chest', 'Chest', body.chest],
            ['shoulder', 'Shoulder', body.shoulder],
            ['waist', 'Waist', body.waist],
            ['hip', 'Hip', body.hip],
            ['inseam', 'Inseam', body.inseam],
          ] as const).map(([key, label, val], idx, arr) => (
            <div
              key={key}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 0',
                borderBottom: idx < arr.length - 1 ? '1px solid #E8DED5' : 'none',
                fontSize: 14,
              }}
            >
              <span>{label}</span>
              {editingMeasurements ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="number"
                    value={val}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (!Number.isNaN(n)) {
                        updateProfile({
                          manualOverrides: { ...(state.profile.manualOverrides ?? {}), [key]: n },
                        });
                      }
                    }}
                    style={{
                      width: 64,
                      height: 32,
                      borderRadius: 8,
                      border: 'none',
                      background: '#EFE7E0',
                      textAlign: 'right',
                      padding: '0 8px',
                      fontWeight: 700,
                    }}
                  />
                  <span style={{ fontSize: 12, color: '#6F6158' }}>cm</span>
                </div>
              ) : (
                <span style={{ fontWeight: 700 }}>{val} cm</span>
              )}
            </div>
          ))}

          <p style={{ margin: '4px 0 10px', fontSize: 13, lineHeight: 1.5, color: '#6F6158' }}>
            {state.profile.scanned
              ? 'Calibrated from your two-photo scan. Accurate to within a few centimetres.'
              : 'Estimated from your height and weight. A two-photo scan makes these accurate to within a few centimetres.'}
          </p>

          <button
            type="button"
            onClick={() => {
              setScanStage('front');
              setShowScanner(true);
            }}
            className="shine v-btn-dark"
            style={{
              minHeight: 54,
              borderRadius: 27,
              fontSize: 15,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
            }}
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
            {state.profile.scanned ? 'Rescan with camera' : 'Scan with camera'}
          </button>
        </section>

        <section className="v-card-soft" style={{ margin: '16px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Reference pieces</h2>
          {referencePieces.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13, color: '#6F6158' }}>
              No reference pieces selected yet. Pick well-fitting garments from your wardrobe.
            </p>
          ) : (
            referencePieces.map((item) => (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 60, height: 72, borderRadius: 14, overflow: 'hidden', flexShrink: 0 }}>
                  <span className="pshine">
                    <img src={item.img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  </span>
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>
                    {item.name} · {item.size}
                  </div>
                  <div style={{ fontSize: 12, color: '#6F6158' }}>{item.specs}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    toggleWardrobeReference(item.id);
                    showToast(`Removed ${item.name} from reference pieces`);
                  }}
                  aria-label={`Remove ${item.name} from reference pieces`}
                  style={{ border: 'none', background: '#EFE7E0', borderRadius: 12, padding: '6px 10px', fontSize: 11, fontWeight: 600, color: '#5A4C44' }}
                >
                  Remove
                </button>
              </div>
            ))
          )}
          <button
            type="button"
            onClick={() => navigate('wardrobe')}
            className="v-btn-champagne"
            style={{
              minHeight: 48,
              borderRadius: 24,
              fontSize: 14,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            Add from wardrobe
          </button>
        </section>

        {state.profile.feedbackHistory.length > 0 && (
          <section className="v-card-soft" style={{ margin: '16px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Fit learning</h2>
            {state.profile.feedbackHistory.map((f) => (
              <div key={f.productId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span>
                  {f.productName} ({f.size})
                </span>
                <span style={{ fontWeight: 700, color: '#8C5B42' }}>{f.feedback}</span>
              </div>
            ))}
          </section>
        )}

        <p style={{ margin: '16px 24px 0', fontSize: 12, lineHeight: 1.55, color: '#6F6158' }}>
          Scan photos never leave your phone. Only measurements are stored, and you can delete them at any time.
        </p>
      </div>

      <BottomNav active="profile" />

      {showScanner && (
        <div className="v-sheet-backdrop" onClick={() => setShowScanner(false)}>
          <div className="v-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Two-photo body scan</h2>
              <button
                type="button"
                onClick={() => setShowScanner(false)}
                aria-label="Close scanner"
                style={{ border: 'none', background: '#EFE7E0', width: 34, height: 34, borderRadius: 17, fontWeight: 700 }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                borderRadius: 22,
                background: '#261D19',
                color: '#FFFFFF',
                padding: '24px 18px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 14,
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: 110,
                  height: 150,
                  borderRadius: 18,
                  border: '1.5px dashed rgba(234, 199, 166, 0.7)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#EAC7A6',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {scanStage === 'front' && 'Front silhouette'}
                {scanStage === 'side' && 'Side profile'}
                {scanStage === 'processing' && 'Measuring...'}
                {scanStage === 'done' && '✓ Calibrated'}
              </div>

              <div style={{ fontSize: 14, color: '#E2D7CE', lineHeight: 1.45 }}>
                {scanStage === 'front' && 'Stand 2 metres from camera in fitted clothes, arms slightly away from sides.'}
                {scanStage === 'side' && 'Photo 1 captured. Now turn 90° for a quick side profile.'}
                {scanStage === 'processing' && 'Extracting shoulder width, chest arc, waist and inseam...'}
                {scanStage === 'done' && 'Your measurements are updated and saved locally on this device.'}
              </div>

              {scanStage === 'front' || scanStage === 'side' ? (
                <button
                  type="button"
                  onClick={runScanCapture}
                  className="shine v-btn-champagne"
                  style={{ width: '100%', minHeight: 50, borderRadius: 25, fontSize: 15, fontWeight: 700 }}
                >
                  {scanStage === 'front' ? 'Capture photo 1 of 2' : 'Capture photo 2 of 2'}
                </button>
              ) : scanStage === 'done' ? (
                <button
                  type="button"
                  onClick={() => setShowScanner(false)}
                  className="shine v-btn-champagne"
                  style={{ width: '100%', minHeight: 50, borderRadius: 25, fontSize: 15, fontWeight: 700 }}
                >
                  Done
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
