// CycloReducto 2.0 — Dynamic Thrusted-Tooth Gearing (Galaxie-Type) Solver, Logarithmic-Spiral B-Rep & Animator
// Technical literature reference: Dynamic Thrusted-Tooth Gearing / WITTENSTEIN Galaxie® (registered trademark).
// Author: Dr. Iskender OZKUL (2026)

import { CATALOG, DISCLAIMER_SHORT_TR, DISCLAIMER_TR } from '../engine.js';
import {
  addCapFace,
  addPrism,
  addSideWall,
  casingBoltHoles,
  circle2D,
  dxfCircle,
  dxfHeader,
  dxfPoly,
  ensureWinding
} from '../cad.js';

export const GALAXIE_PRESETS = {
  galaxie12_2cam: {
    key: 'galaxie12_2cam',
    driveType: 'galaxie',
    presetName: 'Galaxie-Tipi 12:1 (2-Kam, Zt=24, Zr=26)',
    torqueOut_Nm: 60,
    n1_rpm: 1500,
    nCam: 2,
    zt: 24,
    pitchRadius_mm: 44,
    stroke_mm: 3.0,
    spiralAngle_deg: 22,
    faceWidth_mm: 16,
    hollowBore_mm: 24,
    housingWall_mm: 7.0,
    housingBoltCount: 8,
    housingBoltDia_mm: 5.5,
    discSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)',
    shaftSteelName: '100Cr6 (Rulman Celigi, 60 HRC)'
  },
  galaxie12_3cam: {
    key: 'galaxie12_3cam',
    driveType: 'galaxie',
    presetName: 'Galaxie-Tipi 3-Kam 12:1 (3-Kam, Zt=36, Zr=39)',
    torqueOut_Nm: 110,
    n1_rpm: 1500,
    nCam: 3,
    zt: 36,
    pitchRadius_mm: 54,
    stroke_mm: 2.6,
    spiralAngle_deg: 24,
    faceWidth_mm: 18,
    hollowBore_mm: 32,
    housingWall_mm: 8.0,
    housingBoltCount: 10,
    housingBoltDia_mm: 5.5,
    discSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)',
    shaftSteelName: '100Cr6 (Rulman Celigi, 60 HRC)'
  }
};

export function galaxiePolygonCam2D(rCamMin, stroke, nCam, segs = 144, ccw = true) {
  const pts = new Array(segs);
  for (let i = 0; i < segs; i++) {
    const a = ((ccw ? 1 : -1) * 2.0 * Math.PI * i) / segs;
    const rad = rCamMin + 0.5 * stroke * (1.0 + Math.cos(nCam * a));
    pts[i] = { x: rad * Math.cos(a), y: rad * Math.sin(a) };
  }
  return ensureWinding(pts, ccw);
}

export function galaxieToothLocal2D(rFoot, rCarrierOut, rTipRetracted, halfWidth, spiralDeg) {
  // Strictly non-self-intersecting symmetric guided tooth profile along +X (retracted position dr=0)
  const tanB = Math.tan((spiralDeg * Math.PI) / 180.0);
  const headH = Math.max(0.8, rTipRetracted - rCarrierOut);
  const pts = [];
  pts.push({ x: rFoot, y: -halfWidth });
  const steps = 5;
  for (let s = 0; s <= steps; s++) {
    const u = s / steps;
    const x = rCarrierOut + headH * u;
    const y = -Math.max(0.35, halfWidth * Math.exp(-u * tanB * 1.45));
    pts.push({ x, y });
  }
  for (let s = steps; s >= 0; s--) {
    const u = s / steps;
    const x = rCarrierOut + headH * u;
    const y = Math.max(0.35, halfWidth * Math.exp(-u * tanB * 1.45));
    pts.push({ x, y });
  }
  pts.push({ x: rFoot, y: halfWidth });
  return ensureWinding(pts, true);
}

