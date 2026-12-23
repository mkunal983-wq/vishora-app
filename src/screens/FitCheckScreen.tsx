import React, { useState } from 'react';
import { BottomNav } from '../components/BottomNav';
import { ThreeDGarmentViewer } from '../components/ThreeDGarmentViewer';
import { useApp } from '../context/AppContext';
import { StoreProduct } from '../types';
import { computeBodyMeasurements, evaluateProductFit } from '../utils/fitEngine';

export const FitCheckScreen: React.FC = () => {
  const {
    state,
    selectedProduct,
    selectedSize,
    navigate,
    setProductSize,
    addCustomCheckProduct,
    showToast,
  } = useApp();

  const [urlInput, setUrlInput] = useState(selectedProduct.externalUrl ?? '');
  const [showChartModal, setShowChartModal] = useState(false);

  // Custom size chart scanner state
  const [chartName, setChartName] = useState('Relaxed linen overshirt');
  const [chartType, setChartType] = useState<'top' | 'bottom'>('top');
  const [chartChestM, setChartChestM] = useState('106');
  const [chartShoulderM, setChartShoulderM] = useState('44.5');
  const [chartLengthM, setChartLengthM] = useState('74');

  const body = computeBodyMeasurements(state.profile);
  const evaluation = evaluateProductFit(selectedProduct, selectedSize, state.profile, state.wardrobe);

  const handleLinkCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = urlInput.trim();
    if (!raw) {
      showToast('Paste a product URL or pick from a store');
      return;
    }

    const lower = raw.toLowerCase();
    const isBottom = lower.includes('chino') || lower.includes('jean') || lower.includes('trouser') || lower.includes('pant');
    let hostname = 'Online Store';
    try {
      const normalized = raw.startsWith('http') ? raw : `https://${raw}`;
      hostname = new URL(normalized).hostname.replace(/^www\./, '');
    } catch {
      hostname = 'External Boutique';
    }

    const parsedName = isBottom
      ? lower.includes('jean')
        ? 'Selvedge straight jeans'
        : 'Pleated cotton trousers'
      : lower.includes('kurta')
      ? 'Handloom cotton kurta'
      : lower.includes('jacket')
      ? 'Cropped twill jacket'
      : 'Tailored poplin shirt';

    const customProd: StoreProduct = isBottom
      ? {
          id: 'custom-' + Date.now(),
          name: parsedName,
          store: 'Kora Studio',
          distanceKm: 2.1,
          deliveryWindow: '60–90 min',
          price: 1799,
          fabric: hostname,
          stretch: 'No stretch',
          garmentType: 'bottom',
          img: '/assets/tapered-chinos.jpg',
          sizes: ['28', '30', '32', '34'],
          externalUrl: raw,
          sizeChart: {
            '28': { primary: 74, secondary: 91, length: 76, sleeveOrThigh: 54 },
            '30': { primary: 79, secondary: 95, length: 77, sleeveOrThigh: 57 },
            '32': { primary: 84, secondary: 99, length: 78, sleeveOrThigh: 60 },
            '34': { primary: 89, secondary: 103, length: 79, sleeveOrThigh: 63 },
          },
        }
      : {
          id: 'custom-' + Date.now(),
          name: parsedName,
          store: 'Loom & Lane',
          distanceKm: 3.4,
          deliveryWindow: '75–110 min',
          price: 1599,
          fabric: hostname,
          stretch: 'No stretch',
          garmentType: 'top',
          img: '/assets/white-oxford.jpg',
          sizes: ['S', 'M', 'L', 'XL'],
          externalUrl: raw,
          sizeChart: {
            S: { primary: 98, secondary: 42.5, length: 71, sleeveOrThigh: 22 },
            M: { primary: 104, secondary: 44, length: 74, sleeveOrThigh: 24 },
            L: { primary: 110, secondary: 46, length: 77, sleeveOrThigh: 26 },
            XL: { primary: 116, secondary: 48, length: 79, sleeveOrThigh: 28 },
          },
        };

    addCustomCheckProduct(customProd);
    showToast(`Checked size chart from ${hostname}`);
  };

  const handleSizeChartSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mPrimary = Number(chartChestM) || (chartType === 'bottom' ? 84 : 104);
    const mSecondary = Number(chartShoulderM) || (chartType === 'bottom' ? 99 : 44);
    const mLength = Number(chartLengthM) || (chartType === 'bottom' ? 78 : 74);

    const customProd: StoreProduct =
      chartType === 'bottom'
        ? {
            id: 'chart-' + Date.now(),
            name: chartName.trim() || 'Scanned trousers',
            store: 'Kora Studio',
            distanceKm: 2.1,
            deliveryWindow: '60–90 min',
            price: 1699,
            fabric: 'Scanned size chart · No stretch',
            stretch: 'No stretch',
            garmentType: 'bottom',
            img: '/assets/ecru-trousers.jpg',
            sizes: ['28', '30', '32', '34'],
            sizeChart: {
              '28': { primary: mPrimary - 10, secondary: mSecondary - 8, length: mLength - 2, sleeveOrThigh: 54 },
              '30': { primary: mPrimary - 5, secondary: mSecondary - 4, length: mLength - 1, sleeveOrThigh: 57 },
              '32': { primary: mPrimary, secondary: mSecondary, length: mLength, sleeveOrThigh: 60 },
              '34': { primary: mPrimary + 5, secondary: mSecondary + 4, length: mLength + 1, sleeveOrThigh: 63 },
            },
          }
        : {
            id: 'chart-' + Date.now(),
            name: chartName.trim() || 'Scanned shirt',
            store: 'Loom & Lane',
            distanceKm: 3.4,
            deliveryWindow: '75–110 min',
            price: 1499,
            fabric: 'Scanned size chart · No stretch',
            stretch: 'No stretch',
            garmentType: 'top',
            img: '/assets/camp-collar-shirt.jpg',
            sizes: ['S', 'M', 'L', 'XL'],
            sizeChart: {
              S: { primary: mPrimary - 6, secondary: mSecondary - 1.5, length: mLength - 3, sleeveOrThigh: 22 },
              M: { primary: mPrimary, secondary: mSecondary, length: mLength, sleeveOrThigh: 24 },
              L: { primary: mPrimary + 6, secondary: mSecondary + 2, length: mLength + 3, sleeveOrThigh: 26 },
              XL: { primary: mPrimary + 12, secondary: mSecondary + 4, length: mLength + 6, sleeveOrThigh: 28 },
            },
          };

    addCustomCheckProduct(customProd);
    setShowChartModal(false);
    showToast('Size chart imported');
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
        <header style={{ padding: '30px 20px 0', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h1 style={{ margin: 0, fontSize: 27, lineHeight: 1.2, fontWeight: 700, color: '#FFFFFF' }}>
            Fit Check
          </h1>
          <div style={{ fontSize: 14, color: '#E2D7CE' }}>See how any garment sits on your body</div>
        </header>

        <section className="v-card" style={{ margin: '24px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label htmlFor="fc-link" style={{ fontSize: 14, fontWeight: 700 }}>
            Paste a product link
          </label>
          <form onSubmit={handleLinkCheck} style={{ display: 'flex', gap: 8 }}>
            <input
              id="fc-link"
              type="text"
              placeholder="https://store.com/linen-shirt"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              style={{
                flex: 1,
                minWidth: 0,
                height: 50,
                padding: '0 16px',
                border: 'none',
                borderRadius: 16,
                background: '#EFE7E0',
                color: '#201915',
                fontSize: 15,
              }}
            />
            <button
              type="submit"
              className="shine v-btn-dark"
              style={{
                minHeight: 50,
                padding: '0 20px',
                borderRadius: 25,
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              Check
            </button>
          </form>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
            <button
              type="button"
              onClick={() => setShowChartModal(true)}
              className="v-btn-champagne"
              style={{ minHeight: 46, borderRadius: 23, fontSize: 13, fontWeight: 600 }}
            >
              Scan a size chart
            </button>
            <button
              type="button"
              onClick={() => navigate('shop')}
              className="v-btn-champagne"
              style={{
                minHeight: 46,
                borderRadius: 23,
                fontSize: 13,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              Pick from a store
            </button>
          </div>
        </section>

        <section className="v-card-soft" style={{ margin: '16px 20px 0', padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 64, height: 78, borderRadius: 16, overflow: 'hidden', flexShrink: 0 }}>
              <span className="pshine">
                <img src={selectedProduct.img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{selectedProduct.name}</div>
              <div style={{ fontSize: 12, color: '#6F6158' }}>
                {selectedProduct.store} · {selectedProduct.fabric}, {selectedProduct.stretch.toLowerCase()}
              </div>
            </div>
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

          <ThreeDGarmentViewer
            product={selectedProduct}
            selectedSize={selectedSize}
            body={body}
            profile={state.profile}
            evaluation={evaluation}
          />

          {evaluation.good ? (
            <div className="v-btn-champagne" style={{ borderRadius: 18, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#201915' }}>{evaluation.verdict}</div>
              <div style={{ fontSize: 13, lineHeight: 1.45, color: '#3A2E28' }}>{evaluation.verdictNote}</div>
            </div>
          ) : (
            <div style={{ borderRadius: 18, background: '#F7E1D9', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#8E3920' }}>{evaluation.verdict}</div>
              <div style={{ fontSize: 13, lineHeight: 1.45, color: '#8E3920' }}>{evaluation.verdictNote}</div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {evaluation.zones.map((z) => (
              <div
                key={z.label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  padding: '11px 0',
                  borderBottom: '1px solid #E8DED5',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{z.label}</div>
                  <div style={{ fontSize: 12, color: '#6F6158' }}>{z.detail}</div>
                </div>
                {z.ok ? (
                  <div className="v-btn-champagne" style={{ fontSize: 12, fontWeight: 700, borderRadius: 12, padding: '5px 11px' }}>
                    {z.status}
                  </div>
                ) : (
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#8E3920', background: '#F7E1D9', borderRadius: 12, padding: '5px 11px' }}>
                    {z.status}
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => navigate('product')}
            className="shine v-btn-dark"
            style={{
              minHeight: 54,
              borderRadius: 27,
              fontSize: 15,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            View this {selectedProduct.name.toLowerCase()}
          </button>
        </section>
      </div>

      <BottomNav active="fit-check" />

      {showChartModal && (
        <div className="v-sheet-backdrop" onClick={() => setShowChartModal(false)}>
          <div className="v-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Scan a size chart</h2>
              <button
                type="button"
                onClick={() => setShowChartModal(false)}
                aria-label="Close"
                style={{ border: 'none', background: '#EFE7E0', width: 34, height: 34, borderRadius: 17, fontWeight: 700 }}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSizeChartSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label htmlFor="sc-name" style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>
                  Garment name
                </label>
                <input
                  id="sc-name"
                  value={chartName}
                  onChange={(e) => setChartName(e.target.value)}
                  style={{ height: 46, borderRadius: 14, border: 'none', background: '#EFE7E0', padding: '0 14px', fontSize: 14 }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {(['top', 'bottom'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setChartType(t);
                      if (t === 'bottom') {
                        setChartChestM('84');
                        setChartShoulderM('99');
                        setChartLengthM('78');
                      } else {
                        setChartChestM('106');
                        setChartShoulderM('44.5');
                        setChartLengthM('74');
                      }
                    }}
                    className={chartType === t ? 'v-btn-dark' : undefined}
                    style={{
                      minHeight: 42,
                      borderRadius: 14,
                      border: 'none',
                      background: chartType === t ? undefined : '#EFE7E0',
                      color: chartType === t ? '#FFFFFF' : '#201915',
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    {t === 'top' ? 'Top / Shirt (Size M)' : 'Bottom / Trousers (32)'}
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label htmlFor="sc-1" style={{ fontSize: 11, fontWeight: 600, color: '#6F6158' }}>
                    {chartType === 'top' ? 'Chest (cm)' : 'Waist (cm)'}
                  </label>
                  <input
                    id="sc-1"
                    type="number"
                    value={chartChestM}
                    onChange={(e) => setChartChestM(e.target.value)}
                    style={{ height: 44, borderRadius: 12, border: 'none', background: '#EFE7E0', padding: '0 10px', fontSize: 14, fontWeight: 700 }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label htmlFor="sc-2" style={{ fontSize: 11, fontWeight: 600, color: '#6F6158' }}>
                    {chartType === 'top' ? 'Shoulder (cm)' : 'Hip (cm)'}
                  </label>
                  <input
                    id="sc-2"
                    type="number"
                    step="0.5"
                    value={chartShoulderM}
                    onChange={(e) => setChartShoulderM(e.target.value)}
                    style={{ height: 44, borderRadius: 12, border: 'none', background: '#EFE7E0', padding: '0 10px', fontSize: 14, fontWeight: 700 }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label htmlFor="sc-3" style={{ fontSize: 11, fontWeight: 600, color: '#6F6158' }}>
                    {chartType === 'top' ? 'Length (cm)' : 'Inseam (cm)'}
                  </label>
                  <input
                    id="sc-3"
                    type="number"
                    value={chartLengthM}
                    onChange={(e) => setChartLengthM(e.target.value)}
                    style={{ height: 44, borderRadius: 12, border: 'none', background: '#EFE7E0', padding: '0 10px', fontSize: 14, fontWeight: 700 }}
                  />
                </div>
              </div>

              <button type="submit" className="shine v-btn-dark" style={{ minHeight: 50, borderRadius: 25, fontSize: 15, fontWeight: 600 }}>
                Check fit against my profile
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
