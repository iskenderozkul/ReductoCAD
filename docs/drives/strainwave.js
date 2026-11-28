// CycloReducto 2.0 — Strain Wave Gear Solver, Elastic Cup B-Rep & 2D/3D Animator
// Author: Dr. Iskender OZKUL (2026)

import {
  CATALOG,
  DISCLAIMER_SHORT_TR,
  DISCLAIMER_TR,
  computeBearingLifeTable,
  computeBoltAndHousingCheck,
  formatLife1500Summary
} from '../engine.js';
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

export const STRAINWAVE_PRESETS = {
  strainwave50: {
    key: 'strainwave50',
    driveType: 'strainwave',
    presetName: 'Gerinim Dalgali 50:1 (Zf=100, Zc=102)',
    torqueOut_Nm: 22,
    n1_rpm: 2000,
    zf: 100,
    module_mm: 0.5,
    cupLength_mm: 28,
    wallThickness_mm: 0.65,
    toothWidth_mm: 8.5,
    motorMountName: 'NEMA 17',
    inputShaftDia_mm: 5.0,
    housingWall_mm: 6.0,
    housingBoltCount: 6,
    housingBoltDia_mm: 4.2,
    backlash_arcmin: 1.0,
    axialLoad_N: 0.0,
    safety: 1.5,
    appFactor: 1.25,
    lifeHours: 10000,
    discSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)',
    shaftSteelName: '100Cr6 (Rulman Celigi, 60 HRC)'
  },
  strainwave80: {
    key: 'strainwave80',
    driveType: 'strainwave',
    presetName: 'Yuksek Hassasiyet Gerinim Dalgali 80:1 (Zf=160, Zc=162)',
    torqueOut_Nm: 45,
    n1_rpm: 2000,
    zf: 160,
    module_mm: 0.45,
    cupLength_mm: 36,
    wallThickness_mm: 0.75,
    toothWidth_mm: 10.5,
    motorMountName: 'NEMA 23',
    inputShaftDia_mm: 6.35,
    housingWall_mm: 7.0,
    housingBoltCount: 8,
    housingBoltDia_mm: 4.8,
    backlash_arcmin: 1.0,
    axialLoad_N: 0.0,
    safety: 1.5,
    appFactor: 1.25,
    lifeHours: 10000,
    discSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)',
    shaftSteelName: '100Cr6 (Rulman Celigi, 60 HRC)'
  }
};

export function strainWaveFlexTooth2D(zf, rPitch, ha, hf, ccw = true, backlashLinearMm = 0) {
  const step = (2.0 * Math.PI) / zf;
  const halfBack = Math.max(0, Number(backlashLinearMm) || 0) / (4.0 * Math.max(0.5, rPitch));
  const rRoot = rPitch - hf;
  const rTip = rPitch + ha;
  const pts = [];
  for (let k = 0; k < zf; k++) {
    const c = k * step;
    const hPitch = Math.max(step * 0.14, step * 0.25 - halfBack);
    const hRoot = Math.min(step * 0.34, hPitch + step * 0.07);
    const hTip = Math.max(step * 0.08, hPitch - step * 0.08);
    pts.push({ r: rRoot, a: c - hRoot });
    pts.push({ r: rPitch, a: c - hPitch });
    pts.push({ r: rTip, a: c - hTip });
    pts.push({ r: rTip, a: c + hTip });
    pts.push({ r: rPitch, a: c + hPitch });
    pts.push({ r: rRoot, a: c + hRoot });
  }
  return ensureWinding(pts.map(p => ({ x: p.r * Math.cos(p.a), y: p.r * Math.sin(p.a) })), ccw);
}

export function strainWaveCircSplineCavity2D(zc, rPitchCirc, ha, hf, ccw = false, backlashLinearMm = 0) {
  const step = (2.0 * Math.PI) / zc;
  const halfBack = Math.max(0, Number(backlashLinearMm) || 0) / (4.0 * Math.max(0.5, rPitchCirc));
  const rInTip = rPitchCirc - 0.90 * ha;
  const rOutRoot = rPitchCirc + 1.05 * hf;
  const pts = [];
  for (let k = 0; k < zc; k++) {
    const c = k * step;
    const hMid = Math.min(step * 0.34, step * 0.25 + halfBack);
    const hIn = Math.min(step * 0.39, hMid + step * 0.08);
    const hRoot = Math.max(step * 0.10, hMid - step * 0.07);
    pts.push({ r: rInTip, a: c - hIn });
    pts.push({ r: rPitchCirc, a: c - hMid });
    pts.push({ r: rOutRoot, a: c - hRoot });
    pts.push({ r: rOutRoot, a: c + hRoot });
    pts.push({ r: rPitchCirc, a: c + hMid });
    pts.push({ r: rInTip, a: c + hIn });
  }
  return ensureWinding(pts.map(p => ({ x: p.r * Math.cos(p.a), y: p.r * Math.sin(p.a) })), ccw);
}

