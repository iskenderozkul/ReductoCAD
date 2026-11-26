// CycloReducto 2.0 — Watertight 3D B-Rep Builder, Mesh Validator, Binary STL, STEP AP214, R12 DXF & Pure-JS ZIP
// Author: Dr. Iskender OZKUL (2026)

import { CATALOG } from './engine.js';

function cross2(o, a, b) {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

function signedArea2D(pts) {
  let a = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    a += p.x * q.y - q.x * p.y;
  }
  return a * 0.5;
}

function ensureWinding(pts, ccw) {
  const a = signedArea2D(pts);
  if ((ccw && a < 0) || (!ccw && a > 0)) pts.reverse();
  return pts;
}

function circle2D(cx, cy, r, segs, ccw) {
  const list = new Array(segs);
  for (let i = 0; i < segs; i++) {
    const a = ((ccw ? 1.0 : -1.0) * 2.0 * Math.PI * i) / segs;
    list[i] = { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  }
  return list;
}

function dShaftCircle2D(cx, cy, r, flatDepth, segs, ccw) {
  const list = new Array(segs);
  const xMax = r - flatDepth;
  for (let i = 0; i < segs; i++) {
    const a = ((ccw ? 1.0 : -1.0) * 2.0 * Math.PI * i) / segs;
    let x = r * Math.cos(a);
    const y = r * Math.sin(a);
    if (x > xMax) x = xMax;
    list[i] = { x: cx + x, y: cy + y };
  }
  return list;
}

export function scallopedRing2D(rw, rpPocket, zp, innerR, ccw) {
  innerR = Math.min(innerR, rw + rpPocket - 0.15);
  innerR = Math.max(innerR, rw - rpPocket + 0.15);
  let cosDt = (rw * rw + innerR * innerR - rpPocket * rpPocket) / (2.0 * rw * innerR);
  cosDt = Math.min(0.999, Math.max(-0.999, cosDt));
  const sector = (2.0 * Math.PI) / zp;
  const dtheta = Math.min(Math.acos(cosDt), sector * 0.46);
  const pts = [];
  const arcSegs = 20;
  const wallSegs = 5;

  for (let j = 0; j < zp; j++) {
    const aPin = j * sector;
    const px = rw * Math.cos(aPin), py = rw * Math.sin(aPin);
    const aStart = aPin - dtheta, aEnd = aPin + dtheta;
    const ang1 = Math.atan2(innerR * Math.sin(aStart) - py, innerR * Math.cos(aStart) - px);
    const ang2 = Math.atan2(innerR * Math.sin(aEnd) - py, innerR * Math.cos(aEnd) - px);
    let sweep = ang2 - ang1;
    while (sweep > Math.PI) sweep -= 2.0 * Math.PI;
    while (sweep < -Math.PI) sweep += 2.0 * Math.PI;
    const midAng = ang1 + sweep * 0.5;
    if (Math.pow(px + rpPocket * Math.cos(midAng), 2) + Math.pow(py + rpPocket * Math.sin(midAng), 2) < innerR * innerR) {
      sweep = sweep > 0 ? sweep - 2.0 * Math.PI : sweep + 2.0 * Math.PI;
    }
    for (let k = 0; k < arcSegs; k++) {
      const ang = ang1 + (sweep * k) / arcSegs;
      pts.push({ x: px + rpPocket * Math.cos(ang), y: py + rpPocket * Math.sin(ang) });
    }
    const nextStart = (j + 1) * sector - dtheta;
    for (let k = 0; k < wallSegs; k++) {
      const ang = aEnd + ((nextStart - aEnd) * k) / wallSegs;
      pts.push({ x: innerR * Math.cos(ang), y: innerR * Math.sin(ang) });
    }
  }
  return ensureWinding(pts, ccw);
}

function samePt2(a, b) {
  return Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;
}

function pointInTri2(p, a, b, c) {
  if (samePt2(p, a) || samePt2(p, b) || samePt2(p, c)) return false;
  return cross2(a, b, p) >= -1e-10 && cross2(b, c, p) >= -1e-10 && cross2(c, a, p) >= -1e-10;
}

function bridgeHole(outer, hole) {
  const n = outer.length, m = hole.length;
  let hIdx = 0;
  for (let i = 1; i < m; i++) {
    if (hole[i].x > hole[hIdx].x || (hole[i].x === hole[hIdx].x && hole[i].y > hole[hIdx].y)) hIdx = i;
  }
  const M = hole[hIdx];
  let bestX = Number.MAX_VALUE, bestEdge = -1, bestI = M;

  for (let i = 0; i < n; i++) {
    const a = outer[i], b = outer[(i + 1) % n];
    if ((a.y <= M.y && b.y > M.y) || (b.y <= M.y && a.y > M.y)) {
      const t = (M.y - a.y) / (b.y - a.y);
      const ix = a.x + t * (b.x - a.x);
      if (ix >= M.x - 1e-10 && ix < bestX) {
        bestX = ix;
        bestEdge = i;
        bestI = { x: ix, y: M.y };
      }
    }
  }

  let visIdx = 0;
  if (bestEdge < 0) {
    let minD2 = Number.MAX_VALUE;
    for (let i = 0; i < n; i++) {
      const d2 = (outer[i].x - M.x) ** 2 + (outer[i].y - M.y) ** 2;
      if (d2 < minD2) { minD2 = d2; visIdx = i; }
    }
  } else {
    const pA = outer[bestEdge], pB = outer[(bestEdge + 1) % n];
    visIdx = pA.x >= pB.x ? bestEdge : (bestEdge + 1) % n;
    const P = outer[visIdx];
    let tA = M, tB = bestI, tC = P;
    if (cross2(tA, tB, tC) < 0) [tB, tC] = [tC, tB];
    let bestCos = -2.0, reflexIdx = -1;
    for (let i = 0; i < n; i++) {
      if (i === visIdx) continue;
      const v = outer[i];
      if (v.x < M.x - 1e-10) continue;
      if (pointInTri2(v, tA, tB, tC)) {
        const len = Math.hypot(v.x - M.x, v.y - M.y);
        if (len < 1e-12) continue;
        const cosA = (v.x - M.x) / len;
        if (cosA > bestCos) { bestCos = cosA; reflexIdx = i; }
      }
    }
    if (reflexIdx >= 0) visIdx = reflexIdx;
  }

  const merged = [];
  for (let i = 0; i <= visIdx; i++) merged.push(outer[i]);
  for (let k = 0; k <= m; k++) merged.push(hole[(hIdx + k) % m]);
  for (let i = visIdx; i < n; i++) merged.push(outer[i]);
  return merged;
}

function earClip(pts) {
  const n = pts.length;
  const tris = [];
  if (n < 3) return tris;
  const idx = Array.from({ length: n }, (_, i) => i);
  let guard = 0, iCur = 0, relaxed = false;
  const maxGuard = n * n * 2;

  while (idx.length > 3 && guard < maxGuard) {
    guard++;
    const cnt = idx.length;
    iCur %= cnt;
    const prev = idx[(iCur - 1 + cnt) % cnt];
    const curr = idx[iCur];
    const next = idx[(iCur + 1) % cnt];
    const a = pts[prev], b = pts[curr], c = pts[next];
    const area2 = cross2(a, b, c);
    const convex = relaxed ? area2 >= -1e-9 : area2 > 1e-11;

    if (convex) {
      let containsAny = false;
      for (let k = 0; k < cnt; k++) {
        const vi = idx[k];
        if (vi === prev || vi === curr || vi === next) continue;
        if (pointInTri2(pts[vi], a, b, c)) { containsAny = true; break; }
      }
      if (!containsAny) {
        if (Math.abs(area2) > 1e-12) tris.push([prev, curr, next]);
        idx.splice(iCur, 1);
        relaxed = false;
        continue;
      }
    }
    iCur++;
    if (iCur >= cnt && !relaxed && guard > cnt * 2) relaxed = true;
  }

  if (idx.length === 3) {
    const a2 = cross2(pts[idx[0]], pts[idx[1]], pts[idx[2]]);
    if (Math.abs(a2) > 1e-12) tris.push([idx[0], idx[1], idx[2]]);
  }
  return tris;
}

function triangulate2D(poly) {
  let outer = ensureWinding([...poly.outer], true);
  const holes = poly.holes
    .map(h => ensureWinding([...h], false))
    .sort((a, b) => Math.max(...b.map(p => p.x)) - Math.max(...a.map(p => p.x)));
  for (const h of holes) outer = bridgeHole(outer, h);
  return { verts: outer, tris: earClip(outer) };
}

function pt3Sub(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
function pt3Add(a, b) { return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }; }
function pt3Dot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
function pt3Cross(a, b) {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}
function pt3Norm(a) {
  const l = Math.hypot(a.x, a.y, a.z);
  return l > 1e-12 ? { x: a.x / l, y: a.y / l, z: a.z / l } : { x: 0, y: 0, z: 1 };
}

function addCapFace(part, poly, z, topNormalPlusZ) {
  const outerCopy = ensureWinding([...poly.outer], topNormalPlusZ);
  const holesCopy = poly.holes.map(h => ensureWinding([...h], !topNormalPlusZ).map(p => ({ x: p.x, y: p.y, z })));
  part.faces.push({
    normal: { x: 0, y: 0, z: topNormalPlusZ ? 1 : -1 },
    outer: outerCopy.map(p => ({ x: p.x, y: p.y, z })),
    holes: holesCopy
  });
  const { verts, tris } = triangulate2D(poly);
  for (const [a, b, c] of tris) {
    const p0 = { x: verts[a].x, y: verts[a].y, z };
    const p1 = { x: verts[b].x, y: verts[b].y, z };
    const p2 = { x: verts[c].x, y: verts[c].y, z };
    part.triangles.push(topNormalPlusZ ? [p0, p1, p2] : [p0, p2, p1]);
  }
}

function addSideWall(part, loop, z0, z1, outwardFromCcwLoop) {
  const pts = ensureWinding([...loop], outwardFromCcwLoop);
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    const p00 = { x: pts[i].x, y: pts[i].y, z: z0 };
    const p10 = { x: pts[k].x, y: pts[k].y, z: z0 };
    const p11 = { x: pts[k].x, y: pts[k].y, z: z1 };
    const p01 = { x: pts[i].x, y: pts[i].y, z: z1 };
    const nrm = pt3Norm(pt3Cross(pt3Sub(p10, p00), pt3Sub(p11, p00)));
    part.faces.push({ normal: nrm, outer: [p00, p10, p11, p01], holes: [] });
    part.triangles.push([p00, p10, p11]);
    part.triangles.push([p00, p11, p01]);
  }
}

