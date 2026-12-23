import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { WardrobeCategory } from '../types';
import { extractClothingOnHanger } from '../utils/bgRemover';
import { analyzeOutfitPhoto, parseShoppingReceiptText } from '../utils/outfitAnalyzer';

interface PhotoPreset {
  label: string;
  img: string;
  cat: WardrobeCategory;
}

const PHOTO_PRESETS: PhotoPreset[] = [
  { label: 'Festive lehenga', img: '/assets/festive-lehenga.jpg', cat: 'Dresses' },
  { label: 'Banarasi saree', img: '/assets/banarasi-saree.jpg', cat: 'Dresses' },
  { label: 'Anarkali dress', img: '/assets/anarkali-dress.jpg', cat: 'Dresses' },
  { label: 'Gold juttis', img: '/assets/gold-juttis.jpg', cat: 'Shoes' },
  { label: 'Linen shirt', img: '/assets/linen-shirt.jpg', cat: 'Tops' },
  { label: 'White oxford', img: '/assets/white-oxford.jpg', cat: 'Tops' },
  { label: 'Olive overshirt', img: '/assets/olive-overshirt.jpg', cat: 'Tops' },
  { label: 'Camp collar', img: '/assets/camp-collar-shirt.jpg', cat: 'Tops' },
  { label: 'Tapered chinos', img: '/assets/tapered-chinos.jpg', cat: 'Bottoms' },
  { label: 'Ecru trousers', img: '/assets/ecru-trousers.jpg', cat: 'Bottoms' },
  { label: 'Blue jeans', img: '/assets/blue-jeans.jpg', cat: 'Bottoms' },
  { label: 'Tan loafers', img: '/assets/tan-loafers.jpg', cat: 'Shoes' },
  { label: 'White sneakers', img: '/assets/white-sneakers.jpg', cat: 'Shoes' },
  { label: 'Steel watch', img: '/assets/steel-watch.jpg', cat: 'Accessories' },
  { label: 'Leather belt', img: '/assets/leather-belt.jpg', cat: 'Accessories' },
  { label: 'Sunglasses', img: '/assets/tortoise-sunglasses.jpg', cat: 'Accessories' },
];

const SAMPLE_RECEIPT = `1x White Oxford Shirt (Size M) ₹1,499
Banarasi Silk Saree Size Free ₹4,499
1x Navy Chinos Waist 32 ₹1,899
Gold Festive Juttis UK 6 ₹1,299
Minimal Steel Watch ₹2,499`;

type AddStage =
  | 'chooser'
  | 'camera'
  | 'gallery'
  | 'outfit-scan'
  | 'selfie-scan'
  | 'receipt'
  | 'single'
  | 'queue';

type CameraMode = 'single' | 'bulk';

interface QueuedDraft {
  id: string;
  name: string;
  category: WardrobeCategory;
  size: string;
  img: string;
  originalImg?: string;
  bgRemoved: boolean;
  colorTone?: string;
  subtitle?: string;
  processingBg?: boolean;
}

function defaultSizeForCategory(cat: WardrobeCategory): string {
  if (cat === 'Bottoms') return '32';
  if (cat === 'Shoes') return 'UK 9';
  if (cat === 'Accessories') return 'One size';
  return 'M';
}

function readableNameFromFile(fileName: string, fallbackIndex: number): string {
  const stem = fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!stem) return `Captured item ${fallbackIndex}`;
  return stem.charAt(0).toUpperCase() + stem.slice(1);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to read image'));
    };
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

interface WardrobeAddModalProps {
  open: boolean;
  onClose: () => void;
}

