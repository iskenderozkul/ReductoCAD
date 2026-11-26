import { CATALOG, DISCLAIMER_TR, PRESETS, computeDesign } from './engine.js';
import {
  buildAssembly,
  buildFullPackageEntries,
  buildZip,
  exportAssemblyDxf,
  exportAssemblyStep,
  exportAssemblyStl,
  exportBomCsv,
  exportCarrierDxf,
  exportCoverDxf,
  exportDiscDxf,
  exportHousingBaseDxf,
  exportPartStep,
  exportStlBinary,
  scallopedRing2D
} from './cad.js';
import { Viewer3D } from './viewer3d.js';

const $ = id => document.getElementById(id);

let currentInp = { ...PRESETS.nema17 };
let currentCalc = null;
let currentAsm = null;
let viewer3d = null;

// 2D Animation & View State
let anim2dOn = false;
let phi2d = 0;
let speed2d = 1.0;
let dir2d = 1;
let zoom2d = 1.0;
let pan2d = { x: 0, y: 0 };
let dragging2d = false;
let dragLast2d = { x: 0, y: 0 };

function downloadBlob(filename, data, mime = 'application/octet-stream') {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function populateSelects() {
  const cboPreset = $('cboPreset');
  for (const p of Object.values(PRESETS)) {
    const opt = document.createElement('option');
    opt.value = p.key;
    opt.textContent = p.presetName;
    cboPreset.appendChild(opt);
  }

  for (const id of ['discSteelName', 'shaftSteelName']) {
    const sel = $(id);
    for (const m of CATALOG.materials) {
      const opt = document.createElement('option');
      opt.value = m.name;
      opt.textContent = m.name;
      sel.appendChild(opt);
    }
  }

  const mmSel = $('motorMountName');
  for (const mm of CATALOG.motorMounts) {
    const opt = document.createElement('option');
    opt.value = mm.name;
    opt.textContent = mm.name;
    mmSel.appendChild(opt);
  }

  for (const id of [
    'rollerBearingName', 'centerBearingName', 'outputBearingName',
    'interstageBearingName', 'stage2CenterBearingName'
  ]) {
    const sel = $(id);
    for (const b of CATALOG.ballBearings) {
      const opt = document.createElement('option');
      opt.value = b.designation;
      opt.textContent = `${b.designation} (Ø${b.bore}x${b.od}x${b.width} C=${b.c_kN}kN)`;
      sel.appendChild(opt);
    }
  }
}

function loadInputToForm(inp) {
  currentInp = { ...inp };
  $('torqueOut_Nm').value = inp.torqueOut_Nm;
  $('n1_rpm').value = inp.n1_rpm;
  $('lifeHours').value = inp.lifeHours;
  $('safety').value = inp.safety;
  $('appFactor').value = inp.appFactor;
  $('discSteelName').value = inp.discSteelName;
  $('shaftSteelName').value = inp.shaftSteelName;

  $('pins').value = inp.pins;
  $('toothDiff').value = String(inp.toothDiff);
  $('ringPitchRadius_mm').value = inp.ringPitchRadius_mm;
  $('eccentricity_mm').value = inp.eccentricity_mm;
  $('useBearingRollers').checked = inp.useBearingRollers;
  $('ringPinDia_mm').value = inp.ringPinDia_mm;
  $('profileClearance_mm').value = inp.profileClearance_mm;

  $('dualDisc').checked = inp.dualDisc;
  $('discWidth_mm').value = inp.discWidth_mm;
  $('spacerWidth_mm').value = inp.spacerWidth_mm;
  $('outputPinCount').value = inp.outputPinCount;
  $('outputPinDia_mm').value = inp.outputPinDia_mm;
  $('outputPitchRadius_mm').value = inp.outputPitchRadius_mm;
  $('outputHoleClearance_mm').value = inp.outputHoleClearance_mm;

  $('motorMountName').value = inp.motorMountName;
  $('inputShaftDia_mm').value = inp.inputShaftDia_mm;
  $('housingWall_mm').value = inp.housingWall_mm;
  $('baseThickness_mm').value = inp.baseThickness_mm;
  $('coverThickness_mm').value = inp.coverThickness_mm;
  $('housingBoltCount').value = inp.housingBoltCount;
  $('autoBearings').checked = inp.autoBearings;
  $('rollerBearingName').value = inp.rollerBearingName;
  $('centerBearingName').value = inp.centerBearingName;
  $('outputBearingName').value = inp.outputBearingName;

  // Tandem Stage 2 fields
  $('tandemMode').checked = !!inp.tandemMode;
  $('stage2Pins').value = inp.stage2Pins ?? 16;
  $('stage2ToothDiff').value = String(inp.stage2ToothDiff ?? 1);
  $('stage2Rw').value = inp.stage2Rw ?? 48;
  $('stage2Ecc').value = inp.stage2Ecc ?? 1.5;
  $('stage2RingPinDia').value = inp.stage2RingPinDia ?? 8;
  $('stage2DualDisc').checked = inp.stage2DualDisc !== false;
  $('stage2DiscWidth').value = inp.stage2DiscWidth ?? 7;
  $('stage2SpacerWidth').value = inp.stage2SpacerWidth ?? 2;
  $('stage2OutPinCount').value = inp.stage2OutPinCount ?? 6;
  $('stage2OutPinDia').value = inp.stage2OutPinDia ?? 10;
  $('stage2OutPitchR').value = inp.stage2OutPitchR ?? 29;
  $('interstageBearingName').value = inp.interstageBearingName || '6806-2RS';
  $('stage2CenterBearingName').value = inp.stage2CenterBearingName || '6804-2RS';
  toggleTandemFields();
}

function toggleTandemFields() {
  const on = $('tandemMode').checked;
  $('tandemFields').style.opacity = on ? '1' : '0.45';
  $('tandemFields').style.pointerEvents = on ? 'auto' : 'none';
  $('sel2dStageWrap').style.display = on ? 'inline-flex' : 'none';
}

function readFormToInput() {
  const num = (id, fallback) => {
    const v = parseFloat($(id).value);
    return Number.isFinite(v) ? v : fallback;
  };
  currentInp.torqueOut_Nm = num('torqueOut_Nm', 12);
  currentInp.n1_rpm = num('n1_rpm', 300);
  currentInp.lifeHours = num('lifeHours', 10000);
  currentInp.safety = num('safety', 1.5);
  currentInp.appFactor = num('appFactor', 1.5);
  currentInp.discSteelName = $('discSteelName').value;
  currentInp.shaftSteelName = $('shaftSteelName').value;

  currentInp.pins = Math.max(6, Math.round(num('pins', 30)));
  currentInp.toothDiff = parseInt($('toothDiff').value, 10) || 1;
  currentInp.ringPitchRadius_mm = num('ringPitchRadius_mm', 35);
  currentInp.eccentricity_mm = num('eccentricity_mm', 1.0);
  currentInp.useBearingRollers = $('useBearingRollers').checked;
  currentInp.ringPinDia_mm = num('ringPinDia_mm', 5.0);
  currentInp.profileClearance_mm = num('profileClearance_mm', 0.05);

  currentInp.dualDisc = $('dualDisc').checked;
  currentInp.discWidth_mm = num('discWidth_mm', 5.0);
  currentInp.spacerWidth_mm = num('spacerWidth_mm', 1.5);
  currentInp.outputPinCount = Math.max(3, Math.round(num('outputPinCount', 6)));
  currentInp.outputPinDia_mm = num('outputPinDia_mm', 8.0);
  currentInp.outputPitchRadius_mm = num('outputPitchRadius_mm', 22.0);
  currentInp.outputHoleClearance_mm = num('outputHoleClearance_mm', 0.05);

  currentInp.motorMountName = $('motorMountName').value;
  currentInp.inputShaftDia_mm = num('inputShaftDia_mm', 5.0);
  currentInp.housingWall_mm = num('housingWall_mm', 6.0);
  currentInp.baseThickness_mm = num('baseThickness_mm', 8.0);
  currentInp.coverThickness_mm = num('coverThickness_mm', 9.0);
  currentInp.housingBoltCount = Math.max(4, Math.round(num('housingBoltCount', 6)));
  currentInp.autoBearings = $('autoBearings').checked;
  currentInp.rollerBearingName = $('rollerBearingName').value;
  currentInp.centerBearingName = $('centerBearingName').value;
  currentInp.outputBearingName = $('outputBearingName').value;

  currentInp.tandemMode = $('tandemMode').checked;
  currentInp.stage2Pins = Math.max(6, Math.round(num('stage2Pins', 16)));
  currentInp.stage2ToothDiff = parseInt($('stage2ToothDiff').value, 10) || 1;
  currentInp.stage2Rw = num('stage2Rw', 48);
  currentInp.stage2Ecc = num('stage2Ecc', 1.5);
  currentInp.stage2RingPinDia = num('stage2RingPinDia', 8);
  currentInp.stage2DualDisc = $('stage2DualDisc').checked;
  currentInp.stage2DiscWidth = num('stage2DiscWidth', 7);
  currentInp.stage2SpacerWidth = num('stage2SpacerWidth', 2);
  currentInp.stage2OutPinCount = Math.max(3, Math.round(num('stage2OutPinCount', 6)));
  currentInp.stage2OutPinDia = num('stage2OutPinDia', 10);
  currentInp.stage2OutPitchR = num('stage2OutPitchR', 29);
  currentInp.interstageBearingName = $('interstageBearingName').value;
  currentInp.stage2CenterBearingName = $('stage2CenterBearingName').value;
}

function recalculate() {
  readFormToInput();
  currentCalc = computeDesign(currentInp);
  currentInp = currentCalc.input;
  if (currentInp.autoBearings) {
    $('rollerBearingName').value = currentInp.rollerBearingName;
    $('centerBearingName').value = currentInp.centerBearingName;
    $('outputBearingName').value = currentInp.outputBearingName;
  }
  currentAsm = buildAssembly(currentInp, currentCalc.result);

  renderOutputs();
  if (viewer3d) viewer3d.loadAssembly(currentAsm);
  draw2D();
}

function renderOutputs() {
  const r = currentCalc.result;
  const bad = r.checks.filter(c => !c.ok).length;

  const status = $('statusBox');
  status.className = 'status-box ' + (bad === 0 ? 'ok' : 'err');
  status.textContent = bad === 0
    ? `ONAYLANDI — ${r.isTandem ? 'Tandem ' : ''}Tahvil ${r.totalRatio.toFixed(1)}:1 | Kasa Ø${(2 * r.housingOuterR).toFixed(1)} x ${r.totalHeight_mm.toFixed(1)} mm`
    : `${bad} KONTROL HATALI — Kontroller sekmesini inceleyin.`;

  $('kpiStrip').innerHTML =
    `<span>${r.isTandem ? 'Tandem Tahvil' : 'Tahvil'}: <b>${r.totalRatio.toFixed(1)}:1</b></span>` +
    `<span>Parca: <b>${currentAsm.parts.length}</b></span>` +
    `<span>K1: <b>${r.shorteningRatio_K1.toFixed(3)}</b></span>` +
    `<span>Kasa: <b>Ø${(2 * r.housingOuterR).toFixed(1)}×${r.totalHeight_mm.toFixed(1)} mm</b></span>`;

  const drawer = $('partsList');
  drawer.innerHTML = '';
  for (const p of currentAsm.parts) {
    const item = document.createElement('div');
    item.className = 'part-item';
    const hex = '#' + p.colorHex.toString(16).padStart(6, '0');
    item.innerHTML = `
      <div class="part-item-top">
        <input type="checkbox" checked data-vis="${p.fileSlug}">
        <span class="part-swatch" style="background:${hex}"></span>
        <span>${p.displayName}</span>
      </div>
      <div class="part-actions">
        <button data-stl="${p.fileSlug}">STL</button>
        <button data-step="${p.fileSlug}">STEP</button>
      </div>
    `;
    item.querySelector('[data-vis]').addEventListener('change', e => viewer3d?.setPartVisible(p.fileSlug, e.target.checked));
    item.querySelector('[data-stl]').addEventListener('click', () => downloadBlob(`${p.fileSlug}.stl`, exportStlBinary(p.triangles, p.fileSlug)));
    item.querySelector('[data-step]').addEventListener('click', () => downloadBlob(`${p.fileSlug}.step`, exportPartStep(p), 'text/plain'));
    drawer.appendChild(item);
  }

  $('checksBody').innerHTML = r.checks.map(c => `
    <tr>
      <td class="${c.ok ? 'badge-ok' : 'badge-err'}">${c.ok ? 'OK' : 'HATA'}</td>
      <td>${c.name}</td>
      <td>${c.value.toFixed(3)} ${c.unit}</td>
      <td>${c.limit.toFixed(3)} ${c.unit}</td>
      <td>${c.detail}</td>
    </tr>
  `).join('');

  $('bomBody').innerHTML = r.bom.map(b => `
    <tr>
      <td>${b.itemNo}</td>
      <td>${b.partName}</td>
      <td>${b.qty}</td>
      <td>${b.material}</td>
      <td>${b.dimensions}</td>
    </tr>
  `).join('');

  $('reportBox').textContent = r.report;

  const dlGrid = $('dlGrid');
  dlGrid.innerHTML = '';
  const addDl = (label, fn) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = fn;
    dlGrid.appendChild(b);
  };
  addDl('00_full_assembly.stl', () => downloadBlob('00_full_assembly.stl', exportAssemblyStl(currentAsm)));
  addDl('00_full_assembly.step', () => downloadBlob('00_full_assembly.step', exportAssemblyStep(currentAsm), 'text/plain'));
  addDl('00_assembly_2d.dxf', () => downloadBlob('00_assembly_2d.dxf', exportAssemblyDxf(currentInp, r.isTandem ? r.stage2 : r), 'text/plain'));
  addDl('03_cycloidal_disc_1.dxf', () => downloadBlob('03_cycloidal_disc_1.dxf', exportDiscDxf(currentInp, r.isTandem ? r.stage1 : r, false), 'text/plain'));
  if (currentInp.dualDisc) addDl('04_cycloidal_disc_2.dxf', () => downloadBlob('04_cycloidal_disc_2.dxf', exportDiscDxf(currentInp, r.isTandem ? r.stage1 : r, true), 'text/plain'));
  if (r.isTandem) {
    addDl('13_stage2_disc_1.dxf', () => downloadBlob('13_stage2_disc_1.dxf', exportDiscDxf(r.inp2, r.stage2, false), 'text/plain'));
    if (currentInp.stage2DualDisc) addDl('14_stage2_disc_2.dxf', () => downloadBlob('14_stage2_disc_2.dxf', exportDiscDxf(r.inp2, r.stage2, true), 'text/plain'));
  }
  addDl('01_housing_base.dxf', () => downloadBlob('01_housing_base.dxf', exportHousingBaseDxf(currentInp, r.isTandem ? r.stage1 : r), 'text/plain'));
  addDl('08_housing_cover.dxf', () => downloadBlob('08_housing_cover.dxf', exportCoverDxf(currentInp, r.isTandem ? r.stage2 : r, r.commonHousingOuterR, r.commonBoltCircleR), 'text/plain'));
  addDl('07_output_carrier.dxf', () => downloadBlob('07_output_carrier.dxf', exportCarrierDxf(r.isTandem ? r.inp2 : currentInp, r.isTandem ? r.stage2 : r), 'text/plain'));
  addDl('bom.csv', () => downloadBlob('bom.csv', exportBomCsv(r), 'text/csv'));
  addDl('report.txt', () => downloadBlob('report.txt', r.report, 'text/plain'));
}

