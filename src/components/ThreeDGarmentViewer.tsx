import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { BodyMeasurements, FitEvaluation, FitProfileState, StoreProduct } from '../types';

interface ThreeDGarmentViewerProps {
  product: StoreProduct;
  selectedSize: string;
  body: BodyMeasurements;
  profile: FitProfileState;
  evaluation: FitEvaluation;
}

function resolveGarmentColors(product: StoreProduct): { main: number; trim: number } {
  const n = `${product.name} ${product.fabric}`.toLowerCase();
  if (n.includes('lehenga')) return { main: 0xe3b4af, trim: 0xc99c58 };
  if (n.includes('saree')) return { main: 0x99242f, trim: 0xcba15a };
  if (n.includes('anarkali')) return { main: 0xefe5d3, trim: 0xc99c58 };
  if (n.includes('kurta')) return { main: 0xebe4d5, trim: 0xc8bca6 };
  if (n.includes('denim')) return { main: 0x2e466e, trim: 0x1e2f4d };
  if (n.includes('camp')) return { main: 0xb3644b, trim: 0x8c4a35 };
  if (n.includes('chino') || n.includes('charcoal')) return { main: 0x2e3138, trim: 0x1f2126 };
  if (n.includes('trouser')) return { main: 0x4b443e, trim: 0x35302c };
  if (n.includes('oxford') || n.includes('white') || n.includes('poplin')) {
    return { main: 0xf4f2ed, trim: 0xd8d3c9 };
  }
  if (n.includes('linen')) return { main: 0xefe8db, trim: 0xd6cab8 };
  return { main: 0xded5c9, trim: 0xbeb09e };
}

function angleLabel(deg: number): string {
  const norm = ((Math.round(deg) % 360) + 360) % 360;
  if (norm <= 35 || norm >= 325) return `${norm}° · Front`;
  if (norm > 35 && norm < 145) return `${norm}° · Side`;
  if (norm >= 145 && norm <= 215) return `${norm}° · Back`;
  return `${norm}° · Side`;
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry?.dispose();
      if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
      else m.material?.dispose();
    } else if ((obj as THREE.Line).isLine) {
      const l = obj as THREE.Line;
      l.geometry?.dispose();
      if (Array.isArray(l.material)) l.material.forEach((mat) => mat.dispose());
      else l.material?.dispose();
    }
  });
}

