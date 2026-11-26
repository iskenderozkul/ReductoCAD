// CycloReducto 2.0 — Planetary Gearbox Solver, Involute B-Rep & 2D Animator
// Author: Dr. Iskender OZKUL (2026)

import { CATALOG, DISCLAIMER_SHORT_TR, DISCLAIMER_TR } from '../engine.js';
import {
  addCapFace,
  addPrism,
  addSideWall,
  casingBoltHoles,
  circle2D,
  dShaftCircle2D,
  dxfCircle,
  dxfHeader,
  dxfPoly,
  ensureWinding,
  motorBoltHoles
} from '../cad.js';

export const PLANETARY_PRESETS = {
  planet5: {
    key: 'planet5',
    driveType: 'planetary',
    presetName: 'NEMA 23 Planet 5:1 (Zs=18, Zp=27, Np=3)',
    torqueOut_Nm: 25,
    n1_rpm: 1500,
    zs: 18,
    zp: 27,
    np: 3,
    module_mm: 1.25,
    pressureAngle_deg: 20,
    faceWidth_mm: 14,
    motorMountName: 'NEMA 23',
    inputShaftDia_mm: 6.35,
    housingWall_mm: 6.5,
    baseThickness_mm: 8.0,
    coverThickness_mm: 9.0,
    housingBoltCount: 6,
    housingBoltDia_mm: 4.5,
    discSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)',
    shaftSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)'
  },
  planet4_4p: {
    key: 'planet4_4p',
    driveType: 'planetary',
    presetName: 'Yuksek Tork Planet 4:1 (Zs=20, Zp=20, Np=4)',
    torqueOut_Nm: 45,
    n1_rpm: 1500,
    zs: 20,
    zp: 20,
    np: 4,
    module_mm: 1.5,
    pressureAngle_deg: 20,
    faceWidth_mm: 18,
    motorMountName: 'NEMA 23',
    inputShaftDia_mm: 8.0,
    housingWall_mm: 7.0,
    baseThickness_mm: 9.0,
    coverThickness_mm: 10.0,
    housingBoltCount: 8,
    housingBoltDia_mm: 5.5,
    discSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)',
    shaftSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)'
  }
};

export function involuteGear2D(z, m, alphaDeg, isInternal = false, phaseRad = 0, ccw = true) {
  const alpha = (alphaDeg * Math.PI) / 180.0;
  const rp = 0.5 * m * z;
  const rb = rp * Math.cos(alpha);
  const invA = Math.tan(alpha) - alpha;
  const pitchStep = (2.0 * Math.PI) / z;
  const pts = [];

  if (!isInternal) {
    const ra = rp + 0.95 * m;
    const rf = Math.max(0.55 * rb, rp - 1.2 * m);
    const rStart = Math.max(rf, rb * 1.0005);
    const psiP = (Math.PI / (2.0 * z)) * 0.97;
    const psiB = psiP + invA;
    const psiRoot = Math.min(pitchStep * 0.46, psiB * 1.15);

    const thetaAtR = r => {
      const phi = Math.acos(Math.min(1.0, rb / Math.max(r, rb)));
      return psiB - (Math.tan(phi) - phi);
    };

    for (let k = 0; k < z; k++) {
      const c = k * pitchStep + phaseRad;
      pts.push({ r: rf, a: c - psiRoot });
      if (rf < rb) pts.push({ r: rb, a: c - psiB });
      const steps = 4;
      for (let s = 0; s <= steps; s++) {
        const r = rStart + ((ra - rStart) * s) / steps;
        pts.push({ r, a: c - thetaAtR(r) });
      }
      for (let s = steps; s >= 0; s--) {
        const r = rStart + ((ra - rStart) * s) / steps;
        pts.push({ r, a: c + thetaAtR(r) });
      }
      if (rf < rb) pts.push({ r: rb, a: c + psiB });
      pts.push({ r: rf, a: c + psiRoot });
    }
  } else {
    // Internal gear boundary (material outside this closed cavity loop)
    // Center k=0 is an internal SPACE centered at phaseRad
    const ri = Math.max(rb + 0.15 * m, rp - 0.85 * m);
    const ro = rp + 1.2 * m;
    const spaceP = (Math.PI / (2.0 * z)) * 1.03;
    const spaceAtR = r => {
      const phi = Math.acos(Math.min(1.0, rb / Math.max(r, rb)));
      return spaceP + invA - (Math.tan(phi) - phi);
    };
    const steps = 4;
    for (let k = 0; k < z; k++) {
      const c = k * pitchStep + phaseRad;
      // Ascending inner tip -> outer root on left flank of space k
      const tipHalfLeft = Math.min(pitchStep * 0.45, spaceAtR(ri) * 1.02);
      pts.push({ r: ri, a: c - tipHalfLeft });
      for (let s = 0; s <= steps; s++) {
        const r = ri + ((ro - ri) * s) / steps;
        pts.push({ r, a: c - Math.max(0.002, spaceAtR(r)) });
      }
      for (let s = steps; s >= 0; s--) {
        const r = ri + ((ro - ri) * s) / steps;
        pts.push({ r, a: c + Math.max(0.002, spaceAtR(r)) });
      }
      pts.push({ r: ri, a: c + tipHalfLeft });
    }
  }

  const cart = pts.map(p => ({ x: p.r * Math.cos(p.a), y: p.r * Math.sin(p.a) }));
  return ensureWinding(cart, ccw);
}