export function galaxieRingCavity2D(zr, rRingIn, rRingRoot, spiralDeg, ccw = false) {
  const step = (2.0 * Math.PI) / zr;
  const tanB = Math.tan((spiralDeg * Math.PI) / 180.0);
  const hIn = step * 0.34;
  const hBot = Math.max(step * 0.12, hIn * Math.exp(-tanB * 1.15));
  const pts = [];
  const steps = 4;
  for (let k = 0; k < zr; k++) {
    const c = k * step;
    pts.push({ r: rRingIn, a: c - Math.min(step * 0.44, hIn * 1.05) });
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const r = rRingIn + (rRingRoot - rRingIn) * u;
      const hw = hIn - (hIn - hBot) * u;
      pts.push({ r, a: c - hw });
    }
    for (let s = steps; s >= 0; s--) {
      const u = s / steps;
      const r = rRingIn + (rRingRoot - rRingIn) * u;
      const hw = hIn - (hIn - hBot) * u;
      pts.push({ r, a: c + hw });
    }
    pts.push({ r: rRingIn, a: c + Math.min(step * 0.44, hIn * 1.05) });
  }
  return ensureWinding(pts.map(p => ({ x: p.r * Math.cos(p.a), y: p.r * Math.sin(p.a) })), ccw);
}