function addPrism(part, profile, z0, z1) {
  addCapFace(part, profile, z0, false);
  addCapFace(part, profile, z1, true);
  addSideWall(part, profile.outer, z0, z1, true);
  for (const h of profile.holes) addSideWall(part, h, z0, z1, false);
}

function motorBoltHoles(mm, ccw = false) {
  const holes = [];
  const r = mm.boltHoleDia_mm * 0.5;
  if (mm.isSquarePattern) {
    const half = mm.boltSpacing_mm * 0.5;
    for (const [x, y] of [[half, half], [-half, half], [-half, -half], [half, -half]]) {
      holes.push(circle2D(x, y, r, 20, ccw));
    }
  } else {
    const cnt = Math.max(3, mm.boltCount);
    const rad = mm.boltSpacing_mm * 0.5;
    for (let i = 0; i < cnt; i++) {
      const a = (2.0 * Math.PI * i) / cnt + Math.PI / cnt;
      holes.push(circle2D(rad * Math.cos(a), rad * Math.sin(a), r, 20, ccw));
    }
  }
  return holes;
}

function casingBoltHoles(inp, r, ccw = false) {
  const holes = [];
  const cnt = Math.max(4, Math.round(inp.housingBoltCount));
  const rad = r.housingBoltCircleR;
  const hr = inp.housingBoltDia_mm * 0.5;
  for (let i = 0; i < cnt; i++) {
    const a = (2.0 * Math.PI * i) / cnt + Math.PI / cnt;
    holes.push(circle2D(rad * Math.cos(a), rad * Math.sin(a), hr, 20, ccw));
  }
  return holes;
}

function scallopedHousingCavity(r, ccw) {
  const pocketR = r.rp + 0.25;
  const wallInR = Math.max(r.tipRadius + r.e + 0.5, r.rw - 0.15 * r.rp);
  return scallopedRing2D(r.rw, pocketR, r.zp, wallInR, ccw);
}