function drawStage2D(ctx, stageInp, stageRes, centerX, centerY, sc, phiCam, labelPrefix) {
  const tx = (x, y) => [centerX + x * sc, centerY - y * sc];
  const outerR = currentCalc.result.commonHousingOuterR || stageRes.housingOuterR;

  if ($('chk2dHousing').checked) {
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, outerR * sc, 0, 2 * Math.PI);
    ctx.stroke();

    const wallInR = Math.max(stageRes.tipRadius + stageRes.e + 0.5, stageRes.rw - 0.15 * stageRes.rp);
    const scPts = scallopedRing2D(stageRes.rw, stageRes.rp + 0.25, stageRes.zp, wallInR, true);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    scPts.forEach((p, idx) => {
      const [px, py] = tx(p.x, p.y);
      if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.stroke();

    for (let j = 0; j < stageRes.zp; j++) {
      const a = (2 * Math.PI * j) / stageRes.zp;
      const [px, py] = tx(stageRes.rw * Math.cos(a), stageRes.rw * Math.sin(a));
      ctx.fillStyle = 'rgba(59, 130, 246, 0.28)';
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(px, py, stageRes.rp * sc, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  }

  const rot = (-phiCam * stageRes.toothDiff) / stageRes.zc;
  const cr = Math.cos(rot), sr = Math.sin(rot);
  const camx = stageRes.e * Math.cos(phiCam), camy = stageRes.e * Math.sin(phiCam);

  const drawDisc = (pxArr, pyArr, holes, dx, dy, fill, stroke, dashed) => {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    if (dashed) ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let i = 0; i < pxArr.length; i++) {
      const [wx, wy] = tx(cr * pxArr[i] - sr * pyArr[i] + dx, sr * pxArr[i] + cr * pyArr[i] + dy);
      if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const [bx, by] = tx(dx, dy);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, by, stageRes.boreRadius * sc, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();

    for (const hl of holes) {
      const [hx, hy] = tx(cr * hl.cx - sr * hl.cy + dx, sr * hl.cx + cr * hl.cy + dy);
      ctx.beginPath();
      ctx.arc(hx, hy, hl.r * sc, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  };

  if ($('chk2dDisc2').checked && stageInp.dualDisc) {
    drawDisc(stageRes.disc2ProfileX, stageRes.disc2ProfileY, stageRes.disc2Holes, -camx, -camy, 'rgba(34, 197, 94, 0.22)', '#15803d', true);
  }
  if ($('chk2dDisc1').checked) {
    drawDisc(stageRes.profileX, stageRes.profileY, stageRes.disc1Holes, camx, camy, 'rgba(234, 179, 8, 0.28)', '#0f172a', false);
  }
  if ($('chk2dOutPins').checked) {
    ctx.fillStyle = 'rgba(220, 38, 38, 0.65)';
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 1.3;
    for (let m = 0; m < stageInp.outputPinCount; m++) {
      const a = (2 * Math.PI * m) / stageInp.outputPinCount + rot;
      const [ox, oy] = tx(stageInp.outputPitchRadius_mm * Math.cos(a), stageInp.outputPitchRadius_mm * Math.sin(a));
      ctx.beginPath();
      ctx.arc(ox, oy, (stageInp.outputPinDia_mm * 0.5) * sc, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Active Contact Force Vectors on loaded ring pins (approx forward half-circle relative to cam velocity)
  if ($('chk2dForces').checked) {
    const tangAng = phiCam + (dir2d >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
    const txDir = Math.cos(tangAng), tyDir = Math.sin(tangAng);
    ctx.strokeStyle = '#dc2626';
    ctx.fillStyle = '#dc2626';
    ctx.lineWidth = 1.8;
    for (let j = 0; j < stageRes.zp; j++) {
      const a = (2 * Math.PI * j) / stageRes.zp;
      const rx = Math.cos(a), ry = Math.sin(a);
      // Pin compression alignment with eccentric velocity tangent
      const load = rx * txDir + ry * tyDir;
      if (load <= 0.12) continue;
      const lenMm = (3.5 + 8.5 * load);
      const px0 = stageRes.rw * rx, py0 = stageRes.rw * ry;
      const px1 = px0 - rx * lenMm, py1 = py0 - ry * lenMm;
      const [sx0, sy0] = tx(px0, py0);
      const [sx1, sy1] = tx(px1, py1);
      ctx.beginPath();
      ctx.moveTo(sx0, sy0);
      ctx.lineTo(sx1, sy1);
      ctx.stroke();
      const ang = Math.atan2(sy1 - sy0, sx1 - sx0);
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx1 - 6 * Math.cos(ang - 0.4), sy1 - 6 * Math.sin(ang - 0.4));
      ctx.lineTo(sx1 - 6 * Math.cos(ang + 0.4), sy1 - 6 * Math.sin(ang + 0.4));
      ctx.closePath();
      ctx.fill();
    }
  }

  // Eccentric crank arm
  const [dcx, dcy] = tx(camx, camy);
  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(centerX, centerY);
  ctx.lineTo(dcx, dcy);
  ctx.stroke();
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.arc(dcx, dcy, 3.5, 0, 2 * Math.PI);
  ctx.fill();

  if (labelPrefix) {
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px Segoe UI, sans-serif';
    ctx.fillText(labelPrefix, centerX - outerR * sc, centerY - outerR * sc - 8);
  }
}

function draw2D() {
  if (!currentCalc) return;
  const canvas = $('canvas2d');
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(300, Math.floor(rect.width));
  const h = Math.max(300, Math.floor(rect.height));
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const r = currentCalc.result;
  const inp = currentCalc.input;
  const outerR = r.commonHousingOuterR || r.housingOuterR;
  const extent = outerR + 6.0;
  const mode = r.isTandem ? $('sel2dStage').value : 's1';

  const phi1 = phi2d;
  const r1 = r.isTandem ? r.stage1 : r;
  const rot1 = (-r1.toothDiff * phi1) / r1.zc;

  if (r.isTandem && mode === 'both') {
    const sc = (Math.min(w * 0.48, h) * 0.42 / extent) * zoom2d;
    const gap = Math.max(outerR * sc * 2.15, w * 0.46);
    const cy = h * 0.5 + pan2d.y;
    drawStage2D(ctx, inp, r1, w * 0.5 - gap * 0.5 + pan2d.x, cy, sc, phi1, `KADEME 1 (i1=${r1.stageRatio}:1)`);
    drawStage2D(ctx, r.inp2, r.stage2, w * 0.5 + gap * 0.5 + pan2d.x, cy, sc, rot1, `KADEME 2 (i2=${r.stage2.stageRatio}:1)`);
  } else if (r.isTandem && mode === 's2') {
    const sc = (Math.min(w, h) * 0.44 / extent) * zoom2d;
    drawStage2D(ctx, r.inp2, r.stage2, w * 0.5 + pan2d.x, h * 0.5 + pan2d.y, sc, rot1, `KADEME 2 (i2=${r.stage2.stageRatio}:1)`);
  } else {
    const sc = (Math.min(w, h) * 0.44 / extent) * zoom2d;
    drawStage2D(ctx, inp, r1, w * 0.5 + pan2d.x, h * 0.5 + pan2d.y, sc, phi1, r.isTandem ? `KADEME 1 (i1=${r1.stageRatio}:1)` : '');
  }

  // Disclaimer watermark
  ctx.fillStyle = 'rgba(180, 83, 9, 0.72)';
  ctx.font = '11px Segoe UI, sans-serif';
  ctx.fillText('UYARI: Egitim ve on tasarim amaclidir; uretim/kullanim sorumlulugu kabul edilmez.', 12, 18);

  const deg = (((phi1 * 180) / Math.PI) % 1080 + 1080) % 1080;
  const scrub = $('rngPhi2d');
  if (scrub && document.activeElement !== scrub) scrub.value = Math.round(deg);
  $('lblPhi2d').textContent = `${Math.round(deg)}°`;

  const theta1Deg = (rot1 * 180) / Math.PI;
  const thetaOutDeg = r.isTandem ? ((-r.stage2.toothDiff * rot1) / r.stage2.zc * 180) / Math.PI : theta1Deg;
  $('hud2d').textContent =
    `phi=${deg.toFixed(0)}° | theta1=${theta1Deg.toFixed(2)}° | theta_out=${thetaOutDeg.toFixed(2)}° | ` +
    `Tahvil=${r.totalRatio.toFixed(1)}:1 | Zoom=${zoom2d.toFixed(2)}x`;
}

function tick2d() {
  if (anim2dOn) {
    phi2d += 0.04 * speed2d * dir2d;
    draw2D();
  }
  requestAnimationFrame(tick2d);
}

function setupEvents() {
  document.querySelectorAll('.side-tabs button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.side-tabs button').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      $(btn.dataset.tab).classList.add('active');
    });
  });

  document.querySelectorAll('.view-tabs button.vtab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.view-tabs button.vtab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.view-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      $(btn.dataset.view).classList.add('active');
      if (btn.dataset.view === 'view3d') viewer3d?.resize();
      if (btn.dataset.view === 'view2d') draw2D();
    });
  });

  $('cboPreset').addEventListener('change', e => {
    const p = PRESETS[e.target.value];
    if (p) { loadInputToForm(p); recalculate(); }
  });

  $('tandemMode').addEventListener('change', () => { toggleTandemFields(); recalculate(); });

  $('motorMountName').addEventListener('change', e => {
    const mm = CATALOG.findMotorMount(e.target.value);
    $('inputShaftDia_mm').value = mm.shaftDia_mm;
  });

  $('btnCalc').addEventListener('click', recalculate);
  $('btnSuggestRw').addEventListener('click', () => {
    const zp = parseFloat($('pins').value) || 30;
    const e = parseFloat($('eccentricity_mm').value) || 1.0;
    const k = parseInt($('toothDiff').value, 10) || 1;
    $('ringPitchRadius_mm').value = Math.round(((e * zp) / (k * 0.85)) * 10) / 10;
    recalculate();
  });
  $('btnAutoOut').addEventListener('click', () => {
    readFormToInput();
    currentInp.autoOutputLayout = true;
    const tmp = computeDesign({ ...currentInp, tandemMode: false });
    currentInp.autoOutputLayout = false;
    $('outputPitchRadius_mm').value = tmp.input.outputPitchRadius_mm;
    recalculate();
  });
  $('btnSuggestRw2').addEventListener('click', () => {
    const zp = parseFloat($('stage2Pins').value) || 16;
    const e = parseFloat($('stage2Ecc').value) || 1.5;
    const k = parseInt($('stage2ToothDiff').value, 10) || 1;
    $('stage2Rw').value = Math.round(((e * zp) / (k * 0.70)) * 10) / 10;
    recalculate();
  });

  $('btnDownloadZip').addEventListener('click', () => {
    if (!currentAsm) recalculate();
    const entries = buildFullPackageEntries(currentAsm);
    const zipBytes = buildZip(entries);
    const r = currentCalc.result;
    const slug = r.isTandem
      ? `cycloreducto_tandem_${r.totalRatio.toFixed(0)}to1`
      : `cycloreducto_Zp${r.zp}_e${r.e}_Rw${r.rw}`;
    downloadBlob(`${slug}.zip`, zipBytes, 'application/zip');
  });

  // 3D Toolbar
  $('rngExplode').addEventListener('input', e => {
    $('lblExplode').textContent = `${e.target.value}%`;
    viewer3d?.setExplode(Number(e.target.value));
  });
  $('rngSpeed3d').addEventListener('input', e => {
    const v = Number(e.target.value);
    $('lblSpeed3d').textContent = `${v.toFixed(1)}x`;
    viewer3d?.setSpeed(v);
  });
  $('btn3dDir').addEventListener('click', e => {
    const cur = e.target.dataset.dir === '-1' ? 1 : -1;
    e.target.dataset.dir = String(cur);
    e.target.textContent = cur > 0 ? 'Yon: CCW' : 'Yon: CW';
    viewer3d?.setDirection(cur);
  });
  $('btn3dReset').addEventListener('click', () => viewer3d?.resetPhi());
  $('btn3dXray').addEventListener('click', e => {
    e.target.classList.toggle('active');
    viewer3d?.setHousingXray(e.target.classList.contains('active'));
  });
  $('btn3dAnim').addEventListener('click', e => {
    e.target.classList.toggle('active');
    const on = e.target.classList.contains('active');
    e.target.textContent = on ? '■ Durdur' : '▶ 3B Calistir';
    viewer3d?.setAnimating(on);
  });
  $('btn3dIso').addEventListener('click', () => viewer3d?.setView('iso'));
  $('btn3dTop').addEventListener('click', () => viewer3d?.setView('top'));
  $('btn3dFront').addEventListener('click', () => viewer3d?.setView('front'));
  $('btn3dPng').addEventListener('click', () => {
    if (!viewer3d) return;
    const a = document.createElement('a');
    a.href = viewer3d.capturePng();
    a.download = 'cycloreducto_3d.png';
    a.click();
  });

  // 2D Animation Control Module
  $('btn2dAnim').addEventListener('click', e => {
    anim2dOn = !anim2dOn;
    e.target.classList.toggle('active', anim2dOn);
    e.target.textContent = anim2dOn ? '⏸ Duraklat' : '▶ Oynat';
  });
  $('btn2dStepBack').addEventListener('click', () => { anim2dOn = false; $('btn2dAnim').classList.remove('active'); $('btn2dAnim').textContent = '▶ Oynat'; phi2d -= (5 * Math.PI) / 180; draw2D(); });
  $('btn2dStepFwd').addEventListener('click', () => { anim2dOn = false; $('btn2dAnim').classList.remove('active'); $('btn2dAnim').textContent = '▶ Oynat'; phi2d += (5 * Math.PI) / 180; draw2D(); });
  $('btn2dReset').addEventListener('click', () => { phi2d = 0; draw2D(); });
  $('rngSpeed2d').addEventListener('input', e => {
    speed2d = Number(e.target.value);
    $('lblSpeed2d').textContent = `${speed2d.toFixed(1)}x`;
  });
  $('btn2dDir').addEventListener('click', e => {
    dir2d = -dir2d;
    e.target.textContent = dir2d > 0 ? 'Yon: CCW' : 'Yon: CW';
  });
  $('rngPhi2d').addEventListener('input', e => {
    anim2dOn = false;
    $('btn2dAnim').classList.remove('active');
    $('btn2dAnim').textContent = '▶ Oynat';
    phi2d = (Number(e.target.value) * Math.PI) / 180;
    draw2D();
  });
  $('btn2dFit').addEventListener('click', () => { zoom2d = 1.0; pan2d = { x: 0, y: 0 }; draw2D(); });
  $('sel2dStage').addEventListener('change', draw2D);

  for (const id of ['chk2dHousing', 'chk2dDisc1', 'chk2dDisc2', 'chk2dOutPins', 'chk2dForces']) {
    $(id).addEventListener('change', draw2D);
  }

  // 2D Zoom & Pan
  const c2d = $('canvas2d');
  c2d.addEventListener('wheel', e => {
    e.preventDefault();
    zoom2d = Math.min(8.0, Math.max(0.35, zoom2d * (e.deltaY < 0 ? 1.12 : 0.89)));
    draw2D();
  }, { passive: false });
  c2d.addEventListener('mousedown', e => { dragging2d = true; dragLast2d = { x: e.clientX, y: e.clientY }; });
  window.addEventListener('mouseup', () => { dragging2d = false; });
  window.addEventListener('mousemove', e => {
    if (!dragging2d) return;
    pan2d.x += e.clientX - dragLast2d.x;
    pan2d.y += e.clientY - dragLast2d.y;
    dragLast2d = { x: e.clientX, y: e.clientY };
    draw2D();
  });
  window.addEventListener('resize', draw2D);

  // Disclaimer modal
  $('disclaimerText').textContent = DISCLAIMER_TR;
  $('btnShowDisclaimer').addEventListener('click', () => $('disclaimerModal').classList.add('open'));
  $('btnCloseDisclaimer').addEventListener('click', () => $('disclaimerModal').classList.remove('open'));
  $('disclaimerModal').addEventListener('click', e => {
    if (e.target === $('disclaimerModal')) $('disclaimerModal').classList.remove('open');
  });
}

function init() {
  populateSelects();
  loadInputToForm(PRESETS.nema17);
  setupEvents();
  try {
    viewer3d = new Viewer3D($('viewer3dContainer'));
  } catch (err) {
    $('viewer3dContainer').innerHTML = `<div style="padding:20px;color:#f87171">WebGL 3B Goruntuleyici baslatilamadi: ${err.message}. 2B Kesit ve tum STL/STEP/DXF indirmeleri aktif olarak calismaktadir.</div>`;
  }
  recalculate();
  requestAnimationFrame(tick2d);
}

init();