function buildSculptedMannequin(body: BodyMeasurements, heightCm: number): THREE.Group {
  const group = new THREE.Group();
  const hScale = Math.max(0.88, Math.min(1.12, heightCm / 172));
  const wScale = Math.max(0.88, Math.min(1.16, body.chest / 96));
  const sScale = Math.max(0.9, Math.min(1.15, body.shoulder / 44));
  const waistScale = Math.max(0.84, Math.min(1.18, body.waist / 82));
  const hipScale = Math.max(0.88, Math.min(1.16, body.hip / 97));

  const clayMat = new THREE.MeshStandardMaterial({
    color: 0xaeb0b7,
    roughness: 0.42,
    metalness: 0.14,
  });

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x3b393d,
    roughness: 0.65,
    metalness: 0.25,
  });

  // Circular turntable base plinth
  const baseGeo = new THREE.CylinderGeometry(0.42, 0.46, 0.03, 48);
  const base = new THREE.Mesh(baseGeo, plinthMat);
  base.position.y = -0.94;
  group.add(base);

  const ringGeo = new THREE.TorusGeometry(0.43, 0.005, 10, 64);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xeac7a6,
    roughness: 0.35,
    metalness: 0.6,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.922;
  group.add(ring);

  // Sculpted Torso Lathe (pelvis -> waist -> ribcage -> chest -> neck)
  const torsoPts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -0.05),
    new THREE.Vector2(0.145 * hipScale, 0.0),
    new THREE.Vector2(0.158 * hipScale, 0.07),
    new THREE.Vector2(0.132 * waistScale, 0.2),
    new THREE.Vector2(0.142 * waistScale, 0.29),
    new THREE.Vector2(0.172 * wScale, 0.42),
    new THREE.Vector2(0.184 * sScale, 0.51),
    new THREE.Vector2(0.12 * sScale, 0.57),
    new THREE.Vector2(0.056, 0.61),
    new THREE.Vector2(0.052, 0.68),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 40);
  torsoGeo.scale(1.06, 1, 0.74); // Oval human cross-section (wider across shoulders than depth)
  const torso = new THREE.Mesh(torsoGeo, clayMat);
  group.add(torso);

  // Sculpted pectoral contour domes for front realism
  const pecGeo = new THREE.SphereGeometry(0.072, 24, 20);
  pecGeo.scale(1.05 * wScale, 0.78, 0.52);
  [-0.072 * wScale, 0.072 * wScale].forEach((x) => {
    const pec = new THREE.Mesh(pecGeo, clayMat);
    pec.position.set(x, 0.43, 0.092 * wScale);
    group.add(pec);
  });

  // Faceless sculpted head
  const headGeo = new THREE.SphereGeometry(0.092, 32, 24);
  headGeo.scale(0.86, 1.15, 0.96);
  const head = new THREE.Mesh(headGeo, clayMat);
  head.position.set(0, 0.77, 0.008);
  group.add(head);

  // Arms (shoulders -> upper arm -> forearm -> hands) angled slightly away from hips
  const shoulderX = 0.208 * sScale;
  [-1, 1].forEach((side) => {
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.058 * sScale, 20, 16), clayMat);
    deltoid.position.set(side * shoulderX, 0.505, 0);
    group.add(deltoid);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.22, 10, 20), clayMat);
    upperArm.position.set(side * (shoulderX + 0.028), 0.36, -0.006);
    upperArm.rotation.z = side * 0.14;
    group.add(upperArm);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.21, 10, 20), clayMat);
    forearm.position.set(side * (shoulderX + 0.06), 0.12, 0.02);
    forearm.rotation.z = side * 0.08;
    forearm.rotation.x = -0.08;
    group.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), clayMat);
    hand.scale.set(0.75, 1.45, 0.55);
    hand.position.set(side * (shoulderX + 0.072), -0.02, 0.034);
    group.add(hand);
  });

  // Legs (thighs -> knees -> calves -> feet)
  [-1, 1].forEach((side) => {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072 * hipScale, 0.33, 12, 24), clayMat);
    thigh.position.set(side * 0.095 * hipScale, -0.21, 0);
    thigh.rotation.z = -side * 0.045;
    group.add(thigh);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.054 * hipScale, 18, 14), clayMat);
    knee.position.set(side * 0.086 * hipScale, -0.43, 0.01);
    group.add(knee);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.05 * hipScale, 0.35, 12, 24), clayMat);
    calf.position.set(side * 0.084 * hipScale, -0.66, -0.008);
    group.add(calf);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.048, 0.175), clayMat);
    foot.position.set(side * 0.084 * hipScale, -0.9, 0.04);
    group.add(foot);
  });

  group.scale.y = hScale;
  return group;
}