export function buildAssembly(inp, r) {
  const st = r.stackup;
  const boreSegs = 64, pinSegs = 24, outerSegs = 96;
  const parts = [];

  // 1. 01_housing_base
  const pBase = {
    fileSlug: '01_housing_base',
    displayName: '01 Alt Govde (Motor & Pim Kasasi)',
    material: r.discSteel.name,
    colorHex: 0x4b5f78, opacity: 0.85,
    assembledOffset: { x: 0, y: 0, z: 0 }, explodeZ: -28.0, animGroup: 0,
    faces: [], triangles: []
  };
  {
    const shaftClearR = Math.max(inp.inputShaftDia_mm * 0.5 + 1.2, 4.0);
    const pilotR = Math.max(shaftClearR + 1.0, r.motorMount.pilotDia_mm * 0.5 + 0.15);
    const pilotDepth = Math.min(r.motorMount.pilotDepth_mm, inp.baseThickness_mm * 0.35);
    const pinSocketDepth = Math.min(2.0, inp.baseThickness_mm * 0.3);
    const zSocketBot = st.baseZ1 - pinSocketDepth;

    const outerCircle = circle2D(0, 0, r.housingOuterR, outerSegs, true);
    const casingBolts = casingBoltHoles(inp, r, false);
    const motorBolts = motorBoltHoles(r.motorMount, false);
    const scallopedHole = scallopedHousingCavity(r, false);

    const pilotSeparate = pilotR > shaftClearR + 0.5 && pilotDepth > 0.2;
    const zPilotTop = pilotSeparate ? pilotDepth : 0.0;

    addSideWall(pBase, outerCircle, 0.0, st.housingTopZ, true);
    for (const cb of casingBolts) addSideWall(pBase, cb, 0.0, st.housingTopZ, false);
    for (const mb of motorBolts) addSideWall(pBase, mb, 0.0, st.baseZ1, false);

    addCapFace(pBase, { outer: [...outerCircle], holes: [circle2D(0, 0, pilotSeparate ? pilotR : shaftClearR, boreSegs, false), ...motorBolts, ...casingBolts] }, 0.0, false);

    if (pilotSeparate) {
      addSideWall(pBase, circle2D(0, 0, pilotR, boreSegs, false), 0.0, zPilotTop, false);
      addCapFace(pBase, { outer: circle2D(0, 0, pilotR, boreSegs, true), holes: [circle2D(0, 0, shaftClearR, boreSegs, false)] }, zPilotTop, false);
    }

    addSideWall(pBase, circle2D(0, 0, shaftClearR, boreSegs, false), zPilotTop, st.baseZ1, false);

    const maxMotorBoltOuter = r.motorMount.isSquarePattern
      ? r.motorMount.boltSpacing_mm * Math.SQRT2 * 0.5 + r.motorMount.boltHoleDia_mm * 0.5
      : r.motorMount.boltSpacing_mm * 0.5 + r.motorMount.boltHoleDia_mm * 0.5;
    const includeSockets = r.rw - r.rp - 0.5 > Math.max(shaftClearR, maxMotorBoltOuter) + 0.5;

    const pinSockets = [];
    if (includeSockets) {
      for (let j = 0; j < r.zp; j++) {
        const a = (2.0 * Math.PI * j) / r.zp;
        const sock = circle2D(r.rw * Math.cos(a), r.rw * Math.sin(a), r.rp + 0.05, pinSegs, false);
        pinSockets.push(sock);
        addSideWall(pBase, sock, zSocketBot, st.baseZ1, false);
        addCapFace(pBase, { outer: ensureWinding([...sock], true), holes: [] }, zSocketBot, true);
      }
    }

    addCapFace(pBase, {
      outer: ensureWinding([...scallopedHole], true),
      holes: [circle2D(0, 0, shaftClearR, boreSegs, false), ...motorBolts, ...pinSockets]
    }, st.baseZ1, true);

    addSideWall(pBase, scallopedHole, st.baseZ1, st.housingTopZ, false);
    addCapFace(pBase, { outer: [...outerCircle], holes: [scallopedHole, ...casingBolts] }, st.housingTopZ, true);
    parts.push(pBase);
  }

  // 2. 02_ring_pins
  const pPins = {
    fileSlug: '02_ring_pins',
    displayName: '02 Sabit Kasa Pimleri',
    material: inp.useBearingRollers ? r.rollerBearing.designation : 'DIN 6325 Sert Celik',
    colorHex: 0xb9c3d0, opacity: 1.0,
    assembledOffset: { x: 0, y: 0, z: 0 }, explodeZ: -14.0, animGroup: 0,
    faces: [], triangles: []
  };
  for (let j = 0; j < r.zp; j++) {
    const a = (2.0 * Math.PI * j) / r.zp;
    const cx = r.rw * Math.cos(a), cy = r.rw * Math.sin(a);
    const holes = inp.useBearingRollers ? [circle2D(cx, cy, r.rollerBearing.bore * 0.5, 16, false)] : [];
    addPrism(pPins, { outer: circle2D(cx, cy, r.rp, pinSegs, true), holes }, st.ringPinsZ0, st.ringPinsZ1);
  }
  parts.push(pPins);

  // 3. 03_cycloidal_disc_1
  const pDisc1 = {
    fileSlug: '03_cycloidal_disc_1',
    displayName: '03 Sikloidal Disk 1',
    material: r.discSteel.name,
    colorHex: 0xd7a546, opacity: 1.0,
    assembledOffset: { x: r.e, y: 0, z: st.disc1Z0 }, explodeZ: -6.0, animGroup: 2,
    faces: [], triangles: []
  };
  {
    const outer = ensureWinding(r.profileX.map((x, i) => ({ x, y: r.profileY[i] })), true);
    const holes = [circle2D(0, 0, r.boreRadius, boreSegs, false), ...r.disc1Holes.map(h => circle2D(h.cx, h.cy, h.r, 32, false))];
    addPrism(pDisc1, { outer, holes }, 0.0, inp.discWidth_mm);
    parts.push(pDisc1);
  }

  // 4 & 6. Dual Disc & Spacer
  if (inp.dualDisc) {
    const pDisc2 = {
      fileSlug: '04_cycloidal_disc_2',
      displayName: '04 Sikloidal Disk 2 (180° Faz)',
      material: r.discSteel.name,
      colorHex: 0x6eaf87, opacity: 1.0,
      assembledOffset: { x: -r.e, y: 0, z: st.disc2Z0 }, explodeZ: 8.0, animGroup: 3,
      faces: [], triangles: []
    };
    const outer2 = ensureWinding(r.disc2ProfileX.map((x, i) => ({ x, y: r.disc2ProfileY[i] })), true);
    const holes2 = [circle2D(0, 0, r.boreRadius, boreSegs, false), ...r.disc2Holes.map(h => circle2D(h.cx, h.cy, h.r, 32, false))];
    addPrism(pDisc2, { outer: outer2, holes: holes2 }, 0.0, inp.discWidth_mm);
    parts.push(pDisc2);

    const pSpacer = {
      fileSlug: '06_spacer_ring',
      displayName: '06 Ara Bilezik (Spacer)',
      material: 'Ck45 / Paslanmaz',
      colorHex: 0xaa8cc8, opacity: 1.0,
      assembledOffset: { x: 0, y: 0, z: st.spacerZ0 }, explodeZ: 1.0, animGroup: 0,
      faces: [], triangles: []
    };
    addPrism(pSpacer, {
      outer: circle2D(0, 0, r.centerBearing.od * 0.5 + 2.0, boreSegs, true),
      holes: [circle2D(0, 0, r.centerBearing.bore * 0.5 + r.e + 0.5, boreSegs, false)]
    }, 0.0, inp.spacerWidth_mm);
    parts.push(pSpacer);
  }

  // 5. 05_eccentric_shaft
  const pShaft = {
    fileSlug: '05_eccentric_shaft',
    displayName: '05 Eksantrik Giris Mili',
    material: r.shaftSteel.name,
    colorHex: 0xc87373, opacity: 1.0,
    assembledOffset: { x: 0, y: 0, z: 0 }, explodeZ: -19.0, animGroup: 1,
    faces: [], triangles: []
  };
  {
    const rCam = r.centerBearing.bore * 0.5;
    const rShaftBore = inp.inputShaftDia_mm * 0.5;
    const rCollar = rCam + r.e + 1.2;
    const rNeck = rCam - r.e - 0.15;
    const dFlat = inp.inputShaftDia_mm <= 6.5;
    const makeBore = ccw => dFlat ? dShaftCircle2D(0, 0, rShaftBore, 0.45, 36, ccw) : circle2D(0, 0, rShaftBore, 36, ccw);

    if (rNeck >= rShaftBore + 0.4) {
      const z0 = st.eccentricCollarZ0, z1 = st.disc1Z0, z2 = st.disc1Z1;
      const z3 = inp.dualDisc ? st.disc2Z0 : st.disc1Z1;
      const z4 = inp.dualDisc ? st.disc2Z1 : st.disc1Z1;
      const z5 = st.eccentricPilotZ1;
      const boreLoop = makeBore(false);
      addSideWall(pShaft, boreLoop, z0, z5, false);

      const collarOut = circle2D(0, 0, rCollar, 48, true);
      const cam1Out = circle2D(r.e, 0, rCam, 48, true);
      addCapFace(pShaft, { outer: collarOut, holes: [boreLoop] }, z0, false);
      addSideWall(pShaft, collarOut, z0, z1, true);
      addCapFace(pShaft, { outer: collarOut, holes: [ensureWinding([...cam1Out], false)] }, z1, true);

      addSideWall(pShaft, cam1Out, z1, z2, true);
      const neckOut = circle2D(0, 0, rNeck, 48, true);
      addCapFace(pShaft, { outer: cam1Out, holes: [ensureWinding([...neckOut], false)] }, z2, true);

      if (inp.dualDisc) {
        addSideWall(pShaft, neckOut, z2, z3, true);
        const cam2Out = circle2D(-r.e, 0, rCam, 48, true);
        addCapFace(pShaft, { outer: cam2Out, holes: [ensureWinding([...neckOut], false)] }, z3, false);
        addSideWall(pShaft, cam2Out, z3, z4, true);
        addCapFace(pShaft, { outer: cam2Out, holes: [ensureWinding([...neckOut], false)] }, z4, true);
        addSideWall(pShaft, neckOut, z4, z5, true);
        addCapFace(pShaft, { outer: neckOut, holes: [boreLoop] }, z5, true);
      } else {
        addSideWall(pShaft, neckOut, z2, z5, true);
        addCapFace(pShaft, { outer: neckOut, holes: [boreLoop] }, z5, true);
      }
    } else {
      addPrism(pShaft, { outer: circle2D(0, 0, rShaftBore + 1.0, 36, true), holes: [makeBore(false)] }, st.eccentricCollarZ0, st.eccentricPilotZ1);
      addPrism(pShaft, { outer: circle2D(r.e, 0, rCam, 48, true), holes: [makeBore(false)] }, st.disc1Z0, st.disc1Z1);
      if (inp.dualDisc) addPrism(pShaft, { outer: circle2D(-r.e, 0, rCam, 48, true), holes: [makeBore(false)] }, st.disc2Z0, st.disc2Z1);
    }
    parts.push(pShaft);
  }

  // 7. 07_output_carrier
  const pCarrier = {
    fileSlug: '07_output_carrier',
    displayName: '07 Cikis Tasiyici & Pimler',
    material: r.shaftSteel.name,
    colorHex: 0x6eb9c3, opacity: 1.0,
    assembledOffset: { x: 0, y: 0, z: 0 }, explodeZ: 19.0, animGroup: 4,
    faces: [], triangles: []
  };
  {
    const zPin0 = st.outputPinsZ0, zFlg0 = st.carrierFlangeZ0, zFlg1 = st.carrierFlangeZ1, zHub1 = st.outputHubZ1;
    const pinR = inp.outputPinDia_mm * 0.5;
    const hubR = Math.min(r.carrierFlangeR - 0.5, r.outputBearing.bore * 0.5);
    const centerPilotBoreR = Math.max(4.0, Math.min(hubR - 3.0, inp.inputShaftDia_mm * 0.5 + r.e + 1.5));

    const flangeOut = circle2D(0, 0, r.carrierFlangeR, 72, true);
    const hubOut = circle2D(0, 0, hubR, 64, true);
    const centerHole = circle2D(0, 0, centerPilotBoreR, 36, false);

    const outPinLoops = [];
    const nOut = Math.max(3, Math.round(inp.outputPinCount));
    for (let m = 0; m < nOut; m++) {
      const g = (2.0 * Math.PI * m) / nOut;
      const pLoop = circle2D(inp.outputPitchRadius_mm * Math.cos(g), inp.outputPitchRadius_mm * Math.sin(g), pinR, 28, true);
      outPinLoops.push(pLoop);
      addCapFace(pCarrier, { outer: pLoop, holes: [] }, zPin0, false);
      addSideWall(pCarrier, pLoop, zPin0, zFlg0, true);
    }

    addCapFace(pCarrier, { outer: flangeOut, holes: [centerHole, ...outPinLoops.map(pl => ensureWinding([...pl], false))] }, zFlg0, false);
    addSideWall(pCarrier, flangeOut, zFlg0, zFlg1, true);
    addCapFace(pCarrier, { outer: flangeOut, holes: [ensureWinding([...hubOut], false)] }, zFlg1, true);
    addSideWall(pCarrier, hubOut, zFlg1, zHub1, true);
    addSideWall(pCarrier, centerHole, zFlg0, zHub1, false);

    const mountBoltR = (centerPilotBoreR + hubR) * 0.5;
    const mountHoles = [];
    if (hubR - centerPilotBoreR >= 6.0 && zHub1 - zFlg1 > 2.5) {
      const zHoleBot = zFlg1 + 0.5;
      for (let k = 0; k < 4; k++) {
        const a = (2.0 * Math.PI * k) / 4.0 + Math.PI * 0.25;
        const mh = circle2D(mountBoltR * Math.cos(a), mountBoltR * Math.sin(a), 1.7, 16, false);
        mountHoles.push(mh);
        addSideWall(pCarrier, mh, zHoleBot, zHub1, false);
        addCapFace(pCarrier, { outer: ensureWinding([...mh], true), holes: [] }, zHoleBot, true);
      }
    }
    addCapFace(pCarrier, { outer: hubOut, holes: [centerHole, ...mountHoles] }, zHub1, true);
    parts.push(pCarrier);
  }

  // 8. 08_housing_cover
  const pCover = {
    fileSlug: '08_housing_cover',
    displayName: '08 Ust Kapak (Rulman Yatagi)',
    material: r.discSteel.name,
    colorHex: 0x556e8c, opacity: 0.70,
    assembledOffset: { x: 0, y: 0, z: st.coverZ0 }, explodeZ: 34.0, animGroup: 0,
    faces: [], triangles: []
  };
  {
    const hTotal = inp.coverThickness_mm;
    const hLip = st.coverLipHeight;
    const bearR = r.outputBearing.od * 0.5 + 0.05;
    const lipR = bearR - 1.5;
    const sockDepth = Math.min(st.ringPinsZ1 - st.housingTopZ, hTotal * 0.45);
    const hasPinSockets = sockDepth > 0.3 && (r.rw - r.rp - 0.3 > bearR + 0.3);

    const outerCircle = circle2D(0, 0, r.housingOuterR, outerSegs, true);
    const casingBolts = casingBoltHoles(inp, r, false);
    const lipHole = circle2D(0, 0, lipR, boreSegs, false);
    const bearHole = circle2D(0, 0, bearR, boreSegs, false);

    addSideWall(pCover, outerCircle, 0.0, hTotal, true);
    for (const cb of casingBolts) addSideWall(pCover, cb, 0.0, hTotal, false);

    const pinSockets = [];
    if (hasPinSockets) {
      for (let j = 0; j < r.zp; j++) {
        const a = (2.0 * Math.PI * j) / r.zp;
        const sock = circle2D(r.rw * Math.cos(a), r.rw * Math.sin(a), r.rp + 0.05, pinSegs, false);
        pinSockets.push(sock);
        addSideWall(pCover, sock, 0.0, sockDepth, false);
        addCapFace(pCover, { outer: ensureWinding([...sock], true), holes: [] }, sockDepth, false);
      }
    }
    addCapFace(pCover, { outer: outerCircle, holes: [lipHole, ...casingBolts, ...pinSockets] }, 0.0, false);
    addSideWall(pCover, lipHole, 0.0, hLip, false);
    addCapFace(pCover, { outer: ensureWinding([...bearHole], true), holes: [lipHole] }, hLip, true);
    addSideWall(pCover, bearHole, hLip, hTotal, false);
    addCapFace(pCover, { outer: outerCircle, holes: [bearHole, ...casingBolts] }, hTotal, true);
    parts.push(pCover);
  }

  // 9. 09_bearings
  const pBearings = {
    fileSlug: '09_bearings',
    displayName: '09 Rulmanlar (Eksantrik & Cikis)',
    material: `${r.centerBearing.designation} + ${r.outputBearing.designation}`,
    colorHex: 0x8c919b, opacity: 0.90,
    assembledOffset: { x: 0, y: 0, z: 0 }, explodeZ: 27.0, animGroup: 0,
    faces: [], triangles: []
  };
  addPrism(pBearings, {
    outer: circle2D(r.e, 0, r.centerBearing.od * 0.5, 48, true),
    holes: [circle2D(r.e, 0, r.centerBearing.bore * 0.5, 48, false)]
  }, st.disc1Z0, st.disc1Z1);
  if (inp.dualDisc) {
    addPrism(pBearings, {
      outer: circle2D(-r.e, 0, r.centerBearing.od * 0.5, 48, true),
      holes: [circle2D(-r.e, 0, r.centerBearing.bore * 0.5, 48, false)]
    }, st.disc2Z0, st.disc2Z1);
  }
  const obZ0 = st.coverZ0 + st.coverLipHeight;
  addPrism(pBearings, {
    outer: circle2D(0, 0, r.outputBearing.od * 0.5, 64, true),
    holes: [circle2D(0, 0, r.outputBearing.bore * 0.5, 64, false)]
  }, obZ0, obZ0 + r.outputBearing.width);
  parts.push(pBearings);

  return { input: inp, result: r, parts };
}

