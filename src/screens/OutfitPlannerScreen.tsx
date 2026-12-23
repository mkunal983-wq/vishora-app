import React, { useState } from 'react';
import { BottomNav } from '../components/BottomNav';
import { OutfitFlatlayBoard } from '../components/OutfitFlatlayBoard';
import { useApp } from '../context/AppContext';
import { INITIAL_PLANNER_DAYS } from '../data/catalog';
import { DISCOVER_SHOWCASE_ITEMS } from '../data/discoverCollections';

export const OutfitPlannerScreen: React.FC = () => {
  const {
    state,
    navigate,
    selectPlannerDay,
    restylePlannerDay,
    clearPlannerDay,
    planPlannerDay,
    openTryOn,
  } = useApp();

  const [showTripModal, setShowTripModal] = useState(false);
  const [tripCity, setTripCity] = useState('Mumbai · 29° Warm');
  const [tripDays, setTripDays] = useState(3);
  const [packedIds, setPackedIds] = useState<Record<string, boolean>>({});

  const { selectedDay, planned, cleared, alt, assignedOutfits } = state.plannerState;

  const isPlanned = (idx: number) => {
    if (cleared[idx]) return false;
    if (assignedOutfits?.[idx]) return true;
    if (!INITIAL_PLANNER_DAYS[idx].defaultPlanned) return !!planned[idx];
    return true;
  };

  const plannedCount = INITIAL_PLANNER_DAYS.reduce((acc, _, idx) => acc + (isPlanned(idx) ? 1 : 0), 0);
  const day = INITIAL_PLANNER_DAYS[selectedDay];
  const assigned = assignedOutfits?.[selectedDay];
  const plan = assigned ?? day.plans[alt[selectedDay] ? 1 : 0];
  const hasPlan = isPlanned(selectedDay);

  const allPool = [...DISCOVER_SHOWCASE_ITEMS, ...state.wardrobe];
  const planItems = plan.itemIds.map((id) => allPool.find((w) => w.id === id) ?? state.wardrobe[0]);

  const tripPackingList = state.wardrobe.slice(0, Math.min(state.wardrobe.length, tripDays + 4));

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#EFE7E0', color: '#201915' }}>
      <div
        className="screen-scroll"
        style={{
          paddingBottom: 104,
          background: 'linear-gradient(180deg, #261D19 0px, #261D19 170px, #4A3C34 240px, #EFE7E0 350px)',
          backgroundAttachment: 'local',
        }}
      >
        <header style={{ padding: '22px 20px 0', display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            type="button"
            onClick={() => navigate('today')}
            aria-label="Back to home"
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <h1 style={{ margin: 0, fontSize: 27, lineHeight: 1.2, fontWeight: 700, color: '#FFFFFF' }}>
              Outfit Planner
            </h1>
            <div style={{ fontSize: 14, color: '#E2D7CE' }}>{plannedCount} of 7 days planned this week</div>
          </div>
        </header>

        <div
          role="group"
          aria-label="Choose a day"
          style={{ margin: '24px 16px 0', display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}
        >
          {INITIAL_PLANNER_DAYS.map((x, idx) => {
            const p = isPlanned(idx);
            const on = idx === selectedDay;
            const dotColor = p ? (on ? '#201915' : '#D9B08F') : 'transparent';
            return (
              <button
                key={x.dow}
                type="button"
                onClick={() => selectPlannerDay(idx)}
                aria-pressed={on}
                aria-label={`${x.label} ${x.date}${p ? ', planned' : ', not planned'}`}
                className={on ? 'v-btn-champagne' : undefined}
                style={{
                  height: 74,
                  border: 'none',
                  borderRadius: 22,
                  background: on ? undefined : '#332822',
                  color: on ? '#201915' : '#FFFFFF',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  padding: 0,
                }}
              >
                <span style={{ fontSize: 11, fontWeight: on ? 600 : 500, color: on ? '#201915' : '#E2D7CE' }}>
                  {x.dow}
                </span>
                <span style={{ fontSize: 18, fontWeight: 700 }}>{x.date}</span>
                <span style={{ width: 5, height: 5, borderRadius: 3, background: dotColor }} />
              </button>
            );
          })}
        </div>

        <section className="v-card" style={{ margin: '20px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#8C5B42' }}>
                {day.label === 'Today' ? 'Today · Tue 1 Dec' : `${day.label} · ${day.dow} ${day.date} Dec`}
              </div>
              <h2 style={{ margin: 0, fontSize: 20, lineHeight: 1.25, fontWeight: 700 }}>{day.title}</h2>
              <div style={{ fontSize: 13, color: '#6F6158' }}>{day.when}</div>
            </div>
            <div
              style={{
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                fontWeight: 600,
                background: '#EFE7E0',
                borderRadius: 14,
                padding: '7px 11px',
              }}
            >
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5" />
              </svg>
              {day.weather}
            </div>
          </div>

          {hasPlan ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <OutfitFlatlayBoard items={planItems} />
              <div style={{ fontSize: 12, color: '#6F6158', lineHeight: 1.4 }}>
                {planItems.map((i) => i.name).join(' · ')}
              </div>
              <p
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-serif)',
                  fontStyle: 'italic',
                  fontSize: 18,
                  lineHeight: 1.3,
                  color: '#3A2E28',
                }}
              >
                {plan.note}
              </p>
              <button
                type="button"
                onClick={() =>
                  openTryOn({
                    title: assigned?.title ?? day.title,
                    note: plan.note,
                    itemIds: planItems.map((i) => i.id),
                  })
                }
                className="shine v-btn-dark"
                style={{ minHeight: 48, borderRadius: 24, fontSize: 14, fontWeight: 600 }}
              >
                Try on
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => restylePlannerDay(selectedDay)}
                  className="v-btn-champagne"
                  style={{ minHeight: 48, borderRadius: 24, fontSize: 14, fontWeight: 600 }}
                >
                  Restyle
                </button>
                <button
                  type="button"
                  onClick={() => clearPlannerDay(selectedDay)}
                  style={{ minHeight: 48, border: 'none', borderRadius: 24, background: '#EFE7E0', color: '#201915', fontSize: 14, fontWeight: 600 }}
                >
                  Clear day
                </button>
              </div>
            </div>
          ) : (
            <div
              style={{
                padding: '22px 16px',
                borderRadius: 20,
                background: '#EFE7E0',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 12,
                textAlign: 'center',
              }}
            >
              <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#8C5B42" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 7a2 2 0 1 0-2-2M12 7v2l9 7a1 1 0 0 1-.6 1.8H3.6A1 1 0 0 1 3 16l9-7" />
              </svg>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ fontSize: 15, fontWeight: 700 }}>Nothing planned yet</div>
                <div style={{ fontSize: 13, lineHeight: 1.45, color: '#6F6158' }}>
                  Let your AI Stylist pick from your wardrobe for this day's weather and plans.
                </div>
              </div>
              <button
                type="button"
                onClick={() => planPlannerDay(selectedDay)}
                className="shine v-btn-dark"
                style={{
                  alignSelf: 'stretch',
                  minHeight: 52,
                  borderRadius: 26,
                  fontSize: 15,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 3l1.9 5.6 5.6 1.9-5.6 1.9L11 18l-1.9-5.6-5.6-1.9 5.6-1.9zM19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7z" />
                </svg>
                Plan with AI Stylist
              </button>
            </div>
          )}
        </section>

        <button
          type="button"
          onClick={() => setShowTripModal(true)}
          className="v-card-soft"
          style={{
            margin: '14px 20px 0',
            width: 'calc(100% - 40px)',
            border: 'none',
            padding: '16px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            textAlign: 'left',
            color: '#201915',
          }}
        >
          <div
            className="v-btn-champagne"
            style={{
              width: 44,
              height: 44,
              flexShrink: 0,
              borderRadius: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#201915" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="7" width="16" height="13" rx="2" />
              <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 12h16" />
            </svg>
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Going on a trip?</div>
            <div style={{ fontSize: 12, lineHeight: 1.4, color: '#6F6158' }}>
              Get a packing list built from your wardrobe and the forecast.
            </div>
          </div>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6F6158" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <BottomNav active="today" />

      {showTripModal && (
        <div className="v-sheet-backdrop" onClick={() => setShowTripModal(false)}>
          <div className="v-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 26, fontWeight: 600 }}>
                Trip Packing List
              </h2>
              <button
                type="button"
                onClick={() => setShowTripModal(false)}
                aria-label="Close"
                style={{ border: 'none', background: '#EFE7E0', width: 34, height: 34, borderRadius: 17, fontWeight: 700 }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8, marginBottom: 14 }}>
              <select
                value={tripCity}
                onChange={(e) => setTripCity(e.target.value)}
                style={{ height: 42, borderRadius: 12, border: 'none', background: '#EFE7E0', padding: '0 10px', fontSize: 13, fontWeight: 600 }}
              >
                <option>Mumbai · 29° Warm</option>
                <option>Delhi · 17° Cool evenings</option>
                <option>Goa · 30° Coastal</option>
                <option>Hyderabad · 25° Clear</option>
              </select>
              <select
                value={tripDays}
                onChange={(e) => setTripDays(Number(e.target.value))}
                style={{ height: 42, borderRadius: 12, border: 'none', background: '#EFE7E0', padding: '0 10px', fontSize: 13, fontWeight: 600 }}
              >
                <option value={2}>2 days</option>
                <option value={3}>3 days</option>
                <option value={5}>5 days</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tripPackingList.map((item) => {
                const checked = !!packedIds[item.id];
                return (
                  <label
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '10px 12px',
                      borderRadius: 16,
                      background: '#EFE7E0',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => setPackedIds((p) => ({ ...p, [item.id]: !p[item.id] }))}
                    />
                    <img src={item.img} alt="" style={{ width: 38, height: 46, borderRadius: 8, objectFit: 'cover' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, textDecoration: checked ? 'line-through' : 'none' }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: 11, color: '#6F6158' }}>{item.category}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