function buildGarmentAndIndicators(
  product: StoreProduct,
  selectedSize: string,
  body: BodyMeasurements,
  heightCm: number,
  evaluation: FitEvaluation,
  showHud: boolean
): THREE.Group {
  const group = new THREE.Group();
  const spec = product.sizeChart[selectedSize] ?? Object.values(product.sizeChart)[0];
  const { main, trim } = resolveGarmentColors(product);

  const fabricMat = new THREE.MeshStandardMaterial({
    color: main,
    roughness: 0.78,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: trim,
    roughness: 0.55,
    metalness: 0.18,
    side: THREE.DoubleSide,
  });

  const hScale = Math.max(0.88, Math.min(1.12, heightCm / 172));
  const indicatorColor = !evaluation.good
    ? evaluation.verdict.toLowerCase().includes('tight')
      ? 0xe87a5d
      : 0xe6b55c
    : 0x7bc994;

  const indicatorMat = new THREE.MeshBasicMaterial({
    color: indicatorColor,
    transparent: true,
    opacity: 0.88,
  });

  if (product.garmentType === 'bottom') {
    const waistRatio = Math.max(0.92, Math.min(1.24, spec.primary / body.waist));
    const hipRatio = Math.max(0.92, Math.min(1.22, spec.secondary / body.hip));
    const thighRatio = Math.max(0.92, Math.min(1.24, spec.sleeveOrThigh / 56));
    const inseamRatio = Math.max(0.86, Math.min(1.14, spec.length / body.inseam));

    // Waistband + hip seat wrap
    const waistPts: THREE.Vector2[] = [
      new THREE.Vector2(0.155 * hipRatio, -0.05),
      new THREE.Vector2(0.165 * hipRatio, 0.03),
      new THREE.Vector2(0.145 * waistRatio, 0.14),
      new THREE.Vector2(0.142 * waistRatio, 0.185),
    ];
    const waistGeo = new THREE.LatheGeometry(waistPts, 36);
    waistGeo.scale(1.08, 1, 0.77);
    const waistMesh = new THREE.Mesh(waistGeo, fabricMat);
    group.add(waistMesh);

    const beltBand = new THREE.Mesh(new THREE.TorusGeometry(0.15 * waistRatio, 0.011, 10, 40), trimMat);
    beltBand.rotation.x = Math.PI / 2;
    beltBand.scale.set(1.08, 0.77, 1);
    beltBand.position.y = 0.17;
    group.add(beltBand);

    // Left & right tailored trouser legs scaled to thigh width & inseam length
    const legLength = 0.8 * inseamRatio;
    [-1, 1].forEach((side) => {
      const legGeo = new THREE.CylinderGeometry(0.088 * thighRatio, 0.068 * thighRatio, legLength, 28, 1, true);
      const legMesh = new THREE.Mesh(legGeo, fabricMat);
      legMesh.position.set(side * 0.092 * hipRatio, 0.01 - legLength / 2, 0);
      legMesh.rotation.z = -side * 0.035;
      group.add(legMesh);
    });

    if (showHud) {
      const waistRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.168 * waistRatio, 0.0045, 8, 48),
        indicatorMat
      );
      waistRing.rotation.x = Math.PI / 2;
      waistRing.scale.set(1.1, 0.8, 1);
      waistRing.position.y = 0.165;
      group.add(waistRing);

      const linePts = [
        new THREE.Vector3(0.29, 0.18, 0),
        new THREE.Vector3(0.29, 0.01 - legLength, 0),
      ];
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts), indicatorMat));
    }
  } else {
    // Tops, Kurtas, Outerwear & Dresses
    const isDress = product.garmentType === 'dress';
    const isKurta = product.garmentType === 'kurta';
    const isOuter = product.garmentType === 'outerwear';

    const chestRatio = Math.max(0.95, Math.min(1.26, spec.primary / body.chest));
    const shoulderRatio = Math.max(0.93, Math.min(1.2, spec.secondary / body.shoulder));
    const idealLen = isDress ? 134 : isKurta ? 99 : isOuter ? 65 : 74;
    const lenRatio = Math.max(0.84, Math.min(1.18, spec.length / idealLen));

    const hemY = isDress
      ? 0.52 - 1.32 * lenRatio
      : isKurta
      ? 0.52 - 0.78 * lenRatio
      : isOuter
      ? 0.52 - 0.48 * lenRatio
      : 0.52 - 0.53 * lenRatio;

    const hipFlare = isDress ? 0.34 * chestRatio : isKurta ? 0.195 * chestRatio : 0.165 * chestRatio;

    const garmentPts: THREE.Vector2[] = [
      new THREE.Vector2(hipFlare, hemY),
      new THREE.Vector2(isDress ? 0.24 * chestRatio : 0.158 * chestRatio, (hemY + 0.28) / 2),
      new THREE.Vector2(0.148 * chestRatio, 0.25),
      new THREE.Vector2(0.184 * chestRatio, 0.42),
      new THREE.Vector2(0.196 * shoulderRatio, 0.515),
      new THREE.Vector2(0.085, 0.575),
    ];

    const torsoShellGeo = new THREE.LatheGeometry(garmentPts, 40);
    torsoShellGeo.scale(1.09, 1, 0.78);
    const torsoShell = new THREE.Mesh(torsoShellGeo, fabricMat);
    group.add(torsoShell);

    // Collar / trim neckline
    const collarGeo = new THREE.TorusGeometry(0.072, 0.012, 10, 32);
    const collar = new THREE.Mesh(collarGeo, trimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.572, 0.004);
    group.add(collar);

    // Gold zari / embroidered hem trim for Dresses or center placket for Kurta
    if (isDress) {
      const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(hipFlare * 0.99, 0.011, 8, 48), trimMat);
      hemTrim.rotation.x = Math.PI / 2;
      hemTrim.scale.set(1.09, 0.78, 1);
      hemTrim.position.y = hemY + 0.015;
      group.add(hemTrim);
    } else if (isKurta || isOuter || product.garmentType === 'top') {
      const placketGeo = new THREE.BoxGeometry(0.018, isOuter ? 0.44 : 0.22, 0.012);
      const placket = new THREE.Mesh(placketGeo, trimMat);
      placket.position.set(0, 0.42, 0.146 * chestRatio);
      group.add(placket);
    }

    // Left & right 3D sleeves scaled by spec.sleeveOrThigh
    const isShortSleeve = product.garmentType === 'top' && spec.sleeveOrThigh < 35;
    const idealSleeve = isShortSleeve ? 24 : 63;
    const sleeveLenRatio = Math.max(0.84, Math.min(1.14, spec.sleeveOrThigh / idealSleeve));
    const sleeveH = (isShortSleeve ? 0.17 : 0.44) * sleeveLenRatio;
    const sleeveTopY = 0.505;
    const sleeveMidY = sleeveTopY - sleeveH / 2;
    const shoulderX = 0.208 * shoulderRatio;

    [-1, 1].forEach((side) => {
      const sleeveGeo = new THREE.CylinderGeometry(
        0.056 * chestRatio,
        (isShortSleeve ? 0.052 : 0.044) * chestRatio,
        sleeveH,
        24,
        1,
        true
      );
      const sleeve = new THREE.Mesh(sleeveGeo, fabricMat);
      sleeve.position.set(side * (shoulderX + (isShortSleeve ? 0.016 : 0.036)), sleeveMidY, 0.004);
      sleeve.rotation.z = side * 0.11;
      group.add(sleeve);
    });

    if (showHud) {
      // Horizontal chest width ease ring
      const chestRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.194 * chestRatio, 0.0048, 8, 48),
        indicatorMat
      );
      chestRing.rotation.x = Math.PI / 2;
      chestRing.scale.set(1.11, 0.8, 1);
      chestRing.position.y = 0.42;
      group.add(chestRing);

      // Vertical length measurement guide bar beside garment
      const lenPts = [
        new THREE.Vector3(0.32, 0.56, 0),
        new THREE.Vector3(0.32, hemY, 0),
      ];
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(lenPts), indicatorMat));
    }
  }

  group.scale.y = hScale;
  return group;
}