export function validateMesh(name, triangles) {
  const vertMap = new Map();
  const edgeCounts = new Map();
  let degen = 0, vol6 = 0;

  const qKey = p => `${Math.round(p.x * 1e5)},${Math.round(p.y * 1e5)},${Math.round(p.z * 1e5)}`;
  const getVert = p => {
    const k = qKey(p);
    let id = vertMap.get(k);
    if (id === undefined) { id = vertMap.size; vertMap.set(k, id); }
    return id;
  };
  const addEdge = (a, b) => {
    const k = a < b ? `${a}:${b}` : `${b}:${a}`;
    edgeCounts.set(k, (edgeCounts.get(k) || 0) + 1);
  };

  for (const [a, b, c] of triangles) {
    const cr = pt3Cross(pt3Sub(b, a), pt3Sub(c, a));
    if (Math.hypot(cr.x, cr.y, cr.z) < 1e-10) degen++;
    vol6 += pt3Dot(a, pt3Cross(b, c));
    const i0 = getVert(a), i1 = getVert(b), i2 = getVert(c);
    if (i0 === i1 || i1 === i2 || i2 === i0) { degen++; continue; }
    addEdge(i0, i1); addEdge(i1, i2); addEdge(i2, i0);
  }

  let openEdges = 0, nonManifoldEdges = 0;
  for (const c of edgeCounts.values()) {
    if (c === 1) openEdges++;
    else if (c !== 2) nonManifoldEdges++;
  }
  const signedVolume = vol6 / 6.0;
  return {
    name,
    triangleCount: triangles.length,
    openEdges,
    nonManifoldEdges,
    degenerateTriangles: degen,
    signedVolume,
    isWatertight: triangles.length > 0 && openEdges === 0 && nonManifoldEdges === 0 && degen === 0 && signedVolume > 0.01
  };
}

