import { CATALOG, PRESETS, computeDesign } from './engine.js';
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
let anim2dOn = false;
let phi2d = 0;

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

  for (const id of ['rollerBearingName', 'centerBearingName', 'outputBearingName']) {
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
    ? `ONAYLANDI — Tahvil ${r.stageRatio.toFixed(1)}:1 | Kasa Ø${(2 * r.housingOuterR).toFixed(1)} x ${r.totalHeight_mm.toFixed(1)} mm`
    : `${bad} KONTROL HATALI — Kontroller sekmesini inceleyin.`;

  $('kpiStrip').innerHTML =
    `<span>Tahvil: <b>${r.stageRatio.toFixed(1)}:1</b></span>` +
    `<span>K1: <b>${r.shorteningRatio_K1.toFixed(3)}</b></span>` +
    `<span>Disk1/2 Boşluk: <b>${r.disc1MinPinClearance_mm.toFixed(3)}/${r.disc2MinPinClearance_mm.toFixed(3)} mm</b></span>` +
    `<span>Kasa: <b>Ø${(2 * r.housingOuterR).toFixed(1)}×${r.totalHeight_mm.toFixed(1)} mm</b></span>`;

  // Parts drawer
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

  // Checks table
  const chkBody = $('checksBody');
  chkBody.innerHTML = r.checks.map(c => `
    <tr>
      <td class="${c.ok ? 'badge-ok' : 'badge-err'}">${c.ok ? 'OK' : 'HATA'}</td>
      <td>${c.name}</td>
      <td>${c.value.toFixed(3)} ${c.unit}</td>
      <td>${c.limit.toFixed(3)} ${c.unit}</td>
      <td>${c.detail}</td>
    </tr>
  `).join('');

  // BOM table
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

  // Individual quick downloads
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
  addDl('00_assembly_2d.dxf', () => downloadBlob('00_assembly_2d.dxf', exportAssemblyDxf(currentInp, r), 'text/plain'));
  addDl('03_cycloidal_disc_1.dxf', () => downloadBlob('03_cycloidal_disc_1.dxf', exportDiscDxf(currentInp, r, false), 'text/plain'));
  if (currentInp.dualDisc) addDl('04_cycloidal_disc_2.dxf', () => downloadBlob('04_cycloidal_disc_2.dxf', exportDiscDxf(currentInp, r, true), 'text/plain'));
  addDl('01_housing_base.dxf', () => downloadBlob('01_housing_base.dxf', exportHousingBaseDxf(currentInp, r), 'text/plain'));
  addDl('08_housing_cover.dxf', () => downloadBlob('08_housing_cover.dxf', exportCoverDxf(currentInp, r), 'text/plain'));
  addDl('07_output_carrier.dxf', () => downloadBlob('07_output_carrier.dxf', exportCarrierDxf(currentInp, r), 'text/plain'));
  addDl('bom.csv', () => downloadBlob('bom.csv', exportBomCsv(r), 'text/csv'));
  addDl('report.txt', () => downloadBlob('report.txt', r.report, 'text/plain'));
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
  const extent = r.housingOuterR + 4.0;
  const sc = (Math.min(w, h) * 0.45) / extent;
  const cx = w * 0.5, cy = h * 0.5;
  const tx = (x, y) => [cx + x * sc, cy - y * sc];

  if ($('chk2dHousing').checked) {
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r.housingOuterR * sc, 0, 2 * Math.PI);
    ctx.stroke();

    // Scalloped wall
    const wallInR = Math.max(r.tipRadius + r.e + 0.5, r.rw - 0.15 * r.rp);
    const scPts = scallopedRing2D(r.rw, r.rp + 0.25, r.zp, wallInR, true);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    scPts.forEach((p, idx) => {
      const [px, py] = tx(p.x, p.y);
      if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.stroke();

    // Ring pins
    for (let j = 0; j < r.zp; j++) {
      const a = (2 * Math.PI * j) / r.zp;
      const [px, py] = tx(r.rw * Math.cos(a), r.rw * Math.sin(a));
      ctx.fillStyle = 'rgba(59, 130, 246, 0.28)';
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(px, py, r.rp * sc, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  }

  const rot = (-phi2d * r.toothDiff) / r.zc;
  const cr = Math.cos(rot), sr = Math.sin(rot);
  const camx = r.e * Math.cos(phi2d), camy = r.e * Math.sin(phi2d);

  const drawDisc = (pxArr, pyArr, holes, dx, dy, fill, stroke, dashed) => {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    if (dashed) ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let i = 0; i < pxArr.length; i++) {
      const [wx, wy] = tx(cr * pxArr[i] - sr * pyArr[i] + dx, sr * pxArr[i] + cr * pyArr[i] + dy);
      if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center bore & output holes
    const [bx, by] = tx(dx, dy);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, by, r.boreRadius * sc, 0, 2 * Math.PI);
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

  if ($('chk2dDisc2').checked && inp.dualDisc) {
    drawDisc(r.disc2ProfileX, r.disc2ProfileY, r.disc2Holes, -camx, -camy, 'rgba(34, 197, 94, 0.22)', '#15803d', true);
  }
  if ($('chk2dDisc1').checked) {
    drawDisc(r.profileX, r.profileY, r.disc1Holes, camx, camy, 'rgba(234, 179, 8, 0.28)', '#0f172a', false);
  }
  if ($('chk2dOutPins').checked) {
    ctx.fillStyle = 'rgba(220, 38, 38, 0.65)';
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 1.4;
    for (let m = 0; m < inp.outputPinCount; m++) {
      const a = (2 * Math.PI * m) / inp.outputPinCount + rot;
      const [ox, oy] = tx(inp.outputPitchRadius_mm * Math.cos(a), inp.outputPitchRadius_mm * Math.sin(a));
      ctx.beginPath();
      ctx.arc(ox, oy, (inp.outputPinDia_mm * 0.5) * sc, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Eccentric crank arm
  const [dcx, dcy] = tx(camx, camy);
  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(dcx, dcy);
  ctx.stroke();
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.arc(dcx, dcy, 3.5, 0, 2 * Math.PI);
  ctx.fill();

  $('hud2d').textContent =
    `Zp=${r.zp} | Zc=${r.zc} | k=${r.toothDiff} | i=${r.stageRatio.toFixed(1)}:1 | Rw=${r.rw}mm | e=${r.e}mm | D_delik=${r.outputHoleDia_mm.toFixed(2)}mm | phi=${(phi2d % (2 * Math.PI)).toFixed(2)} rad`;
}

function tick2d() {
  if (anim2dOn) {
    phi2d += 0.045;
    if (phi2d > 1e5) phi2d = 0;
    draw2D();
  }
  requestAnimationFrame(tick2d);
}

function setupEvents() {
  // Sidebar tabs
  document.querySelectorAll('.side-tabs button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.side-tabs button').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      $(btn.dataset.tab).classList.add('active');
    });
  });

  // Main view tabs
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
    const tmp = computeDesign(currentInp);
    currentInp.autoOutputLayout = false;
    $('outputPitchRadius_mm').value = tmp.input.outputPitchRadius_mm;
    recalculate();
  });

  $('btnDownloadZip').addEventListener('click', () => {
    if (!currentAsm) recalculate();
    const entries = buildFullPackageEntries(currentAsm);
    const zipBytes = buildZip(entries);
    const slug = `cycloreducto_Zp${currentCalc.result.zp}_e${currentCalc.result.e}_Rw${currentCalc.result.rw}`;
    downloadBlob(`${slug}.zip`, zipBytes, 'application/zip');
  });

  // 3D toolbar
  $('rngExplode').addEventListener('input', e => {
    $('lblExplode').textContent = `${e.target.value}%`;
    viewer3d?.setExplode(Number(e.target.value));
  });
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

  // 2D toolbar
  $('btn2dAnim').addEventListener('click', e => {
    anim2dOn = !anim2dOn;
    e.target.classList.toggle('active', anim2dOn);
    e.target.textContent = anim2dOn ? '■ Durdur' : '▶ 2B Animasyon';
  });
  for (const id of ['chk2dHousing', 'chk2dDisc1', 'chk2dDisc2', 'chk2dOutPins']) {
    $(id).addEventListener('change', draw2D);
  }
  window.addEventListener('resize', draw2D);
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
