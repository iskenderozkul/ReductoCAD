import {
  CATALOG,
  DISCLAIMER_TR,
  PRESETS,
  adaptOthersForIssue,
  autoFixGeometry,
  computeDesign,
  evaluateGeometryGuard,
  pickFittingRollerBearing,
  sizeByTorque
} from './engine.js?v=20261128d';
import {
  exportCadGuideTxt,
  exportFreeCadScript,
  exportFusion360Script,
  exportSolidWorks2020Macro,
  exportSolidWorksEquations
} from './parametric_cad.js?v=20261128d';
import {
  buildAssembly,
  buildFullPackageEntries,
  buildZip,
  estimatePartVolumeCm3,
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
} from './cad.js?v=20261128d';
import { buildRichReportHtml, exportStandaloneReportHtml } from './report_view.js?v=20261128d';
import { PLANETARY_PRESETS, buildPlanetaryAssembly, computePlanetary, drawPlanetary2D } from './drives/planetary.js?v=20261128d';
import { STRAINWAVE_PRESETS, buildStrainWaveAssembly, computeStrainWave, drawStrainWave2D } from './drives/strainwave.js?v=20261128d';
import { Viewer3D } from './viewer3d.js?v=20261128d';

const $ = id => document.getElementById(id);

let currentDrive = 'cycloidal';
let currentInp = { ...PRESETS.nema17 };
let currentCalc = null;
let currentAsm = null;
let currentGuard = { blocked: false, errors: [], warnings: [] };
let viewer3d = null;
let isDirty = false;
let isChecked = false;
let isBuilt = false;
let lastTorqueSummary = '';
let isDarkTheme = false;
let treeViewMode = 'parts'; // 'parts' | 'materials'
let partMaterialOverrides = new Map();
let lastTelemetry = { phiDeg: 0, theta1Deg: 0, thetaOutDeg: 0, ratio: 29, driveType: 'cycloidal', isTandem: false };

// 2D Animation & View State
let anim2dOn = false;
let phi2d = 0;
let speed2d = 1.5;
let dir2d = 1;
let zoom2d = 1.0;
let pan2d = { x: 0, y: 0 };
let dragging2d = false;
let dragLast2d = { x: 0, y: 0 };
let last2dTickMs = performance.now();

function presetsForDrive(drive) {
  if (drive === 'planetary') return Object.values(PLANETARY_PRESETS);
  if (drive === 'strainwave') return Object.values(STRAINWAVE_PRESETS);
  return Object.values(PRESETS);
}