// =========================================================================
// Binary STL Exporter
// =========================================================================
export function exportStlBinary(triangles, headerText = 'CycloReducto 2.0') {
  const valid = [];
  for (const [a, b, c] of triangles) {
    const cr = pt3Cross(pt3Sub(b, a), pt3Sub(c, a));
    const len = Math.hypot(cr.x, cr.y, cr.z);
    if (len < 1e-12) continue;
    valid.push([a, b, c, { x: cr.x / len, y: cr.y / len, z: cr.z / len }]);
  }
  const buf = new ArrayBuffer(84 + valid.length * 50);
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < Math.min(headerText.length, 80); i++) bytes[i] = headerText.charCodeAt(i) & 0x7f;
  view.setUint32(80, valid.length, true);
  let off = 84;
  for (const [a, b, c, n] of valid) {
    view.setFloat32(off, n.x, true); view.setFloat32(off + 4, n.y, true); view.setFloat32(off + 8, n.z, true);
    view.setFloat32(off + 12, a.x, true); view.setFloat32(off + 16, a.y, true); view.setFloat32(off + 20, a.z, true);
    view.setFloat32(off + 24, b.x, true); view.setFloat32(off + 28, b.y, true); view.setFloat32(off + 32, b.z, true);
    view.setFloat32(off + 36, c.x, true); view.setFloat32(off + 40, c.y, true); view.setFloat32(off + 44, c.z, true);
    view.setUint16(off + 48, 0, true);
    off += 50;
  }
  return bytes;
}

export function exportAssemblyStl(asm) {
  const merged = [];
  for (const p of asm.parts) {
    const o = p.assembledOffset;
    for (const [a, b, c] of p.triangles) {
      merged.push([pt3Add(a, o), pt3Add(b, o), pt3Add(c, o)]);
    }
  }
  return exportStlBinary(merged, 'CycloReducto 2.0 Full Assembly');
}

// =========================================================================
// ISO-10303-21 STEP AP214 Exporter
// =========================================================================
function stepFmt(v) {
  if (Math.abs(v) < 1e-11) v = 0.0;
  return Number(v.toFixed(7)).toString();
}
function qKey3(p) { return `${Math.round(p.x * 1e5)},${Math.round(p.y * 1e5)},${Math.round(p.z * 1e5)}`; }
function perpUnit(n) {
  const t = Math.abs(n.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 };
  return pt3Norm(pt3Cross(t, n));
}

function splitConnectedShells(faces) {
  const n = faces.length;
  const vertToFaces = new Map();
  for (let fi = 0; fi < n; fi++) {
    const reg = loop => {
      for (const p of loop) {
        const k = qKey3(p);
        let arr = vertToFaces.get(k);
        if (!arr) { arr = []; vertToFaces.set(k, arr); }
        arr.push(fi);
      }
    };
    reg(faces[fi].outer);
    for (const h of faces[fi].holes) reg(h);
  }

  const visited = new Uint8Array(n);
  const comps = [];
  for (let i = 0; i < n; i++) {
    if (visited[i]) continue;
    visited[i] = 1;
    const q = [i];
    const comp = [];
    while (q.length > 0) {
      const cur = q.shift();
      comp.push(faces[cur]);
      const visitLoop = loop => {
        for (const p of loop) {
          const adj = vertToFaces.get(qKey3(p));
          if (!adj) continue;
          for (const nb of adj) {
            if (!visited[nb]) { visited[nb] = 1; q.push(nb); }
          }
        }
      };
      visitLoop(faces[cur].outer);
      for (const h of faces[cur].holes) visitLoop(h);
    }
    comps.push(comp);
  }
  return comps;
}