export function computePlanetary(rawInp) {
  const inp = { ...PLANETARY_PRESETS.planet5, ...rawInp, driveType: 'planetary' };
  const zs = Math.max(12, Math.round(inp.zs));
  const zp = Math.max(12, Math.round(inp.zp));
  const np = Math.max(2, Math.min(6, Math.round(inp.np)));
  const m = Math.max(0.5, Number(inp.module_mm) || 1.25);
  const alphaDeg = Math.max(14.5, Math.min(25, Number(inp.pressureAngle_deg) || 20));
  const b = Math.max(4, Number(inp.faceWidth_mm) || 14);
  const zr = zs + 2 * zp;

  const discSteel = CATALOG.findMaterial(inp.discSteelName);
  const shaftSteel = CATALOG.findMaterial(inp.shaftSteelName);
  const mm = CATALOG.findMotorMount(inp.motorMountName);

  const totalRatio = 1.0 + zr / zs;
  const n2_rpm = inp.n1_rpm / totalRatio;
  const t1_Nm = inp.torqueOut_Nm / (totalRatio * 0.96);

  const rpS = 0.5 * m * zs, rpP = 0.5 * m * zp, rpR = 0.5 * m * zr;
  const raS = rpS + 0.95 * m, raP = rpP + 0.95 * m, riR = Math.max(rpR * Math.cos(alphaDeg * Math.PI / 180) + 0.15 * m, rpR - 0.85 * m);
  const roR = rpR + 1.2 * m;
  const orbitR = 0.5 * m * (zs + zp);

  const adjClear = 2.0 * orbitR * Math.sin(Math.PI / np) - 2.0 * raP;
  const asmRem = (zs + zr) % np;

  const alpha = (alphaDeg * Math.PI) / 180.0;
  const rbS = rpS * Math.cos(alpha), rbP = rpP * Math.cos(alpha);
  const epsAlpha =
    (Math.sqrt(Math.max(0, raS * raS - rbS * rbS)) +
      Math.sqrt(Math.max(0, raP * raP - rbP * rbP)) -
      orbitR * Math.sin(alpha)) /
    (Math.PI * m * Math.cos(alpha));

  // Force & AGMA/Lewis approximate stresses
  const kGamma = np >= 4 ? 1.20 : 1.12;
  const ftPerPlanet_N = (inp.torqueOut_Nm * 1000.0 * kGamma) / Math.max(1e-3, np * orbitR) * 0.5;
  const lewisY = 0.30 + Math.min(0.18, (zs - 14) * 0.008);
  const sigmaBend_MPa = (ftPerPlanet_N / (b * m * lewisY));

  const zE = Math.sqrt(1.0 / (Math.PI * (2.0 * (1.0 - discSteel.nu * discSteel.nu) / discSteel.e_MPa)));
  const uRatio = zp / zs;
  const sigmaHertz_MPa = zE * Math.sqrt((ftPerPlanet_N / (b * 2.0 * rpS)) * ((uRatio + 1.0) / uRatio) * (2.0 / Math.sin(2.0 * alpha)));

  const pilotBaseR = Math.max(rpR + 2.0 * m, mm.flangeSize_mm * 0.5 + 1.0);
  const housingOuterR = roR + inp.housingWall_mm + inp.housingBoltDia_mm + 2.5;
  const boltCircleR = roR + inp.housingWall_mm * 0.45 + inp.housingBoltDia_mm * 0.5;

  const carrierFlangeT = 6.0;
  const ringZ0 = inp.baseThickness_mm;
  const gearZ0 = ringZ0 + 2.0;
  const gearZ1 = gearZ0 + b;
  const carrierZ0 = gearZ1 + 1.5;
  const carrierZ1 = carrierZ0 + carrierFlangeT;
  const ringZ1 = carrierZ1 + 2.0;
  const coverZ0 = ringZ1;
  const totalHeight_mm = coverZ0 + inp.coverThickness_mm;

  const planetPinR = Math.max(2.5, Math.min(rpP * 0.38, (rpP - 1.25 * m) * 0.45));
  const outBearing = CATALOG.ballBearings.find(br => br.bore >= Math.max(15, orbitR * 0.55) && br.od * 0.5 < roR - 1.5) || CATALOG.findBearing('6804-2RS');

  const sunProfile = involuteGear2D(zs, m, alphaDeg, false, 0, true);
  const planetPhase0 = Math.PI * (1.0 - 1.0 / zp);
  const planetProfile0 = involuteGear2D(zp, m, alphaDeg, false, 0, true);
  const ringSpacePhase = (zp % 2 === 1) ? 0.0 : Math.PI / zr;
  const ringCavity = involuteGear2D(zr, m, alphaDeg, true, ringSpacePhase, false);

  const checks = [
    {
      name: 'Eksenel Kosul (Zr = Zs + 2*Zp)',
      value: zr,
      limit: zs + 2 * zp,
      unit: 'dis',
      ok: zr === zs + 2 * zp,
      detail: `Zr=${zr}, Zs=${zs}, Zp=${zp} -> Tahvil i=${totalRatio.toFixed(2)}:1`
    },
    {
      name: 'Montaj Faz Kosulu ((Zs+Zr) mod Np = 0)',
      value: asmRem,
      limit: 0,
      unit: 'kalan',
      ok: asmRem === 0,
      detail: `(Zs+Zr)/Np = ${(zs + zr)}/${np} (esit planet acisal bolunmesi)`
    },
    {
      name: 'Komsu Planet Disli Boslugu',
      value: adjClear,
      limit: 0.5,
      unit: 'mm',
      ok: adjClear >= 0.5,
      detail: `Komsu planet uclari arasi temiz bosluk (${np} planet)`
    },
    {
      name: 'Alttan Kesme / Kavrama Orani (eps_a >= 1.2)',
      value: epsAlpha,
      limit: 1.2,
      unit: '-',
      ok: zs >= 12 && zp >= 12 && epsAlpha >= 1.2,
      detail: `Kavrama orani=${epsAlpha.toFixed(2)}, Zs=${zs}, Zp=${zp}`
    },
    {
      name: 'Dis Dibi Egilme Gerilmesi (Lewis)',
      value: sigmaBend_MPa,
      limit: discSteel.sigmaAllow_MPa,
      unit: 'MPa',
      ok: sigmaBend_MPa <= discSteel.sigmaAllow_MPa,
      detail: `Gunes/planet dis koku egilme (Ft=${ftPerPlanet_N.toFixed(1)} N)`
    },
    {
      name: 'Hertz Temas Gerilmesi (sigma_H)',
      value: sigmaHertz_MPa,
      limit: discSteel.p0Allow_MPa,
      unit: 'MPa',
      ok: sigmaHertz_MPa <= discSteel.p0Allow_MPa,
      detail: `Involute dis temas yuzeyi basinci`
    }
  ];

  const bom = [
    { itemNo: 1, partName: '01 Sabit Cember Disli Govdesi (Ring Gear)', qty: 1, material: discSteel.name, dimensions: `Zr=${zr}, m=${m}, OD=${(2 * housingOuterR).toFixed(1)}mm` },
    { itemNo: 2, partName: '02 Gunes Disli & Giris Mili (Sun Gear)', qty: 1, material: shaftSteel.name, dimensions: `Zs=${zs}, b=${b}mm, d_mil=${inp.inputShaftDia_mm}mm` },
    { itemNo: 3, partName: '03 Planet Disliler', qty: np, material: discSteel.name, dimensions: `Zp=${zp}, m=${m}, b=${b}mm, R_orb=${orbitR.toFixed(2)}mm` },
    { itemNo: 4, partName: '04 Planet Tasiyici (Carrier)', qty: 1, material: shaftSteel.name, dimensions: `${np} pimli R_orb=${orbitR.toFixed(2)}mm` },
    { itemNo: 5, partName: '05 Ust Kapak & Cikis Rulman Yatagi', qty: 1, material: discSteel.name, dimensions: `H_kapak=${inp.coverThickness_mm}mm` },
    { itemNo: 6, partName: '06 Cikis Ana Rulmani', qty: 1, material: outBearing.designation, dimensions: `Ø${outBearing.bore}xØ${outBearing.od}x${outBearing.width}mm` },
    { itemNo: 7, partName: `Kasa Civatalari (M${Math.max(3, Math.round(inp.housingBoltDia_mm))})`, qty: inp.housingBoltCount, material: '12.9 Celik', dimensions: `BCD Ø${(2 * boltCircleR).toFixed(1)}mm` }
  ];

  const report = [
    DISCLAIMER_SHORT_TR,
    '',
    '=== CYCLOREDUCTO 2.0 — PLANET REDUKTOR MUHENDISLIK RAPORU ===',
    `Tahvil Orani i = 1 + Zr/Zs = ${totalRatio.toFixed(3)}:1 | Cikis Devri n2 = ${n2_rpm.toFixed(1)} rpm`,
    `Gunes Zs=${zs}, Planet Zp=${zp} (${np} adet), Cember Zr=${zr}, Modul m=${m}mm, Basinc Acisi=${alphaDeg}°`,
    `Yuz Genisligi b=${b}mm, Yörünge Yaricapi R_orb=${orbitR.toFixed(2)}mm, Kasa Ø${(2 * housingOuterR).toFixed(1)} x ${totalHeight_mm.toFixed(1)} mm`,
    `T2=${inp.torqueOut_Nm} Nm | T1~=${t1_Nm.toFixed(2)} Nm | Planet Basi Kuvvet Ft=${ftPerPlanet_N.toFixed(1)} N`,
    `Egilme Gerilmesi=${sigmaBend_MPa.toFixed(1)} MPa | Hertz=${sigmaHertz_MPa.toFixed(1)} MPa | Kavrama=${epsAlpha.toFixed(2)}`,
    '',
    '--- KONTROLLER ---',
    ...checks.map(c => `[${c.ok ? 'OK' : 'HATA'}] ${c.name}: ${c.value.toFixed(2)} ${c.unit} (Limit ${c.limit.toFixed(2)}) — ${c.detail}`),
    '',
    DISCLAIMER_TR
  ].join('\n');

  return {
    driveType: 'planetary',
    isTandem: false,
    zs, zp, zr, np, m, alphaDeg, b,
    totalRatio,
    shorteningRatio_K1: epsAlpha,
    rpS, rpP, rpR, raS, raP, riR, roR,
    orbitR, planetPhase0, ringSpacePhase,
    sunProfile, planetProfile0, ringCavity,
    discSteel, shaftSteel, motorMount: mm,
    outputBearing: outBearing,
    housingOuterR,
    commonHousingOuterR: housingOuterR,
    housingBoltCircleR: boltCircleR,
    commonBoltCircleR: boltCircleR,
    totalHeight_mm,
    ringZ0, gearZ0, gearZ1, carrierZ0, carrierZ1, ringZ1, coverZ0,
    planetPinR,
    ftPerPlanet_N,
    checks,
    bom,
    report
  };
}