function downloadBlob(filename, dataOrFn, mime = 'application/octet-stream', allowWhenBlocked = false) {
  if (!allowWhenBlocked && currentGuard?.blocked) {
    const sb = $('statusBox');
    if (sb) {
      sb.className = 'status-box err';
      sb.textContent = `INDIRME ENGELLENDI: ${currentGuard.errors[0] || 'Geometri koruma hatasi — once otomatik duzeltin.'}`;
    }
    return;
  }
  try {
    const payload = typeof dataOrFn === 'function' ? dataOrFn() : dataOrFn;
    const blob = payload instanceof Blob ? payload : new Blob([payload], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    const sb = $('statusBox');
    if (sb) {
      sb.className = 'status-box err';
      sb.textContent = `Indirme hatasi (${filename}): ${err.message}`;
    }
  }
}

function applyTheme(dark) {
  isDarkTheme = !!dark;
  document.body.classList.toggle('theme-dark', isDarkTheme);
  const btn = $('btnTheme');
  if (btn) btn.textContent = isDarkTheme ? '☀️ Acik Tema' : '🌙 Koyu Tema';
  try { localStorage.setItem('cyclo_theme', isDarkTheme ? 'dark' : 'light'); } catch {}
  viewer3d?.setTheme(isDarkTheme);
}

function populateCatalogSelects() {
  for (const id of [
    'discSteelName', 'shaftSteelName',
    'pl_discSteelName', 'pl_shaftSteelName',
    'sw_discSteelName', 'sw_shaftSteelName'
  ]) {
    const sel = $(id);
    for (const m of CATALOG.materials) {
      const opt = document.createElement('option');
      opt.value = m.name;
      opt.textContent = m.name;
      sel.appendChild(opt);
    }
  }

  for (const id of ['motorMountName', 'pl_motorMountName', 'sw_motorMountName']) {
    const sel = $(id);
    for (const mm of CATALOG.motorMounts) {
      const opt = document.createElement('option');
      opt.value = mm.name;
      opt.textContent = mm.name;
      sel.appendChild(opt);
    }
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

function populatePresetDropdown(drive) {
  const cboPreset = $('cboPreset');
  cboPreset.innerHTML = '';
  for (const p of presetsForDrive(drive)) {
    const opt = document.createElement('option');
    opt.value = p.key;
    opt.textContent = p.presetName;
    cboPreset.appendChild(opt);
  }
}

function update2dLayerLabels(drive) {
  if (drive === 'planetary') {
    $('lbl2dLayer1').textContent = 'Cember Disli (Ring)';
    $('lbl2dLayer2').textContent = 'Gunes Disli (Sun)';
    $('lbl2dLayer3').textContent = 'Planet Disliler';
    $('lbl2dLayer4').textContent = 'Tasiyici Yorunge';
  } else if (drive === 'strainwave') {
    $('lbl2dLayer1').textContent = 'Circular Spline';
    $('lbl2dLayer2').textContent = 'Flexspline (Esnek)';
    $('lbl2dLayer3').textContent = 'Dalga Ureteci & Bilya';
    $('lbl2dLayer4').textContent = 'Kontur Referansi';
  } else {
    $('lbl2dLayer1').textContent = 'Kasa & Pimler';
    $('lbl2dLayer2').textContent = 'Disk 1';
    $('lbl2dLayer3').textContent = 'Disk 2 (180°)';
    $('lbl2dLayer4').textContent = 'Cikis Pimleri';
  }
}

function loadInputToForm(inp) {
  currentInp = { ...inp };
  if (currentDrive === 'planetary') {
    $('pl_torqueOut_Nm').value = inp.torqueOut_Nm;
    $('pl_n1_rpm').value = inp.n1_rpm;
    $('pl_zs').value = inp.zs;
    $('pl_zp').value = inp.zp;
    $('pl_np').value = inp.np;
    $('pl_module_mm').value = inp.module_mm;
    $('pl_pressureAngle_deg').value = inp.pressureAngle_deg;
    $('pl_faceWidth_mm').value = inp.faceWidth_mm;
    $('pl_motorMountName').value = inp.motorMountName;
    $('pl_inputShaftDia_mm').value = inp.inputShaftDia_mm;
    $('pl_housingWall_mm').value = inp.housingWall_mm;
    $('pl_housingBoltCount').value = inp.housingBoltCount;
    $('pl_backlash_arcmin').value = inp.backlash_arcmin ?? 4.0;
    $('pl_axialLoad_N').value = inp.axialLoad_N ?? 0.0;
    $('pl_discSteelName').value = inp.discSteelName;
    $('pl_shaftSteelName').value = inp.shaftSteelName;
    $('sel2dStageWrap').style.display = 'none';
    return;
  }

  if (currentDrive === 'strainwave') {
    $('sw_torqueOut_Nm').value = inp.torqueOut_Nm;
    $('sw_n1_rpm').value = inp.n1_rpm;
    $('sw_zf').value = inp.zf;
    $('sw_module_mm').value = inp.module_mm;
    $('sw_cupLength_mm').value = inp.cupLength_mm;
    $('sw_wallThickness_mm').value = inp.wallThickness_mm;
    $('sw_toothWidth_mm').value = inp.toothWidth_mm;
    $('sw_motorMountName').value = inp.motorMountName;
    $('sw_inputShaftDia_mm').value = inp.inputShaftDia_mm;
    $('sw_housingWall_mm').value = inp.housingWall_mm;
    $('sw_housingBoltCount').value = inp.housingBoltCount;
    $('sw_backlash_arcmin').value = inp.backlash_arcmin ?? 1.0;
    $('sw_axialLoad_N').value = inp.axialLoad_N ?? 0.0;
    $('sw_discSteelName').value = inp.discSteelName;
    $('sw_shaftSteelName').value = inp.shaftSteelName;
    $('sel2dStageWrap').style.display = 'none';
    return;
  }

  // Cycloidal
  $('torqueOut_Nm').value = inp.torqueOut_Nm;
  $('n1_rpm').value = inp.n1_rpm;
  $('axialLoad_N').value = inp.axialLoad_N ?? 0.0;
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
  $('backlash_arcmin').value = inp.backlash_arcmin ?? 5.0;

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
  const on = currentDrive === 'cycloidal' && $('tandemMode').checked;
  $('tandemFields').style.opacity = $('tandemMode').checked ? '1' : '0.45';
  $('tandemFields').style.pointerEvents = $('tandemMode').checked ? 'auto' : 'none';
  $('sel2dStageWrap').style.display = on ? 'inline-flex' : 'none';
}

function readFormToInput() {
  const num = (id, fallback) => {
    const v = parseFloat($(id).value);
    return Number.isFinite(v) ? v : fallback;
  };

  if (currentDrive === 'planetary') {
    currentInp.torqueOut_Nm = num('pl_torqueOut_Nm', 25);
    currentInp.n1_rpm = num('pl_n1_rpm', 1500);
    currentInp.zs = Math.max(12, Math.round(num('pl_zs', 18)));
    currentInp.zp = Math.max(12, Math.round(num('pl_zp', 27)));
    currentInp.np = Math.max(2, Math.round(num('pl_np', 3)));
    currentInp.module_mm = num('pl_module_mm', 1.25);
    currentInp.pressureAngle_deg = num('pl_pressureAngle_deg', 20);
    currentInp.faceWidth_mm = num('pl_faceWidth_mm', 14);
    currentInp.motorMountName = $('pl_motorMountName').value;
    currentInp.inputShaftDia_mm = num('pl_inputShaftDia_mm', 6.35);
    currentInp.housingWall_mm = num('pl_housingWall_mm', 6.5);
    currentInp.housingBoltCount = Math.max(4, Math.round(num('pl_housingBoltCount', 6)));
    currentInp.backlash_arcmin = Math.max(0, num('pl_backlash_arcmin', 4.0));
    currentInp.axialLoad_N = Math.max(0, num('pl_axialLoad_N', 0));
    currentInp.discSteelName = $('pl_discSteelName').value;
    currentInp.shaftSteelName = $('pl_shaftSteelName').value;
    return;
  }

  if (currentDrive === 'strainwave') {
    currentInp.torqueOut_Nm = num('sw_torqueOut_Nm', 22);
    currentInp.n1_rpm = num('sw_n1_rpm', 2000);
    currentInp.zf = Math.max(40, Math.round(num('sw_zf', 100)));
    currentInp.module_mm = num('sw_module_mm', 0.5);
    currentInp.cupLength_mm = num('sw_cupLength_mm', 28);
    currentInp.wallThickness_mm = num('sw_wallThickness_mm', 0.65);
    currentInp.toothWidth_mm = num('sw_toothWidth_mm', 8.5);
    currentInp.motorMountName = $('sw_motorMountName').value;
    currentInp.inputShaftDia_mm = num('sw_inputShaftDia_mm', 5.0);
    currentInp.housingWall_mm = num('sw_housingWall_mm', 6.0);
    currentInp.housingBoltCount = Math.max(4, Math.round(num('sw_housingBoltCount', 6)));
    currentInp.backlash_arcmin = Math.max(0, num('sw_backlash_arcmin', 1.0));
    currentInp.axialLoad_N = Math.max(0, num('sw_axialLoad_N', 0));
    currentInp.discSteelName = $('sw_discSteelName').value;
    currentInp.shaftSteelName = $('sw_shaftSteelName').value;
    return;
  }

  currentInp.torqueOut_Nm = num('torqueOut_Nm', 12);
  currentInp.n1_rpm = num('n1_rpm', 300);
  currentInp.axialLoad_N = Math.max(0, num('axialLoad_N', 0));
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
  currentInp.backlash_arcmin = Math.max(0, num('backlash_arcmin', 5.0));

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

function update3dHud() {
  const hud = $('hud3d');
  if (!hud) return;
  const t = lastTelemetry;
  const sel = viewer3d?.getSelectedEntry();
  const lastM = viewer3d?.getLastMeasurement();

  const lines = [
    `φ=${t.phiDeg.toFixed(1)}° | θ1=${t.theta1Deg.toFixed(2)}° | θ_out=${t.thetaOutDeg.toFixed(2)}° | Tahvil=${t.ratio.toFixed(1)}:1`
  ];
  if (sel) {
    const b = sel.bboxSize;
    lines.push(`Secili: ${sel.part.displayName} (${b.x.toFixed(1)}×${b.y.toFixed(1)}×${b.z.toFixed(1)} mm | %${Math.round(sel.currentOpacity * 100)})`);
  } else {
    lines.push('Sol tik: parca sec | Surukle: dondur | Tekerlek: yakinlastir');
  }

  if (viewer3d?.measuring) {
    if (viewer3d.pendingPoint) {
      lines.push('Olcu Modu: Ikinci noktaya tiklayin (ESC: iptal)');
    } else {
      lines.push(`Olcu Modu: Ilk noktaya tiklayin (Kose yakala: ${viewer3d.vertexSnap ? 'Acik' : 'Kapali'})`);
    }
  } else if (lastM) {
    lines.push(`Olcu #${lastM.id}: ${lastM.dist.toFixed(2)} mm (ΔX=${lastM.dx.toFixed(2)}, ΔY=${lastM.dy.toFixed(2)}, ΔZ=${lastM.dz.toFixed(2)})`);
  }

  hud.textContent = lines.join('\n');
  hud.style.whiteSpace = 'pre';
}

function sync3dUi() {
  if (!viewer3d) return;
  const states = viewer3d.getPartStates();
  const selList = viewer3d.getSelectedEntries();
  const sel = selList[0] || null;

  $('lbl3dSelected').textContent =
    selList.length > 1 ? `Secili: ${selList.length} parca` :
    sel ? `Secili: ${sel.part.displayName}` : 'Secili: (Parca tiklayin)';
  $('btn3dHideSel').disabled = selList.length === 0;
  $('btn3dIsolate').disabled = selList.length === 0;
  $('btn3dTransSel').disabled = selList.length === 0;
  $('sel3dOpacity').disabled = selList.length === 0;

  if (sel) {
    const anyVis = selList.some(x => x.visible);
    $('btn3dHideSel').textContent = anyVis ? 'Sakla' : 'Goster';
    $('btn3dHideSel').classList.toggle('active', !anyVis);
    const anyOpaque = selList.some(x => x.currentOpacity >= 0.6);
    $('btn3dTransSel').classList.toggle('active', !anyOpaque);
    $('btn3dTransSel').textContent = anyOpaque ? 'Seffaf Yap' : 'Kati Yap';

    const opts = [1, 0.75, 0.5, 0.25, 0.12];
    const closest = opts.reduce((a, b) => Math.abs(b - sel.currentOpacity) < Math.abs(a - sel.currentOpacity) ? b : a, 1);
    $('sel3dOpacity').value = String(closest);
  } else {
    $('btn3dHideSel').textContent = 'Sakla / Goster';
    $('btn3dHideSel').classList.remove('active');
    $('btn3dTransSel').classList.remove('active');
    $('btn3dTransSel').textContent = 'Seffaf Yap';
  }

  $('btn3dXray').classList.toggle('active', viewer3d.housingXray);
  $('btn3dEdges').classList.toggle('active', viewer3d.showEdges);
  $('btn3dArrows').classList.toggle('active', viewer3d.showIndicators);
  const projBtn = $('btn3dProj');
  if (projBtn) {
    projBtn.classList.toggle('active', viewer3d.isOrtho);
    projBtn.textContent = viewer3d.isOrtho ? 'Ortografik (Aktif)' : 'Perspektif';
  }

  const animBtn = $('btn3dAnim');
  animBtn.classList.toggle('active', viewer3d.animating);
  animBtn.textContent = viewer3d.animating ? '■ Durdur' : '▶ 3B Oynat';

  const measBtn = $('btn3dMeasure');
  measBtn.classList.toggle('measure-on', viewer3d.measuring);
  measBtn.textContent = viewer3d.measuring ? '📏 Olcum Aktif (ESC)' : '📏 Olcu Al';

  const visCount = states.filter(s => s.visible).length;
  $('partsHeader').textContent = `Urun & Malzeme Agaci (${visCount}/${states.length})`;

  const drawer = $('partsList');
  const hasMissingImported = states.some(st =>
    st.isImported && !drawer.querySelector(`[data-slug="${st.fileSlug}"]`)
  );
  if (hasMissingImported) {
    renderTreePanel();
    return;
  }

  for (const st of states) {
    const row = drawer.querySelector(`.part-item[data-slug="${st.fileSlug}"]`);
    if (row) {
      row.classList.toggle('selected', st.selected);
      row.classList.toggle('hidden-part', !st.visible);
      row.classList.toggle('ghost-part', st.opacity < 0.6);
      const chk = row.querySelector('[data-chk-sel]');
      if (chk) chk.checked = st.selected;
      const colPick = row.querySelector('[data-color-pick]');
      if (colPick && document.activeElement !== colPick) colPick.value = st.colorHex;
      const visBtn = row.querySelector('[data-vis-btn]');
      if (visBtn) {
        visBtn.textContent = st.visible ? '👁' : '🚫';
        visBtn.classList.toggle('on', !st.visible);
        visBtn.title = st.visible ? 'Parca gorunur (Saklamak icin tikla)' : 'Parca gizli (Gostermek icin tikla)';
      }
      const transBtn = row.querySelector('[data-trans-btn]');
      if (transBtn) {
        const ghost = st.opacity < 0.6;
        transBtn.classList.toggle('on', ghost);
        transBtn.title = ghost ? 'Kati yap (%100)' : 'Seffaf yap (%25)';
      }
    }
    const childRow = drawer.querySelector(`.mat-child-row[data-slug="${st.fileSlug}"]`);
    if (childRow) {
      childRow.classList.toggle('selected', st.selected);
      childRow.classList.toggle('hidden-part', !st.visible);
    }
  }

  update3dHud();
}

function resolveMaterialInfo(matStr) {
  const s = String(matStr || '').trim();
  const low = s.toLowerCase();
  const catHit = CATALOG.materials.find(m => {
    const prefix = m.name.split('(')[0].trim().toLowerCase();
    return low === m.name.toLowerCase() || (prefix && low.includes(prefix));
  });
  if (catHit) {
    return {
      familyKey: catHit.name,
      name: catHit.name,
      shortName: catHit.name.split('(')[0].trim(),
      hardness: catHit.hardness,
      heatTreat: catHit.heatTreat,
      density_g_cm3: catHit.density_g_cm3,
      rp02_MPa: catHit.rp02_MPa,
      rm_MPa: catHit.rm_MPa
    };
  }
  if (low.includes('12.9') || low.includes('iso 898')) {
    return {
      familyKey: 'ISO 898-1 Sinif 12.9 Civata Celigi',
      name: s || 'ISO 898-1 Sinif 12.9 Alasimli Celik',
      shortName: 'Sinif 12.9 Celik',
      hardness: '39-44 HRC',
      heatTreat: 'Su verme + yuksek temper (DIN EN ISO 898-1)',
      density_g_cm3: 7.85,
      rp02_MPa: 1100,
      rm_MPa: 1220
    };
  }
  if (low.includes('rulman') || low.includes('100cr6') || low.includes('bilya')) {
    return {
      familyKey: '100Cr6 (Rulman Celigi, 60 HRC)',
      name: s || '100Cr6 (Rulman Celigi)',
      shortName: '100Cr6 Rulman',
      hardness: '60-64 HRC',
      heatTreat: 'Tam sertlestirme + kriyojenik stabilizasyon',
      density_g_cm3: 7.85,
      rp02_MPa: 1700,
      rm_MPa: 2150
    };
  }
  if (low.includes('import') || low.includes('disa aktarilan')) {
    return {
      familyKey: 'Harici Import Parca',
      name: s || 'Harici Import Geometri',
      shortName: 'Import Geometri',
      hardness: 'Tanimlanmadi',
      heatTreat: 'Kullanici secimi bekleniyor',
      density_g_cm3: 7.85,
      rp02_MPa: 250,
      rm_MPa: 420
    };
  }
  return {
    familyKey: s || 'Genel Muhendislik Malzemesi',
    name: s || 'Genel Muhendislik Malzemesi',
    shortName: (s || 'Genel Celik').split('(')[0].trim(),
    hardness: 'Standart',
    heatTreat: 'Standart uretim',
    density_g_cm3: 7.85,
    rp02_MPa: 450,
    rm_MPa: 700
  };
}

function matchStressRow(part, r) {
  const rows = r?.materialRows || [];
  if (!rows.length) return null;
  const slug = String(part.fileSlug || '').toLowerCase();
  const dn = String(part.displayName || '').toLowerCase();
  const test = (keys) => rows.find(m => keys.some(k => String(m.part || '').toLowerCase().includes(k)));
  if (slug.includes('bolt') || dn.includes('civata')) return test(['civata', 'bolt', 'baglanti']);
  if (slug.includes('bearing') || dn.includes('rulman')) return null;
  if (slug.includes('shaft') || slug.includes('eccentric') || slug.includes('wave_gen') || dn.includes('mil') || dn.includes('eksantrik') || dn.includes('dalga')) {
    return test(['mil', 'giris', 'eksantrik', 'jenerator', 'shaft', 'kam']);
  }
  if (slug.includes('pin') || slug.includes('roller') || dn.includes('pim') || dn.includes('makara')) {
    return test(['pim', 'cikis', 'pin', 'sabit']);
  }
  if (slug.includes('disc') || slug.includes('sun') || slug.includes('planet') || slug.includes('flex') || slug.includes('circular') || dn.includes('disk') || dn.includes('gunes') || dn.includes('planet') || dn.includes('spline')) {
    return test(['disk', 'dis', 'lob', 'gunes', 'planet', 'flexspline', 'circular', 'sabit disli']);
  }
  if (slug.includes('housing') || slug.includes('cover') || slug.includes('carrier') || dn.includes('kasa') || dn.includes('kapak') || dn.includes('tasiyici')) {
    return test(['kasa', 'govde', 'kapak', 'tasiyici', 'cember']);
  }
  return null;
}

function getPartLifecycleMeta(part, r) {
  const effectiveMat = partMaterialOverrides.get(part.fileSlug) || part.material || '';
  const matInfo = resolveMaterialInfo(effectiveMat);
  const volume_cm3 = part.triangles ? estimatePartVolumeCm3(part.triangles) : 0;
  const mass_g = volume_cm3 * matInfo.density_g_cm3;
  const stressRow = matchStressRow(part, r);
  const slug = String(part.fileSlug || '').toLowerCase();
  const dn = String(part.displayName || '').toLowerCase();
  const isBearing = slug.includes('bearing') || dn.includes('rulman');
  const bearingRows = isBearing ? (r?.bearingRows || []) : [];
  return { effectiveMat, matInfo, volume_cm3, mass_g, stressRow, bearingRows };
}

function collectAllTreeItems() {
  const r = currentCalc?.result;
  const items = [];
  for (const p of (currentAsm?.parts || [])) {
    items.push({ part: p, isImported: false, meta: getPartLifecycleMeta(p, r) });
  }
  for (const im of (viewer3d?.importedEntries || [])) {
    const impPart = {
      fileSlug: im.part.fileSlug,
      displayName: im.part.displayName,
      material: partMaterialOverrides.get(im.part.fileSlug) || im.part.material,
      colorHex: im.part.colorHex,
      isImported: true
    };
    items.push({ part: impPart, isImported: true, meta: getPartLifecycleMeta(impPart, r) });
  }
  return items;
}

function buildMaterialSelectHtml(currentMatName) {
  const names = CATALOG.materials.map(m => m.name);
  const opts = [];
  if (currentMatName && !names.includes(currentMatName)) {
    opts.push(`<option value="${currentMatName}" selected>${currentMatName} (Standart)</option>`);
  }
  for (const name of names) {
    opts.push(`<option value="${name}" ${name === currentMatName ? 'selected' : ''}>${name}</option>`);
  }
  return opts.join('');
}

function createTreeRowElement(p, meta) {
  const item = document.createElement('div');
  item.className = 'part-item';
  item.dataset.slug = p.fileSlug;
  const hex = typeof p.colorHex === 'string' ? p.colorHex : ('#' + (p.colorHex ?? 0x94a3b8).toString(16).padStart(6, '0'));
  const impBtns = p.isImported
    ? `<button data-del-imp="${p.fileSlug}" title="Iceri aktarilan parcayi kaldir">✕ Sil</button>`
    : `<button data-stl="${p.fileSlug}">STL</button><button data-step="${p.fileSlug}">STEP</button>`;

  const massTxt = meta.mass_g > 0 ? `${meta.mass_g.toFixed(1)} g` : 'Harici';
  const sfHtml = meta.stressRow
    ? `<span class="mat-sf-pill ${meta.stressRow.ok ? 'ok' : 'err'}">SF ${meta.stressRow.sf}x (${meta.stressRow.calcStress})</span>`
    : '<span style="color:var(--muted)">Montaj / ikincil eleman</span>';
  const brgHtml = meta.bearingRows.length > 0
    ? meta.bearingRows.map(b => {
      const yrTxt = b.hours1500 >= 250000 ? '>28 yil' : `${b.years24 >= 10 ? b.years24.toFixed(1) : b.years24.toFixed(2)} yil`;
      return `<div class="mat-spec-row"><span>${b.roleName} (${b.designation}):</span><b>${b.L10_mrev >= 10000 ? '>10k' : b.L10_mrev.toFixed(0)} Mdev / ${yrTxt}</b></div>`;
    }).join('')
    : '';

  item.innerHTML = `
    <div class="part-item-top">
      <input type="checkbox" class="tree-chk" data-chk-sel title="Coklu secim">
      <input type="color" class="tree-color" data-color-pick value="${hex}" title="Parca rengini degistir">
      <span class="part-name" title="${p.displayName}">${p.displayName}</span>
    </div>
    <details class="part-mat-branch">
      <summary title="Malzeme, kutle ve omur detaylari">${meta.matInfo.shortName} • ${massTxt}</summary>
      <div class="part-mat-meta">
        <select class="tree-mat-select" data-mat-pick title="Bu parca icin malzeme ata">${buildMaterialSelectHtml(meta.matInfo.name)}</select>
        <div class="mat-spec-row"><span>Isil Islem:</span><b>${meta.matInfo.heatTreat}</b></div>
        <div class="mat-spec-row"><span>Sertlik / Akma:</span><b>${meta.matInfo.hardness} | ${meta.matInfo.rp02_MPa} MPa</b></div>
        <div class="mat-spec-row"><span>Kutle / Yogunluk:</span><b>${massTxt} (${meta.matInfo.density_g_cm3} g/cm³)</b></div>
        <div class="mat-spec-row"><span>Dayanim:</span>${sfHtml}</div>
        ${brgHtml}
      </div>
    </details>
    <div class="part-actions">
      <button data-vis-btn title="Sakla / Goster">👁</button>
      <button data-trans-btn title="Seffaf Yap">◇</button>
      ${impBtns}
    </div>
  `;
  item.addEventListener('click', e => {
    if (e.target.closest('button, input, select, summary, details')) return;
    viewer3d?.selectPart(p.fileSlug, !!(e.ctrlKey || e.shiftKey));
  });
  item.querySelector('[data-chk-sel]').addEventListener('change', () => viewer3d?.togglePartSelected(p.fileSlug));
  item.querySelector('[data-color-pick]').addEventListener('input', e => viewer3d?.setPartColor(p.fileSlug, e.target.value));
  item.querySelector('[data-mat-pick]').addEventListener('change', e => {
    const newMat = e.target.value;
    partMaterialOverrides.set(p.fileSlug, newMat);
    p.material = newMat;
    renderTreePanel();
    renderReportMaterialTree(currentAsm, currentCalc?.result);
  });
  item.querySelector('[data-vis-btn]').addEventListener('click', () => viewer3d?.togglePartVisible(p.fileSlug));
  item.querySelector('[data-trans-btn]').addEventListener('click', () => viewer3d?.togglePartTransparent(p.fileSlug));
  item.querySelector('[data-stl]')?.addEventListener('click', () => downloadBlob(`${p.fileSlug}.stl`, () => exportStlBinary(p.triangles, p.fileSlug), 'application/octet-stream'));
  item.querySelector('[data-step]')?.addEventListener('click', () => downloadBlob(`${p.fileSlug}.step`, () => exportPartStep(p), 'application/step'));
  item.querySelector('[data-del-imp]')?.addEventListener('click', () => {
    partMaterialOverrides.delete(p.fileSlug);
    viewer3d?.removeImportedPart(p.fileSlug);
    renderTreePanel();
  });
  return item;
}

function groupTreeItemsByMaterial(items) {
  const groups = new Map();
  for (const it of items) {
    const key = it.meta.matInfo.familyKey;
    if (!groups.has(key)) {
      groups.set(key, { matInfo: it.meta.matInfo, items: [], totalMass_g: 0, slugs: [], minSf: Infinity });
    }
    const g = groups.get(key);
    g.items.push(it);
    g.totalMass_g += it.meta.mass_g;
    g.slugs.push(it.part.fileSlug);
    if (it.meta.stressRow) {
      const sfNum = parseFloat(it.meta.stressRow.sf);
      if (Number.isFinite(sfNum)) g.minSf = Math.min(g.minSf, sfNum);
    }
  }
  return [...groups.values()];
}

function renderTreePanel() {
  const drawer = $('partsList');
  if (!drawer) return;
  const items = collectAllTreeItems();
  const groups = groupTreeItemsByMaterial(items);
  const totalMass = items.reduce((s, it) => s + it.meta.mass_g, 0);

  const summaryBar = $('treeMassSummary');
  if (summaryBar) {
    const mTxt = totalMass >= 1000 ? `${(totalMass / 1000).toFixed(2)} kg` : `${totalMass.toFixed(1)} g`;
    summaryBar.innerHTML = `<span>Toplam Kutle: <b>${mTxt}</b></span><span><b>${groups.length}</b> Malzeme Grubu</span>`;
  }

  $('btnTreeModeParts')?.classList.toggle('active', treeViewMode === 'parts');
  $('btnTreeModeMaterials')?.classList.toggle('active', treeViewMode === 'materials');

  drawer.innerHTML = '';
  if (treeViewMode === 'parts') {
    for (const it of items) drawer.appendChild(createTreeRowElement(it.part, it.meta));
  } else {
    const stateMap = new Map((viewer3d?.getPartStates() || []).map(s => [s.fileSlug, s]));
    for (const grp of groups) {
      const det = document.createElement('details');
      det.className = 'mat-group';
      det.open = true;
      const massLabel = grp.totalMass_g >= 1000 ? `${(grp.totalMass_g / 1000).toFixed(2)} kg` : `${grp.totalMass_g.toFixed(1)} g`;
      const sfBadge = Number.isFinite(grp.minSf)
        ? `<span class="mat-sf-pill ${grp.minSf >= 1.0 ? 'ok' : 'err'}">Min SF ${grp.minSf.toFixed(2)}x</span>`
        : '';

      const childrenHtml = grp.items.map(it => {
        const hex = typeof it.part.colorHex === 'string'
          ? it.part.colorHex
          : ('#' + (it.part.colorHex ?? 0x94a3b8).toString(16).padStart(6, '0'));
        const mTxt = it.meta.mass_g > 0 ? `${it.meta.mass_g.toFixed(1)} g` : 'Harici';
        return `
          <div class="mat-child-row" data-slug="${it.part.fileSlug}" title="${it.part.displayName}">
            <span class="mat-child-dot" style="background:${hex}"></span>
            <span class="mat-child-name">${it.part.displayName}</span>
            <span class="mat-child-mass">${mTxt}</span>
          </div>
        `;
      }).join('');

      det.innerHTML = `
        <summary>
          <div class="mat-group-top">
            <span>▾ ${grp.matInfo.shortName} (${grp.items.length})</span>
            <span>${massLabel} ${sfBadge}</span>
          </div>
          <div class="mat-group-sub">${grp.matInfo.hardness} • ${grp.matInfo.heatTreat}</div>
        </summary>
        <div class="mat-group-actions">
          <button data-grp-sel title="Bu malzemedeki tum parcalari sec">Sec (${grp.items.length})</button>
          <button data-grp-vis title="Grubu sakla / goster">👁</button>
          <button data-grp-trans title="Grubu seffaf / kati yap">◇</button>
        </div>
        <div class="mat-children">${childrenHtml}</div>
      `;

      det.querySelector('[data-grp-sel]').addEventListener('click', () => viewer3d?.selectParts(grp.slugs));
      det.querySelector('[data-grp-vis]').addEventListener('click', () => {
        const curStates = grp.slugs.map(sl => stateMap.get(sl) || viewer3d?.getPartStates().find(s => s.fileSlug === sl));
        const anyVis = curStates.some(s => !s || s.visible);
        viewer3d?.setPartsVisible(grp.slugs, !anyVis);
      });
      det.querySelector('[data-grp-trans]').addEventListener('click', () => {
        const curStates = grp.slugs.map(sl => viewer3d?.getPartStates().find(s => s.fileSlug === sl));
        const anyOpaque = curStates.some(s => !s || s.opacity >= 0.6);
        viewer3d?.setPartsOpacity(grp.slugs, anyOpaque ? 0.25 : 1.0);
      });
      det.querySelectorAll('.mat-child-row').forEach(ch => {
        ch.addEventListener('click', e => viewer3d?.selectPart(ch.dataset.slug, !!(e.ctrlKey || e.shiftKey)));
      });
      drawer.appendChild(det);
    }
  }
  sync3dUi();
}

function renderReportMaterialTree(asm, r) {
  const host = $('reportMaterialTree');
  if (!host) return;
  if (!asm || !r) {
    host.innerHTML = '<div style="color:var(--muted);font-size:12px">Parca henuz olusturulmadi.</div>';
    return;
  }
  const items = collectAllTreeItems();
  const groups = groupTreeItemsByMaterial(items);
  const totalMass = items.reduce((s, it) => s + it.meta.mass_g, 0);

  host.innerHTML = groups.map(grp => {
    const massTxt = grp.totalMass_g >= 1000 ? `${(grp.totalMass_g / 1000).toFixed(2)} kg` : `${grp.totalMass_g.toFixed(1)} g`;
    const pct = totalMass > 0 ? ((grp.totalMass_g / totalMass) * 100).toFixed(0) : '0';
    const sfTxt = Number.isFinite(grp.minSf) ? ` • Min Emniyet: ${grp.minSf.toFixed(2)}x` : '';
    const rowsHtml = grp.items.map(it => {
      const mTxt = it.meta.mass_g > 0 ? `${it.meta.mass_g.toFixed(1)} g` : '-';
      const sfInline = it.meta.stressRow ? ` (${it.meta.stressRow.sf}x)` : '';
      const brgInline = it.meta.bearingRows.length > 0
        ? ` — L10: ${it.meta.bearingRows.map(b => `${b.designation}: ${b.hours1500 >= 250000 ? '>28 yil' : b.years24.toFixed(1) + ' yil'}`).join(', ')}`
        : '';
      return `<li><b>${it.part.displayName}</b>: ${mTxt}${sfInline}${brgInline}</li>`;
    }).join('');
    return `
      <div class="rmt-card">
        <div class="rmt-head">
          <b>${grp.matInfo.name}</b>
          <span class="rmt-mass">${massTxt} (%${pct})</span>
        </div>
        <div class="rmt-meta">${grp.matInfo.hardness} | ${grp.matInfo.heatTreat} | Rp0.2=${grp.matInfo.rp02_MPa} MPa${sfTxt}</div>
        <ul class="rmt-list">${rowsHtml}</ul>
      </div>
    `;
  }).join('');
}

function switchDrive(drive) {
  currentDrive = drive;
  lastTorqueSummary = '';
  partMaterialOverrides.clear();
  document.querySelectorAll('.drive-btn').forEach(b => b.classList.toggle('active', b.dataset.drive === drive));
  $('sidebarCycloidal').classList.toggle('active', drive === 'cycloidal');
  $('sidebarPlanetary').classList.toggle('active', drive === 'planetary');
  $('sidebarStrainWave').classList.toggle('active', drive === 'strainwave');

  populatePresetDropdown(drive);
  update2dLayerLabels(drive);
  const firstPreset = presetsForDrive(drive)[0];
  loadInputToForm(firstPreset);
  phi2d = 0;
  zoom2d = 1.0;
  pan2d = { x: 0, y: 0 };
  if (viewer3d) viewer3d.phi = 0;
  recalculate();
}

function renderFieldIssues(guard) {
  document.querySelectorAll('.field-row.field-error, .field-col.field-error').forEach(el => el.classList.remove('field-error'));
  document.querySelectorAll('.field-err-hint').forEach(el => el.remove());
  document.querySelectorAll('.side-tabs button.tab-has-error').forEach(el => el.classList.remove('tab-has-error'));

  const issues = guard?.fieldIssues || [];
  const errTabs = new Set();
  for (const iss of issues) {
    const inpEl = $(iss.fieldId);
    if (!inpEl) continue;
    const row = inpEl.closest('.field-row, .field-col');
    if (row) {
      row.classList.add('field-error');
      const hint = document.createElement('div');
      hint.className = 'field-err-hint';
      hint.innerHTML =
        `<b>${iss.label}:</b> Girilen <b>${iss.current}</b> uyumsuz` +
        (iss.rangeText ? ` — <b>${iss.rangeText}</b>` : '') +
        `<span class="adapt-tip">💡 Bu deger gerekiyorsa: ${iss.keepAndAdapt}</span>`;
      row.insertAdjacentElement('afterend', hint);
    }
    if (iss.tabId) {
      errTabs.add(iss.tabId);
      const tBtn = document.querySelector(`.side-tabs button[data-tab="${iss.tabId}"]`);
      if (tBtn) tBtn.classList.add('tab-has-error');
    }
  }

  // If current Cycloidal tab has no error while another tab has one, focus the first error tab so the red parameter is immediately visible
  if (currentDrive === 'cycloidal' && errTabs.size > 0) {
    const activeTab = document.querySelector('#sidebarCycloidal .tab-pane.active')?.id;
    if (activeTab && !errTabs.has(activeTab)) {
      const firstErrTab = [...errTabs][0];
      document.querySelectorAll('#sidebarCycloidal .side-tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === firstErrTab));
      document.querySelectorAll('#sidebarCycloidal .tab-pane').forEach(p => p.classList.toggle('active', p.id === firstErrTab));
    }
  }
}

function renderGuardOverlays() {
  const blocked = !!currentGuard?.blocked;
  const issues = currentGuard?.fieldIssues || [];
  const htmlItems = issues.length > 0
    ? issues.map(iss =>
      `<li><b>${iss.label}</b> (Girilen: <b>${iss.current}</b>` +
      (iss.rangeText ? ` | <b>${iss.rangeText}</b>` : '') +
      `)<br><span style="color:var(--muted)">${iss.message}</span><br>` +
      `<span style="color:#0369a1;font-weight:600">💡 ${iss.keepAndAdapt}</span></li>`
    ).join('')
    : (currentGuard?.errors || []).map(e => `<li>${e}</li>`).join('');

  for (const [ovId, listId] of [['guardOverlay3d', 'guardList3d'], ['guardOverlay2d', 'guardList2d']]) {
    const ov = $(ovId);
    const ul = $(listId);
    if (ul) ul.innerHTML = htmlItems;
    if (ov) ov.classList.toggle('open', blocked);
  }
  const btnFix = $('btnAutoFix');
  if (btnFix) btnFix.style.display = blocked ? 'block' : 'none';
  const btnAdapt = $('btnAdaptOthers');
  if (btnAdapt) btnAdapt.style.display = blocked && issues.length > 0 ? 'block' : 'none';
  renderFieldIssues(currentGuard);
}

function runAutoFix() {
  readFormToInput();
  const fixed = autoFixGeometry(currentDrive, currentInp);
  loadInputToForm(fixed);
  recalculate();
}

function runAdaptOthers() {
  readFormToInput();
  const primary = currentGuard?.fieldIssues?.[0] || null;
  const adapted = adaptOthersForIssue(currentDrive, currentInp, primary);
  loadInputToForm(adapted);
  recalculate();
}

function updateWorkflowBadges() {
  const badge = $('dirtyBadge');
  const btnBuild = $('btnBuild');
  if (badge) {
    if (isDirty && !isChecked) {
      badge.style.display = 'inline-block';
      badge.textContent = 'Degisiklik var — 1. Denetle & 2. Olustur';
    } else if (isChecked && !isBuilt && !currentGuard?.blocked) {
      badge.style.display = 'inline-block';
      badge.textContent = 'Denetim OK — 2. Parcayi Olustur ile uretin!';
    } else {
      badge.style.display = 'none';
    }
  }
  if (btnBuild) {
    btnBuild.disabled = !isChecked || !!currentGuard?.blocked;
  }
}

function markDirty() {
  isDirty = true;
  isChecked = false;
  isBuilt = false;
  updateWorkflowBadges();
}

function checkParameters() {
  readFormToInput();
  if (currentDrive === 'planetary') {
    const res = computePlanetary(currentInp);
    currentCalc = { input: currentInp, result: res };
    currentGuard = evaluateGeometryGuard('planetary', currentInp, res);
  } else if (currentDrive === 'strainwave') {
    const res = computeStrainWave(currentInp);
    currentCalc = { input: currentInp, result: res };
    currentGuard = evaluateGeometryGuard('strainwave', currentInp, res);
  } else {
    currentCalc = computeDesign(currentInp);
    currentInp = currentCalc.input;
    $('profileClearance_mm').value = currentInp.profileClearance_mm;
    $('outputHoleClearance_mm').value = currentInp.outputHoleClearance_mm;
    if (currentInp.autoBearings) {
      $('rollerBearingName').value = currentInp.rollerBearingName;
      $('centerBearingName').value = currentInp.centerBearingName;
      $('outputBearingName').value = currentInp.outputBearingName;
    }
    currentGuard = evaluateGeometryGuard('cycloidal', currentInp, currentCalc.result);
  }

  isChecked = true;
  isBuilt = false;
  renderGuardOverlays();
  renderOutputs(false);
  updateWorkflowBadges();
}

function buildModel() {
  if (!isChecked) checkParameters();
  if (currentGuard.blocked) return;
  const res = currentCalc.result;
  if (currentDrive === 'planetary') {
    currentAsm = buildPlanetaryAssembly(currentInp, res);
  } else if (currentDrive === 'strainwave') {
    currentAsm = buildStrainWaveAssembly(currentInp, res);
  } else {
    currentAsm = buildAssembly(currentInp, res);
    currentAsm.driveType = 'cycloidal';
  }
  isDirty = false;
  isBuilt = true;
  renderOutputs(true);
  if (viewer3d) viewer3d.loadAssembly(currentAsm);
  draw2D();
  updateWorkflowBadges();
}

function recalculate() {
  checkParameters();
  if (!currentGuard.blocked) buildModel();
}

function renderOutputs(populateTree = true) {
  const r = currentCalc.result;
  const bad = r.checks.filter(c => !c.ok).length;
  const driveLabel = {
    cycloidal: r.isTandem ? 'Tandem Sikloidal' : 'Sikloidal',
    planetary: 'Planet',
    strainwave: 'Gerinim Dalgali'
  }[currentDrive] || '';

  const treeRoot = $('treeRootTitle');
  if (treeRoot) treeRoot.textContent = `📦 ${driveLabel} (${r.totalRatio.toFixed(1)}:1)`;

  const status = $('statusBox');
  if (currentGuard.blocked) {
    status.className = 'status-box err';
    status.textContent = `GEOMETRI KORUMA (${driveLabel}): ${currentGuard.errors[0]}`;
  } else {
    status.className = 'status-box ' + (bad === 0 ? 'ok' : 'err');
    const tNote = lastTorqueSummary ? ` | ${lastTorqueSummary}` : '';
    status.textContent = bad === 0
      ? `${r.verdict || 'KOSULLU'} (${driveLabel}) — Tahvil ${r.totalRatio.toFixed(1)}:1 | Kasa Ø${(2 * r.housingOuterR).toFixed(1)}×${r.totalHeight_mm.toFixed(1)} mm${tNote}`
      : `${bad} KONTROL HATALI — Kontroller sekmesini inceleyin.`;
  }

  const vBanner = $('verdictBanner');
  if (vBanner) {
    const v = currentGuard.blocked ? 'BASARISIZ' : (r.verdict || 'KOSULLU');
    vBanner.className = 'verdict-banner ' + (v === 'GECTI' ? 'ok' : v === 'BASARISIZ' ? 'err' : 'cond');
    vBanner.textContent = `KARAR: ${v} — ${(r.verdictReasons || []).join(' ')}${lastTorqueSummary ? ' | ' + lastTorqueSummary : ''}`;
  }

  const partCount = currentAsm?.parts?.length || 0;
  $('kpiStrip').innerHTML =
    `<span>Mimari: <b>${driveLabel}</b></span>` +
    `<span>Tahvil: <b>${r.totalRatio.toFixed(1)}:1</b></span>` +
    `<span>Bosluk: <b>${(r.backlashTarget_arcmin ?? r.nominalBacklash_arcmin ?? 0).toFixed(1)} arcmin</b></span>` +
    `<span>Kasa: <b>Ø${(2 * r.housingOuterR).toFixed(1)}×${r.totalHeight_mm.toFixed(1)} mm</b></span>`;

  if (populateTree) {
    renderTreePanel();
  }
  renderReportMaterialTree(currentAsm, r);

  $('bearingLifeBody').innerHTML = (r.bearingRows || []).map(b => {
    const capNote = b.hours1500 >= 250000;
    const y24 = capNote ? '> 28 yil' : `${b.years24 >= 10 ? b.years24.toFixed(1) : b.years24.toFixed(2)} yil`;
    const y8 = capNote ? '> 85 yil' : `${b.years8 >= 10 ? b.years8.toFixed(1) : b.years8.toFixed(2)} yil`;
    const mrevTxt = b.L10_mrev >= 10000 ? '> 10,000' : b.L10_mrev.toFixed(1);
    const hrTxt = capNote ? '> 250,000' : b.hours1500.toFixed(0);
    const shiftTxt = capNote
      ? `<b>7/24:</b> > 10,400 gun | <b>> 28 yil</b><br><span style="color:var(--muted);font-size:11px">8s vardiya: > 85 yil</span>`
      : `<b>7/24:</b> ${b.days24.toFixed(1)} gun | ${b.months24.toFixed(1)} ay | <b>${y24}</b><br><span style="color:var(--muted);font-size:11px">8s vardiya: ${b.days8.toFixed(0)} gun | ${y8}</span>`;
    return `
      <tr>
        <td><b>${b.roleName}</b><br><span style="color:var(--muted);font-size:11px">${b.designation}</span></td>
        <td>${b.c_kN} / ${b.c0_kN} kN</td>
        <td>P=${b.P_N.toFixed(0)} N<br><span style="color:var(--muted);font-size:11px">Kullanici: ${b.nActual_rpm.toFixed(1)} d/d | 1500 ref: ${b.nAt1500_rpm.toFixed(1)} d/d</span></td>
        <td><b>${mrevTxt}</b> Mdevir</td>
        <td><b>${hrTxt}</b> saat</td>
        <td>${shiftTxt}</td>
        <td class="${b.okStatic ? 'badge-ok' : 'badge-err'}">${b.s0.toFixed(2)}</td>
      </tr>
    `;
  }).join('');

  $('materialBody').innerHTML = (r.materialRows || []).map(m => `
    <tr>
      <td><b>${m.part}</b></td>
      <td>${m.material}<br><span style="color:var(--muted);font-size:11px">${m.standard}</span></td>
      <td>${m.calcStress}</td>
      <td>${m.limitStress}</td>
      <td><b>${m.sf}x</b></td>
      <td class="${m.ok ? 'badge-ok' : 'badge-err'}">${m.ok ? 'OK' : 'HATA'}</td>
      <td>${m.note}</td>
    </tr>
  `).join('');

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

  const richHost = $('richReportContainer');
  if (richHost) richHost.innerHTML = buildRichReportHtml(currentDrive, currentInp, r);
  $('reportBox').textContent = r.report;

  const dlGrid = $('dlGrid');
  dlGrid.innerHTML = '';
  const addDl = (label, fn, highlight = false) => {
    const b = document.createElement('button');
    b.textContent = label;
    if (highlight) b.className = 'dl-highlight';
    b.onclick = fn;
    dlGrid.appendChild(b);
  };
  if (currentAsm) {
    addDl('00_full_assembly.step (STEP ISO 10303-21 AP214)', () => downloadBlob('00_full_assembly.step', () => exportAssemblyStep(currentAsm), 'application/step'), true);
    addDl('solidworks_2020_parametric.bas (VBA 7.1 Makro, API 2020+)', () => downloadBlob('solidworks_2020_parametric.bas', () => exportSolidWorks2020Macro(currentAsm), 'text/plain;charset=utf-8'), true);
    addDl('solidworks_equations.txt (Global Denklemler)', () => downloadBlob('solidworks_equations.txt', () => exportSolidWorksEquations(currentAsm), 'text/plain;charset=utf-8'), true);
    addDl('fusion360_parametric.py (Python 3 CAD API v2.0+)', () => downloadBlob('fusion360_parametric.py', () => exportFusion360Script(currentAsm), 'text/plain;charset=utf-8'), true);
    addDl('freecad_parametric.py (Python 3 — FreeCAD 0.20+)', () => downloadBlob('freecad_parametric.py', () => exportFreeCadScript(currentAsm), 'text/plain;charset=utf-8'), true);
    addDl('CAD_PARAMETRIK_REHBER.txt', () => downloadBlob('CAD_PARAMETRIK_REHBER.txt', () => exportCadGuideTxt(currentAsm), 'text/plain;charset=utf-8'));
    addDl('00_full_assembly.stl (Binary STL v1.0)', () => downloadBlob('00_full_assembly.stl', () => exportAssemblyStl(currentAsm), 'application/octet-stream'));
    if (Array.isArray(currentAsm.dxfFiles)) {
      for (const df of currentAsm.dxfFiles) {
        addDl(df.name, () => downloadBlob(df.name, df.data, 'application/dxf'));
      }
    } else {
      addDl('00_assembly_2d.dxf', () => downloadBlob('00_assembly_2d.dxf', () => exportAssemblyDxf(currentInp, r.isTandem ? r.stage2 : r), 'application/dxf'));
      addDl('03_cycloidal_disc_1.dxf', () => downloadBlob('03_cycloidal_disc_1.dxf', () => exportDiscDxf(currentInp, r.isTandem ? r.stage1 : r, false), 'application/dxf'));
      if (currentInp.dualDisc) addDl('04_cycloidal_disc_2.dxf', () => downloadBlob('04_cycloidal_disc_2.dxf', () => exportDiscDxf(currentInp, r.isTandem ? r.stage1 : r, true), 'application/dxf'));
      if (r.isTandem) {
        addDl('13_stage2_disc_1.dxf', () => downloadBlob('13_stage2_disc_1.dxf', () => exportDiscDxf(r.inp2, r.stage2, false), 'application/dxf'));
        if (currentInp.stage2DualDisc) addDl('14_stage2_disc_2.dxf', () => downloadBlob('14_stage2_disc_2.dxf', () => exportDiscDxf(r.inp2, r.stage2, true), 'application/dxf'));
      }
      addDl('01_housing_base.dxf', () => downloadBlob('01_housing_base.dxf', () => exportHousingBaseDxf(currentInp, r.isTandem ? r.stage1 : r), 'application/dxf'));
      addDl('08_housing_cover.dxf', () => downloadBlob('08_housing_cover.dxf', () => exportCoverDxf(currentInp, r.isTandem ? r.stage2 : r, r.commonHousingOuterR, r.commonBoltCircleR), 'application/dxf'));
      addDl('07_output_carrier.dxf', () => downloadBlob('07_output_carrier.dxf', () => exportCarrierDxf(r.isTandem ? r.inp2 : currentInp, r.isTandem ? r.stage2 : r), 'application/dxf'));
    }
  }
  addDl('bom.csv (RFC 4180)', () => downloadBlob('bom.csv', () => exportBomCsv(r), 'text/csv', true));
  addDl('engineering_report.html (Formullu Rapor)', () => downloadBlob(`cycloreducto_${currentDrive}_hesap_raporu.html`, () => exportStandaloneReportHtml(currentDrive, currentInp, r), 'text/html;charset=utf-8', true), true);
  addDl('report.txt (Duz Metin)', () => downloadBlob('report.txt', r.report, 'text/plain;charset=utf-8', true));
}

function drawStage2D(ctx, stageInp, stageRes, centerX, centerY, sc, phiCam, labelPrefix) {
  const tx = (x, y) => [centerX + x * sc, centerY - y * sc];
  const outerR = currentCalc.result.commonHousingOuterR || stageRes.housingOuterR;

  if ($('chk2dHousing').checked) {
    ctx.strokeStyle = '#334155';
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
    drawDisc(stageRes.profileX, stageRes.profileY, stageRes.disc1Holes, camx, camy, 'rgba(234, 179, 8, 0.30)', '#0f172a', false);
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

  if ($('chk2dForces').checked) {
    const tangAng = phiCam + (dir2d >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
    const txDir = Math.cos(tangAng), tyDir = Math.sin(tangAng);
    ctx.strokeStyle = '#dc2626';
    ctx.fillStyle = '#dc2626';
    ctx.lineWidth = 1.8;
    for (let j = 0; j < stageRes.zp; j++) {
      const a = (2 * Math.PI * j) / stageRes.zp;
      const rx = Math.cos(a), ry = Math.sin(a);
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

  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = 0; gx < w; gx += 25) { ctx.moveTo(gx, 0); ctx.lineTo(gx, h); }
  for (let gy = 0; gy < h; gy += 25) { ctx.moveTo(0, gy); ctx.lineTo(w, gy); }
  ctx.stroke();

  const r = currentCalc.result;
  const inp = currentCalc.input;
  const opts = {
    showHousing: $('chk2dHousing').checked,
    showDisc1: $('chk2dDisc1').checked,
    showDisc2: $('chk2dDisc2').checked,
    showOutPins: $('chk2dOutPins').checked,
    showForces: $('chk2dForces').checked
  };

  let deg = (((phi2d * 180) / Math.PI) % 1080 + 1080) % 1080;
  let theta1Deg = 0;
  let thetaOutDeg = 0;

  if (currentDrive === 'planetary') {
    const out = drawPlanetary2D(ctx, inp, r, w, h, phi2d, zoom2d, pan2d, opts);
    deg = out.phiDeg; theta1Deg = out.thetaOutDeg; thetaOutDeg = out.thetaOutDeg;
  } else if (currentDrive === 'strainwave') {
    const out = drawStrainWave2D(ctx, inp, r, w, h, phi2d, zoom2d, pan2d, opts);
    deg = out.phiDeg; theta1Deg = out.thetaOutDeg; thetaOutDeg = out.thetaOutDeg;
  } else {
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
    theta1Deg = (rot1 * 180) / Math.PI;
    thetaOutDeg = r.isTandem ? ((-r.stage2.toothDiff * rot1) / r.stage2.zc * 180) / Math.PI : theta1Deg;
  }

  ctx.fillStyle = 'rgba(180, 83, 9, 0.78)';
  ctx.font = '11px Segoe UI, sans-serif';
  ctx.fillText('UYARI: Egitim ve on tasarim amaclidir; uretim/kullanim sorumlulugu kabul edilmez.', 12, 18);

  const scrub = $('rngPhi2d');
  if (scrub && document.activeElement !== scrub) scrub.value = Math.round(deg);
  $('lblPhi2d').textContent = `${Math.round(deg)}°`;

  $('hud2d').textContent =
    `phi=${deg.toFixed(0)}° | theta1=${theta1Deg.toFixed(2)}° | theta_out=${thetaOutDeg.toFixed(2)}° | ` +
    `Tahvil=${r.totalRatio.toFixed(1)}:1 | Zoom=${zoom2d.toFixed(2)}x`;
}

function tick2d() {
  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0.001, (now - last2dTickMs) / 1000.0));
  last2dTickMs = now;
  if (anim2dOn) {
    phi2d += 3.0 * speed2d * dir2d * dt;
    draw2D();
  }
  requestAnimationFrame(tick2d);
}

function setupEvents() {
  $('btnTheme').addEventListener('click', () => applyTheme(!isDarkTheme));

  document.querySelectorAll('.drive-btn').forEach(btn => {
    btn.addEventListener('click', () => switchDrive(btn.dataset.drive));
  });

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
    const p = presetsForDrive(currentDrive).find(x => x.key === e.target.value);
    if (p) { lastTorqueSummary = ''; partMaterialOverrides.clear(); loadInputToForm(p); recalculate(); }
  });

  $('tandemMode').addEventListener('change', () => { toggleTandemFields(); recalculate(); });
  $('useBearingRollers').addEventListener('change', e => {
    if (e.target.checked) {
      const zp = parseFloat($('pins').value) || 30;
      const rw = parseFloat($('ringPitchRadius_mm').value) || 35;
      const exc = parseFloat($('eccentricity_mm').value) || 1.0;
      const k = parseInt($('toothDiff').value, 10) || 1;
      const dr = parseFloat($('profileClearance_mm').value) ?? 0.05;
      const fit = pickFittingRollerBearing(zp, rw, exc, k, dr);
      if (fit) $('rollerBearingName').value = fit.designation;
    }
    recalculate();
  });
  $('btnAutoFix').addEventListener('click', runAutoFix);
  $('btnGuardFix3d').addEventListener('click', runAutoFix);
  $('btnGuardFix2d').addEventListener('click', runAutoFix);
  $('btnAdaptOthers').addEventListener('click', runAdaptOthers);
  $('btnGuardAdapt3d').addEventListener('click', runAdaptOthers);
  $('btnGuardAdapt2d').addEventListener('click', runAdaptOthers);

  $('motorMountName').addEventListener('change', e => {
    $('inputShaftDia_mm').value = CATALOG.findMotorMount(e.target.value).shaftDia_mm;
  });
  $('pl_motorMountName').addEventListener('change', e => {
    $('pl_inputShaftDia_mm').value = CATALOG.findMotorMount(e.target.value).shaftDia_mm;
  });
  $('sw_motorMountName').addEventListener('change', e => {
    $('sw_inputShaftDia_mm').value = CATALOG.findMotorMount(e.target.value).shaftDia_mm;
  });

  $('btnCheck').addEventListener('click', checkParameters);
  $('btnBuild').addEventListener('click', buildModel);
  $('btnSizeTorque').addEventListener('click', () => {
    readFormToInput();
    const sized = sizeByTorque(currentDrive, currentInp);
    lastTorqueSummary = sized.summary;
    loadInputToForm(sized.input);
    recalculate();
  });

  // Zero-backlash quick buttons & dirty tracking on manual sidebar input
  $('btnZeroBacklashCyc').addEventListener('click', () => { $('backlash_arcmin').value = '0'; markDirty(); });
  $('btnZeroBacklashPl').addEventListener('click', () => { $('pl_backlash_arcmin').value = '0'; markDirty(); });
  $('btnZeroBacklashSw').addEventListener('click', () => { $('sw_backlash_arcmin').value = '0'; markDirty(); });
  document.querySelector('.sidebar').addEventListener('input', e => {
    if (e.target.matches('input, select')) {
      lastTorqueSummary = '';
      markDirty();
    }
  });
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

  const getExportSelection = () => ({
    stepAssembly: !!$('exp_step_asm')?.checked,
    stepParts: !!$('exp_step_parts')?.checked,
    solidworks: !!$('exp_sw2020')?.checked,
    fusion360: !!$('exp_fusion360')?.checked,
    freecad: !!$('exp_freecad')?.checked,
    stlAssembly: !!$('exp_stl_asm')?.checked,
    stlParts: !!$('exp_stl_parts')?.checked,
    dxf: !!$('exp_dxf')?.checked,
    docs: !!$('exp_docs')?.checked
  });

  const updateExportSummary = () => {
    const sel = getExportSelection();
    const partCnt = currentAsm?.parts?.length || 0;
    const dxfCnt = Array.isArray(currentAsm?.dxfFiles)
      ? currentAsm.dxfFiles.length
      : (currentCalc?.result?.isTandem ? 8 : 6);
    let totalFiles = 0;
    const tags = [];
    if (sel.stepAssembly) { totalFiles += 1; tags.push('STEP Montaj'); }
    if (sel.stepParts) { totalFiles += partCnt; tags.push(`STEP Parcalar (${partCnt})`); }
    if (sel.solidworks) { totalFiles += 2; tags.push('SolidWorks 2020+'); }
    if (sel.fusion360) { totalFiles += 1; tags.push('Fusion 360'); }
    if (sel.freecad) { totalFiles += 1; tags.push('FreeCAD'); }
    if (sel.stlAssembly) { totalFiles += 1; tags.push('STL Montaj'); }
    if (sel.stlParts) { totalFiles += partCnt; tags.push(`STL Parcalar (${partCnt})`); }
    if (sel.dxf) { totalFiles += dxfCnt; tags.push(`DXF (${dxfCnt})`); }
    if (sel.docs) { totalFiles += 5; tags.push('Formullu Rapor (HTML+TXT) + BOM + JSON'); }
    else if (sel.solidworks || sel.fusion360 || sel.freecad) { totalFiles += 1; tags.push('CAD Rehber'); }

    const sumEl = $('expSummary');
    const confirmBtn = $('btnConfirmExport');
    if (sumEl) {
      sumEl.classList.toggle('err', totalFiles === 0);
      if (totalFiles === 0) {
        sumEl.textContent = 'Hicbir format secilmedi. En az bir format isaretleyin.';
      } else {
        const heavy = sel.stepParts ? ' (Not: Tekil STEP uretimi 1-3 sn surebilir)' : '';
        sumEl.textContent = `${totalFiles} dosya secildi: ${tags.join(' + ')}${heavy}`;
      }
    }
    if (confirmBtn) confirmBtn.disabled = totalFiles === 0;
  };

  const openExportModal = () => {
    if (currentGuard?.blocked) {
      downloadBlob('blocked.zip', '', 'application/zip');
      return;
    }
    if (!currentAsm) recalculate();
    if (currentGuard?.blocked || !currentAsm) return;
    updateExportSummary();
    $('exportModal')?.classList.add('open');
  };

  $('btnDownloadZip').addEventListener('click', openExportModal);
  $('btnPrintReport')?.addEventListener('click', () => {
    if (!currentCalc?.result) return;
    const html = exportStandaloneReportHtml(currentDrive, currentInp, currentCalc.result);
    const win = window.open('', '_blank', 'width=980,height=800');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      setTimeout(() => { try { win.focus(); win.print(); } catch {} }, 250);
    } else {
      window.print();
    }
  });
  $('btnDownloadHtmlReport')?.addEventListener('click', () => {
    if (!currentCalc?.result) return;
    downloadBlob(
      `cycloreducto_${currentDrive}_hesap_raporu.html`,
      () => exportStandaloneReportHtml(currentDrive, currentInp, currentCalc.result),
      'text/html;charset=utf-8',
      true
    );
  });
  $('btnDownloadTxtReport')?.addEventListener('click', () => {
    if (!currentCalc?.result) return;
    downloadBlob('report.txt', currentCalc.result.report, 'text/plain;charset=utf-8', true);
  });
  $('btnCloseExport')?.addEventListener('click', () => $('exportModal')?.classList.remove('open'));
  $('exportModal')?.addEventListener('click', e => {
    if (e.target === $('exportModal')) $('exportModal').classList.remove('open');
  });
  document.querySelectorAll('.export-options-grid input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', updateExportSummary);
  });
  $('btnExpSelectAll')?.addEventListener('click', () => {
    document.querySelectorAll('.export-options-grid input[type="checkbox"]').forEach(cb => { cb.checked = true; });
    updateExportSummary();
  });
  $('btnExpClearAll')?.addEventListener('click', () => {
    document.querySelectorAll('.export-options-grid input[type="checkbox"]').forEach(cb => { cb.checked = false; });
    updateExportSummary();
  });
  $('btnExpCadOnly')?.addEventListener('click', () => {
    const wanted = new Set(['exp_step_asm', 'exp_sw2020', 'exp_fusion360', 'exp_dxf', 'exp_docs']);
    document.querySelectorAll('.export-options-grid input[type="checkbox"]').forEach(cb => { cb.checked = wanted.has(cb.id); });
    updateExportSummary();
  });
  $('btnExpPrintOnly')?.addEventListener('click', () => {
    const wanted = new Set(['exp_stl_asm', 'exp_stl_parts', 'exp_docs']);
    document.querySelectorAll('.export-options-grid input[type="checkbox"]').forEach(cb => { cb.checked = wanted.has(cb.id); });
    updateExportSummary();
  });
  $('btnConfirmExport')?.addEventListener('click', () => {
    if (currentGuard?.blocked || !currentAsm) return;
    const sel = getExportSelection();
    const entries = buildFullPackageEntries(currentAsm, sel);
    if (!entries.length) return;
    const r = currentCalc.result;
    const slug =
      currentDrive === 'planetary' ? `cycloreducto_planet_${r.totalRatio.toFixed(1)}to1` :
      currentDrive === 'strainwave' ? `cycloreducto_strainwave_${r.totalRatio.toFixed(0)}to1` :
      r.isTandem ? `cycloreducto_tandem_${r.totalRatio.toFixed(0)}to1` :
      `cycloreducto_Zp${r.zp}_e${r.e}_Rw${r.rw}`;
    downloadBlob(`${slug}.zip`, () => buildZip(entries), 'application/zip');
    $('exportModal')?.classList.remove('open');
  });

  $('btnTreeModeParts')?.addEventListener('click', () => {
    treeViewMode = 'parts';
    renderTreePanel();
  });
  $('btnTreeModeMaterials')?.addEventListener('click', () => {
    treeViewMode = 'materials';
    renderTreePanel();
  });
  $('btn3dToggleTree')?.addEventListener('click', () => {
    const dr = $('partsDrawer');
    if (!dr) return;
    const collapsed = dr.classList.toggle('collapsed');
    $('btn3dToggleTree').classList.toggle('active', !collapsed);
    viewer3d?.resize();
  });

  // 3D Toolbar
  $('btn3dAnim').addEventListener('click', () => viewer3d?.setAnimating(!viewer3d.animating));
  $('btn3dStepBack').addEventListener('click', () => viewer3d?.stepPhi((-5 * Math.PI) / 180));
  $('btn3dStepFwd').addEventListener('click', () => viewer3d?.stepPhi((5 * Math.PI) / 180));
  $('btn3dReset').addEventListener('click', () => viewer3d?.resetPhi());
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
  $('rngPhi3d').addEventListener('input', e => {
    if (!viewer3d) return;
    viewer3d.setAnimating(false);
    viewer3d.setPhi((Number(e.target.value) * Math.PI) / 180);
  });
  $('rngExplode').addEventListener('input', e => {
    $('lblExplode').textContent = `${e.target.value}%`;
    viewer3d?.setExplode(Number(e.target.value));
  });
  $('btn3dFit').addEventListener('click', () => viewer3d?.setView('fit'));
  $('btn3dTop').addEventListener('click', () => viewer3d?.setView('top'));
  $('btn3dBottom').addEventListener('click', () => viewer3d?.setView('bottom'));
  $('btn3dFront').addEventListener('click', () => viewer3d?.setView('front'));
  $('btn3dBack').addEventListener('click', () => viewer3d?.setView('back'));
  $('btn3dLeft').addEventListener('click', () => viewer3d?.setView('left'));
  $('btn3dRight').addEventListener('click', () => viewer3d?.setView('right'));
  $('sel3dCorner').addEventListener('change', e => viewer3d?.setView(e.target.value));
  $('btn3dProj').addEventListener('click', () => viewer3d?.setProjection(!viewer3d.isOrtho));
  $('btn3dPng').addEventListener('click', () => {
    if (!viewer3d) return;
    const a = document.createElement('a');
    a.href = viewer3d.capturePng();
    a.download = `cycloreducto_${currentDrive}_3d.png`;
    a.click();
  });

  $('btn3dSelectAll').addEventListener('click', () => viewer3d?.selectAllParts());
  $('btn3dClearSel').addEventListener('click', () => viewer3d?.clearSelection());
  $('btn3dTransAll').addEventListener('click', () => viewer3d?.setAllTransparent(0.25));
  $('btn3dHideSel').addEventListener('click', () => viewer3d?.hideSelectedParts());
  $('btn3dIsolate').addEventListener('click', () => viewer3d?.isolateSelectedParts());
  $('btn3dShowAll').addEventListener('click', () => viewer3d?.showAllParts());
  $('btn3dTransSel').addEventListener('click', () => viewer3d?.toggleSelectedTransparent());
  $('sel3dOpacity').addEventListener('change', e => viewer3d?.setSelectedOpacity(Number(e.target.value)));
  $('btn3dXray').addEventListener('click', () => viewer3d?.setHousingXray(!viewer3d.housingXray));
  $('btn3dSolidAll').addEventListener('click', () => viewer3d?.resetAllOpacities());
  $('btn3dImport').addEventListener('click', () => $('file3dImport').click());
  $('file3dImport').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file || !viewer3d) return;
    try {
      await viewer3d.importExternalFile(file);
    } catch (err) {
      $('statusBox').className = 'status-box err';
      $('statusBox').textContent = `3B Ice Aktarma Hatasi: ${err.message}`;
    } finally {
      e.target.value = '';
    }
  });
  $('btn3dEdges').addEventListener('click', () => viewer3d?.setShowEdges(!viewer3d.showEdges));
  $('btn3dArrows').addEventListener('click', () => viewer3d?.setShowIndicators(!viewer3d.showIndicators));
  $('btn3dMeasure').addEventListener('click', () => viewer3d?.setMeasuring(!viewer3d.measuring));
  $('chk3dSnap').addEventListener('change', e => viewer3d?.setVertexSnap(e.target.checked));
  $('btn3dClearMeas').addEventListener('click', () => viewer3d?.clearMeasurements());

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if ($('exportModal')?.classList.contains('open')) {
        $('exportModal').classList.remove('open');
        return;
      }
      if ($('disclaimerModal')?.classList.contains('open')) {
        $('disclaimerModal').classList.remove('open');
        return;
      }
      if (viewer3d?.measuring) {
        if (viewer3d.pendingPoint) {
          viewer3d.cancelPendingMeasure();
          viewer3d.onMeasureChange?.();
        } else {
          viewer3d.setMeasuring(false);
        }
      }
    }
  });

  // 2D Toolbar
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

  $('disclaimerText').textContent = DISCLAIMER_TR;
  $('btnShowDisclaimer').addEventListener('click', () => $('disclaimerModal').classList.add('open'));
  $('btnCloseDisclaimer').addEventListener('click', () => $('disclaimerModal').classList.remove('open'));
  $('disclaimerModal').addEventListener('click', e => {
    if (e.target === $('disclaimerModal')) $('disclaimerModal').classList.remove('open');
  });
}