export const WardrobeAddModal: React.FC<WardrobeAddModalProps> = ({ open, onClose }) => {
  const { state, allProducts, addWardrobeItem, addWardrobeItems, showToast } = useApp();

  const [stage, setStage] = useState<AddStage>('chooser');
  const [returnStage, setReturnStage] = useState<AddStage>('gallery');
  const [cameraMode, setCameraMode] = useState<CameraMode>('single');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);

  // Full outfit / mirror selfie upload preview & scan state
  const [scanSourceImg, setScanSourceImg] = useState<string | null>(null);
  const [scanningPhoto, setScanningPhoto] = useState(false);

  // Receipt / order history import state
  const [receiptText, setReceiptText] = useState('');

  // Manual / Single-item details state
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<WardrobeCategory>('Tops');
  const [newSize, setNewSize] = useState('M');
  const [newMeasure, setNewMeasure] = useState('104');
  const [newLength, setNewLength] = useState('74');
  const [newImg, setNewImg] = useState('/assets/linen-shirt.jpg');
  const [newOriginalImg, setNewOriginalImg] = useState<string | undefined>(undefined);
  const [newBgRemoved, setNewBgRemoved] = useState(false);
  const [newBgWarning, setNewBgWarning] = useState<string | undefined>(undefined);
  const [processingAddBg, setProcessingAddBg] = useState(false);
  const [newRef, setNewRef] = useState(false);

  // Batch review queue (Bulk camera, Multi gallery, AI Outfit scan, Mirror selfie, Receipt import)
  const [queue, setQueue] = useState<QueuedDraft[]>([]);
  const [batchProcessing, setBatchProcessing] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }
    setStage('chooser');
    setQueue([]);
    setScanSourceImg(null);
    setCameraError(null);
  }, [open]);

  useEffect(() => {
    if (!open || stage !== 'camera') {
      stopCamera();
      return;
    }
    let active = true;
    setCameraError(null);
    setCameraReady(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Live camera unavailable in this browser. Use camera upload below.');
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((stream) => {
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraReady(true);
      })
      .catch(() => {
        if (active) {
          setCameraError('Camera permission unavailable. Tap the capture button below to use your device camera.');
        }
      });

    return () => {
      active = false;
      stopCamera();
    };
  }, [open, stage]);

  if (!open) return null;

  const startCameraFlow = (mode: CameraMode) => {
    setCameraMode(mode);
    setQueue([]);
    setStage('camera');
  };

  const captureFromVideo = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement('canvas');
    const maxW = 900;
    const scale = Math.min(1, maxW / video.videoWidth);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);

    if (cameraMode === 'single') {
      setNewImg(dataUrl);
      setNewOriginalImg(undefined);
      setNewBgRemoved(false);
      setNewBgWarning(undefined);
      setStage('single');
      setProcessingAddBg(true);
      try {
        const res = await extractClothingOnHanger(dataUrl, newCat);
        setNewOriginalImg(res.originalUrl);
        setNewImg(res.cutoutDataUrl);
        setNewBgRemoved(true);
        setNewBgWarning(res.warning);
      } catch {
        // fallback keeps original image
      } finally {
        setProcessingAddBg(false);
      }
    } else {
      const idx = queue.length + 1;
      const itemId = `cap-${Date.now()}-${idx}`;
      setQueue((prev) => [
        ...prev,
        {
          id: itemId,
          name: `Camera item ${idx}`,
          category: 'Tops',
          size: 'M',
          img: dataUrl,
          bgRemoved: false,
          processingBg: true,
        },
      ]);
      showToast(`Captured photo ${idx} — extracting cloth on hanger`);
      try {
        const res = await extractClothingOnHanger(dataUrl, 'Tops');
        setQueue((prev) =>
          prev.map((q) =>
            q.id === itemId
              ? { ...q, originalImg: res.originalUrl, img: res.cutoutDataUrl, bgRemoved: true, processingBg: false }
              : q
          )
        );
      } catch {
        setQueue((prev) => prev.map((q) => (q.id === itemId ? { ...q, processingBg: false } : q)));
      }
    }
  };

  const handleCameraFileFallback = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    if (cameraMode === 'single') {
      const dataUrl = await readFileAsDataUrl(files[0]);
      setNewImg(dataUrl);
      setNewOriginalImg(undefined);
      setNewBgRemoved(false);
      setNewBgWarning(undefined);
      if (!newName.trim()) setNewName(readableNameFromFile(files[0].name, 1));
      setStage('single');
    } else {
      const urls = await Promise.all(files.map(readFileAsDataUrl));
      setQueue((prev) => [
        ...prev,
        ...urls.map((url, i) => ({
          id: `camfile-${Date.now()}-${i}`,
          name: readableNameFromFile(files[i].name, prev.length + i + 1),
          category: 'Tops' as WardrobeCategory,
          size: 'M',
          img: url,
          bgRemoved: false,
        })),
      ]);
    }
    e.target.value = '';
  };

  const handleGalleryMultiUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    const urls = await Promise.all(files.map(readFileAsDataUrl));
    const ts = Date.now();
    const created = urls.map((url, i) => ({
      id: `gal-${ts}-${i}`,
      name: readableNameFromFile(files[i].name, queue.length + i + 1),
      category: 'Tops' as WardrobeCategory,
      size: 'M',
      img: url,
      bgRemoved: false,
      processingBg: true,
    }));
    setQueue((prev) => [...prev, ...created]);
    showToast(`Selected ${files.length} ${files.length === 1 ? 'photo' : 'photos'} — hanging cloth`);
    e.target.value = '';
    for (const draft of created) {
      try {
        const res = await extractClothingOnHanger(draft.img, draft.category);
        setQueue((prev) =>
          prev.map((q) =>
            q.id === draft.id
              ? { ...q, originalImg: res.originalUrl, img: res.cutoutDataUrl, bgRemoved: true, processingBg: false }
              : q
          )
        );
      } catch {
        setQueue((prev) => prev.map((q) => (q.id === draft.id ? { ...q, processingBg: false } : q)));
      }
    }
  };

  const toggleGalleryPreset = (preset: PhotoPreset) => {
    setQueue((prev) => {
      const exists = prev.some((q) => (q.originalImg ?? q.img) === preset.img);
      if (exists) return prev.filter((q) => (q.originalImg ?? q.img) !== preset.img);
      return [
        ...prev,
        {
          id: `pre-${Date.now()}-${prev.length}`,
          name: preset.label,
          category: preset.cat,
          size: defaultSizeForCategory(preset.cat),
          img: preset.img,
          bgRemoved: false,
        },
      ];
    });
  };

  // Run Full Outfit or Mirror Selfie detection
  const runPhotoAnalysis = async (src: string, mode: 'full-outfit' | 'mirror-selfie') => {
    setScanSourceImg(src);
    setScanningPhoto(true);
    try {
      const pieces = await analyzeOutfitPhoto(src, mode);
      setQueue(
        pieces.map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          size: p.size,
          img: p.img,
          colorTone: p.colorTone,
          subtitle: p.confidenceLabel,
          bgRemoved: false,
        }))
      );
      setReturnStage(mode === 'mirror-selfie' ? 'selfie-scan' : 'outfit-scan');
      setStage('queue');
      showToast(`Identified ${pieces.length} visible ${pieces.length === 1 ? 'item' : 'items'}`);
    } catch {
      showToast('Could not analyze this photo — try another clear full-view photo');
    } finally {
      setScanningPhoto(false);
    }
  };

  const handleScanFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: 'full-outfit' | 'mirror-selfie'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    await runPhotoAnalysis(dataUrl, mode);
    e.target.value = '';
  };

  // Receipt & purchase history import handlers
  const handleReceiptParse = () => {
    const parsed = parseShoppingReceiptText(receiptText);
    if (parsed.length === 0) {
      showToast('No items recognized — try lines like "Linen Shirt Size M"');
      return;
    }
    setQueue(
      parsed.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        size: p.size,
        img: p.img,
        colorTone: p.colorTone,
        subtitle: p.confidenceLabel,
        bgRemoved: false,
      }))
    );
    setReturnStage('receipt');
    setStage('queue');
  };

  const handleReceiptFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('text/') || /\.(txt|csv|json)$/i.test(file.name)) {
      const content = await file.text();
      setReceiptText(content);
      const parsed = parseShoppingReceiptText(content);
      if (parsed.length > 0) {
        setQueue(
          parsed.map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            size: p.size,
            img: p.img,
            subtitle: `From ${file.name}`,
            bgRemoved: false,
          }))
        );
        setReturnStage('receipt');
        setStage('queue');
      } else {
        showToast('Loaded file — tap Parse items to import');
      }
    } else {
      // Receipt image uploaded: prefill sample detected receipt items alongside filename context
      const sampleText = `${readableNameFromFile(file.name, 1)} (Size M)\n${SAMPLE_RECEIPT}`;
      setReceiptText(sampleText);
      showToast('Receipt photo loaded — verify extracted items below');
    }
    e.target.value = '';
  };

  const handleImportPastOrders = () => {
    const drafts: QueuedDraft[] = [];
    if (state.activeOrder) {
      const prod = allProducts.find((p) => p.id === state.activeOrder?.productId);
      const cat: WardrobeCategory =
        prod?.garmentType === 'bottom'
          ? 'Bottoms'
          : prod?.garmentType === 'dress'
          ? 'Dresses'
          : 'Tops';
      drafts.push({
        id: `ord-active-${Date.now()}`,
        name: state.activeOrder.productName,
        category: cat,
        size: state.activeOrder.size,
        img: prod?.img ?? '/assets/linen-shirt.jpg',
        subtitle: `From order · ${state.activeOrder.store}`,
        bgRemoved: false,
      });
    }
    state.profile.feedbackHistory.forEach((h, i) => {
      if (drafts.some((d) => d.name === h.productName)) return;
      const prod = allProducts.find((p) => p.id === h.productId);
      const cat: WardrobeCategory =
        prod?.garmentType === 'bottom'
          ? 'Bottoms'
          : prod?.garmentType === 'dress'
          ? 'Dresses'
          : 'Tops';
      drafts.push({
        id: `ord-hist-${Date.now()}-${i}`,
        name: h.productName,
        category: cat,
        size: h.size,
        img: prod?.img ?? '/assets/linen-shirt.jpg',
        subtitle: `Purchased (${h.date})`,
        bgRemoved: false,
      });
    });
    if (drafts.length === 0) {
      const fallback = parseShoppingReceiptText(SAMPLE_RECEIPT);
      setQueue(
        fallback.map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          size: p.size,
          img: p.img,
          subtitle: 'Recent Vishora / Store order',
          bgRemoved: false,
        }))
      );
    } else {
      setQueue(drafts);
    }
    setReturnStage('receipt');
    setStage('queue');
  };

  // Single-item manual handlers
  const handleManualPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    setNewImg(dataUrl);
    setNewOriginalImg(undefined);
    setNewBgRemoved(false);
    setNewBgWarning(undefined);
    e.target.value = '';
    setProcessingAddBg(true);
    try {
      const res = await extractClothingOnHanger(dataUrl, newCat);
      setNewOriginalImg(res.originalUrl);
      setNewImg(res.cutoutDataUrl);
      setNewBgRemoved(true);
      setNewBgWarning(res.warning);
      if (res.quality === 'clean') showToast('Cloth extracted & placed on hanger');
    } catch {
      showToast('Photo uploaded');
    } finally {
      setProcessingAddBg(false);
    }
  };

  const handleRemoveSingleBg = async () => {
    if (processingAddBg) return;
    setProcessingAddBg(true);
    try {
      const res = await extractClothingOnHanger(newOriginalImg ?? newImg, newCat);
      setNewOriginalImg(res.originalUrl);
      setNewImg(res.cutoutDataUrl);
      setNewBgRemoved(true);
      setNewBgWarning(res.warning);
      if (res.quality === 'clean') showToast('Cloth placed on hanger');
    } catch {
      showToast('Could not extract garment on this image');
    } finally {
      setProcessingAddBg(false);
    }
  };

  const handleUndoSingleBg = () => {
    if (!newOriginalImg) return;
    setNewImg(newOriginalImg);
    setNewOriginalImg(undefined);
    setNewBgRemoved(false);
    setNewBgWarning(undefined);
    showToast('Original photo restored');
  };

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addWardrobeItem({
      name: newName,
      category: newCat,
      size: newSize,
      img: newImg,
      originalImg: newOriginalImg,
      bgRemoved: newBgRemoved,
      isReference: newRef,
      chestOrWaist: Number(newMeasure) || undefined,
      length: Number(newLength) || undefined,
    });
    setNewName('');
    setNewRef(false);
    setNewOriginalImg(undefined);
    setNewBgRemoved(false);
    setNewBgWarning(undefined);
    onClose();
  };

  // Batch queue helpers
  const removeQueueBg = async (id: string) => {
    const target = queue.find((q) => q.id === id);
    if (!target || target.processingBg) return;
    setQueue((prev) => prev.map((q) => (q.id === id ? { ...q, processingBg: true } : q)));
    try {
      const res = await extractClothingOnHanger(target.originalImg ?? target.img, target.category);
      setQueue((prev) =>
        prev.map((q) =>
          q.id === id
            ? {
                ...q,
                originalImg: res.originalUrl,
                img: res.cutoutDataUrl,
                bgRemoved: true,
                processingBg: false,
              }
            : q
        )
      );
    } catch {
      setQueue((prev) => prev.map((q) => (q.id === id ? { ...q, processingBg: false } : q)));
    }
  };

  const undoQueueBg = (id: string) => {
    setQueue((prev) =>
      prev.map((q) =>
        q.id === id && q.originalImg
          ? { ...q, img: q.originalImg, originalImg: undefined, bgRemoved: false }
          : q
      )
    );
  };

  const removeAllQueueBg = async () => {
    if (batchProcessing) return;
    setBatchProcessing(true);
    for (const item of queue) {
      if (!item.bgRemoved) {
        await removeQueueBg(item.id);
      }
    }
    setBatchProcessing(false);
    showToast('Background cleanup finished');
  };

  const handleSaveBatch = () => {
    if (queue.length === 0) return;
    addWardrobeItems(
      queue.map((q) => ({
        name: q.name,
        category: q.category,
        size: q.size,
        img: q.img,
        originalImg: q.originalImg,
        bgRemoved: q.bgRemoved,
        colorTone: q.colorTone,
        isReference: false,
      }))
    );
    onClose();
  };

  const stageTitle =
    stage === 'chooser'
      ? 'Add clothes to closet'
      : stage === 'camera'
      ? cameraMode === 'bulk'
        ? 'Bulk camera capture'
        : 'Single camera capture'
      : stage === 'gallery'
      ? 'Choose from gallery'
      : stage === 'outfit-scan'
      ? 'Full outfit AI scan'
      : stage === 'selfie-scan'
      ? 'Mirror selfie scan'
      : stage === 'receipt'
      ? 'Import receipt / orders'
      : stage === 'queue'
      ? `Review ${queue.length} ${queue.length === 1 ? 'item' : 'items'}`
      : 'Manual item addition';

  return (
    <div className="v-sheet-backdrop" onClick={onClose}>
      <div className="v-sheet" style={{ maxHeight: '91%' }} onClick={(e) => e.stopPropagation()}>
        {/* Sheet Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {stage !== 'chooser' && (
              <button
                type="button"
                onClick={() => setStage(stage === 'queue' ? returnStage : 'chooser')}
                aria-label="Back"
                style={{ border: 'none', background: '#EFE7E0', width: 32, height: 32, borderRadius: 16, fontWeight: 700, color: '#201915' }}
              >
                ←
              </button>
            )}
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>{stageTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{ border: 'none', background: '#EFE7E0', width: 34, height: 34, borderRadius: 17, fontWeight: 700 }}
          >
            ✕
          </button>
        </div>

        {/* 1-6 CHOOSER */}
        {stage === 'chooser' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* 1. Camera (Single & Bulk) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#6F6158' }}>
                1. Camera capture
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => startCameraFlow('single')}
                  className="v-card"
                  style={{ padding: '13px 12px', borderRadius: 16, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6, textAlign: 'left', color: '#201915' }}
                >
                  <span style={{ width: 34, height: 34, borderRadius: 10, background: '#261D19', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                      <circle cx="12" cy="13" r="4" />
                    </svg>
                  </span>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>Single item</div>
                    <div style={{ fontSize: 11, color: '#6F6158' }}>Snap 1 garment</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => startCameraFlow('bulk')}
                  className="v-card"
                  style={{ padding: '13px 12px', borderRadius: 16, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6, textAlign: 'left', color: '#201915' }}
                >
                  <span style={{ width: 34, height: 34, borderRadius: 10, background: '#8C5B42', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="6" width="15" height="13" rx="2" />
                      <path d="M8 6V4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-2" />
                      <circle cx="10.5" cy="12.5" r="2.5" />
                    </svg>
                  </span>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>Bulk capture</div>
                    <div style={{ fontSize: 11, color: '#6F6158' }}>Snap many items</div>
                  </div>
                </button>
              </div>
            </div>

            {/* 2. Gallery Multi-select */}
            <button
              type="button"
              onClick={() => {
                setQueue([]);
                setReturnStage('gallery');
                setStage('gallery');
              }}
              className="v-btn-champagne"
              style={{
                padding: '13px 14px',
                borderRadius: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                textAlign: 'left',
                color: '#201915',
              }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>2. Choose from gallery</div>
                <div style={{ fontSize: 11.5, color: '#5A4C44' }}>Multi-select photos from your phone</div>
              </div>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#8C5B42' }}>Multi-select →</span>
            </button>

            {/* 3 & 4. Smart Photo Recognition */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#6F6158' }}>
                AI outfit detection
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => {
                    setScanSourceImg(null);
                    setStage('outfit-scan');
                  }}
                  className="v-card"
                  style={{ padding: '13px 12px', borderRadius: 16, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 5, textAlign: 'left', color: '#201915' }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>3. Full outfit photo</div>
                  <div style={{ fontSize: 11, lineHeight: 1.35, color: '#6F6158' }}>
                    Auto-detects shirt, trousers, shoes &amp; accessories
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setScanSourceImg(null);
                    setStage('selfie-scan');
                  }}
                  className="v-card"
                  style={{ padding: '13px 12px', borderRadius: 16, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 5, textAlign: 'left', color: '#201915' }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>4. Mirror selfie</div>
                  <div style={{ fontSize: 11, lineHeight: 1.35, color: '#6F6158' }}>
                    Identifies visible clothes worn in mirror
                  </div>
                </button>
              </div>
            </div>

            {/* 5 & 6. Manual Addition + Receipt / Purchase Import */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                onClick={() => setStage('single')}
                className="v-card"
                style={{ padding: '13px 12px', borderRadius: 16, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, textAlign: 'left', color: '#201915' }}
              >
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>5. Manual entry</div>
                <div style={{ fontSize: 11, lineHeight: 1.35, color: '#6F6158' }}>
                  Enter name, size &amp; measurements
                </div>
              </button>

              <button
                type="button"
                onClick={() => setStage('receipt')}
                className="v-card"
                style={{ padding: '13px 12px', borderRadius: 16, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, textAlign: 'left', color: '#201915' }}
              >
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>6. Receipt import</div>
                <div style={{ fontSize: 11, lineHeight: 1.35, color: '#6F6158' }}>
                  Paste receipt or past order history
                </div>
              </button>
            </div>
          </div>
        )}

        {/* METHOD 1: CAMERA (Single or Bulk) */}
        {stage === 'camera' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ padding: 4, borderRadius: 14, background: '#EFE7E0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
              <button
                type="button"
                onClick={() => setCameraMode('single')}
                className={cameraMode === 'single' ? 'v-btn-dark' : undefined}
                style={{ minHeight: 34, border: 'none', borderRadius: 10, background: cameraMode === 'single' ? undefined : 'transparent', color: cameraMode === 'single' ? '#FFFFFF' : '#5A4C44', fontSize: 12, fontWeight: 600 }}
              >
                Single item
              </button>
              <button
                type="button"
                onClick={() => setCameraMode('bulk')}
                className={cameraMode === 'bulk' ? 'v-btn-dark' : undefined}
                style={{ minHeight: 34, border: 'none', borderRadius: 10, background: cameraMode === 'bulk' ? undefined : 'transparent', color: cameraMode === 'bulk' ? '#FFFFFF' : '#5A4C44', fontSize: 12, fontWeight: 600 }}
              >
                Bulk capture ({queue.length})
              </button>
            </div>

            <div style={{ position: 'relative', height: 245, borderRadius: 20, overflow: 'hidden', background: '#1E1815', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', display: cameraReady ? 'block' : 'none' }} />
              {!cameraReady && (
                <div style={{ padding: 20, textAlign: 'center', color: '#E2D7CE', fontSize: 13, lineHeight: 1.45 }}>
                  {cameraError ?? 'Starting camera…'}
                </div>
              )}
              {cameraReady && (
                <button
                  type="button"
                  onClick={captureFromVideo}
                  aria-label="Capture photo"
                  style={{ position: 'absolute', bottom: 14, left: '50%', transform: 'translateX(-50%)', width: 60, height: 60, borderRadius: 30, border: '4px solid rgba(255,255,255,0.85)', background: '#FFFFFF', boxShadow: '0 6px 18px rgba(0,0,0,0.35)' }}
                />
              )}
            </div>

            <label className="v-btn-champagne" style={{ minHeight: 44, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
              {cameraMode === 'bulk' ? 'Take / add camera photos' : 'Use device camera photo'}
              <input type="file" accept="image/*" capture="environment" multiple={cameraMode === 'bulk'} onChange={handleCameraFileFallback} style={{ display: 'none' }} />
            </label>

            {cameraMode === 'bulk' && queue.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
                  {queue.map((q) => (
                    <div key={q.id} style={{ position: 'relative', flexShrink: 0, width: 60, height: 74, borderRadius: 12, overflow: 'hidden', background: '#EFE7E0' }}>
                      <img src={q.img} alt={q.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button
                        type="button"
                        onClick={() => setQueue((prev) => prev.filter((x) => x.id !== q.id))}
                        aria-label="Remove shot"
                        style={{ position: 'absolute', top: 3, right: 3, width: 20, height: 20, borderRadius: 10, border: 'none', background: 'rgba(32,25,21,0.82)', color: '#FFFFFF', fontSize: 11, lineHeight: 1 }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReturnStage('camera');
                    setStage('queue');
                  }}
                  className="shine v-btn-dark"
                  style={{ minHeight: 48, borderRadius: 24, fontSize: 14, fontWeight: 600 }}
                >
                  Review &amp; add {queue.length} captured {queue.length === 1 ? 'item' : 'items'} →
                </button>
              </div>
            )}
          </div>
        )}

        {/* METHOD 2: GALLERY MULTI-SELECT */}
        {stage === 'gallery' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label className="v-btn-champagne" style={{ minHeight: 48, borderRadius: 16, padding: '0 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13.5, fontWeight: 700, cursor: 'pointer' }}>
              Select multiple photos from device
              <input type="file" accept="image/*" multiple onChange={handleGalleryMultiUpload} style={{ display: 'none' }} />
            </label>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>
                Or multi-select clothes below ({queue.length} selected)
              </span>
              {queue.length > 0 && (
                <button type="button" onClick={() => setQueue([])} style={{ border: 'none', background: 'transparent', fontSize: 12, fontWeight: 600, color: '#8E3920' }}>
                  Clear all
                </button>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8, maxHeight: 240, overflowY: 'auto', padding: 2 }}>
              {PHOTO_PRESETS.map((p) => {
                const selected = queue.some((q) => (q.originalImg ?? q.img) === p.img);
                return (
                  <button
                    key={p.img}
                    type="button"
                    onClick={() => toggleGalleryPreset(p)}
                    style={{ position: 'relative', padding: 0, borderRadius: 12, overflow: 'hidden', aspectRatio: '3 / 4', border: selected ? '2.5px solid #261D19' : '1px solid #E2D7CE', background: '#FAF5F0' }}
                  >
                    <img src={p.img} alt={p.label} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    <span style={{ position: 'absolute', top: 5, right: 5, width: 20, height: 20, borderRadius: 10, background: selected ? '#261D19' : 'rgba(255,255,255,0.86)', border: selected ? 'none' : '1px solid rgba(38,29,25,0.28)', color: '#FFFFFF', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {selected ? '✓' : ''}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={queue.length === 0}
              onClick={() => {
                setReturnStage('gallery');
                setStage('queue');
              }}
              className="shine v-btn-dark"
              style={{ minHeight: 50, borderRadius: 25, fontSize: 14.5, fontWeight: 600, opacity: queue.length === 0 ? 0.5 : 1 }}
            >
              Continue with {queue.length} selected {queue.length === 1 ? 'photo' : 'photos'} →
            </button>
          </div>
        )}

        {/* METHOD 3 & 4: FULL OUTFIT AI SCAN OR MIRROR SELFIE SCAN */}
        {(stage === 'outfit-scan' || stage === 'selfie-scan') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ padding: 14, borderRadius: 18, background: '#F5EFE9', fontSize: 13, lineHeight: 1.45, color: '#4A3C34' }}>
              {stage === 'outfit-scan'
                ? 'Upload a full-body outfit photo. Vishora splits and identifies your shirt/top, trousers/skirt, footwear, and visible accessories.'
                : 'Upload a mirror selfie. Vishora focuses inside the mirror frame and detects visible upper wear, trousers, and footwear where visible.'}
            </div>

            <label
              className="shine v-btn-dark"
              style={{ minHeight: 52, borderRadius: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14.5, fontWeight: 600, cursor: 'pointer' }}
            >
              {scanningPhoto
                ? 'Analyzing garments…'
                : stage === 'outfit-scan'
                ? 'Upload full outfit photo'
                : 'Upload mirror selfie'}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleScanFileChange(e, stage === 'selfie-scan' ? 'mirror-selfie' : 'full-outfit')}
                style={{ display: 'none' }}
              />
            </label>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>
                Or test detection with a sample photo
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  disabled={scanningPhoto}
                  onClick={() => runPhotoAnalysis('/assets/festive-lehenga.jpg', stage === 'selfie-scan' ? 'mirror-selfie' : 'full-outfit')}
                  className="v-card"
                  style={{ padding: 8, borderRadius: 14, display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left' }}
                >
                  <img src="/assets/festive-lehenga.jpg" alt="" style={{ width: 42, height: 52, borderRadius: 8, objectFit: 'cover' }} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#201915' }}>Festive look sample</span>
                </button>
                <button
                  type="button"
                  disabled={scanningPhoto}
                  onClick={() => runPhotoAnalysis('/assets/olive-overshirt.jpg', stage === 'selfie-scan' ? 'mirror-selfie' : 'full-outfit')}
                  className="v-card"
                  style={{ padding: 8, borderRadius: 14, display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left' }}
                >
                  <img src="/assets/olive-overshirt.jpg" alt="" style={{ width: 42, height: 52, borderRadius: 8, objectFit: 'cover' }} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#201915' }}>Layered casual sample</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* METHOD 6: RECEIPT / PURCHASE HISTORY IMPORT */}
        {stage === 'receipt' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button
              type="button"
              onClick={handleImportPastOrders}
              className="v-btn-champagne"
              style={{ minHeight: 48, borderRadius: 16, padding: '0 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 700 }}
            >
              <span>Import from Vishora order history</span>
              <span style={{ color: '#8C5B42' }}>Auto-fill →</span>
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label htmlFor="receipt-box" style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>
                  Paste shopping receipt or order lines
                </label>
                <button
                  type="button"
                  onClick={() => setReceiptText(SAMPLE_RECEIPT)}
                  style={{ border: 'none', background: 'transparent', fontSize: 11.5, fontWeight: 700, color: '#8C5B42' }}
                >
                  Fill sample receipt
                </button>
              </div>
              <textarea
                id="receipt-box"
                rows={4}
                placeholder={'1x White Linen Shirt Size M ₹1,499\nBanarasi Silk Saree Free ₹4,499'}
                value={receiptText}
                onChange={(e) => setReceiptText(e.target.value)}
                style={{ width: '100%', borderRadius: 14, border: 'none', background: '#EFE7E0', padding: '10px 12px', fontSize: 12.5, lineHeight: 1.45, fontFamily: 'inherit', resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 10 }}>
              <label
                className="v-card"
                style={{ minHeight: 46, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', color: '#201915' }}
              >
                Upload receipt file
                <input type="file" accept=".txt,.csv,.json,image/*" onChange={handleReceiptFileUpload} style={{ display: 'none' }} />
              </label>

              <button
                type="button"
                onClick={handleReceiptParse}
                className="shine v-btn-dark"
                style={{ minHeight: 46, borderRadius: 23, fontSize: 13.5, fontWeight: 600 }}
              >
                Extract items →
              </button>
            </div>
          </div>
        )}

        {/* REVIEW QUEUE (Shared for Bulk Camera, Multi Gallery, AI Outfit/Selfie Scan, Receipt) */}
        {stage === 'queue' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {scanSourceImg && (returnStage === 'outfit-scan' || returnStage === 'selfie-scan') && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 14, background: '#F5EFE9' }}>
                <img src={scanSourceImg} alt="Analyzed look" style={{ width: 42, height: 52, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
                <div style={{ fontSize: 12, color: '#4A3C34', lineHeight: 1.35 }}>
                  <strong>{returnStage === 'selfie-scan' ? 'Mirror selfie analyzed' : 'Full outfit split into pieces'}</strong> — rename or uncheck any item below.
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, color: '#6F6158' }}>Review items before adding to closet</span>
              <button
                type="button"
                disabled={batchProcessing}
                onClick={removeAllQueueBg}
                className="v-btn-champagne"
                style={{ borderRadius: 12, padding: '6px 11px', fontSize: 11.5, fontWeight: 700 }}
              >
                {batchProcessing ? 'Cleaning…' : 'Remove bg on all'}
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 295, overflowY: 'auto' }}>
              {queue.map((item) => (
                <div key={item.id} style={{ padding: 10, borderRadius: 16, background: '#F5EFE9', display: 'flex', gap: 10, alignItems: 'center' }}>
                  <div style={{ width: 58, height: 74, borderRadius: 12, background: '#FFFFFF', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img
                      src={item.img}
                      alt={item.name}
                      style={{ width: '100%', height: '100%', objectFit: item.bgRemoved ? 'contain' : 'cover', padding: item.bgRemoved ? 4 : 0 }}
                    />
                  </div>
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <input
                      value={item.name}
                      onChange={(e) => setQueue((prev) => prev.map((q) => (q.id === item.id ? { ...q, name: e.target.value } : q)))}
                      style={{ width: '100%', height: 32, borderRadius: 10, border: 'none', background: '#FFFFFF', padding: '0 10px', fontSize: 13, fontWeight: 600 }}
                    />
                    {item.subtitle && <div style={{ fontSize: 10.5, color: '#6F6158' }}>{item.subtitle}</div>}
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <select
                        value={item.category}
                        onChange={(e) => {
                          const cat = e.target.value as WardrobeCategory;
                          setQueue((prev) =>
                            prev.map((q) => (q.id === item.id ? { ...q, category: cat, size: defaultSizeForCategory(cat) } : q))
                          );
                        }}
                        style={{ flex: 1, minWidth: 0, height: 30, borderRadius: 10, border: 'none', background: '#FFFFFF', padding: '0 8px', fontSize: 11.5 }}
                      >
                        <option value="Tops">Tops</option>
                        <option value="Bottoms">Bottoms</option>
                        <option value="Dresses">Dresses</option>
                        <option value="Shoes">Shoes</option>
                        <option value="Accessories">Accessories</option>
                      </select>
                      {!item.bgRemoved ? (
                        <button
                          type="button"
                          disabled={item.processingBg}
                          onClick={() => removeQueueBg(item.id)}
                          style={{ border: 'none', borderRadius: 10, background: '#E7D8CA', padding: '6px 9px', fontSize: 11, fontWeight: 600, color: '#201915' }}
                        >
                          {item.processingBg ? '…' : 'Cutout'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => undoQueueBg(item.id)}
                          style={{ border: 'none', borderRadius: 10, background: '#261D19', padding: '6px 9px', fontSize: 11, fontWeight: 600, color: '#FFFFFF' }}
                        >
                          Undo
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setQueue((prev) => prev.filter((q) => q.id !== item.id))}
                        aria-label={`Remove ${item.name}`}
                        style={{ border: 'none', background: 'transparent', color: '#8E3920', fontSize: 14, fontWeight: 700, padding: '2px 4px' }}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={queue.length === 0}
              onClick={handleSaveBatch}
              className="shine v-btn-dark"
              style={{ minHeight: 52, borderRadius: 26, fontSize: 15, fontWeight: 600 }}
            >
              Add {queue.length} {queue.length === 1 ? 'item' : 'items'} to wardrobe
            </button>
          </div>
        )}

        {/* METHOD 5 (AND SINGLE CAMERA FOLLOW-UP): MANUAL ITEM DETAILS FORM */}
        {stage === 'single' && (
          <form onSubmit={handleSingleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <label htmlFor="add-name" style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>
                Garment name
              </label>
              <input
                id="add-name"
                required
                placeholder="e.g. Beige linen shirt"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                style={{ width: '100%', minWidth: 0, height: 46, borderRadius: 14, border: 'none', background: '#EFE7E0', padding: '0 14px', fontSize: 14 }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
                <label htmlFor="add-cat" style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>
                  Category
                </label>
                <select
                  id="add-cat"
                  value={newCat}
                  onChange={(e) => {
                    const cat = e.target.value as WardrobeCategory;
                    setNewCat(cat);
                    setNewSize(defaultSizeForCategory(cat));
                    setNewMeasure(cat === 'Bottoms' ? '84' : cat === 'Dresses' ? '94' : '104');
                    setNewLength(cat === 'Bottoms' ? '78' : cat === 'Dresses' ? '134' : '74');
                  }}
                  style={{ width: '100%', minWidth: 0, height: 46, borderRadius: 14, border: 'none', background: '#EFE7E0', padding: '0 12px', fontSize: 14 }}
                >
                  <option value="Tops">Tops</option>
                  <option value="Bottoms">Bottoms</option>
                  <option value="Dresses">Dresses (Saree / Lehenga / Ethnic)</option>
                  <option value="Shoes">Shoes</option>
                  <option value="Accessories">Accessories</option>
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
                <label htmlFor="add-size" style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>
                  Size label
                </label>
                <input
                  id="add-size"
                  value={newSize}
                  onChange={(e) => setNewSize(e.target.value)}
                  style={{ width: '100%', minWidth: 0, height: 46, borderRadius: 14, border: 'none', background: '#EFE7E0', padding: '0 14px', fontSize: 14 }}
                />
              </div>
            </div>

            {(newCat === 'Tops' || newCat === 'Bottoms' || newCat === 'Dresses') && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
                  <label htmlFor="add-measure" style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>
                    {newCat === 'Bottoms' ? 'Waist (cm)' : newCat === 'Dresses' ? 'Bust / waist (cm)' : 'Chest (cm)'}
                  </label>
                  <input
                    id="add-measure"
                    type="number"
                    value={newMeasure}
                    onChange={(e) => setNewMeasure(e.target.value)}
                    style={{ width: '100%', minWidth: 0, height: 46, borderRadius: 14, border: 'none', background: '#EFE7E0', padding: '0 14px', fontSize: 14 }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
                  <label htmlFor="add-len" style={{ fontSize: 12, fontWeight: 600, color: '#6F6158' }}>
                    {newCat === 'Bottoms' ? 'Inseam (cm)' : 'Length (cm)'}
                  </label>
                  <input
                    id="add-len"
                    type="number"
                    value={newLength}
                    onChange={(e) => setNewLength(e.target.value)}
                    style={{ width: '100%', minWidth: 0, height: 46, borderRadius: 14, border: 'none', background: '#EFE7E0', padding: '0 14px', fontSize: 14 }}
                  />
                </div>
              </div>
            )}

            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#6F6158', marginBottom: 6 }}>Photo</div>
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                {PHOTO_PRESETS.slice(0, 8).map((p) => {
                  const selected = (newOriginalImg ?? newImg) === p.img;
                  return (
                    <button
                      key={p.img}
                      type="button"
                      onClick={() => {
                        setNewImg(p.img);
                        setNewOriginalImg(undefined);
                        setNewBgRemoved(false);
                        setNewBgWarning(undefined);
                      }}
                      style={{ flexShrink: 0, width: 46, height: 58, padding: 0, borderRadius: 10, overflow: 'hidden', border: selected ? '2px solid #8C5B42' : '2px solid transparent' }}
                    >
                      <img src={p.img} alt={p.label} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </button>
                  );
                })}
                <label style={{ flexShrink: 0, width: 56, height: 58, borderRadius: 10, background: '#EFE7E0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                  Upload
                  <input type="file" accept="image/*" onChange={handleManualPhotoUpload} style={{ display: 'none' }} />
                </label>
              </div>

              <div style={{ marginTop: 8, padding: 12, borderRadius: 18, background: 'radial-gradient(circle at 50% 45%, #FFFFFF 0%, #EFE7E0 100%)', display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 64, height: 78, borderRadius: 12, background: '#FFFFFF', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(38, 29, 25, 0.08)' }}>
                  <img
                    src={newImg}
                    alt="Selected garment preview"
                    style={{ width: '100%', height: '100%', objectFit: newBgRemoved ? 'contain' : 'cover', padding: newBgRemoved ? 5 : 0, filter: newBgRemoved ? 'drop-shadow(0 6px 10px rgba(38, 29, 25, 0.16))' : undefined, display: 'block' }}
                  />
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#201915' }}>
                    {newBgRemoved ? 'Extracted on hanger' : 'Ready for hanger cutout'}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {!newBgRemoved ? (
                      <button type="button" disabled={processingAddBg} onClick={handleRemoveSingleBg} className="v-btn-champagne" style={{ borderRadius: 14, padding: '8px 13px', fontSize: 12, fontWeight: 700 }}>
                        {processingAddBg ? 'Extracting…' : 'Remove bg & hang'}
                      </button>
                    ) : (
                      <button type="button" onClick={handleUndoSingleBg} style={{ border: 'none', borderRadius: 14, padding: '8px 14px', background: '#261D19', color: '#FFFFFF', fontSize: 12, fontWeight: 600 }}>
                        Undo
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {newBgWarning && (
              <div style={{ borderRadius: 12, background: '#F7E1D9', color: '#8E3920', padding: '8px 11px', fontSize: 11, lineHeight: 1.4 }}>
                {newBgWarning}
              </div>
            )}

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, fontWeight: 600 }}>
              <input type="checkbox" checked={newRef} onChange={(e) => setNewRef(e.target.checked)} />
              Use as a Reference piece for sizing
            </label>

            <button type="submit" className="shine v-btn-dark" style={{ minHeight: 52, borderRadius: 26, fontSize: 15, fontWeight: 600 }}>
              Save to wardrobe
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