function writeStepCore(fileName, prodId, prodName, partEntries) {
  const cleanAscii = s => String(s).replace(/°/g, ' deg').replace(/[^\x20-\x7e]/g, '');
  fileName = cleanAscii(fileName);
  prodId = cleanAscii(prodId);
  prodName = cleanAscii(prodName);
  const lines = [
    'ISO-10303-21;',
    'HEADER;',
    `FILE_DESCRIPTION(('CycloReducto 2.0 - ${prodName}'),'2;1');`,
    `FILE_NAME('${fileName}','${new Date().toISOString().slice(0, 19)}',('Dr. Iskender OZKUL 2026'),('CycloReducto 2.0'),'CycloReducto 2.0','CycloReducto 2.0','');`,
    "FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 }'));",
    'ENDSEC;',
    'DATA;'
  ];
  let nextId = 10;
  const add = body => { const id = nextId++; lines.push(`#${id} = ${body};`); return id; };

  const appCtx = add("APPLICATION_CONTEXT('core data for automotive mechanical design processes')");
  add(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,#${appCtx})`);
  const prodCtx = add(`PRODUCT_CONTEXT('',#${appCtx},'mechanical')`);
  const prod = add(`PRODUCT('${prodId}','${prodName}','',(#${prodCtx}))`);
  const pdForm = add(`PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE('','',#${prod},.NOT_KNOWN.)`);
  const pdCtx = add(`PRODUCT_DEFINITION_CONTEXT('part definition',#${appCtx},'design')`);
  const pd = add(`PRODUCT_DEFINITION('design','',#${pdForm},#${pdCtx})`);
  const pds = add(`PRODUCT_DEFINITION_SHAPE('','',#${pd})`);

  const lenU = add('(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))');
  const angU = add('(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))');
  const solU = add('(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())');
  const unc = add(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-06),#${lenU},'distance_accuracy_value','confusion accuracy')`);
  const geoCtx = add(`(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#${unc}))GLOBAL_UNIT_ASSIGNED_CONTEXT((#${lenU},#${angU},#${solU}))REPRESENTATION_CONTEXT('ID1','3D'))`);

  const oPt = add("CARTESIAN_POINT('',(0.,0.,0.))");
  const zD = add("DIRECTION('',(0.,0.,1.))");
  const xD = add("DIRECTION('',(1.,0.,0.))");
  const rootAx = add(`AXIS2_PLACEMENT_3D('',#${oPt},#${zD},#${xD})`);

  const allBrepIds = [];
  for (const { part, offset } of partEntries) {
    const vertMap = new Map();
    const vpLookup = new Map();
    const edgeMap = new Map();

    const getVertex = raw => {
      const p = pt3Add(raw, offset);
      const k = qKey3(p);
      let vp = vertMap.get(k);
      if (vp !== undefined) return vp;
      const cp = add(`CARTESIAN_POINT('',(${stepFmt(p.x)},${stepFmt(p.y)},${stepFmt(p.z)}))`);
      vp = add(`VERTEX_POINT('',#${cp})`);
      vertMap.set(k, vp);
      vpLookup.set(vp, { cp, p });
      return vp;
    };

    const orientedEdge = (vpA, vpB) => {
      const key = vpA < vpB ? `${vpA}:${vpB}` : `${vpB}:${vpA}`;
      let ec = edgeMap.get(key);
      if (!ec) {
        const A = vpLookup.get(vpA), B = vpLookup.get(vpB);
        const d = pt3Norm(pt3Sub(B.p, A.p));
        const dir = add(`DIRECTION('',(${stepFmt(d.x)},${stepFmt(d.y)},${stepFmt(d.z)}))`);
        const vec = add(`VECTOR('',#${dir},1.)`);
        const line = add(`LINE('',#${A.cp},#${vec})`);
        const ecId = add(`EDGE_CURVE('',#${vpA},#${vpB},#${line},.T.)`);
        ec = { ecId, a: vpA };
        edgeMap.set(key, ec);
      }
      return add(`ORIENTED_EDGE('',*,*,#${ec.ecId},.${ec.a === vpA ? 'T' : 'F'}.)`);
    };

    const buildEdgeLoop = pts => {
      const vps = [];
      for (const p of pts) {
        const vp = getVertex(p);
        if (vps.length === 0 || vps[vps.length - 1] !== vp) vps.push(vp);
      }
      if (vps.length > 1 && vps[vps.length - 1] === vps[0]) vps.pop();
      const oes = [];
      for (let i = 0; i < vps.length; i++) {
        const a = vps[i], b = vps[(i + 1) % vps.length];
        if (a !== b) oes.push(orientedEdge(a, b));
      }
      return add(`EDGE_LOOP('',(${oes.map(x => '#' + x).join(',')}))`);
    };

    const shells = splitConnectedShells(part.faces);
    let shellIdx = 0;
    for (const shellFaces of shells) {
      shellIdx++;
      const faceIds = [];
      for (const f of shellFaces) {
        if (f.outer.length < 3) continue;
        const outerLoop = buildEdgeLoop(f.outer);
        const bounds = [add(`FACE_OUTER_BOUND('',#${outerLoop},.T.)`)];
        for (const h of f.holes) {
          if (h.length < 3) continue;
          bounds.push(add(`FACE_BOUND('',#${buildEdgeLoop(h)},.T.)`));
        }
        const origin = pt3Add(f.outer[0], offset);
        const n = pt3Norm(f.normal);
        const rDir = perpUnit(n);
        const oCp = add(`CARTESIAN_POINT('',(${stepFmt(origin.x)},${stepFmt(origin.y)},${stepFmt(origin.z)}))`);
        const nDir = add(`DIRECTION('',(${stepFmt(n.x)},${stepFmt(n.y)},${stepFmt(n.z)}))`);
        const xDir = add(`DIRECTION('',(${stepFmt(rDir.x)},${stepFmt(rDir.y)},${stepFmt(rDir.z)}))`);
        const ax = add(`AXIS2_PLACEMENT_3D('',#${oCp},#${nDir},#${xDir})`);
        const plane = add(`PLANE('',#${ax})`);
        faceIds.push(add(`ADVANCED_FACE('',(${bounds.map(x => '#' + x).join(',')}),#${plane},.T.)`));
      }
      if (faceIds.length === 0) continue;
      const cs = add(`CLOSED_SHELL('',(${faceIds.map(x => '#' + x).join(',')}))`);
      const bodyName = shells.length > 1 ? `${part.fileSlug}_${shellIdx}` : part.fileSlug;
      allBrepIds.push(add(`MANIFOLD_SOLID_BREP('${bodyName}',#${cs})`));
    }
  }

  const repItems = [rootAx, ...allBrepIds].map(x => '#' + x).join(',');
  const abr = add(`ADVANCED_BREP_SHAPE_REPRESENTATION('',(${repItems}),#${geoCtx})`);
  add(`SHAPE_DEFINITION_REPRESENTATION(#${pds},#${abr})`);
  lines.push('ENDSEC;', 'END-ISO-10303-21;', '');
  return lines.join('\n');
}

export function exportPartStep(part) {
  return writeStepCore(`${part.fileSlug}.step`, part.fileSlug, part.displayName, [{ part, offset: { x: 0, y: 0, z: 0 } }]);
}

export function exportAssemblyStep(asm) {
  return writeStepCore(
    '00_full_assembly.step',
    'cycloidal_assembly',
    'CycloReducto 2.0 Full Reducer Assembly',
    asm.parts.map(p => ({ part: p, offset: p.assembledOffset }))
  );
}

// =========================================================================
// Multi-Layer AutoCAD R12 DXF Exporters
// =========================================================================
function dxfF(v) { return Number(v.toFixed(6)).toString(); }
function dxfHeader(layers) {
  const out = ['0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n', `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n${layers.length}\n`];
  for (const [name, col] of layers) out.push(`0\nLAYER\n2\n${name}\n70\n0\n62\n${col}\n6\nCONTINUOUS\n`);
  out.push('0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n');
  return out;
}
function dxfCircle(out, layer, x, y, r) {
  out.push(`0\nCIRCLE\n8\n${layer}\n10\n${dxfF(x)}\n20\n${dxfF(y)}\n30\n0\n40\n${dxfF(r)}\n`);
}
function dxfLine(out, layer, x1, y1, x2, y2) {
  out.push(`0\nLINE\n8\n${layer}\n10\n${dxfF(x1)}\n20\n${dxfF(y1)}\n30\n0\n11\n${dxfF(x2)}\n21\n${dxfF(y2)}\n31\n0\n`);
}
function dxfPoly(out, layer, xs, ys) {
  out.push(`0\nPOLYLINE\n8\n${layer}\n66\n1\n70\n1\n`);
  for (let i = 0; i < xs.length; i++) out.push(`0\nVERTEX\n8\n${layer}\n10\n${dxfF(xs[i])}\n20\n${dxfF(ys[i])}\n`);
  out.push(`0\nSEQEND\n8\n${layer}\n`);
}

export function exportDiscDxf(inp, r, isDisc2) {
  const out = dxfHeader([['DISK_PROFILE', 7], ['CENTER_BORE', 1], ['OUTPUT_HOLES', 3], ['PITCH_CIRCLES', 8], ['CENTERLINES', 9]]);
  dxfPoly(out, 'DISK_PROFILE', isDisc2 ? r.disc2ProfileX : r.profileX, isDisc2 ? r.disc2ProfileY : r.profileY);
  dxfCircle(out, 'CENTER_BORE', 0, 0, r.boreRadius);
  dxfCircle(out, 'PITCH_CIRCLES', 0, 0, inp.outputPitchRadius_mm);
  for (const h of (isDisc2 ? r.disc2Holes : r.disc1Holes)) dxfCircle(out, 'OUTPUT_HOLES', h.cx, h.cy, h.r);
  const cross = r.tipRadius + 4.0;
  dxfLine(out, 'CENTERLINES', -cross, 0, cross, 0);
  dxfLine(out, 'CENTERLINES', 0, -cross, 0, cross);
  out.push('0\nENDSEC\n0\nEOF\n');
  return out.join('');
}

export function exportHousingBaseDxf(inp, r) {
  const out = dxfHeader([['HOUSING_OD', 7], ['SCALLOPED_WALL', 4], ['RING_PINS', 5], ['MOTOR_MOUNT', 2], ['CASING_BOLTS', 6], ['CENTER_BORE', 1]]);
  dxfCircle(out, 'HOUSING_OD', 0, 0, r.housingOuterR);
  const wallInR = Math.max(r.tipRadius + r.e + 0.5, r.rw - 0.15 * r.rp);
  const sc = scallopedRing2D(r.rw, r.rp + 0.25, r.zp, wallInR, true);
  dxfPoly(out, 'SCALLOPED_WALL', sc.map(p => p.x), sc.map(p => p.y));
  for (let j = 0; j < r.zp; j++) {
    const a = (2 * Math.PI * j) / r.zp;
    dxfCircle(out, 'RING_PINS', r.rw * Math.cos(a), r.rw * Math.sin(a), r.rp);
  }
  dxfCircle(out, 'CENTER_BORE', 0, 0, Math.max(inp.inputShaftDia_mm * 0.5 + 1.2, 4.0));
  dxfCircle(out, 'MOTOR_MOUNT', 0, 0, r.motorMount.pilotDia_mm * 0.5 + 0.15);
  for (const mh of motorBoltHoles(r.motorMount, false)) {
    const cx = mh.reduce((s, p) => s + p.x, 0) / mh.length;
    const cy = mh.reduce((s, p) => s + p.y, 0) / mh.length;
    dxfCircle(out, 'MOTOR_MOUNT', cx, cy, r.motorMount.boltHoleDia_mm * 0.5);
  }
  for (const cb of casingBoltHoles(inp, r, false)) {
    const cx = cb.reduce((s, p) => s + p.x, 0) / cb.length;
    const cy = cb.reduce((s, p) => s + p.y, 0) / cb.length;
    dxfCircle(out, 'CASING_BOLTS', cx, cy, inp.housingBoltDia_mm * 0.5);
  }
  out.push('0\nENDSEC\n0\nEOF\n');
  return out.join('');
}

export function exportCoverDxf(inp, r) {
  const out = dxfHeader([['HOUSING_OD', 7], ['OUTPUT_BEARING_SEAT', 3], ['RING_PIN_SOCKETS', 5], ['CASING_BOLTS', 6]]);
  dxfCircle(out, 'HOUSING_OD', 0, 0, r.housingOuterR);
  dxfCircle(out, 'OUTPUT_BEARING_SEAT', 0, 0, r.outputBearing.od * 0.5 + 0.05);
  dxfCircle(out, 'OUTPUT_BEARING_SEAT', 0, 0, r.outputBearing.od * 0.5 - 1.5);
  for (let j = 0; j < r.zp; j++) {
    const a = (2 * Math.PI * j) / r.zp;
    dxfCircle(out, 'RING_PIN_SOCKETS', r.rw * Math.cos(a), r.rw * Math.sin(a), r.rp + 0.05);
  }
  for (const cb of casingBoltHoles(inp, r, false)) {
    const cx = cb.reduce((s, p) => s + p.x, 0) / cb.length;
    const cy = cb.reduce((s, p) => s + p.y, 0) / cb.length;
    dxfCircle(out, 'CASING_BOLTS', cx, cy, inp.housingBoltDia_mm * 0.5);
  }
  out.push('0\nENDSEC\n0\nEOF\n');
  return out.join('');
}

export function exportCarrierDxf(inp, r) {
  const out = dxfHeader([['CARRIER_OD', 7], ['OUTPUT_PINS', 3], ['OUTPUT_MOUNT_BOLTS', 2], ['CENTER_BORE', 1]]);
  const hubR = Math.min(r.carrierFlangeR - 0.5, r.outputBearing.bore * 0.5);
  const centerPilotBoreR = Math.max(4.0, Math.min(hubR - 3.0, inp.inputShaftDia_mm * 0.5 + r.e + 1.5));
  dxfCircle(out, 'CARRIER_OD', 0, 0, r.carrierFlangeR);
  dxfCircle(out, 'CARRIER_OD', 0, 0, hubR);
  dxfCircle(out, 'CENTER_BORE', 0, 0, centerPilotBoreR);
  const nOut = Math.max(3, Math.round(inp.outputPinCount));
  for (let m = 0; m < nOut; m++) {
    const g = (2 * Math.PI * m) / nOut;
    dxfCircle(out, 'OUTPUT_PINS', inp.outputPitchRadius_mm * Math.cos(g), inp.outputPitchRadius_mm * Math.sin(g), inp.outputPinDia_mm * 0.5);
  }
  if (hubR - centerPilotBoreR >= 6.0) {
    const mr = (centerPilotBoreR + hubR) * 0.5;
    for (let k = 0; k < 4; k++) {
      const a = (2 * Math.PI * k) / 4 + Math.PI * 0.25;
      dxfCircle(out, 'OUTPUT_MOUNT_BOLTS', mr * Math.cos(a), mr * Math.sin(a), 1.7);
    }
  }
  out.push('0\nENDSEC\n0\nEOF\n');
  return out.join('');
}

export function exportAssemblyDxf(inp, r) {
  const out = dxfHeader([['HOUSING', 8], ['RING_PINS', 5], ['DISC_1', 2], ['DISC_2', 3], ['OUTPUT_PINS', 6], ['SHAFT', 1]]);
  dxfCircle(out, 'HOUSING', 0, 0, r.housingOuterR);
  for (let j = 0; j < r.zp; j++) {
    const a = (2 * Math.PI * j) / r.zp;
    dxfCircle(out, 'RING_PINS', r.rw * Math.cos(a), r.rw * Math.sin(a), r.rp);
  }
  dxfPoly(out, 'DISC_1', r.profileX.map(x => x + r.e), r.profileY);
  dxfCircle(out, 'DISC_1', r.e, 0, r.boreRadius);
  for (const h of r.disc1Holes) dxfCircle(out, 'DISC_1', h.cx + r.e, h.cy, h.r);
  if (inp.dualDisc) {
    dxfPoly(out, 'DISC_2', r.disc2ProfileX.map(x => x - r.e), r.disc2ProfileY);
    dxfCircle(out, 'DISC_2', -r.e, 0, r.boreRadius);
    for (const h of r.disc2Holes) dxfCircle(out, 'DISC_2', h.cx - r.e, h.cy, h.r);
  }
  for (let m = 0; m < inp.outputPinCount; m++) {
    const g = (2 * Math.PI * m) / inp.outputPinCount;
    dxfCircle(out, 'OUTPUT_PINS', inp.outputPitchRadius_mm * Math.cos(g), inp.outputPitchRadius_mm * Math.sin(g), inp.outputPinDia_mm * 0.5);
  }
  dxfCircle(out, 'SHAFT', 0, 0, inp.inputShaftDia_mm * 0.5);
  out.push('0\nENDSEC\n0\nEOF\n');
  return out.join('');
}

export function exportBomCsv(r) {
  const rows = ['ItemNo,PartName,Qty,StandardOrMaterial,Dimensions'];
  for (const b of r.bom) rows.push(`${b.itemNo},"${b.partName}",${b.qty},"${b.material}","${b.dimensions}"`);
  return rows.join('\n');
}

export function exportDesignJson(inp, r) {
  return JSON.stringify({
    preset: inp.presetName,
    performance: { torqueOut_Nm: inp.torqueOut_Nm, n1_rpm: inp.n1_rpm, lifeHours: inp.lifeHours, safety: inp.safety, appFactor: inp.appFactor },
    geometry: {
      zp: r.zp, zc: r.zc, toothDiff: r.toothDiff, stageRatio: r.stageRatio, rw: r.rw, e: r.e,
      ringPinDia: 2 * r.rp, dr: r.dr, shorteningRatio_K1: r.shorteningRatio_K1, ren: r.ren,
      maxAllowedRollerRadius: r.maxAllowedRollerRadius, tipRadius: r.tipRadius, rootRadius: r.rootRadius, boreRadius: r.boreRadius,
      dualDisc: inp.dualDisc, discWidth_mm: inp.discWidth_mm, spacerWidth_mm: inp.spacerWidth_mm,
      outputPinCount: inp.outputPinCount, outputPinDia_mm: inp.outputPinDia_mm, outputPitchRadius_mm: inp.outputPitchRadius_mm,
      outputHoleDia_mm: r.outputHoleDia_mm, housingOuterR: r.housingOuterR, totalHeight_mm: r.totalHeight_mm
    },
    kinematics: {
      verified: r.kinematicVerified,
      disc1MinPinClearance_mm: r.disc1MinPinClearance_mm,
      disc2MinPinClearance_mm: r.disc2MinPinClearance_mm,
      outputPinMinClearance_mm: r.outputPinMinClearance_mm
    }
  }, null, 2);
}

// =========================================================================
// Pure-JS Zero-Dependency ZIP Builder (STORE + IEEE 802.3 CRC32)
// =========================================================================
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildZip(entries) {
  const te = new TextEncoder();
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const { name, data } of entries) {
    const nameBytes = te.encode(name);
    const body = data instanceof Uint8Array ? data : te.encode(String(data));
    const crc = crc32(body);

    const lh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // STORE
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, body.length, true);
    lv.setUint32(22, body.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);

    const ch = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, body.length, true);
    cv.setUint32(24, body.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    ch.set(nameBytes, 46);

    localChunks.push(lh, body);
    centralChunks.push(ch);
    offset += lh.length + body.length;
  }

  const centralSize = centralChunks.reduce((s, c) => s + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  const totalSize = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalSize);
  let pos = 0;
  for (const c of localChunks) { out.set(c, pos); pos += c.length; }
  for (const c of centralChunks) { out.set(c, pos); pos += c.length; }
  out.set(eocd, pos);
  return out;
}