function init() {
  populateCatalogSelects();
  populatePresetDropdown('cycloidal');
  update2dLayerLabels('cycloidal');
  loadInputToForm(PRESETS.nema17);
  setupEvents();

  let savedDark = false;
  try { savedDark = localStorage.getItem('cyclo_theme') === 'dark'; } catch {}
  applyTheme(savedDark);

  try {
    viewer3d = new Viewer3D($('viewer3dContainer'), $('measureLayer'));
    viewer3d.setTheme(savedDark);
    viewer3d.setSpeed(Number($('rngSpeed3d').value) || 1.5);
    viewer3d.onStateChange = () => sync3dUi();
    viewer3d.onMeasureChange = () => update3dHud();
    viewer3d.onTelemetry = t => {
      lastTelemetry = t;
      const scrub = $('rngPhi3d');
      if (scrub && document.activeElement !== scrub) scrub.value = Math.round(t.phiDeg);
      $('lblPhi3d').textContent = `${Math.round(t.phiDeg)}°`;
      update3dHud();
    };
  } catch (err) {
    $('viewer3dContainer').innerHTML = `<div style="padding:20px;color:#dc2626">WebGL 3B Goruntuleyici baslatilamadi: ${err.message}. 2B Kesit ve tum STL/STEP/DXF indirmeleri aktif olarak calismaktadir.</div>`;
  }

  recalculate();
  requestAnimationFrame(tick2d);
}

init();