export const ThreeDGarmentViewer: React.FC<ThreeDGarmentViewerProps> = ({
  product,
  selectedSize,
  body,
  profile,
  evaluation,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [autoSpin, setAutoSpin] = useState(true);
  const [showHud, setShowHud] = useState(true);
  const [angleDeg, setAngleDeg] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);

  const yawRef = useRef(0);
  const targetYawRef = useRef(0);
  const autoSpinRef = useRef(true);
  const dragStateRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });
  const sceneObjectsRef = useRef<{
    scene: THREE.Scene;
    root: THREE.Group;
    mannequin?: THREE.Group;
    garment?: THREE.Group;
  } | null>(null);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  // Dimension readouts derived straight from active size chart vs user body
  const dimensionSummary = useMemo(() => {
    const spec = product.sizeChart[selectedSize] ?? Object.values(product.sizeChart)[0];
    const isBottom = product.garmentType === 'bottom';
    const userPrimary = isBottom ? body.waist : body.chest;
    const widthDiff = Math.round(spec.primary - userPrimary);
    const idealLen = isBottom
      ? body.inseam
      : product.garmentType === 'dress'
      ? 134
      : product.garmentType === 'kurta'
      ? 99
      : product.garmentType === 'outerwear'
      ? 65
      : 74;
    const lenDiff = Math.round(spec.length - idealLen);

    let fitVerdict = 'Perfectly fitted';
    let fitTone: 'good' | 'tight' | 'big' = 'good';
    if (!evaluation.good) {
      if (widthDiff < (isBottom ? 0 : 5)) {
        fitVerdict = `${Math.abs(widthDiff)} cm too tight`;
        fitTone = 'tight';
      } else {
        fitVerdict = `+${widthDiff} cm loose (big)`;
        fitTone = 'big';
      }
    } else if (isBottom) {
      fitVerdict = `Perfect fit (+${Math.max(0, widthDiff)} cm ease)`;
    } else {
      fitVerdict = `Perfect fit (+${widthDiff} cm ease)`;
    }

    return {
      widthLabel: isBottom ? 'Waist width' : 'Chest width',
      widthCm: spec.primary,
      userPrimary,
      widthDiff,
      secondaryLabel: isBottom ? 'Hip' : 'Shoulders',
      secondaryCm: spec.secondary,
      lengthLabel: isBottom ? 'Inseam length' : 'Dress length',
      lengthCm: spec.length,
      lenDiff,
      fitVerdict,
      fitTone,
    };
  }, [product, selectedSize, body, evaluation]);

  // Initialize Three.js WebGL stage once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 340;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 20);
    camera.position.set(0, 0.05, 3.05);
    camera.lookAt(0, -0.05, 0);

    // 3-point sculptural studio lighting (matches silver clay studio look)
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff5eb, 1.35);
    keyLight.position.set(2.2, 2.8, 2.6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xd8e4f5, 0.65);
    fillLight.position.set(-2.4, 1.0, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffe6cc, 1.15);
    rimLight.position.set(0.2, 1.8, -2.8);
    scene.add(rimLight);

    const root = new THREE.Group();
    scene.add(root);
    sceneObjectsRef.current = { scene, root };

    let rafId = 0;
    let lastHudUpdate = 0;
    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (autoSpinRef.current && !dragStateRef.current.active) {
        targetYawRef.current += 0.0085;
      }
      yawRef.current += (targetYawRef.current - yawRef.current) * 0.16;
      root.rotation.y = yawRef.current;

      if (now - lastHudUpdate > 90) {
        lastHudUpdate = now;
        setAngleDeg((yawRef.current * 180) / Math.PI);
      }
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      if (sceneObjectsRef.current?.mannequin) disposeGroup(sceneObjectsRef.current.mannequin);
      if (sceneObjectsRef.current?.garment) disposeGroup(sceneObjectsRef.current.garment);
      renderer.dispose();
      sceneObjectsRef.current = null;
    };
  }, []);

  // Rebuild mannequin & garment whenever size, product, body measurements, or HUD toggle change
  useEffect(() => {
    const holder = sceneObjectsRef.current;
    if (!holder) return;

    if (holder.mannequin) {
      holder.root.remove(holder.mannequin);
      disposeGroup(holder.mannequin);
    }
    if (holder.garment) {
      holder.root.remove(holder.garment);
      disposeGroup(holder.garment);
    }

    const mannequin = buildSculptedMannequin(body, profile.heightCm);
    const garment = buildGarmentAndIndicators(product, selectedSize, body, profile.heightCm, evaluation, showHud);

    holder.mannequin = mannequin;
    holder.garment = garment;
    holder.root.add(mannequin);
    holder.root.add(garment);
  }, [product, selectedSize, body, profile.heightCm, evaluation, showHud]);

  const setViewAngle = (deg: number) => {
    setAutoSpin(false);
    targetYawRef.current = (deg * Math.PI) / 180;
  };

  const toneColors = {
    good: { bg: 'rgba(123, 201, 148, 0.18)', text: '#B9F0C8', border: 'rgba(123, 201, 148, 0.4)' },
    tight: { bg: 'rgba(232, 122, 93, 0.2)', text: '#FFB8A6', border: 'rgba(232, 122, 93, 0.45)' },
    big: { bg: 'rgba(230, 181, 92, 0.2)', text: '#FFE09E', border: 'rgba(230, 181, 92, 0.45)' },
  }[dimensionSummary.fitTone];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Dark Charcoal 3D Sculpted Studio Stage */}
      <div
        style={{
          position: 'relative',
          height: 326,
          borderRadius: 20,
          overflow: 'hidden',
          background: 'radial-gradient(circle at 50% 42%, #434145 0%, #212023 64%, #121113 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.1), 0 10px 24px rgba(18, 14, 12, 0.22)',
          touchAction: 'none',
          userSelect: 'none',
          cursor: 'grab',
        }}
        onPointerDown={(e) => {
          dragStateRef.current = { active: true, lastX: e.clientX };
          setAutoSpin(false);
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragStateRef.current.active) return;
          const dx = e.clientX - dragStateRef.current.lastX;
          dragStateRef.current.lastX = e.clientX;
          targetYawRef.current += dx * 0.015;
        }}
        onPointerUp={() => {
          dragStateRef.current.active = false;
        }}
        onPointerCancel={() => {
          dragStateRef.current.active = false;
        }}
      >
        {!webglFailed ? (
          <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
        ) : (
          <div
            style={{
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#E2D7CE',
              fontSize: 13,
              padding: 20,
              textAlign: 'center',
            }}
          >
            3D WebGL preview unavailable in this browser view — full size metrics shown below.
          </div>
        )}

        {/* Top-left angle badge */}
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            background: 'rgba(18, 16, 17, 0.72)',
            border: '1px solid rgba(255,255,255,0.14)',
            color: '#F2EAE2',
            fontSize: 11,
            fontWeight: 600,
            padding: '5px 10px',
            borderRadius: 12,
            pointerEvents: 'none',
          }}
        >
          {angleLabel(angleDeg)}
        </div>

        {/* Top-right Fit Size Verdict badge */}
        <div
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            background: toneColors.bg,
            border: `1px solid ${toneColors.border}`,
            color: toneColors.text,
            fontSize: 11,
            fontWeight: 700,
            padding: '5px 10px',
            borderRadius: 12,
            pointerEvents: 'none',
          }}
        >
          {dimensionSummary.fitVerdict}
        </div>

        {/* Bottom Drag Hint + View Preset Controls */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            left: 10,
            right: 10,
            bottom: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', gap: 4 }}>
            {[
              { label: 'Front', deg: 0 },
              { label: 'Side', deg: 90 },
              { label: 'Back', deg: 180 },
            ].map((v) => (
              <button
                key={v.label}
                type="button"
                onClick={() => setViewAngle(v.deg)}
                style={{
                  border: '1px solid rgba(255,255,255,0.16)',
                  background: 'rgba(20, 18, 19, 0.78)',
                  color: '#FAF5F0',
                  borderRadius: 10,
                  padding: '5px 9px',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              >
                {v.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              onClick={() => setShowHud((v) => !v)}
              style={{
                border: '1px solid rgba(234, 199, 166, 0.35)',
                background: showHud ? '#EAC7A6' : 'rgba(20, 18, 19, 0.78)',
                color: showHud ? '#201915' : '#FAF5F0',
                borderRadius: 10,
                padding: '5px 8px',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              Guides
            </button>
            <button
              type="button"
              onClick={() => setAutoSpin((v) => !v)}
              style={{
                border: '1px solid rgba(234, 199, 166, 0.35)',
                background: autoSpin ? '#EAC7A6' : 'rgba(20, 18, 19, 0.78)',
                color: autoSpin ? '#201915' : '#FAF5F0',
                borderRadius: 10,
                padding: '5px 8px',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {autoSpin ? '360° On' : '360°'}
            </button>
          </div>
        </div>
      </div>

      {/* Dimension Grid: Width, Height, Length & Fit Status */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 6,
          background: '#EFE7E0',
          borderRadius: 14,
          padding: '9px 10px',
          textAlign: 'center',
        }}
      >
        <div>
          <div style={{ fontSize: 10.5, color: '#6F6158', fontWeight: 600 }}>
            {dimensionSummary.widthLabel}
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#201915' }}>
            {dimensionSummary.widthCm} cm
          </div>
          <div style={{ fontSize: 10, color: '#8C5B42', fontWeight: 600 }}>
            You: {dimensionSummary.userPrimary} cm ({dimensionSummary.widthDiff >= 0 ? `+${dimensionSummary.widthDiff}` : dimensionSummary.widthDiff})
          </div>
        </div>

        <div style={{ borderLeft: '1px solid #DDD0C3', borderRight: '1px solid #DDD0C3' }}>
          <div style={{ fontSize: 10.5, color: '#6F6158', fontWeight: 600 }}>
            Your height
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#201915' }}>
            {profile.heightCm} cm
          </div>
          <div style={{ fontSize: 10, color: '#6F6158' }}>
            {profile.bodyShape} · {dimensionSummary.secondaryLabel} {dimensionSummary.secondaryCm}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 10.5, color: '#6F6158', fontWeight: 600 }}>
            {dimensionSummary.lengthLabel}
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#201915' }}>
            {dimensionSummary.lengthCm} cm
          </div>
          <div style={{ fontSize: 10, color: '#8C5B42', fontWeight: 600 }}>
            {Math.abs(dimensionSummary.lenDiff) <= 2
              ? 'Ideal length'
              : dimensionSummary.lenDiff > 2
              ? `+${dimensionSummary.lenDiff} cm long`
              : `${Math.abs(dimensionSummary.lenDiff)} cm short`}
          </div>
        </div>
      </div>
    </div>
  );
};