export function buildFullPackageEntries(asm) {
  const { input: inp, result: r, parts } = asm;
  const files = [];
  for (const p of parts) {
    files.push({ name: `stl/${p.fileSlug}.stl`, data: exportStlBinary(p.triangles, `CycloReducto 2.0 - ${p.fileSlug}`) });
    files.push({ name: `step/${p.fileSlug}.step`, data: exportPartStep(p) });
  }
  files.push({ name: 'stl/00_full_assembly.stl', data: exportAssemblyStl(asm) });
  files.push({ name: 'step/00_full_assembly.step', data: exportAssemblyStep(asm) });
  files.push({ name: 'dxf/03_cycloidal_disc_1.dxf', data: exportDiscDxf(inp, r, false) });
  if (inp.dualDisc) files.push({ name: 'dxf/04_cycloidal_disc_2.dxf', data: exportDiscDxf(inp, r, true) });
  files.push({ name: 'dxf/01_housing_base.dxf', data: exportHousingBaseDxf(inp, r) });
  files.push({ name: 'dxf/08_housing_cover.dxf', data: exportCoverDxf(inp, r) });
  files.push({ name: 'dxf/07_output_carrier.dxf', data: exportCarrierDxf(inp, r) });
  files.push({ name: 'dxf/00_assembly_2d.dxf', data: exportAssemblyDxf(inp, r) });
  files.push({ name: 'report.txt', data: r.report });
  files.push({ name: 'bom.csv', data: exportBomCsv(r) });
  files.push({ name: 'design_params.json', data: exportDesignJson(inp, r) });
  return files;
}