export function buildPlanetaryAssembly(inp, r) {
  const outerCircle = circle2D(0, 0, r.housingOuterR, 96, true);
  const casingBolts = casingBoltHoles(inp, r.housingBoltCircleR, false);
  const mBolts = motorBoltHoles(r.motorMount, false);

  // 01 Fixed Housing + Internal Ring Gear (single watertight stepped shell)
  const pRing = {
    fileSlug: '01_planetary_housing_ring',
    displayName: '01 Sabit Govde & Cember Disli (Ring)',
    material: r.discSteel.name,
    colorHex: 0x4b5f78,
    opacity: 0.85,
    assembledOffset: { x: 0, y: 0, z: 0 },
    explodeZ: -24,
    animGroup: 0,
    faces: [],
    triangles: []
  };
  const pilotHole = circle2D(0, 0, r.motorMount.pilotDia_mm * 0.5 + 0.2, 48, false);
  addCapFace(pRing, { outer: outerCircle, holes: [pilotHole, ...mBolts, ...casingBolts] }, 0, false);
  addSideWall(pRing, outerCircle, 0, r.ringZ1, true);
  for (const cb of casingBolts) addSideWall(pRing, cb, 0, r.ringZ1, false);
  addSideWall(pRing, pilotHole, 0, r.ringZ0, false);
  for (const mb of mBolts) addSideWall(pRing, mb, 0, r.ringZ0, false);
  addCapFace(pRing, { outer: ensureWinding([...r.ringCavity], true), holes: [pilotHole, ...mBolts] }, r.ringZ0, true);
  addSideWall(pRing, r.ringCavity, r.ringZ0, r.ringZ1, false);
  addCapFace(pRing, { outer: outerCircle, holes: [r.ringCavity, ...casingBolts] }, r.ringZ1, true);

  // 02 Sun Gear + Input Shaft (single watertight stepped shell)
  const pSun = {
    fileSlug: '02_sun_gear',
    displayName: '02 Gunes Disli & Giris Mili (Sun)',
    material: r.shaftSteel.name,
    colorHex: 0xd97706,
    opacity: 1.0,
    assembledOffset: { x: 0, y: 0, z: 0 },
    explodeZ: -12,
    animGroup: 1,
    animMeta: { type: 'sun' },
    faces: [],
    triangles: []
  };
  const shaftR = inp.inputShaftDia_mm * 0.5;
  const boreLoop = dShaftCircle2D(0, 0, shaftR, 0.4, 32, false);
  const hubR = Math.max(shaftR + 1.5, r.rpS - 1.35 * r.m);
  const hubCircle = circle2D(0, 0, hubR, 40, true);
  addCapFace(pSun, { outer: hubCircle, holes: [boreLoop] }, 1.5, false);
  addSideWall(pSun, hubCircle, 1.5, r.gearZ0, true);
  addSideWall(pSun, boreLoop, 1.5, r.gearZ1, false);
  addCapFace(pSun, { outer: r.sunProfile, holes: [ensureWinding([...hubCircle], false)] }, r.gearZ0, true);
  addSideWall(pSun, r.sunProfile, r.gearZ0, r.gearZ1, true);
  addCapFace(pSun, { outer: r.sunProfile, holes: [boreLoop] }, r.gearZ1, true);

  // 03 Planet Gears (N_p independent animated planets in 3D, merged in triangles for STL/STEP)
  const pPlanets = {
    fileSlug: '03_planet_gears',
    displayName: `03 Planet Disliler (${r.np} Adet)`,
    material: r.discSteel.name,
    colorHex: 0x16a34a,
    opacity: 1.0,
    assembledOffset: { x: 0, y: 0, z: 0 },
    explodeZ: 4,
    animGroup: 2,
    animMeta: { type: 'planets_array' },
    subParts: [],
    faces: [],
    triangles: []
  };
  const protoPlanet = { faces: [], triangles: [] };
  const pinHole = circle2D(0, 0, r.planetPinR + 0.05, 32, false);
  addPrism(protoPlanet, { outer: r.planetProfile0, holes: [pinHole] }, 0, r.b);

  for (let j = 0; j < r.np; j++) {
    const orbAng = (2.0 * Math.PI * j) / r.np;
    const phase0 = r.planetPhase0 - ((r.zs + r.zp) / r.zp) * orbAng;
    const ox = r.orbitR * Math.cos(orbAng), oy = r.orbitR * Math.sin(orbAng);
    const cp = Math.cos(phase0), sp = Math.sin(phase0);
    pPlanets.subParts.push({
      triangles: protoPlanet.triangles,
      orbitR: r.orbitR,
      orbitAngle0: orbAng,
      phase0,
      spinRatio: -(r.zs + r.zp) / r.zp,
      z0: r.gearZ0
    });
    const xf = pt => ({ x: cp * pt.x - sp * pt.y + ox, y: sp * pt.x + cp * pt.y + oy, z: pt.z + r.gearZ0 });
    for (const [a, b, c] of protoPlanet.triangles) pPlanets.triangles.push([xf(a), xf(b), xf(c)]);
    for (const f of protoPlanet.faces) {
      pPlanets.faces.push({
        normal: { x: cp * f.normal.x - sp * f.normal.y, y: sp * f.normal.x + cp * f.normal.y, z: f.normal.z },
        outer: f.outer.map(xf),
        holes: f.holes.map(h => h.map(xf))
      });
    }
  }

  // 04 Planet Carrier + Pins + Output Hub
  const pCarrier = {
    fileSlug: '04_planet_carrier',
    displayName: '04 Planet Tasiyici & Cikis',
    material: r.shaftSteel.name,
    colorHex: 0x0284c7,
    opacity: 1.0,
    assembledOffset: { x: 0, y: 0, z: 0 },
    explodeZ: 16,
    animGroup: 4,
    animMeta: { type: 'carrier', ratio: r.totalRatio },
    faces: [],
    triangles: []
  };
  const carOuterR = Math.min(r.riR - 0.8, r.orbitR + r.planetPinR + 4.5);
  const carInnerBore = Math.max(3.5, Math.min(r.orbitR - r.planetPinR - 3.0, shaftR + 2.5));
  const carOuterLoop = circle2D(0, 0, carOuterR, 72, true);
  const carCenterHole = circle2D(0, 0, carInnerBore, 36, false);
  const pinHoleLoops = [];
  for (let j = 0; j < r.np; j++) {
    const ang = (2.0 * Math.PI * j) / r.np;
    const pinLoop = circle2D(r.orbitR * Math.cos(ang), r.orbitR * Math.sin(ang), r.planetPinR, 28, true);
    pinHoleLoops.push(ensureWinding([...pinLoop], false));
    addCapFace(pCarrier, { outer: pinLoop, holes: [] }, r.gearZ0, false);
    addSideWall(pCarrier, pinLoop, r.gearZ0, r.carrierZ0, true);
  }
  addCapFace(pCarrier, { outer: carOuterLoop, holes: [carCenterHole, ...pinHoleLoops] }, r.carrierZ0, false);
  addSideWall(pCarrier, carOuterLoop, r.carrierZ0, r.carrierZ1, true);
  const hubOutR = Math.min(carOuterR - 1.0, r.outputBearing.bore * 0.5);
  const hubOutLoop = circle2D(0, 0, hubOutR, 56, true);
  const hubZ1 = r.totalHeight_mm + 4.0;
  addCapFace(pCarrier, { outer: carOuterLoop, holes: [ensureWinding([...hubOutLoop], false)] }, r.carrierZ1, true);
  addSideWall(pCarrier, hubOutLoop, r.carrierZ1, hubZ1, true);
  addSideWall(pCarrier, carCenterHole, r.carrierZ0, hubZ1, false);
  addCapFace(pCarrier, { outer: hubOutLoop, holes: [carCenterHole] }, hubZ1, true);

  // 05 Cover
  const pCover = {
    fileSlug: '05_housing_cover',
    displayName: '05 Ust Kapak & Rulman Yatagi',
    material: r.discSteel.name,
    colorHex: 0x64748b,
    opacity: 0.72,
    assembledOffset: { x: 0, y: 0, z: r.coverZ0 },
    explodeZ: 28,
    animGroup: 0,
    faces: [],
    triangles: []
  };
  const bearHole = circle2D(0, 0, r.outputBearing.od * 0.5 + 0.05, 64, false);
  addPrism(pCover, { outer: outerCircle, holes: [bearHole, ...casingBolts] }, 0, inp.coverThickness_mm);

  // 06 Output Bearing
  const pBear = {
    fileSlug: '06_bearings',
    displayName: `06 Cikis Ana Rulmani (${r.outputBearing.designation})`,
    material: r.outputBearing.designation,
    colorHex: 0x94a3b8,
    opacity: 0.92,
    assembledOffset: { x: 0, y: 0, z: r.coverZ0 + 1.0 },
    explodeZ: 22,
    animGroup: 0,
    faces: [],
    triangles: []
  };
  addPrism(pBear, { outer: circle2D(0, 0, r.outputBearing.od * 0.5, 64, true), holes: [circle2D(0, 0, r.outputBearing.bore * 0.5, 64, false)] }, 0, r.outputBearing.width);

  // DXF Files
  const outAsm = dxfHeader([['RING_GEAR', 7], ['SUN_GEAR', 2], ['PLANETS', 3], ['CARRIER', 5]]);
  dxfCircle(outAsm, 'RING_GEAR', 0, 0, r.housingOuterR);
  dxfPoly(outAsm, 'RING_GEAR', r.ringCavity.map(p => p.x), r.ringCavity.map(p => p.y));
  dxfPoly(outAsm, 'SUN_GEAR', r.sunProfile.map(p => p.x), r.sunProfile.map(p => p.y));
  for (let j = 0; j < r.np; j++) {
    const a = (2.0 * Math.PI * j) / r.np;
    const ox = r.orbitR * Math.cos(a), oy = r.orbitR * Math.sin(a);
    const ph = r.planetPhase0 - ((r.zs + r.zp) / r.zp) * a;
    const cp = Math.cos(ph), sp = Math.sin(ph);
    dxfPoly(outAsm, 'PLANETS', r.planetProfile0.map(p => cp * p.x - sp * p.y + ox), r.planetProfile0.map(p => sp * p.x + cp * p.y + oy));
  }
  dxfCircle(outAsm, 'CARRIER', 0, 0, r.orbitR);
  outAsm.push('0\nENDSEC\n0\nEOF\n');

  const dxfRing = dxfHeader([['RING_PROFILE', 7], ['HOUSING_OD', 8], ['BOLTS', 6]]);
  dxfCircle(dxfRing, 'HOUSING_OD', 0, 0, r.housingOuterR);
  dxfPoly(dxfRing, 'RING_PROFILE', r.ringCavity.map(p => p.x), r.ringCavity.map(p => p.y));
  dxfRing.push('0\nENDSEC\n0\nEOF\n');

  const dxfSun = dxfHeader([['SUN_PROFILE', 2], ['BORE', 1]]);
  dxfPoly(dxfSun, 'SUN_PROFILE', r.sunProfile.map(p => p.x), r.sunProfile.map(p => p.y));
  dxfCircle(dxfSun, 'BORE', 0, 0, shaftR);
  dxfSun.push('0\nENDSEC\n0\nEOF\n');

  const dxfPlanet = dxfHeader([['PLANET_PROFILE', 3], ['PIN_BORE', 1]]);
  dxfPoly(dxfPlanet, 'PLANET_PROFILE', r.planetProfile0.map(p => p.x), r.planetProfile0.map(p => p.y));
  dxfCircle(dxfPlanet, 'PIN_BORE', 0, 0, r.planetPinR + 0.05);
  dxfPlanet.push('0\nENDSEC\n0\nEOF\n');

  return {
    driveType: 'planetary',
    input: inp,
    result: r,
    parts: [pRing, pSun, pPlanets, pCarrier, pCover, pBear],
    dxfFiles: [
      { name: '00_assembly_2d.dxf', data: outAsm.join('') },
      { name: '01_ring_gear.dxf', data: dxfRing.join('') },
      { name: '02_sun_gear.dxf', data: dxfSun.join('') },
      { name: '03_planet_gear.dxf', data: dxfPlanet.join('') }
    ]
  };
}

