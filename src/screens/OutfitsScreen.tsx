import React, { useMemo, useState } from 'react';
import { BottomNav } from '../components/BottomNav';
import { OutfitFlatlayBoard } from '../components/OutfitFlatlayBoard';
import { useApp } from '../context/AppContext';
import { DISCOVER_SHOWCASE_ITEMS } from '../data/discoverCollections';
import { OutfitCombination, OutfitStyle, WardrobeItem } from '../types';
import { buildOutfitCombinations } from '../utils/outfitGenerator';

const STYLE_FILTERS: Array<'All' | OutfitStyle> = [
  'All',
  'Work & Office',
  'Smart Casual',
  'Festive & Ethnic',
  'Evening & Dinner',
  'Weekend & Travel',
];

export const OutfitsScreen: React.FC = () => {
  const {
    state,
    setIncludeAccessories,
    saveCustomOutfit,
    deleteCustomOutfit,
    openTryOn,
    openAddToCalendar,
  } = useApp();

  const [styleFilter, setStyleFilter] = useState<'All' | OutfitStyle>('All');
  const [genderFilter, setGenderFilter] = useState<'All' | 'Men' | 'Women'>('All');
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingCombo, setEditingCombo] = useState<OutfitCombination | null>(null);

  // Builder / customizer state
  const tops = state.wardrobe.filter((w) => w.category === 'Tops');
  const bottoms = state.wardrobe.filter((w) => w.category === 'Bottoms');
  const dresses = state.wardrobe.filter((w) => w.category === 'Dresses');
  const shoes = state.wardrobe.filter((w) => w.category === 'Shoes');
  const accessories = state.wardrobe.filter((w) => w.category === 'Accessories');

  const [buildTitle, setBuildTitle] = useState('');
  const [buildStyle, setBuildStyle] = useState<OutfitStyle>(
    state.profile.preferredStyles[0] ?? 'Smart Casual'
  );
  const [useDressMode, setUseDressMode] = useState(false);
  const [pickDressId, setPickDressId] = useState(dresses[0]?.id ?? '');
  const [pickTopId, setPickTopId] = useState(tops[0]?.id ?? '');
  const [pickBottomId, setPickBottomId] = useState(bottoms[0]?.id ?? '');
  const [pickShoeId, setPickShoeId] = useState(shoes[0]?.id ?? '');
  const [pickAccIds, setPickAccIds] = useState<string[]>(accessories[0] ? [accessories[0].id] : []);

  const byId = useMemo(
    () => new Map([...DISCOVER_SHOWCASE_ITEMS, ...state.wardrobe].map((w) => [w.id, w])),
    [state.wardrobe]
  );

  const allCombos = useMemo(
    () =>
      buildOutfitCombinations(
        state.wardrobe,
        state.profile.preferredStyles,
        state.customOutfits ?? []
      ),
    [state.wardrobe, state.profile.preferredStyles, state.customOutfits]
  );

  const visibleCombos = allCombos.filter((c) => {
    const styleOk = styleFilter === 'All' || c.style === styleFilter;
    const genderOk = genderFilter === 'All' || !c.gender || c.gender === genderFilter;
    return styleOk && genderOk;
  });

  const openBuilderFromCombo = (combo?: OutfitCombination) => {
    if (combo) {
      const items = combo.itemIds.map((id) => byId.get(id)).filter((x): x is WardrobeItem => Boolean(x));
      setEditingCombo(combo);
      setBuildTitle(combo.isCustom ? combo.title : `${combo.title} (Custom)`);
      setBuildStyle(combo.style);
      const foundDress = items.find((i) => i.category === 'Dresses');
      setUseDressMode(Boolean(foundDress));
      setPickDressId(foundDress?.id ?? dresses[0]?.id ?? '');
      setPickTopId(items.find((i) => i.category === 'Tops')?.id ?? tops[0]?.id ?? '');
      setPickBottomId(items.find((i) => i.category === 'Bottoms')?.id ?? bottoms[0]?.id ?? '');
      setPickShoeId(items.find((i) => i.category === 'Shoes')?.id ?? shoes[0]?.id ?? '');
      setPickAccIds(items.filter((i) => i.category === 'Accessories').map((i) => i.id));
    } else {
      setEditingCombo(null);
      setBuildTitle('');
      setBuildStyle(state.profile.preferredStyles[0] ?? 'Smart Casual');
      setUseDressMode(false);
      setPickDressId(dresses[0]?.id ?? '');
      setPickTopId(tops[0]?.id ?? '');
      setPickBottomId(bottoms[0]?.id ?? '');
      setPickShoeId(shoes[0]?.id ?? '');
      setPickAccIds(accessories[0] ? [accessories[0].id] : []);
    }
    setShowBuilder(true);
  };

  const toggleBuildAcc = (id: string) => {
    setPickAccIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSaveBuild = (e: React.FormEvent) => {
    e.preventDefault();
    const coreIds = useDressMode ? [pickDressId] : [pickTopId, pickBottomId];
    const ids = [...coreIds, pickShoeId, ...pickAccIds].filter(Boolean);
    if (ids.length === 0) return;
    const names = ids.map((id) => byId.get(id)?.name).filter(Boolean);
    saveCustomOutfit({
      title: buildTitle.trim() || 'My custom look',
      style: buildStyle,
      note: `Paired ${names.join(', ')} from your wardrobe.`,
      itemIds: ids,
      isCustom: true,
    });
    setShowBuilder(false);
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#EFE7E0', color: '#201915' }}>
      <div
        className="screen-scroll"
        style={{
          paddingBottom: 104,
          background: 'linear-gradient(180deg, #261D19 0px, #261D19 130px, #4A3C34 200px, #EFE7E0 310px)',
          backgroundAttachment: 'local',
        }}
      >
        <header style={{ padding: '28px 20px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <h1 style={{ margin: 0, fontSize: 27, lineHeight: 1.2, fontWeight: 700, color: '#FFFFFF' }}>
              Outfit Combinations
            </h1>
            <div style={{ fontSize: 13, color: '#E2D7CE' }}>
              {visibleCombos.length} looks · from your {state.wardrobe.length} pieces &amp; accessories
            </div>
          </div>
          <button
            type="button"
            onClick={() => openBuilderFromCombo()}
            className="v-btn-champagne"
            style={{
              height: 42,
              padding: '0 14px',
              flexShrink: 0,
              borderRadius: 21,
              fontSize: 13,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            + Build
          </button>
        </header>

        {/* Men / Women Audience Toggle + Occasion Filter Chips */}
        <div style={{ margin: '16px 20px 0', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, background: 'rgba(38, 29, 25, 0.55)', padding: 4, borderRadius: 16 }}>
          {(['All', 'Men', 'Women'] as const).map((g) => {
            const on = g === genderFilter;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setGenderFilter(g)}
                className={on ? 'v-btn-champagne' : undefined}
                style={{
                  minHeight: 34,
                  border: 'none',
                  borderRadius: 12,
                  background: on ? undefined : 'transparent',
                  color: on ? '#201915' : '#EFE7E0',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {g === 'All' ? 'All Looks' : g}
              </button>
            );
          })}
        </div>

        {/* Occasion Filter Chips */}
        <div
          style={{
            margin: '12px 0 0',
            padding: '0 20px',
            display: 'flex',
            gap: 8,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          {STYLE_FILTERS.map((label) => {
            const on = label === styleFilter;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStyleFilter(label)}
                aria-pressed={on}
                className={on ? 'v-btn-champagne' : undefined}
                style={{
                  flexShrink: 0,
                  minHeight: 38,
                  padding: '0 14px',
                  border: on ? 'none' : '1px solid rgba(234, 199, 166, 0.3)',
                  borderRadius: 19,
                  background: on ? undefined : 'rgba(38, 29, 25, 0.55)',
                  color: on ? '#201915' : '#EFE7E0',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Include Accessories Switch */}
        <div
          className="v-card-soft"
          style={{
            margin: '16px 20px 0',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div id="acc-toggle-label" style={{ fontSize: 14, fontWeight: 700 }}>
              Include accessories
            </div>
            <div style={{ fontSize: 12, color: '#6F6158' }}>
              Pair with your {accessories.length} watches, belts &amp; frames
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIncludeAccessories(!state.includeAccessories)}
            role="switch"
            aria-checked={state.includeAccessories}
            aria-labelledby="acc-toggle-label"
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
            {state.includeAccessories ? (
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

        {/* Compact 2-column Outfit Combinations grid so many outfits fit on one screen */}
        <div
          style={{
            margin: '12px 14px 0',
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 10,
          }}
        >
          {visibleCombos.map((combo) => {
            const rawItems = combo.itemIds
              .map((id) => byId.get(id))
              .filter((x): x is WardrobeItem => Boolean(x));
            const displayItems = state.includeAccessories
              ? rawItems
              : rawItems.filter((x) => x.category !== 'Accessories');

            return (
              <section
                key={combo.id}
                className="v-card"
                style={{
                  padding: '8px 8px 10px',
                  borderRadius: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <OutfitFlatlayBoard
                  items={displayItems}
                  compact
                  onItemClick={() => openBuilderFromCombo(combo)}
                />

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    paddingTop: 2,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 4,
                      padding: '0 2px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        openTryOn({
                          title: combo.title,
                          note: combo.note,
                          itemIds: displayItems.map((i) => i.id),
                        })
                      }
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#5A4C44',
                        fontSize: 11.5,
                        fontWeight: 600,
                        padding: '4px 2px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 7a2 2 0 1 0-2-2M12 7v2l9 7a1 1 0 0 1-.6 1.8H3.6A1 1 0 0 1 3 16l9-7" />
                      </svg>
                      Try on
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {combo.isCustom && (
                        <button
                          type="button"
                          onClick={() => deleteCustomOutfit(combo.id)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#8E3920',
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '4px 2px',
                          }}
                        >
                          Remove
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openBuilderFromCombo(combo)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: '#201915',
                          fontSize: 11.5,
                          fontWeight: 600,
                          padding: '4px 2px',
                        }}
                      >
                        Edit
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      openAddToCalendar({
                        title: combo.title,
                        note: combo.note,
                        itemIds: displayItems.map((i) => i.id),
                      })
                    }
                    style={{
                      width: '100%',
                      border: 'none',
                      borderRadius: 14,
                      background: '#1E1815',
                      color: '#FFFFFF',
                      padding: '7px 8px',
                      fontSize: 11.5,
                      fontWeight: 600,
                    }}
                  >
                    Add to calendar
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      </div>

      <BottomNav active="outfits" />

      {showBuilder && (
        <div className="v-sheet-backdrop" onClick={() => setShowBuilder(false)}>
          <div className="v-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>
                {editingCombo ? 'Customize outfit' : 'Build outfit combination'}
              </h2>
              <button
                type="button"
                onClick={() => setShowBuilder(false)}
                aria-label="Close"
                style={{ border: 'none', background: '#EFE7E0', width: 34, height: 34, borderRadius: 17, fontWeight: 700 }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveBuild} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 8 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                  <label htmlFor="ob-title" style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>
                    Look name
                  </label>
                  <input
                    id="ob-title"
                    placeholder="e.g. Friday coffee look"
                    value={buildTitle}
                    onChange={(e) => setBuildTitle(e.target.value)}
                    style={{ width: '100%', minWidth: 0, height: 42, borderRadius: 12, border: 'none', background: '#EFE7E0', padding: '0 12px', fontSize: 13 }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                  <label htmlFor="ob-style" style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>
                    Occasion
                  </label>
                  <select
                    id="ob-style"
                    value={buildStyle}
                    onChange={(e) => setBuildStyle(e.target.value as OutfitStyle)}
                    style={{ width: '100%', minWidth: 0, height: 42, borderRadius: 12, border: 'none', background: '#EFE7E0', padding: '0 10px', fontSize: 12 }}
                  >
                    {STYLE_FILTERS.filter((s) => s !== 'All').map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {dresses.length > 0 && (
                <div style={{ padding: 4, borderRadius: 14, background: '#EFE7E0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                  <button
                    type="button"
                    onClick={() => setUseDressMode(false)}
                    className={!useDressMode ? 'v-btn-dark' : undefined}
                    style={{
                      minHeight: 34,
                      border: 'none',
                      borderRadius: 10,
                      background: !useDressMode ? undefined : 'transparent',
                      color: !useDressMode ? '#FFFFFF' : '#5A4C44',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    Top + Bottom
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUseDressMode(true);
                      setPickAccIds([]);
                    }}
                    className={useDressMode ? 'v-btn-dark' : undefined}
                    style={{
                      minHeight: 34,
                      border: 'none',
                      borderRadius: 10,
                      background: useDressMode ? undefined : 'transparent',
                      color: useDressMode ? '#FFFFFF' : '#5A4C44',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    Saree / Lehenga / Dress
                  </button>
                </div>
              )}

              {(useDressMode
                ? [
                    { label: 'Traditional Dress / Lehenga / Saree', list: dresses, selected: pickDressId, setter: setPickDressId },
                    { label: 'Shoes', list: shoes, selected: pickShoeId, setter: setPickShoeId },
                  ]
                : [
                    { label: 'Top', list: tops, selected: pickTopId, setter: setPickTopId },
                    { label: 'Bottom', list: bottoms, selected: pickBottomId, setter: setPickBottomId },
                    { label: 'Shoes', list: shoes, selected: pickShoeId, setter: setPickShoeId },
                  ]
              ).map((slot) => (
                <div key={slot.label} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>{slot.label}</div>
                  <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
                    {slot.list.map((item) => {
                      const on = item.id === slot.selected;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => slot.setter(item.id)}
                          style={{
                            flexShrink: 0,
                            width: 72,
                            padding: 4,
                            borderRadius: 12,
                            border: on ? '2px solid #8C5B42' : '1px solid #E5D9CE',
                            background: on ? '#F8EEE6' : '#FFFFFF',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                            textAlign: 'left',
                          }}
                        >
                          <img src={item.img} alt="" style={{ width: '100%', height: 64, borderRadius: 8, objectFit: 'cover' }} />
                          <span style={{ fontSize: 10, fontWeight: 600, color: '#201915', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}>
                            {item.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>Accessories (optional)</div>
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
                  {accessories.map((acc) => {
                    const on = pickAccIds.includes(acc.id);
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => toggleBuildAcc(acc.id)}
                        style={{
                          flexShrink: 0,
                          width: 72,
                          padding: 4,
                          borderRadius: 12,
                          border: on ? '2px solid #8C5B42' : '1px solid #E5D9CE',
                          background: on ? '#F8EEE6' : '#FFFFFF',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                          textAlign: 'left',
                        }}
                      >
                        <img src={acc.img} alt="" style={{ width: '100%', height: 64, borderRadius: 8, objectFit: 'cover' }} />
                        <span style={{ fontSize: 10, fontWeight: 600, color: '#201915', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}>
                          {acc.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button type="submit" className="shine v-btn-dark" style={{ minHeight: 50, borderRadius: 25, fontSize: 15, fontWeight: 600 }}>
                Save outfit combination
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