export function ellipseLoop2D(rx, ry, segs, ccw = true) {
  const pts = new Array(segs);
  for (let i = 0; i < segs; i++) {
    const a = ((ccw ? 1 : -1) * 2.0 * Math.PI * i) / segs;
    pts[i] = { x: rx * Math.cos(a), y: ry * Math.sin(a) };
  }
  return pts;
}

export function computeStrainWave(rawInp) {
  const inp = { ...STRAINWAVE_PRESETS.strainwave50, ...rawInp, driveType: 'strainwave' };
  let zf = Math.max(40, Math.round(inp.zf));
  if (zf % 2 !== 0) zf += 1;
  const zc = zf + 2;
  const m = Math.max(0.25, Number(inp.module_mm) || 0.5);
  const w0 = m; // Radial elliptical deflection amplitude w0 = m => R0 + w0 = R_circ_pitch!
  const ha = 0.42 * m;
  const hf = 0.46 * m;
  const t = Math.max(0.35, Number(inp.wallThickness_mm) || 0.65);
  const cupL = Math.max(16, Number(inp.cupLength_mm) || 28);
  const toothW = Math.max(4, Math.min(cupL - 8, Number(inp.toothWidth_mm) || 8.5));

  const discSteel = CATALOG.findMaterial(inp.discSteelName);
  const shaftSteel = CATALOG.findMaterial(inp.shaftSteelName);
  const mm = CATALOG.findMotorMount(inp.motorMountName);

  const totalRatio = zf * 0.5;
  const n2_rpm = inp.n1_rpm / totalRatio;
  const r0 = 0.5 * m * zf;
  const rCircPitch = 0.5 * m * zc; // == r0 + m == r0 + w0
  const rWallOut = r0 - hf - 0.15;
  const rWallIn = Math.max(4.0, rWallOut - t);
  const availRadial = Math.max(1.2, rWallIn - inp.inputShaftDia_mm * 0.5 - w0 - 2.2);
  const ballR = Math.max(0.65, Math.min(1.25, availRadial * 0.18));
  const camMajorR = Math.max(inp.inputShaftDia_mm * 0.5 + 1.4 + 2.0 * w0, rWallIn + w0 - 2.0 * ballR - 0.18);
  const camMinorR = Math.max(inp.inputShaftDia_mm * 0.5 + 1.2, camMajorR - 2.0 * w0);

  // Analytical stresses
  const sigmaBend_MPa = (3.0 * discSteel.e_MPa * t * w0) / (r0 * r0);
  const tauCup_MPa = (inp.torqueOut_Nm * 1000.0) / (2.0 * Math.PI * r0 * r0 * t);
  const minorClr_mm = 2.0 * w0 - (ha + hf);
  const cupAspect = cupL / (2.0 * r0);

  const rRingOutRoot = rCircPitch + 1.05 * hf;
  const housingOuterR = Math.max(rRingOutRoot + inp.housingWall_mm + inp.housingBoltDia_mm + 2.5, mm.flangeSize_mm * 0.5 + 4.0);
  const boltCircleR = rRingOutRoot + inp.housingWall_mm * 0.45 + inp.housingBoltDia_mm * 0.5;

  const baseT = 6.5;
  const flexZ0 = baseT + 1.0;
  const flexZ1 = flexZ0 + cupL;
  const toothZ0 = flexZ1 - toothW;
  const circZ0 = toothZ0 - 0.5;
  const circZ1 = flexZ1 + 0.5;
  const coverZ0 = circZ1;
  const coverT = 7.5;
  const totalHeight_mm = coverZ0 + coverT;

  // Backlash & Bearings (ISO 281 + ISO 76) & Bolts (ISO 898-1)
  const backlashTarget_arcmin = Math.max(0, Number(inp.backlash_arcmin ?? 1.0));
  const backlashLinear_mm = r0 * ((backlashTarget_arcmin * Math.PI) / 10800.0);
  const flexContactBiasRad = 0.5 * backlashLinear_mm / Math.max(1.0, r0);

  const ka = Math.max(1.0, Number(inp.appFactor) || 1.25);
  const sf = Math.max(1.0, Number(inp.safety) || 1.5);
  const axialLoad = Math.max(0, Number(inp.axialLoad_N) || 0) * ka;
  const t2_des_Nmm = inp.torqueOut_Nm * ka * 1000.0;
  const t1_des_Nmm = t2_des_Nmm / (totalRatio * 0.85);
  const dShaftIn = Math.max(3.0, inp.inputShaftDia_mm);
  const tauInShaft_MPa = (16.0 * t1_des_Nmm * 1.35) / (Math.PI * Math.pow(dShaftIn, 3));
  const inputShaftMinD = Math.cbrt((16.0 * t1_des_Nmm * 1.35 * sf) / (Math.PI * shaftSteel.tauAllow_MPa));

  const wgBearing = CATALOG.ballBearings
    .filter(b => b.bore >= Math.round(camMinorR * 1.35) && b.od * 0.5 <= rWallIn)
    .sort((a, b) => b.c_kN - a.c_kN)[0] || CATALOG.findBearing('6807-2RS');
  const outBearing = CATALOG.ballBearings
    .filter(b => b.bore >= Math.round(r0 * 1.15))
    .sort((a, b) => b.c_kN - a.c_kN)[0] || CATALOG.findBearing('6808-2RS');
  // Fr_wg and Fr_out already include KA via t2_des_Nmm -> pass KA=1.0 once!
  const Fr_wg = Math.max(15, t2_des_Nmm / Math.max(1.0, r0 * 0.85) * 0.55);
  const Fr_out = Math.max(10, t2_des_Nmm / Math.max(1.0, r0) * 0.35);
  const bearingRows = [
    computeBearingLifeTable(wgBearing, Fr_wg, 0, 1.0, inp.n1_rpm * (1 + 2 / zf), 1500.0 * (1 + 2 / zf), 'Dalga Ureteci Esnek Rulmani'),
    computeBearingLifeTable(outBearing, Fr_out, axialLoad, 1.0, n2_rpm, 1500.0 / totalRatio, 'Cikis Destek Rulmani')
  ];

  const boltHousing = computeBoltAndHousingCheck(
    t2_des_Nmm, inp.housingBoltCount, inp.housingBoltDia_mm, boltCircleR,
    inp.housingWall_mm, baseT, coverT, Fr_wg * 1.4, axialLoad, discSteel
  );

  const materialRows = [
    {
      part: 'Flexspline Esnek Kap (Egilme Yorulma)',
      material: discSteel.name,
      standard: 'Elastik kabuk + diyafram (FEA zorunlu)',
      calcStress: `${sigmaBend_MPa.toFixed(1)} MPa`,
      limitStress: `${(discSteel.sigmaAllow_MPa * 1.15).toFixed(0)} MPa`,
      sf: ((discSteel.sigmaAllow_MPa * 1.15) / Math.max(0.1, sigmaBend_MPa)).toFixed(2),
      ok: sigmaBend_MPa <= discSteel.sigmaAllow_MPa * 1.15,
      note: `t=${t}mm, L=${cupL}mm, w0=${w0}mm`
    },
    {
      part: 'Flexspline Govde (Burulma Kayma)',
      material: discSteel.name,
      standard: 'Ince cidar burulma',
      calcStress: `${tauCup_MPa.toFixed(1)} MPa`,
      limitStress: `${discSteel.tauAllow_MPa} MPa`,
      sf: (discSteel.tauAllow_MPa / Math.max(0.1, tauCup_MPa)).toFixed(2),
      ok: tauCup_MPa <= discSteel.tauAllow_MPa,
      note: `T_des=${(t2_des_Nmm / 1000).toFixed(1)} Nm`
    },
    {
      part: 'Dalga Ureteci Giris Mili',
      material: shaftSteel.name,
      standard: 'DIN 743 (Kt=1.35)',
      calcStress: `${tauInShaft_MPa.toFixed(1)} MPa`,
      limitStress: `${(shaftSteel.tauAllow_MPa / sf).toFixed(0)} MPa`,
      sf: ((shaftSteel.tauAllow_MPa / sf) / Math.max(0.1, tauInShaft_MPa)).toFixed(2),
      ok: tauInShaft_MPa <= shaftSteel.tauAllow_MPa / sf,
      note: `Min mil Ø${inputShaftMinD.toFixed(1)} mm <= secilen Ø${dShaftIn} mm`
    },
    {
      part: 'Circular Spline & Govde',
      material: discSteel.name,
      standard: 'Cember gerilmesi + plaka egilme',
      calcStress: `${Math.max(boltHousing.sigmaWall_MPa, boltHousing.sigmaPlate_MPa).toFixed(1)} MPa`,
      limitStress: `${(boltHousing.housingYield_MPa / sf).toFixed(0)} MPa`,
      sf: (boltHousing.sfHousing / sf).toFixed(2),
      ok: boltHousing.sfHousing >= sf,
      note: `Duvar ${inp.housingWall_mm} mm`
    },
    {
      part: `Kasa Civatalari (${boltHousing.nBolts}x ${boltHousing.metricLabel})`,
      material: '12.9 Celik (ISO 898-1)',
      standard: 'ISO 898-1:2013',
      calcStress: `${boltHousing.tauBolt_MPa.toFixed(1)} MPa`,
      limitStress: `${boltHousing.tauLimit_MPa.toFixed(0)} MPa`,
      sf: boltHousing.sfBoltShear.toFixed(2),
      ok: boltHousing.sfBoltShear >= 1.5,
      note: `Onerilen sikma torku: ${boltHousing.tighteningTorque_Nm.toFixed(1)} Nm`
    }
  ];

  const checks = [
    {
      name: 'Gerinim Dalgali Dis Sayisi (Zc - Zf = 2)',
      value: zc - zf,
      limit: 2,
      unit: 'dis',
      ok: zf % 2 === 0 && zc - zf === 2,
      detail: `Zf=${zf}, Zc=${zc} -> Tahvil i = Zf/2 = ${totalRatio.toFixed(1)}:1`
    },
    {
      name: 'Kisa Eksen Dis Ayrilma Boslugu',
      value: minorClr_mm,
      limit: 0.05,
      unit: 'mm',
      ok: minorClr_mm >= 0.05,
      detail: `2*w0 - (ha+hf) = ${minorClr_mm.toFixed(3)} mm (90° ekseninde tam kurtarma)`
    },
    {
      name: 'Esnek Kap Yorulma Egilme Gerilmesi',
      value: sigmaBend_MPa,
      limit: discSteel.sigmaAllow_MPa * 1.15,
      unit: 'MPa',
      ok: sigmaBend_MPa <= discSteel.sigmaAllow_MPa * 1.15,
      detail: `t=${t}mm, w0=${w0}mm (3*E*t*w0/R0^2)`
    },
    {
      name: 'Esnek Kap Burulma Kayma Gerilmesi',
      value: tauCup_MPa,
      limit: discSteel.tauAllow_MPa,
      unit: 'MPa',
      ok: tauCup_MPa <= discSteel.tauAllow_MPa,
      detail: `T2=${inp.torqueOut_Nm} Nm govde kesme gerilmesi`
    },
    {
      name: 'Kap Uzunluk Orani (L / 2*R0 >= 0.45)',
      value: cupAspect,
      limit: 0.45,
      unit: '-',
      ok: cupAspect >= 0.45,
      detail: `L=${cupL}mm, D0=${(2 * r0).toFixed(1)}mm (duzgun eliptik konik esneme)`
    },
    {
      name: 'Civata Emniyeti (ISO 898-1 12.9)',
      value: boltHousing.sfBoltShear,
      limit: 1.5,
      unit: 'x',
      ok: boltHousing.sfBoltShear >= 1.5,
      detail: `${boltHousing.nBolts}x ${boltHousing.metricLabel}, sikma=${boltHousing.tighteningTorque_Nm.toFixed(1)} Nm`
    }
  ];

  const badChecks = checks.filter(c => !c.ok).length;
  const verdict = badChecks > 0 ? 'BASARISIZ' : 'KOSULLU';
  const verdictReasons = badChecks > 0
    ? [`${badChecks} strain wave on tasarim kontrolu basarisiz.`]
    : ['Analitik on tasarim gecti; ancak Strain Wave esnek kap/diyafram gerilmesi dogrusal olmayan temasli FEA doğrulaması gerektirir (KOSULLU).'];

  const bom = [
    { itemNo: 1, partName: '01 Sabit Ic Disli Halka (Circular Spline)', qty: 1, material: discSteel.name, dimensions: `Zc=${zc}, m=${m}, BCD Ø${(2 * boltCircleR).toFixed(1)}mm` },
    { itemNo: 2, partName: '02 Esnek Disli Kap (Flexspline)', qty: 1, material: discSteel.name, dimensions: `Zf=${zf}, m=${m}, t=${t}mm, L=${cupL}mm` },
    { itemNo: 3, partName: '03 Dalga Ureteci (Eliptik Kam)', qty: 1, material: shaftSteel.name, dimensions: `w0=${w0}mm, d_mil=${inp.inputShaftDia_mm}mm` },
    { itemNo: 4, partName: '04 Esnek Rulman & Bilyalar', qty: 1, material: `${wgBearing.designation} / 100Cr6`, dimensions: `Ø${(2 * camMajorR).toFixed(1)}..Ø${(2 * rWallIn).toFixed(1)}mm` },
    { itemNo: 5, partName: '05 Motor Taban Govdesi', qty: 1, material: 'Al 7075-T6 / Celik', dimensions: `${mm.name} flans, OD=${(2 * housingOuterR).toFixed(1)}mm` },
    { itemNo: 6, partName: '06 Ust Kapak Flansi', qty: 1, material: discSteel.name, dimensions: `H=${coverT}mm` },
    { itemNo: 7, partName: `Kasa Civatalari (${boltHousing.metricLabel})`, qty: inp.housingBoltCount, material: '12.9 Celik', dimensions: `BCD Ø${(2 * boltCircleR).toFixed(1)}mm, ${boltHousing.tighteningTorque_Nm.toFixed(1)} Nm` }
  ];

  const report = [
    DISCLAIMER_SHORT_TR,
    '',
    '=== CYCLOREDUCTO 2.0 — GERINIM DALGALI DISLI (STRAIN WAVE GEAR) RAPORU ===',
    `KARAR: ${verdict} — ${verdictReasons.join(' ')}`,
    'Standartlar: ISO 281:2007 & ISO 76:2006 (rulman), DIN 743 (mil), ISO 898-1 (civata), ince kabuk yorulma/diyafram FEA gereksinimi',
    `Tahvil Orani i = -Zf / (Zc - Zf) = ${totalRatio.toFixed(1)}:1 (ters yon) | n2 = ${n2_rpm.toFixed(1)} rpm`,
    `Flexspline Zf=${zf}, Circular Spline Zc=${zc}, Modul m=${m}mm, Radyal Esneme w0=${w0}mm | Hedef Bosluk=${backlashTarget_arcmin.toFixed(2)} arcmin`,
    `Pitch R0=${r0.toFixed(2)}mm, Kap Kalinligi t=${t}mm, Kap Boyu L=${cupL}mm, Dis Genisligi=${toothW}mm`,
    `Egilme=${sigmaBend_MPa.toFixed(1)} MPa | Burulma=${tauCup_MPa.toFixed(1)} MPa | Kisa Eksen Kurtarma=${minorClr_mm.toFixed(3)} mm`,
    '',
    '--- RULMAN OMURLERI (ISO 281:2007 — GERCEK BAGIL HIZ + 1500 d/d REFERANS) ---',
    ...bearingRows.map(br => `  * ${br.roleName} [${br.designation}, C=${br.c_kN}kN, P=${br.P_N.toFixed(0)}N @ ${br.nAt1500_rpm.toFixed(0)}rpm]: ${formatLife1500Summary(br)} | s0=${br.s0.toFixed(2)}`),
    '',
    '--- KRITIK ELEMAN MALZEME & MUKAVEMET ---',
    ...materialRows.map(mr => `  * [${mr.ok ? 'OK' : 'HATA'}] ${mr.part}: ${mr.calcStress} / ${mr.limitStress} (SF=${mr.sf}) — ${mr.material} [${mr.standard}] | ${mr.note}`),
    '',
    '--- KONTROLLER ---',
    ...checks.map(c => `[${c.ok ? 'OK' : 'HATA'}] ${c.name}: ${c.value.toFixed(2)} ${c.unit} (Limit ${c.limit.toFixed(2)}) — ${c.detail}`),
    '',
    DISCLAIMER_TR
  ].join('\n');

  return {
    driveType: 'strainwave',
    isTandem: false,
    zf, zc, m, w0, ha, hf, t, cupL, toothW,
    totalRatio,
    shorteningRatio_K1: minorClr_mm,
    r0, rCircPitch, rWallOut, rWallIn,
    camMajorR, camMinorR, ballR,
    backlashTarget_arcmin,
    nominalBacklash_arcmin: backlashTarget_arcmin,
    backlashLinear_mm,
    flexContactBiasRad,
    discSteel, shaftSteel, motorMount: mm,
    bearingRows, materialRows, boltHousing, verdict, verdictReasons,
    housingOuterR,
    commonHousingOuterR: housingOuterR,
    housingBoltCircleR: boltCircleR,
    commonBoltCircleR: boltCircleR,
    baseT, flexZ0, flexZ1, toothZ0, circZ0, circZ1, coverZ0, coverT, totalHeight_mm,
    checks,
    bom,
    report
  };
}