export function computeGalaxie(rawInp) {
  const inp = { ...GALAXIE_PRESETS.galaxie12_2cam, ...rawInp, driveType: 'galaxie' };
  const nCam = Math.max(2, Math.min(3, Math.round(inp.nCam)));
  const zt = Math.max(12, Math.round(inp.zt / nCam) * nCam); // keep divisible for exact multi-cam symmetry
  const zr = zt + nCam;
  const rp = Math.max(24, Number(inp.pitchRadius_mm) || 44);
  const stroke = Math.max(1.2, Math.min(6.0, Number(inp.stroke_mm) || 3.0));
  const spiralDeg = Math.max(10, Math.min(35, Number(inp.spiralAngle_deg) || 22));
  const b = Math.max(6, Number(inp.faceWidth_mm) || 16);
  const rHollow = Math.max(4, Number(inp.hollowBore_mm) * 0.5 || 12);

  const discSteel = CATALOG.findMaterial(inp.discSteelName);
  const shaftSteel = CATALOG.findMaterial(inp.shaftSteelName);

  const totalRatio = zt / nCam;
  const n2_rpm = inp.n1_rpm / totalRatio;
  const t1_Nm = inp.torqueOut_Nm / (totalRatio * 0.94);

  const rNeedle = 1.4;
  const dNeedle = 2.0 * rNeedle;
  const rToothFoot = rp - 2.6 * stroke;
  const rCarrierIn = rToothFoot + 0.6;
  const rCarrierOut = rp - 0.25 * stroke;
  const rToothTipRetracted = rp - 0.05 * stroke;
  const rRingIn = rp + 0.12 * stroke;
  const rRingRoot = rp + 1.12 * stroke;

  const rCamMin = rToothFoot - dNeedle;
  const rCamMax = rCamMin + stroke;
  const camWall_mm = rCamMin - rHollow;

  const pitchArc = (2.0 * Math.PI * rp) / zt;
  const toothHalfWidth = Math.max(1.0, pitchArc * 0.22);
  const guideRibHalfWidth = Math.max(0.8, (pitchArc - 2.0 * toothHalfWidth - 0.25) * 0.48);

  // Surface-contact advantage: ~45% of all teeth engage simultaneously across logarithmic spiral flanks
  const zEff = Math.max(2, Math.round(0.45 * zt));
  const flankLen_mm = (0.95 * stroke) / Math.cos((spiralDeg * Math.PI) / 180.0);
  const areaPerTooth_mm2 = b * flankLen_mm;
  const totalContactArea_mm2 = zEff * areaPerTooth_mm2;
  const ftTotal_N = (inp.torqueOut_Nm * 1000.0) / Math.max(1.0, rp);
  const ftPerTooth_N = ftTotal_N / zEff;
  const pSurface_MPa = ftPerTooth_N / Math.max(1e-2, areaPerTooth_mm2);
  const tauShank_MPa = ftPerTooth_N / Math.max(1e-2, b * (2.0 * toothHalfWidth));

  const housingOuterR = rRingRoot + inp.housingWall_mm + inp.housingBoltDia_mm + 2.5;
  const boltCircleR = rRingRoot + inp.housingWall_mm * 0.45 + inp.housingBoltDia_mm * 0.5;

  const baseT = 7.5;
  const carrierFlangeZ0 = baseT + 0.6;
  const carrierFlangeZ1 = carrierFlangeZ0 + 5.0;
  const toothZ0 = carrierFlangeZ1 + 0.2;
  const toothZ1 = toothZ0 + b;
  const coverZ0 = toothZ1 + 1.2;
  const coverT = 8.0;
  const totalHeight_mm = coverZ0 + coverT;

  const camProfile = galaxiePolygonCam2D(rCamMin, stroke, nCam, 144, true);
  const toothLocalProfile = galaxieToothLocal2D(rToothFoot, rCarrierOut, rToothTipRetracted, toothHalfWidth, spiralDeg);
  const ringCavity = galaxieRingCavity2D(zr, rRingIn, rRingRoot, spiralDeg, false);

  const checks = [
    {
      name: 'Coklu Kam Senkronizasyonu (Zr = Zt + N_cam)',
      value: zr,
      limit: zt + nCam,
      unit: 'yuva',
      ok: zt % nCam === 0 && zr === zt + nCam,
      detail: `${nCam}-Kam, Zt=${zt}, Zr=${zr} -> Tahvil i=${totalRatio.toFixed(1)}:1`
    },
    {
      name: 'Oyuk Giris Mili Et Kalinligi (>= 3.5 mm)',
      value: camWall_mm,
      limit: 3.5,
      unit: 'mm',
      ok: camWall_mm >= 3.5,
      detail: `Oyuk cap Ø${(2 * rHollow).toFixed(1)}mm | Min kam kalinligi=${camWall_mm.toFixed(2)}mm`
    },
    {
      name: 'Tasiyici Kilavuz Duvar Kalinligi',
      value: 2.0 * guideRibHalfWidth,
      limit: 1.5,
      unit: 'mm',
      ok: 2.0 * guideRibHalfWidth >= 1.5,
      detail: `${zt} adet radyal dis yuvasi arasi kaburga genisligi`
    },
    {
      name: 'Logaritmik Spiral Yuzey Temas Basinci',
      value: pSurface_MPa,
      limit: Math.min(220, discSteel.p0Allow_MPa * 0.25),
      unit: 'MPa',
      ok: pSurface_MPa <= Math.min(220, discSteel.p0Allow_MPa * 0.25),
      detail: `Es zamanli aktif dis: ${zEff}/${zt} | Alan=${totalContactArea_mm2.toFixed(1)} mm²`
    },
    {
      name: 'Tekil Dis Govde Kesme Gerilmesi',
      value: tauShank_MPa,
      limit: shaftSteel.tauAllow_MPa,
      unit: 'MPa',
      ok: tauShank_MPa <= shaftSteel.tauAllow_MPa,
      detail: `Dis basi tegetsel kuvvet=${ftPerTooth_N.toFixed(1)} N`
    }
  ];

  const bom = [
    { itemNo: 1, partName: '01 Logaritmik Spiral Cember Govde', qty: 1, material: discSteel.name, dimensions: `Zr=${zr}, β=${spiralDeg}°, OD=${(2 * housingOuterR).toFixed(1)}mm` },
    { itemNo: 2, partName: '02 Oyuk-Mil Coklu Poligon Kam', qty: 1, material: shaftSteel.name, dimensions: `${nCam}-Kam, Strok=${stroke}mm, Oyuk Ø${(2 * rHollow).toFixed(1)}mm` },
    { itemNo: 3, partName: '03 Esnek Igne Rulman Kuşagi', qty: 1, material: '100Cr6 Igne Masura', dimensions: `Ø${dNeedle.toFixed(1)}x${b}mm` },
    { itemNo: 4, partName: '04 Kinematik Dis Tasiyici (Slotted Carrier)', qty: 1, material: shaftSteel.name, dimensions: `${zt} radyal kilavuz yuvasi` },
    { itemNo: 5, partName: '05 Bagimsiz Dinamik Tekil Disler', qty: zt, material: '100Cr6 / 42CrMo4', dimensions: `b=${b}mm, Spiral β=${spiralDeg}°` },
    { itemNo: 6, partName: '06 Oyuk-Mil On Kapak', qty: 1, material: discSteel.name, dimensions: `H=${coverT}mm, Aciklik Ø${(2 * rHollow + 4).toFixed(1)}mm` },
    { itemNo: 7, partName: `Kasa Civatalari (M${Math.max(3, Math.round(inp.housingBoltDia_mm))})`, qty: inp.housingBoltCount, material: '12.9 Celik', dimensions: `BCD Ø${(2 * boltCircleR).toFixed(1)}mm` }
  ];

  const report = [
    DISCLAIMER_SHORT_TR,
    '',
    '=== CYCLOREDUCTO 2.0 — DINAMIK ITMELI TEKIL DISLI (GALAXIE-TIPI) RAPORU ===',
    'Not: "Dynamic Thrusted-Tooth Gearing" / WITTENSTEIN Galaxie® teknik literatur referansidir.',
    `Tahvil Orani i = Zt / N_cam = ${totalRatio.toFixed(1)}:1 (ters yon) | n2 = ${n2_rpm.toFixed(1)} rpm`,
    `Poligon Kam=${nCam} lob, Tekil Dis Adedi Zt=${zt}, Cember Yuva Zr=${zr}, Pitch Rp=${rp}mm`,
    `Strok=${stroke}mm, Logaritmik Spiral Acisi β=${spiralDeg}°, Yuz Genisligi b=${b}mm`,
    `Oyuk Mil Ic Capi Ø${(2 * rHollow).toFixed(1)}mm | Kasa OD Ø${(2 * housingOuterR).toFixed(1)} x ${totalHeight_mm.toFixed(1)} mm`,
    `Es Zamanli Aktif Dis ~${zEff}/${zt} | Toplam Yuzey Temas Alani=${totalContactArea_mm2.toFixed(1)} mm²`,
    `Yuzey Basinci=${pSurface_MPa.toFixed(1)} MPa | Dis Govde Kesme=${tauShank_MPa.toFixed(1)} MPa`,
    '',
    '--- KONTROLLER ---',
    ...checks.map(c => `[${c.ok ? 'OK' : 'HATA'}] ${c.name}: ${c.value.toFixed(2)} ${c.unit} (Limit ${c.limit.toFixed(2)}) — ${c.detail}`),
    '',
    DISCLAIMER_TR
  ].join('\n');

  return {
    driveType: 'galaxie',
    isTandem: false,
    nCam, zt, zr, rp, stroke, spiralDeg, b, rHollow,
    totalRatio,
    shorteningRatio_K1: zEff / zt,
    rNeedle, dNeedle, rToothFoot, rCarrierIn, rCarrierOut, rToothTipRetracted,
    rRingIn, rRingRoot, rCamMin, rCamMax, camWall_mm,
    toothHalfWidth, guideRibHalfWidth, zEff, totalContactArea_mm2,
    discSteel, shaftSteel,
    housingOuterR,
    commonHousingOuterR: housingOuterR,
    housingBoltCircleR: boltCircleR,
    commonBoltCircleR: boltCircleR,
    baseT, carrierFlangeZ0, carrierFlangeZ1, toothZ0, toothZ1, coverZ0, coverT, totalHeight_mm,
    camProfile, toothLocalProfile, ringCavity,
    checks,
    bom,
    report
  };
}