export function drawPlanetary2D(ctx, inp, r, w, h, phi, zoom, pan, opts) {
  const cx = w * 0.5 + pan.x;
  const cy = h * 0.5 + pan.y;
  const sc = (Math.min(w, h) * 0.43 / (r.housingOuterR + 6)) * zoom;
  const tx = (x, y) => [cx + x * sc, cy - y * sc];
  const traceLoop = (pts, rot = 0, ox = 0, oy = 0) => {
    const cr = Math.cos(rot), sr = Math.sin(rot);
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const [px, py] = tx(cr * pts[i].x - sr * pts[i].y + ox, sr * pts[i].x + cr * pts[i].y + oy);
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
    traceLoop(r.ringCavity, 0, 0, 0);
    ctx.fill();
    ctx.stroke();
  }

  const thetaC = phi / r.totalRatio;

  if (opts.showOutPins) {
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx, cy, r.orbitR * sc, 0, 2 * Math.PI);
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (opts.showDisc2) {
    for (let j = 0; j < r.np; j++) {
      const orbAng0 = (2.0 * Math.PI * j) / r.np;
      const angC = orbAng0 + thetaC;
      const ox = r.orbitR * Math.cos(angC), oy = r.orbitR * Math.sin(angC);
      const phase0 = r.planetPhase0 - ((r.zs + r.zp) / r.zp) * orbAng0;
      const spin = phase0 - ((r.zs + r.zp) / r.zp) * thetaC;
      traceLoop(r.planetProfile0, spin, ox, oy);
      ctx.fillStyle = 'rgba(22, 163, 74, 0.28)';
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();

      const [px, py] = tx(ox, oy);
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(px, py, r.planetPinR * sc, 0, 2 * Math.PI);
      ctx.fill();

      // Rotation marker dot on planet gear
      const mx = ox + r.rpP * 0.65 * Math.cos(spin), my = oy + r.rpP * 0.65 * Math.sin(spin);
      const [smx, smy] = tx(mx, my);
      ctx.fillStyle = '#166534';
      ctx.beginPath();
      ctx.arc(smx, smy, 3.2, 0, 2 * Math.PI);
      ctx.fill();

      if (opts.showForces) {
        const txDir = -Math.sin(angC), tyDir = Math.cos(angC);
        const [f0x, f0y] = tx(ox + r.rpP * Math.cos(angC), oy + r.rpP * Math.sin(angC));
        const [f1x, f1y] = tx(ox + r.rpP * Math.cos(angC) + txDir * 8, oy + r.rpP * Math.sin(angC) + tyDir * 8);
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(f0x, f0y);
        ctx.lineTo(f1x, f1y);
        ctx.stroke();
      }
    }
  }

  if (opts.showDisc1) {
    traceLoop(r.sunProfile, phi, 0, 0);
    ctx.fillStyle = 'rgba(217, 119, 6, 0.35)';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.6;
    ctx.fill();
    ctx.stroke();

    // Sun rotation crank marker
    const [sx, sy] = tx(r.rpS * 0.72 * Math.cos(phi), r.rpS * 0.72 * Math.sin(phi));
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }

  return { phiDeg: ((phi * 180 / Math.PI) % 1080 + 1080) % 1080, thetaOutDeg: (thetaC * 180) / Math.PI };
}