export function buildStrainWaveAssembly(inp, r) {
  const outerCircle = circle2D(0, 0, r.housingOuterR, 96, true);
  const casingBolts = casingBoltHoles(inp, r.housingBoltCircleR, false);
  const mBolts = motorBoltHoles(r.motorMount, false);

  const flexGearProfile = strainWaveFlexTooth2D(r.zf, r.r0, r.ha, r.hf, true, r.backlashLinear_mm);
  const circCavity = strainWaveCircSplineCavity2D(r.zc, r.rCircPitch, r.ha, r.hf, false, r.backlashLinear_mm);
  const camOuterProfile = ellipseLoop2D(r.camMajorR, r.camMinorR, 72, true);

  // 01 Circular Spline
  const pCirc = {
    fileSlug: '01_circular_spline',
    displayName: '01 Sabit Ic Disli (Circular Spline)',
    material: r.discSteel.name,
    colorHex: 0x3f5570,
    opacity: 0.82,
    assembledOffset: { x: 0, y: 0, z: 0 },
    explodeZ: 12,
    animGroup: 0,
    faces: [],
    triangles: []
  };
  addPrism(pCirc, { outer: outerCircle, holes: [circCavity, ...casingBolts] }, r.circZ0, r.circZ1);

  // 02 Flexspline Cup (stacked watertight mesh + live 3D elastic deformation metadata!)
  const pFlex = {
    fileSlug: '02_flexspline_cup',
    displayName: '02 Esnek Disli Kap (Flexspline)',
    material: r.discSteel.name,
    colorHex: 0x0284c7,
    opacity: 1.0,
    assembledOffset: { x: 0, y: 0, z: 0 },
    explodeZ: 0,
    animGroup: 2,
    animMeta: { type: 'flexspline', zf: r.zf, w0: r.w0, zMin: r.flexZ0, zMax: r.flexZ1, toothZ0: r.toothZ0 },
    faces: [],
    triangles: []
  };
  const skirtSegs = Math.max(96, r.zf);
  const pilotR = Math.max(3.0, Math.min(r.rWallIn - 3.5, inp.inputShaftDia_mm * 0.5 + 1.5));
  const flgH = 3.0;
  const wallOutLoop = circle2D(0, 0, r.rWallOut, skirtSegs, true);
  const wallInHole = circle2D(0, 0, r.rWallIn, skirtSegs, false);
  const pilotHole = circle2D(0, 0, pilotR, 36, false);

  addCapFace(pFlex, { outer: wallOutLoop, holes: [pilotHole] }, r.flexZ0, false);
  addSideWall(pFlex, pilotHole, r.flexZ0, r.flexZ0 + flgH, false);
  addCapFace(pFlex, { outer: ensureWinding([...wallInHole], true), holes: [pilotHole] }, r.flexZ0 + flgH, true);

  const nOutSlices = 5;
  for (let s = 0; s < nOutSlices; s++) {
    const za = r.flexZ0 + ((r.toothZ0 - r.flexZ0) * s) / nOutSlices;
    const zb = r.flexZ0 + ((r.toothZ0 - r.flexZ0) * (s + 1)) / nOutSlices;
    addSideWall(pFlex, wallOutLoop, za, zb, true);
  }
  addCapFace(pFlex, { outer: flexGearProfile, holes: [ensureWinding([...wallOutLoop], false)] }, r.toothZ0, true);
  const nToothSlices = 2;
  for (let s = 0; s < nToothSlices; s++) {
    const za = r.toothZ0 + ((r.flexZ1 - r.toothZ0) * s) / nToothSlices;
    const zb = r.toothZ0 + ((r.flexZ1 - r.toothZ0) * (s + 1)) / nToothSlices;
    addSideWall(pFlex, flexGearProfile, za, zb, true);
  }
  const nInSlices = 6;
  for (let s = 0; s < nInSlices; s++) {
    const za = r.flexZ0 + flgH + ((r.flexZ1 - (r.flexZ0 + flgH)) * s) / nInSlices;
    const zb = r.flexZ0 + flgH + ((r.flexZ1 - (r.flexZ0 + flgH)) * (s + 1)) / nInSlices;
    addSideWall(pFlex, wallInHole, za, zb, false);
  }
  addCapFace(pFlex, { outer: flexGearProfile, holes: [wallInHole] }, r.flexZ1, true);

  // 03 Wave Generator Elliptical Cam (single watertight stepped shell)
  const pCam = {
    fileSlug: '03_wave_generator_cam',
    displayName: '03 Dalga Ureteci (Eliptik Kam)',
    material: r.shaftSteel.name,
    colorHex: 0xd97706,
    opacity: 1.0,
    assembledOffset: { x: 0, y: 0, z: 0 },
    explodeZ: 24,
    animGroup: 1,
    animMeta: { type: 'wavegen' },
    faces: [],
    triangles: []
  };
  const boreLoop = dShaftCircle2D(0, 0, inp.inputShaftDia_mm * 0.5, 0.4, 32, false);
  const shaftCollar = circle2D(0, 0, Math.min(r.camMinorR - 0.5, inp.inputShaftDia_mm * 0.5 + 3.0), 36, true);
  addCapFace(pCam, { outer: shaftCollar, holes: [boreLoop] }, 1.5, false);
  addSideWall(pCam, shaftCollar, 1.5, r.toothZ0, true);
  addSideWall(pCam, boreLoop, 1.5, r.flexZ1, false);
  addCapFace(pCam, { outer: camOuterProfile, holes: [ensureWinding([...shaftCollar], false)] }, r.toothZ0, true);
  addSideWall(pCam, camOuterProfile, r.toothZ0, r.flexZ1, true);
  addCapFace(pCam, { outer: camOuterProfile, holes: [boreLoop] }, r.flexZ1, true);

  // 04 Flex Bearing Balls around elliptical track
  const pBalls = {
    fileSlug: '04_wave_gen_bearing',
    displayName: '04 Esnek Rulman Bilyalari',
    material: '100Cr6 Celik',
    colorHex: 0x94a3b8,
    opacity: 0.95,
    assembledOffset: { x: 0, y: 0, z: 0 },
    explodeZ: 18,
    animGroup: 3,
    animMeta: { type: 'wavegen_balls' },
    subParts: [],
    faces: [],
    triangles: []
  };
  const nBalls = 18;
  const ballR = r.ballR || Math.max(0.7, Math.min(1.25, (r.rWallIn - r.camMajorR) * 0.42));
  const ballMidRx = r.camMajorR + ballR + 0.08, ballMidRy = r.camMinorR + ballR + 0.08;
  const zb0 = r.toothZ0 + 0.8, zb1 = r.flexZ1 - 0.8;
  const protoBall = { faces: [], triangles: [] };
  addPrism(protoBall, { outer: circle2D(0, 0, ballR, 14, true), holes: [] }, 0, zb1 - zb0);
  for (let bIdx = 0; bIdx < nBalls; bIdx++) {
    const a = (2.0 * Math.PI * bIdx) / nBalls;
    const bx = ballMidRx * Math.cos(a), by = ballMidRy * Math.sin(a);
    pBalls.subParts.push({
      triangles: protoBall.triangles,
      ballIndex: bIdx,
      nBalls,
      rx: ballMidRx,
      ry: ballMidRy,
      z0: zb0
    });
    const xf = pt => ({ x: pt.x + bx, y: pt.y + by, z: pt.z + zb0 });
    for (const [ta, tb, tc] of protoBall.triangles) pBalls.triangles.push([xf(ta), xf(tb), xf(tc)]);
    for (const f of protoBall.faces) {
      pBalls.faces.push({ normal: f.normal, outer: f.outer.map(xf), holes: [] });
    }
  }

  // 05 Motor Housing Base (single watertight stepped shell)
  const pBase = {
    fileSlug: '05_housing_base',
    displayName: '05 Motor Taban Govdesi',
    material: r.discSteel.name,
    colorHex: 0x556e8c,
    opacity: 0.82,
    assembledOffset: { x: 0, y: 0, z: 0 },
    explodeZ: -26,
    animGroup: 0,
    faces: [],
    triangles: []
  };
  const basePilot = circle2D(0, 0, r.motorMount.pilotDia_mm * 0.5 + 0.2, 48, false);
  const cupCavity = circle2D(0, 0, r.rWallOut + 1.8, 72, false);
  addCapFace(pBase, { outer: outerCircle, holes: [basePilot, ...mBolts, ...casingBolts] }, 0, false);
  addSideWall(pBase, outerCircle, 0, r.circZ0, true);
  for (const cb of casingBolts) addSideWall(pBase, cb, 0, r.circZ0, false);
  addSideWall(pBase, basePilot, 0, r.baseT, false);
  for (const mb of mBolts) addSideWall(pBase, mb, 0, r.baseT, false);
  addCapFace(pBase, { outer: ensureWinding([...cupCavity], true), holes: [basePilot, ...mBolts] }, r.baseT, true);
  addSideWall(pBase, cupCavity, r.baseT, r.circZ0, false);
  addCapFace(pBase, { outer: outerCircle, holes: [cupCavity, ...casingBolts] }, r.circZ0, true);

  // 06 Top Output Cover
  const pCover = {
    fileSlug: '06_output_cover',
    displayName: '06 Ust Kapak Flansi',
    material: r.discSteel.name,
    colorHex: 0x64748b,
    opacity: 0.72,
    assembledOffset: { x: 0, y: 0, z: r.coverZ0 },
    explodeZ: 34,
    animGroup: 0,
    faces: [],
    triangles: []
  };
  const coverBore = circle2D(0, 0, r.r0 - 2.0, 64, false);
  addPrism(pCover, { outer: outerCircle, holes: [coverBore, ...casingBolts] }, 0, r.coverT);

  // DXF files
  const dxfAsm = dxfHeader([['CIRCULAR_SPLINE', 7], ['FLEXSPLINE', 5], ['WAVE_GENERATOR', 2]]);
  dxfCircle(dxfAsm, 'CIRCULAR_SPLINE', 0, 0, r.housingOuterR);
  dxfPoly(dxfAsm, 'CIRCULAR_SPLINE', circCavity.map(p => p.x), circCavity.map(p => p.y));
  dxfPoly(dxfAsm, 'FLEXSPLINE', flexGearProfile.map(p => p.x), flexGearProfile.map(p => p.y));
  dxfPoly(dxfAsm, 'WAVE_GENERATOR', camOuterProfile.map(p => p.x), camOuterProfile.map(p => p.y));
  dxfAsm.push('0\nENDSEC\n0\nEOF\n');

  const dxfFlex = dxfHeader([['FLEX_TEETH', 5], ['WALL_IN', 8]]);
  dxfPoly(dxfFlex, 'FLEX_TEETH', flexGearProfile.map(p => p.x), flexGearProfile.map(p => p.y));
  dxfCircle(dxfFlex, 'WALL_IN', 0, 0, r.rWallIn);
  dxfFlex.push('0\nENDSEC\n0\nEOF\n');

  const dxfWave = dxfHeader([['WAVE_CAM', 2], ['BORE', 1]]);
  dxfPoly(dxfWave, 'WAVE_CAM', camOuterProfile.map(p => p.x), camOuterProfile.map(p => p.y));
  dxfCircle(dxfWave, 'BORE', 0, 0, inp.inputShaftDia_mm * 0.5);
  dxfWave.push('0\nENDSEC\n0\nEOF\n');

  return {
    driveType: 'strainwave',
    input: inp,
    result: r,
    parts: [pBase, pCirc, pFlex, pBalls, pCam, pCover],
    dxfFiles: [
      { name: '00_assembly_2d.dxf', data: dxfAsm.join('') },
      { name: '02_flexspline_rim.dxf', data: dxfFlex.join('') },
      { name: '03_wave_generator.dxf', data: dxfWave.join('') }
    ]
  };
}