export function buildGalaxieAssembly(inp, r) {
  const outerCircle = circle2D(0, 0, r.housingOuterR, 96, true);
  const casingBolts = casingBoltHoles(inp, r.housingBoltCircleR, false);
  const centerOpenHole = circle2D(0, 0, r.rHollow + 2.0, 48, false);

  // 01 Fixed Housing + Logarithmic Spiral Internal Ring (single watertight stepped shell)
  const pRing = {
    fileSlug: '01_galaxie_ring_housing',
    displayName: '01 Logaritmik Spiral Cember Govde',
    material: r.discSteel.name,
    colorHex: 0x475569,
    opacity: 0.85,
    assembledOffset: { x: 0, y: 0, z: 0 },
    explodeZ: -26,
    animGroup: 0,
    faces: [],
    triangles: []
  };
  addCapFace(pRing, { outer: outerCircle, holes: [centerOpenHole, ...casingBolts] }, 0, false);
  addSideWall(pRing, outerCircle, 0, r.coverZ0, true);
  for (const cb of casingBolts) addSideWall(pRing, cb, 0, r.coverZ0, false);
  addSideWall(pRing, centerOpenHole, 0, r.baseT, false);
  addCapFace(pRing, { outer: ensureWinding([...r.ringCavity], true), holes: [centerOpenHole] }, r.baseT, true);
  addSideWall(pRing, r.ringCavity, r.baseT, r.coverZ0, false);
  addCapFace(pRing, { outer: outerCircle, holes: [r.ringCavity, ...casingBolts] }, r.coverZ0, true);

  // 02 Hollow-Shaft Multi-Cam Input Polygon (single watertight stepped shell)
  const pCam = {
    fileSlug: '02_polygon_input_cam',
    displayName: `02 Oyuk-Mil ${r.nCam}-Kam Poligon Giris`,
    material: r.shaftSteel.name,
    colorHex: 0xd97706,
    opacity: 1.0,
    assembledOffset: { x: 0, y: 0, z: 0 },
    explodeZ: -12,
    animGroup: 1,
    animMeta: { type: 'polygon_cam' },
    faces: [],
    triangles: []
  };
  const hollowHole = circle2D(0, 0, r.rHollow, 48, false);
  const baseHubOut = circle2D(0, 0, r.rCamMin - 0.5, 48, true);
  addCapFace(pCam, { outer: baseHubOut, holes: [hollowHole] }, 1.5, false);
  addSideWall(pCam, baseHubOut, 1.5, r.toothZ0, true);
  addSideWall(pCam, hollowHole, 1.5, r.toothZ1, false);
  addCapFace(pCam, { outer: r.camProfile, holes: [ensureWinding([...baseHubOut], false)] }, r.toothZ0, true);
  addSideWall(pCam, r.camProfile, r.toothZ0, r.toothZ1, true);
  addCapFace(pCam, { outer: r.camProfile, holes: [hollowHole] }, r.toothZ1, true);

  // 03 Flexible Needle Bearing Rollers riding on Polygon Cam
  const pNeedles = {
    fileSlug: '03_needle_bearing_band',
    displayName: '03 Esnek Igne Rulman Kusagi',
    material: '100Cr6 Igne Masura',
    colorHex: 0x94a3b8,
    opacity: 0.95,
    assembledOffset: { x: 0, y: 0, z: 0 },
    explodeZ: -4,
    animGroup: 1,
    animMeta: { type: 'polygon_cam' },
    faces: [],
    triangles: []
  };
  const nRollers = Math.max(24, r.zt);
  for (let i = 0; i < nRollers; i++) {
    const a = (2.0 * Math.PI * i) / nRollers;
    const rc = r.rCamMin + r.rNeedle + 0.5 * r.stroke * (1.0 + Math.cos(r.nCam * a));
    addPrism(pNeedles, { outer: circle2D(rc * Math.cos(a), rc * Math.sin(a), r.rNeedle * 0.92, 12, true), holes: [] }, r.toothZ0 + 0.5, r.toothZ1 - 0.5);
  }

  // 04 Kinematic Slotted Tooth Carrier
  const pCarrier = {
    fileSlug: '04_tooth_carrier',
    displayName: '04 Kinematik Dis Tasiyici (Carrier)',
    material: r.shaftSteel.name,
    colorHex: 0x0284c7,
    opacity: 1.0,
    assembledOffset: { x: 0, y: 0, z: 0 },
    explodeZ: 14,
    animGroup: 4,
    animMeta: { type: 'tooth_carrier', nCam: r.nCam, zt: r.zt },
    faces: [],
    triangles: []
  };
  const carrierCenterHole = circle2D(0, 0, Math.min(r.rCamMin - 1.5, r.rHollow + 3.0), 48, false);
  const flangeOut = circle2D(0, 0, r.rCarrierOut, 72, true);
  addPrism(pCarrier, { outer: flangeOut, holes: [carrierCenterHole] }, r.carrierFlangeZ0, r.carrierFlangeZ1);

  const ribStep = (2.0 * Math.PI) / r.zt;
  for (let k = 0; k < r.zt; k++) {
    const ribAng = (k + 0.5) * ribStep;
    const hw = Math.min(r.guideRibHalfWidth, 1.8);
    const ribLocal = ensureWinding([
      { x: r.rCarrierIn, y: -hw },
      { x: r.rCarrierOut, y: -hw },
      { x: r.rCarrierOut, y: hw },
      { x: r.rCarrierIn, y: hw }
    ], true);
    const c = Math.cos(ribAng), s = Math.sin(ribAng);
    const ribWorld = ribLocal.map(pt => ({ x: c * pt.x - s * pt.y, y: s * pt.x + c * pt.y }));
    addPrism(pCarrier, { outer: ribWorld, holes: [] }, r.toothZ0, r.toothZ1);
  }

  // 05 Zt Independent Dynamic Logarithmic-Spiral Teeth (radially animated per tooth!)
  const pTeeth = {
    fileSlug: '05_dynamic_teeth',
    displayName: `05 Bagimsiz Dinamik Disler (${r.zt} Adet)`,
    material: '100Cr6 / 42CrMo4',
    colorHex: 0x16a34a,
    opacity: 1.0,
    assembledOffset: { x: 0, y: 0, z: 0 },
    explodeZ: 6,
    animGroup: 2,
    animMeta: { type: 'galaxie_teeth_array' },
    subParts: [],
    faces: [],
    triangles: []
  };
  const protoTooth = { faces: [], triangles: [] };
  addPrism(protoTooth, { outer: r.toothLocalProfile, holes: [] }, 0, r.b);

  for (let k = 0; k < r.zt; k++) {
    const ang0 = (2.0 * Math.PI * k) / r.zt;
    const dr0 = 0.5 * r.stroke * (1.0 + Math.cos(r.nCam * ang0));
    const c = Math.cos(ang0), s = Math.sin(ang0);
    pTeeth.subParts.push({
      triangles: protoTooth.triangles,
      toothIndex: k,
      angle0: ang0,
      nCam: r.nCam,
      zt: r.zt,
      stroke: r.stroke,
      z0: r.toothZ0
    });
    const xf = pt => ({ x: c * (pt.x + dr0) - s * pt.y, y: s * (pt.x + dr0) + c * pt.y, z: pt.z + r.toothZ0 });
    for (const [a, b, cp] of protoTooth.triangles) pTeeth.triangles.push([xf(a), xf(b), xf(cp)]);
    for (const f of protoTooth.faces) {
      pTeeth.faces.push({
        normal: { x: c * f.normal.x - s * f.normal.y, y: s * f.normal.x + c * f.normal.y, z: f.normal.z },
        outer: f.outer.map(xf),
        holes: []
      });
    }
  }

  // 06 Top Output Cover (Hollow-Shaft)
  const pCover = {
    fileSlug: '06_front_cover',
    displayName: '06 Oyuk-Mil On Kapak',
    material: r.discSteel.name,
    colorHex: 0x64748b,
    opacity: 0.72,
    assembledOffset: { x: 0, y: 0, z: r.coverZ0 },
    explodeZ: 28,
    animGroup: 0,
    faces: [],
    triangles: []
  };
  addPrism(pCover, { outer: outerCircle, holes: [centerOpenHole, ...casingBolts] }, 0, r.coverT);

  // DXF files
  const dxfAsm = dxfHeader([['RING_SPIRAL', 7], ['CAM', 2], ['TEETH', 3], ['CARRIER', 5]]);
  dxfCircle(dxfAsm, 'RING_SPIRAL', 0, 0, r.housingOuterR);
  dxfPoly(dxfAsm, 'RING_SPIRAL', r.ringCavity.map(p => p.x), r.ringCavity.map(p => p.y));
  dxfPoly(dxfAsm, 'CAM', r.camProfile.map(p => p.x), r.camProfile.map(p => p.y));
  dxfCircle(dxfAsm, 'CAM', 0, 0, r.rHollow);
  for (let k = 0; k < r.zt; k++) {
    const a = (2.0 * Math.PI * k) / r.zt;
    const dr = 0.5 * r.stroke * (1.0 + Math.cos(r.nCam * a));
    const c = Math.cos(a), s = Math.sin(a);
    dxfPoly(dxfAsm, 'TEETH', r.toothLocalProfile.map(p => c * (p.x + dr) - s * p.y), r.toothLocalProfile.map(p => s * (p.x + dr) + c * p.y));
  }
  dxfCircle(dxfAsm, 'CARRIER', 0, 0, r.rCarrierOut);
  dxfAsm.push('0\nENDSEC\n0\nEOF\n');

  const dxfTooth = dxfHeader([['TOOTH_PROFILE', 3]]);
  dxfPoly(dxfTooth, 'TOOTH_PROFILE', r.toothLocalProfile.map(p => p.x), r.toothLocalProfile.map(p => p.y));
  dxfTooth.push('0\nENDSEC\n0\nEOF\n');

  const dxfCam = dxfHeader([['POLYGON_CAM', 2], ['HOLLOW_BORE', 1]]);
  dxfPoly(dxfCam, 'POLYGON_CAM', r.camProfile.map(p => p.x), r.camProfile.map(p => p.y));
  dxfCircle(dxfCam, 'HOLLOW_BORE', 0, 0, r.rHollow);
  dxfCam.push('0\nENDSEC\n0\nEOF\n');

  return {
    driveType: 'galaxie',
    input: inp,
    result: r,
    parts: [pRing, pCam, pNeedles, pCarrier, pTeeth, pCover],
    dxfFiles: [
      { name: '00_assembly_2d.dxf', data: dxfAsm.join('') },
      { name: '02_polygon_cam.dxf', data: dxfCam.join('') },
      { name: '05_single_tooth.dxf', data: dxfTooth.join('') }
    ]
  };
}

