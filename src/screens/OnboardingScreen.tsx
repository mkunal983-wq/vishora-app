import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { BodyShape, FitPreference, OutfitStyle } from '../types';

const BODY_SHAPES: Array<{ id: BodyShape; title: string; hint: string }> = [
  { id: 'Lean', title: 'Lean / Slim', hint: 'Narrower chest' },
  { id: 'Athletic', title: 'Athletic', hint: 'Broad shoulders' },
  { id: 'Balanced', title: 'Balanced', hint: 'Even build' },
  { id: 'Broad', title: 'Fuller / Broad', hint: 'More chest room' },
];

const OUTFIT_STYLES: OutfitStyle[] = [
  'Work & Office',
  'Smart Casual',
  'Festive & Ethnic',
  'Evening & Dinner',
  'Weekend & Travel',
];

function cmToFeetInches(cm: number): string {
  if (!cm || cm < 100) return '';
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}"`;
}

export const OnboardingScreen: React.FC = () => {
  const { state, navigate, saveOnboardingQuiz, showToast } = useApp();

  const [nameInput, setNameInput] = useState(state.profile.name || '');
  const [heightInput, setHeightInput] = useState(String(state.profile.heightCm));
  const [weightInput, setWeightInput] = useState(String(state.profile.weightKg));
  const [usualTopSize, setUsualTopSize] = useState(state.profile.usualTopSize || 'M');
  const [usualWaistSize, setUsualWaistSize] = useState(state.profile.usualWaistSize || '32');
  const [bodyShape, setBodyShape] = useState<BodyShape>(state.profile.bodyShape || 'Balanced');
  const [fitPref, setFitPref] = useState<FitPreference>(state.profile.fitPref || 'Regular');
  const [preferredStyles, setPreferredStyles] = useState<OutfitStyle[]>(
    state.profile.preferredStyles?.length ? state.profile.preferredStyles : ['Work & Office', 'Smart Casual']
  );

  const toggleStyle = (style: OutfitStyle) => {
    setPreferredStyles((prev) =>
      prev.includes(style) ? (prev.length > 1 ? prev.filter((s) => s !== style) : prev) : [...prev, style]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      showToast('Please enter your name');
      return;
    }
    const h = Math.max(140, Math.min(210, Number(heightInput) || 172));
    const w = Math.max(40, Math.min(140, Number(weightInput) || 68));
    saveOnboardingQuiz({
      name: trimmedName,
      heightCm: h,
      weightKg: w,
      bodyShape,
      usualTopSize,
      usualWaistSize,
      fitPref,
      preferredStyles,
    });
  };

  const ftHint = cmToFeetInches(Number(heightInput));

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#261D19', color: '#201915' }}>
      <img
        src="/assets/welcome-rail.jpg"
        alt=""
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'blur(12px) brightness(0.45)',
          transform: 'scale(1.08)',
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 22,
          padding: '0 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 2,
        }}
      >
        <div className="foil" style={{ fontFamily: 'var(--font-serif)', fontSize: 26, fontWeight: 600, color: '#FFFFFF' }}>
          Vishora
        </div>
        <div style={{ fontSize: 12, color: '#E2D7CE', fontWeight: 600 }}>
          {nameInput.trim() ? `Hi, ${nameInput.trim()}` : 'Your setup'}
        </div>
      </div>

      <div
        className="v-sheet"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          maxHeight: '89%',
          zIndex: 5,
          padding: '22px 20px 26px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 16 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#201915' }}>
              Tell us your fit &amp; style
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6F6158' }}>
              Quick setup before your personalized feed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('welcome')}
            aria-label="Back to sign in"
            style={{
              border: 'none',
              background: '#EFE7E0',
              width: 34,
              height: 34,
              borderRadius: 17,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
            <label htmlFor="q-name" style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>
              Your name
            </label>
            <input
              id="q-name"
              type="text"
              required
              placeholder="Enter your name"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              style={{
                width: '100%',
                minWidth: 0,
                height: 46,
                borderRadius: 14,
                border: 'none',
                background: '#EFE7E0',
                padding: '0 14px',
                fontSize: 15,
                fontWeight: 600,
                color: '#201915',
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
              <label htmlFor="q-height" style={{ fontSize: 12, fontWeight: 600, color: '#6F6158', display: 'flex', justifyContent: 'space-between' }}>
                <span>Height (cm)</span>
                {ftHint && <span style={{ color: '#8C5B42' }}>{ftHint}</span>}
              </label>
              <input
                id="q-height"
                type="number"
                inputMode="numeric"
                min={140}
                max={210}
                value={heightInput}
                onChange={(e) => setHeightInput(e.target.value)}
                style={{
                  width: '100%',
                  minWidth: 0,
                  height: 46,
                  borderRadius: 14,
                  border: 'none',
                  background: '#EFE7E0',
                  padding: '0 14px',
                  fontSize: 15,
                  fontWeight: 700,
                  color: '#201915',
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
              <label htmlFor="q-weight" style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>
                Weight (kg)
              </label>
              <input
                id="q-weight"
                type="number"
                inputMode="numeric"
                min={40}
                max={140}
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                style={{
                  width: '100%',
                  minWidth: 0,
                  height: 46,
                  borderRadius: 14,
                  border: 'none',
                  background: '#EFE7E0',
                  padding: '0 14px',
                  fontSize: 15,
                  fontWeight: 700,
                  color: '#201915',
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>Usual shirt size</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 6 }}>
              {['S', 'M', 'L', 'XL', 'XXL'].map((s) => {
                const on = s === usualTopSize;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setUsualTopSize(s)}
                    aria-pressed={on}
                    className={on ? 'shine soft v-btn-dark' : undefined}
                    style={{
                      minHeight: 40,
                      border: 'none',
                      borderRadius: 12,
                      background: on ? undefined : '#EFE7E0',
                      color: on ? '#FFFFFF' : '#201915',
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>Usual waist size</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 6 }}>
              {['28', '30', '32', '34', '36'].map((w) => {
                const on = w === usualWaistSize;
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setUsualWaistSize(w)}
                    aria-pressed={on}
                    className={on ? 'shine soft v-btn-dark' : undefined}
                    style={{
                      minHeight: 40,
                      border: 'none',
                      borderRadius: 12,
                      background: on ? undefined : '#EFE7E0',
                      color: on ? '#FFFFFF' : '#201915',
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    {w}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>Body shape</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
              {BODY_SHAPES.map((shape) => {
                const on = shape.id === bodyShape;
                return (
                  <button
                    key={shape.id}
                    type="button"
                    onClick={() => setBodyShape(shape.id)}
                    aria-pressed={on}
                    className={on ? 'shine soft v-btn-dark' : undefined}
                    style={{
                      border: 'none',
                      borderRadius: 14,
                      padding: '10px 12px',
                      background: on ? undefined : '#EFE7E0',
                      color: on ? '#FFFFFF' : '#201915',
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 700 }}>{shape.title}</span>
                    <span style={{ fontSize: 11, color: on ? '#E2D7CE' : '#6F6158' }}>{shape.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>How you like clothes to fit</div>
            <div style={{ padding: 4, borderRadius: 16, background: '#EFE7E0', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 4 }}>
              {(['Slim', 'Regular', 'Relaxed'] as FitPreference[]).map((pref) => {
                const on = pref === fitPref;
                return (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => setFitPref(pref)}
                    aria-pressed={on}
                    className={on ? 'shine soft v-btn-dark' : undefined}
                    style={{
                      minHeight: 38,
                      border: 'none',
                      borderRadius: 12,
                      background: on ? undefined : 'transparent',
                      color: on ? '#FFFFFF' : '#5A4C44',
                      fontSize: 13,
                      fontWeight: on ? 600 : 500,
                    }}
                  >
                    {pref}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>
              What type of outfits do you want?
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {OUTFIT_STYLES.map((style) => {
                const on = preferredStyles.includes(style);
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() => toggleStyle(style)}
                    aria-pressed={on}
                    className={on ? 'shine soft v-btn-dark' : undefined}
                    style={{
                      border: 'none',
                      borderRadius: 18,
                      padding: '8px 13px',
                      background: on ? undefined : '#EFE7E0',
                      color: on ? '#FFFFFF' : '#201915',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {on ? '✓ ' : ''}
                    {style}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="shine v-btn-dark"
            style={{
              minHeight: 54,
              borderRadius: 27,
              fontSize: 15,
              fontWeight: 600,
              marginTop: 4,
              boxShadow: '0 10px 24px rgba(38, 29, 25, 0.25)',
            }}
          >
            Continue to Vishora
          </button>
        </form>
      </div>
    </div>
  );
};