export function drawStrainWave2D(ctx, inp, r, w, h, phi, zoom, pan, opts) {
  const cx = w * 0.5 + pan.x;
  const cy = h * 0.5 + pan.y;
  const sc = (Math.min(w, h) * 0.43 / (r.housingOuterR + 6)) * zoom;
  const tx = (x, y) => [cx + x * sc, cy - y * sc];

  if (opts.showHousing) {
    ctx.strokeStyle = '#334155';
    ctx.fillStyle = 'rgba(100, 116, 139, 0.14)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r.housingOuterR * sc, 0, 2 * Math.PI);
    ctx.stroke();

    const circ = strainWaveCircSplineCavity2D(r.zc, r.rCircPitch, r.ha, r.hf, false);
    ctx.beginPath();
    circ.forEach((p, idx) => {
      const [px, py] = tx(p.x, p.y);
      if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const thetaOut = (-2.0 * phi) / r.zf;

  // Live elastically deforming Flexspline
  if (opts.showDisc1) {
    const nSample = Math.max(240, r.zf * 4);
    const flexStep = (2.0 * Math.PI) / r.zf;
    ctx.fillStyle = 'rgba(2, 132, 199, 0.22)';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    for (let i = 0; i < nSample; i++) {
      const worldTh = (2.0 * Math.PI * i) / nSample;
      const bodyTh = worldTh - thetaOut;
      const u = (((bodyTh % flexStep) + flexStep) % flexStep) / flexStep - 0.5;
      const absU = Math.abs(u);
      let profOffset = -r.hf;
      if (absU < 0.14) profOffset = r.ha;
      else if (absU < 0.30) {
        const blend = (0.30 - absU) / (0.30 - 0.14);
        profOffset = -r.hf + (r.ha + r.hf) * blend;
      }
      const rad = r.r0 + profOffset + r.w0 * Math.cos(2.0 * (worldTh - phi));
      const [px, py] = tx(rad * Math.cos(worldTh), rad * Math.sin(worldTh));
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const worldTh = (2.0 * Math.PI * i) / 120;
      const rad = r.rWallIn + r.w0 * Math.cos(2.0 * (worldTh - phi));
      const [px, py] = tx(rad * Math.cos(worldTh), rad * Math.sin(worldTh));
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // Orbiting Wave Generator Balls & Elliptical Cam
  if (opts.showDisc2) {
    const cam = ellipseLoop2D(r.camMajorR, r.camMinorR, 72, true);
    const cp = Math.cos(phi), sp = Math.sin(phi);
    ctx.fillStyle = 'rgba(217, 119, 6, 0.32)';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    cam.forEach((p, idx) => {
      const [px, py] = tx(cp * p.x - sp * p.y, sp * p.x + cp * p.y);
      if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const [mx0, my0] = tx(-r.camMajorR * cp, -r.camMajorR * sp);
    const [mx1, my1] = tx(r.camMajorR * cp, r.camMajorR * sp);
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(mx0, my0);
    ctx.lineTo(mx1, my1);
    ctx.stroke();

    const nBalls = 18;
    const ballR = r.ballR || Math.max(0.7, Math.min(1.25, (r.rWallIn - r.camMajorR) * 0.42));
    const brx = r.camMajorR + ballR + 0.08, bry = r.camMinorR + ballR + 0.08;
    ctx.fillStyle = '#64748b';
    for (let bIdx = 0; bIdx < nBalls; bIdx++) {
      const a = (2.0 * Math.PI * bIdx) / nBalls + 0.5 * phi;
      const lx = brx * Math.cos(a - phi), ly = bry * Math.sin(a - phi);
      const wx = cp * lx - sp * ly, wy = sp * lx + cp * ly;
      const [bx, by] = tx(wx, wy);
      ctx.beginPath();
      ctx.arc(bx, by, ballR * sc, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  // Engagement lobes & radial thrust vectors at the 2 major-axis zones
  if (opts.showForces) {
    for (const offset of [0, Math.PI]) {
      const ang = phi + offset;
      const [x0, y0] = tx((r.r0 - 2) * Math.cos(ang), (r.r0 - 2) * Math.sin(ang));
      const [x1, y1] = tx((r.r0 + 8) * Math.cos(ang), (r.r0 + 8) * Math.sin(ang));
      ctx.strokeStyle = '#dc2626';
      ctx.fillStyle = '#dc2626';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      const dAng = Math.atan2(y1 - y0, x1 - x0);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - 7 * Math.cos(dAng - 0.4), y1 - 7 * Math.sin(dAng - 0.4));
      ctx.lineTo(x1 - 7 * Math.cos(dAng + 0.4), y1 - 7 * Math.sin(dAng + 0.4));
      ctx.closePath();
      ctx.fill();
    }
  }

  return { phiDeg: ((phi * 180 / Math.PI) % 1080 + 1080) % 1080, thetaOutDeg: (thetaOut * 180) / Math.PI };
}