export function drawGalaxie2D(ctx, inp, r, w, h, phi, zoom, pan, opts) {
  const cx = w * 0.5 + pan.x;
  const cy = h * 0.5 + pan.y;
  const sc = (Math.min(w, h) * 0.43 / (r.housingOuterR + 6)) * zoom;
  const tx = (x, y) => [cx + x * sc, cy - y * sc];
  const traceLoop = (pts, rot = 0, radialOffset = 0) => {
    const cr = Math.cos(rot), sr = Math.sin(rot);
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const lx = pts[i].x + radialOffset, ly = pts[i].y;
      const [px, py] = tx(cr * lx - sr * ly, sr * lx + cr * ly);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  if (opts.showHousing) {
    ctx.strokeStyle = '#334155';
    ctx.fillStyle = 'rgba(100, 116, 139, 0.14)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r.housingOuterR * sc, 0, 2 * Math.PI);
    ctx.stroke();
    traceLoop(r.ringCavity, 0, 0);
    ctx.fill();
    ctx.stroke();
  }

  const thetaC = (-r.nCam * phi) / r.zt;

  // Polygon Input Cam + Hollow Bore + Needle Band
  if (opts.showDisc1) {
    traceLoop(r.camProfile, phi, 0);
    ctx.fillStyle = 'rgba(217, 119, 6, 0.34)';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.6;
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, r.rHollow * sc, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();

    // Cam crest markers
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 2.2;
    for (let m = 0; m < r.nCam; m++) {
      const a = phi + (2.0 * Math.PI * m) / r.nCam;
      const [x0, y0] = tx(r.rHollow * Math.cos(a), r.rHollow * Math.sin(a));
      const [x1, y1] = tx(r.rCamMax * Math.cos(a), r.rCamMax * Math.sin(a));
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }

    // Needle rollers
    ctx.fillStyle = '#64748b';
    const nRoll = Math.max(24, r.zt);
    for (let i = 0; i < nRoll; i++) {
      const a = (2.0 * Math.PI * i) / nRoll;
      const rc = r.rCamMin + r.rNeedle + 0.5 * r.stroke * (1.0 + Math.cos(r.nCam * a));
      const wa = a + phi;
      const [rx, ry] = tx(rc * Math.cos(wa), rc * Math.sin(wa));
      ctx.beginPath();
      ctx.arc(rx, ry, r.rNeedle * 0.88 * sc, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  // Carrier Guide Ribs
  if (opts.showOutPins) {
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r.rCarrierOut * sc, 0, 2 * Math.PI);
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(2, 132, 199, 0.28)';
    for (let k = 0; k < r.zt; k++) {
      const ribAng = thetaC + ((k + 0.5) * 2.0 * Math.PI) / r.zt;
      const hw = Math.min(r.guideRibHalfWidth, 1.8);
      traceLoop([
        { x: r.rCarrierIn, y: -hw },
        { x: r.rCarrierOut, y: -hw },
        { x: r.rCarrierOut, y: hw },
        { x: r.rCarrierIn, y: hw }
      ], ribAng, 0);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Independent Thrusted Teeth + Surface Contact Force Vectors
  if (opts.showDisc2) {
    for (let k = 0; k < r.zt; k++) {
      const psi = thetaC + (2.0 * Math.PI * k) / r.zt;
      const camPhase = Math.cos(r.nCam * (psi - phi));
      const dr = 0.5 * r.stroke * (1.0 + camPhase);
      const engaged = camPhase > 0.15;
      traceLoop(r.toothLocalProfile, psi, dr);
      ctx.fillStyle = engaged ? 'rgba(22, 163, 74, 0.55)' : 'rgba(148, 163, 184, 0.35)';
      ctx.strokeStyle = engaged ? '#15803d' : '#475569';
      ctx.lineWidth = engaged ? 1.5 : 1.0;
      ctx.fill();
      ctx.stroke();

      if (opts.showForces && engaged) {
        const len = 3.0 + 4.5 * camPhase;
        const [x0, y0] = tx((r.rToothFoot + dr) * Math.cos(psi), (r.rToothFoot + dr) * Math.sin(psi));
        const [x1, y1] = tx((r.rToothFoot + dr + len) * Math.cos(psi), (r.rToothFoot + dr + len) * Math.sin(psi));
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
    }
  }

  return { phiDeg: ((phi * 180 / Math.PI) % 1080 + 1080) % 1080, thetaOutDeg: (thetaC * 180) / Math.PI };
}
