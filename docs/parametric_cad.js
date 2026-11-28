// CycloReducto 2.0 — Native Editable Parametric CAD Generators
// SolidWorks 2020+ VBA Macro (.bas), SolidWorks Equations (.txt),
// Autodesk Fusion 360 Python API (.py), and FreeCAD Parametric Python (.py)
// Author: Dr. Iskender OZKUL (2026)

function fmt(v, d = 5) {
  const n = Number(v);
  if (!Number.isFinite(n) || Math.abs(n) < 1e-9) return '0';
  return Number(n.toFixed(d)).toString();
}

function cleanAscii(s) {
  return String(s).replace(/°/g, ' deg').replace(/[^\x20-\x7e]/g, '');
}

function samplePts2D(xs, ys, maxPts = 144) {
  const n = Math.min(xs.length, ys.length);
  if (n <= maxPts) return xs.map((x, i) => ({ x, y: ys[i] }));
  const step = n / maxPts;
  const out = [];
  for (let i = 0; i < maxPts; i++) {
    const idx = Math.floor(i * step) % n;
    out.push({ x: xs[idx], y: ys[idx] });
  }
  return out;
}

function profilePtsForDrive(asm) {
  const drive = asm.driveType || asm.result?.driveType || 'cycloidal';
  const r = asm.result;
  if (drive === 'planetary') {
    return samplePts2D(r.sunProfile.map(p => p.x), r.sunProfile.map(p => p.y), 140);
  }
  if (drive === 'strainwave') {
    const nTooth = Math.min(180, r.zf * 2);
    const step = (2.0 * Math.PI) / r.zf;
    const pts = [];
    for (let i = 0; i < nTooth; i++) {
      const th = (2.0 * Math.PI * i) / nTooth;
      const u = (((th % step) + step) % step) / step - 0.5;
      const au = Math.abs(u);
      let off = -r.hf;
      if (au < 0.14) off = r.ha;
      else if (au < 0.30) off = -r.hf + (r.ha + r.hf) * ((0.30 - au) / 0.16);
      const rad = r.r0 + off + r.w0 * Math.cos(2.0 * th);
      pts.push({ x: rad * Math.cos(th), y: rad * Math.sin(th) });
    }
    return pts;
  }
  const r1 = r.isTandem ? r.stage1 : r;
  return samplePts2D(r1.profileX, r1.profileY, 144);
}

export function exportSolidWorksEquations(asm) {
  const drive = asm.driveType || asm.result?.driveType || 'cycloidal';
  const inp = asm.input;
  const r = asm.result;
  const lines = [
    "' CycloReducto 2.0 - SolidWorks 2020+ Global Variables & Equations",
    "' DISCLAIMER: Educational & preliminary design only. NO LIABILITY.",
    "' Import: SolidWorks -> Tools -> Equations -> Import...",
    ""
  ];

  if (drive === 'planetary') {
    lines.push(
      `"Zs_SunTeeth" = ${r.zs}`,
      `"Zp_PlanetTeeth" = ${r.zp}`,
      `"Zr_RingTeeth" = ${r.zr}`,
      `"Np_PlanetCount" = ${r.np}`,
      `"Module_m" = ${fmt(r.m)}mm`,
      `"PressureAngle" = ${fmt(r.alphaDeg)}deg`,
      `"FaceWidth_b" = ${fmt(r.b)}mm`,
      `"OrbitRadius" = ${fmt(r.orbitR)}mm`,
      `"SunPitchDia" = ${fmt(2 * r.rpS)}mm`,
      `"PlanetPitchDia" = ${fmt(2 * r.rpP)}mm`,
      `"RingPitchDia" = ${fmt(2 * r.rpR)}mm`,
      `"InputShaftDia" = ${fmt(inp.inputShaftDia_mm)}mm`,
      `"HousingOD" = ${fmt(2 * r.housingOuterR)}mm`
    );
  } else if (drive === 'strainwave') {
    lines.push(
      `"Zf_FlexTeeth" = ${r.zf}`,
      `"Zc_CircTeeth" = ${r.zc}`,
      `"Module_m" = ${fmt(r.m)}mm`,
      `"RadialDeflection_w0" = ${fmt(r.w0)}mm`,
      `"FlexPitchRadius_R0" = ${fmt(r.r0)}mm`,
      `"CupLength_L" = ${fmt(r.cupL)}mm`,
      `"CupWall_t" = ${fmt(r.t)}mm`,
      `"ToothWidth_b" = ${fmt(r.toothW)}mm`,
      `"CamMajorR" = ${fmt(r.camMajorR)}mm`,
      `"CamMinorR" = ${fmt(r.camMinorR)}mm`,
      `"InputShaftDia" = ${fmt(inp.inputShaftDia_mm)}mm`,
      `"HousingOD" = ${fmt(2 * r.housingOuterR)}mm`
    );
  } else {
    const r1 = r.isTandem ? r.stage1 : r;
    lines.push(
      `"Zp_Pins" = ${r1.zp}`,
      `"k_ToothDiff" = ${r1.toothDiff}`,
      `"Zc_Lobes" = ${r1.zc}`,
      `"Rw_PitchRadius" = ${fmt(r1.rw)}mm`,
      `"e_Eccentricity" = ${fmt(r1.e)}mm`,
      `"Dp_PinDia" = ${fmt(2 * r1.rp)}mm`,
      `"dr_Clearance" = ${fmt(r1.dr)}mm`,
      `"t_DiscWidth" = ${fmt(inp.discWidth_mm)}mm`,
      `"SpacerWidth" = ${fmt(inp.spacerWidth_mm)}mm`,
      `"N_out_Pins" = ${inp.outputPinCount}`,
      `"D_out_PinDia" = ${fmt(inp.outputPinDia_mm)}mm`,
      `"R_out_Pitch" = ${fmt(inp.outputPitchRadius_mm)}mm`,
      `"D_out_Hole" = ${fmt(r1.outputHoleDia_mm)}mm`,
      `"D_CenterBore" = ${fmt(2 * r1.boreRadius)}mm`,
      `"InputShaftDia" = ${fmt(inp.inputShaftDia_mm)}mm`,
      `"HousingOD" = ${fmt(2 * r.housingOuterR)}mm`
    );
    if (r.isTandem && r.stage2) {
      lines.push(
        "",
        "' Stage 2 (Tandem)",
        `"Zp2_Pins" = ${r.stage2.zp}`,
        `"Rw2_PitchRadius" = ${fmt(r.stage2.rw)}mm`,
        `"e2_Eccentricity" = ${fmt(r.stage2.e)}mm`,
        `"t2_DiscWidth" = ${fmt(inp.stage2DiscWidth)}mm`,
        `"R_out2_Pitch" = ${fmt(inp.stage2OutPitchR)}mm`
      );
    }
  }
  return cleanAscii(lines.join('\r\n'));
}

export function exportSolidWorks2020Macro(asm) {
  const drive = asm.driveType || asm.result?.driveType || 'cycloidal';
  const inp = asm.input;
  const r = asm.result;
  const r1 = (drive === 'cycloidal' && r.isTandem) ? r.stage1 : r;
  const profPts = profilePtsForDrive(asm);

  let extrudeDepthMm = 5.0;
  let boreDiaMm = 5.0;
  let holeLoopLines = [];
  let eqAdds = [];
  let partTitle = 'Cycloidal_Disc_1';

  if (drive === 'planetary') {
    partTitle = 'Planetary_Sun_Gear';
    extrudeDepthMm = r.b;
    boreDiaMm = inp.inputShaftDia_mm;
    eqAdds = [
      `  eqMgr.Add2 -1, """Zs"" = ${r.zs}", True`,
      `  eqMgr.Add2 -1, """Zp"" = ${r.zp}", True`,
      `  eqMgr.Add2 -1, """Zr"" = ${r.zr}", True`,
      `  eqMgr.Add2 -1, """Module_m"" = ${fmt(r.m)}mm", True`,
      `  eqMgr.Add2 -1, """FaceWidth_b"" = ${fmt(r.b)}mm", True`,
      `  eqMgr.Add2 -1, """InputShaftDia"" = ${fmt(inp.inputShaftDia_mm)}mm", True`
    ];
  } else if (drive === 'strainwave') {
    partTitle = 'StrainWave_Flexspline_Ring';
    extrudeDepthMm = r.toothW;
    boreDiaMm = 2.0 * r.rWallIn;
    eqAdds = [
      `  eqMgr.Add2 -1, """Zf"" = ${r.zf}", True`,
      `  eqMgr.Add2 -1, """Zc"" = ${r.zc}", True`,
      `  eqMgr.Add2 -1, """Module_m"" = ${fmt(r.m)}mm", True`,
      `  eqMgr.Add2 -1, """w0_Deflection"" = ${fmt(r.w0)}mm", True`,
      `  eqMgr.Add2 -1, """CupWall_t"" = ${fmt(r.t)}mm", True`,
      `  eqMgr.Add2 -1, """ToothWidth"" = ${fmt(r.toothW)}mm", True`
    ];
  } else {
    partTitle = 'Cycloidal_Disc_1';
    extrudeDepthMm = inp.discWidth_mm;
    boreDiaMm = 2.0 * r1.boreRadius;
    eqAdds = [
      `  eqMgr.Add2 -1, """Zp"" = ${r1.zp}", True`,
      `  eqMgr.Add2 -1, """Zc"" = ${r1.zc}", True`,
      `  eqMgr.Add2 -1, """Rw"" = ${fmt(r1.rw)}mm", True`,
      `  eqMgr.Add2 -1, """e"" = ${fmt(r1.e)}mm", True`,
      `  eqMgr.Add2 -1, """Dp"" = ${fmt(2 * r1.rp)}mm", True`,
      `  eqMgr.Add2 -1, """t_Disc"" = ${fmt(inp.discWidth_mm)}mm", True`,
      `  eqMgr.Add2 -1, """N_out"" = ${inp.outputPinCount}", True`,
      `  eqMgr.Add2 -1, """D_out_Hole"" = ${fmt(r1.outputHoleDia_mm)}mm", True`,
      `  eqMgr.Add2 -1, """R_out"" = ${fmt(inp.outputPitchRadius_mm)}mm", True`
    ];
    holeLoopLines = r1.disc1Holes.map(
      (h, idx) => `  Set skSeg = swModel.SketchManager.CreateCircleByRadius(${fmt(h.cx / 1000, 6)}, ${fmt(h.cy / 1000, 6)}, 0#, ${fmt(h.r / 1000, 6)}) ' Output Hole ${idx + 1}`
    );
  }

  // Build compact VBA array assignments (SolidWorks CreateSpline2 takes flat X,Y,Z meters array)
  const coordAssign = [];
  const totalP = profPts.length + 1; // closed spline repeats first point at end
  coordAssign.push(`  ReDim ptArr(${totalP * 3 - 1}) As Double`);
  for (let i = 0; i <= profPts.length; i++) {
    const p = profPts[i % profPts.length];
    const k = i * 3;
    coordAssign.push(`  ptArr(${k}) = ${fmt(p.x / 1000, 7)}: ptArr(${k + 1}) = ${fmt(p.y / 1000, 7)}: ptArr(${k + 2}) = 0#`);
  }

  const macro = [
    `' CycloReducto 2.0 - SolidWorks 2020+ Native Parametric VBA Macro (${partTitle})`,
    `' Compatible with SolidWorks 2020, 2021, 2022, 2023, 2024, 2025, 2026`,
    `' HOW TO RUN: Tools -> Macro -> Run (or New/Edit -> Paste & F5) -> Save as .SLDPRT`,
    `' DISCLAIMER: Educational / preliminary design only. NO LIABILITY.`,
    `Option Explicit`,
    ``,
    `Sub main()`,
    `  Dim swApp As Object`,
    `  Dim swModel As Object`,
    `  Dim eqMgr As Object`,
    `  Dim tplPath As String`,
    `  Dim skSeg As Object`,
    `  Dim splineData As Variant`,
    `  Dim ptArr() As Double`,
    ``,
    `  Set swApp = Application.SldWorks`,
    `  tplPath = swApp.GetUserPreferenceStringValue(8) ' swDefaultTemplatePart`,
    `  If tplPath = "" Then`,
    `    MsgBox "No default Part template found in SolidWorks.", vbExclamation`,
    `    Exit Sub`,
    `  End If`,
    `  Set swModel = swApp.NewDocument(tplPath, 0, 0#, 0#)`,
    `  If swModel Is Nothing Then Exit Sub`,
    ``,
    `  ' 1. Register Native Editable Global Variables (Tools -> Equations)`,
    `  Set eqMgr = swModel.GetEquationMgr()`,
    ...eqAdds,
    ``,
    `  ' 2. Sketch Closed Outer Profile Spline on Front Plane (Units: meters)`,
    `  swModel.Extension.SelectByID2 "Front Plane", "PLANE", 0#, 0#, 0#, False, 0, Nothing, 0`,
    `  swModel.SketchManager.InsertSketch True`,
    ...coordAssign,
    `  splineData = ptArr`,
    `  swModel.SketchManager.CreateSpline2 splineData, True`,
    `  swModel.SketchManager.InsertSketch True`,
    ``,
    `  ' 3. Boss-Extrude Main Solid Feature (${fmt(extrudeDepthMm, 3)} mm)`,
    `  swModel.FeatureManager.FeatureExtrusion2 True, False, False, 0, 0, ${fmt(extrudeDepthMm / 1000, 6)}, 0.001, False, False, False, False, 0#, 0#, False, False, False, False, True, True, True, 0, 0#, False`,
    ``,
    `  ' 4. Sketch Center Bore & Output Holes on Front Plane + Through Cut-Extrude`,
    `  swModel.Extension.SelectByID2 "Front Plane", "PLANE", 0#, 0#, 0#, False, 0, Nothing, 0`,
    `  swModel.SketchManager.InsertSketch True`,
    `  Set skSeg = swModel.SketchManager.CreateCircleByRadius(0#, 0#, 0#, ${fmt((boreDiaMm * 0.5) / 1000, 6)}) ' Center Bore`,
    ...holeLoopLines,
    `  swModel.SketchManager.InsertSketch True`,
    `  swModel.FeatureManager.FeatureCut4 True, False, True, 1, 0, ${fmt((extrudeDepthMm + 5) / 1000, 6)}, ${fmt((extrudeDepthMm + 5) / 1000, 6)}, False, False, False, False, 0#, 0#, False, False, False, False, False, True, True, True, True, False, 0, 0#, False, False`,
    ``,
    `  swModel.ForceRebuild3 True`,
    `  swModel.ViewZoomtofit2`,
    `  MsgBox "CycloReducto parametric part (${partTitle}) built! Save as SolidWorks .SLDPRT.", vbInformation`,
    `End Sub`
  ];
  return cleanAscii(macro.join('\r\n'));
}

export function exportFusion360Script(asm) {
  const drive = asm.driveType || asm.result?.driveType || 'cycloidal';
  const inp = asm.input;
  const r = asm.result;
  const r1 = (drive === 'cycloidal' && r.isTandem) ? r.stage1 : r;
  const profPts = profilePtsForDrive(asm);

  const lines = [
    '# CycloReducto 2.0 - Autodesk Fusion 360 Parametric Python API Script',
    '# HOW TO RUN: Utilities -> Scripts and Add-Ins -> (+) Create or Run this .py script',
    '# Creates native Fusion 360 User Parameters, Sketches, Extrudes & editable Timeline.',
    '# DISCLAIMER: Educational / preliminary design only. NO LIABILITY.',
    '',
    'import adsk.core',
    'import adsk.fusion',
    'import traceback',
    'import math',
    '',
    'def add_param(user_params, name, val, unit, comment):',
    '    try:',
    '        existing = user_params.itemByName(name)',
    '        if existing:',
    '            existing.expression = f"{val} {unit}".strip()',
    '        else:',
    '            user_params.add(name, adsk.core.ValueInput.createByReal(val), unit, comment)',
    '    except Exception:',
    '        pass',
    '',
    'def extrude_closed_pts(comp, name, pts_mm, depth_mm, z_offset_mm=0.0, holes_mm=None):',
    '    sketches = comp.sketches',
    '    xy_plane = comp.xYConstructionPlane',
    '    if abs(z_offset_mm) > 1e-6:',
    '        planes = comp.constructionPlanes',
    '        p_input = planes.createInput()',
    '        p_input.setByOffset(xy_plane, adsk.core.ValueInput.createByReal(z_offset_mm * 0.1))',
    '        xy_plane = planes.add(p_input)',
    '    sk = sketches.add(xy_plane)',
    '    sk.name = name + "_Sketch"',
    '    oc = adsk.core.ObjectCollection.create()',
    '    for (x, y) in pts_mm:',
    '        oc.add(adsk.core.Point3D.create(x * 0.1, y * 0.1, 0.0))',
    '    sp = sk.sketchCurves.sketchFittedSplines.add(oc)',
    '    sp.isClosed = True',
    '    if holes_mm:',
    '        for (hx, hy, hr) in holes_mm:',
    '            sk.sketchCurves.sketchCircles.addByCenterRadius(',
    '                adsk.core.Point3D.create(hx * 0.1, hy * 0.1, 0.0), hr * 0.1)',
    '    best_prof = None',
    '    best_area = -1.0',
    '    for prof in sk.profiles:',
    '        area = prof.areaProperties().area',
    '        if area > best_area:',
    '            best_area = area',
    '            best_prof = prof',
    '    if best_prof is not None:',
    '        ext = comp.features.extrudeFeatures',
    '        ext_in = ext.createInput(best_prof, adsk.fusion.FeatureOperations.NewBodyFeatureOperation)',
    '        ext_in.setDistanceExtent(False, adsk.core.ValueInput.createByReal(depth_mm * 0.1))',
    '        feat = ext.add(ext_in)',
    '        feat.name = name',
    '',
    'def run(context):',
    '    ui = None',
    '    try:',
    '        app = adsk.core.Application.get()',
    '        ui = app.userInterface',
    '        design = adsk.fusion.Design.cast(app.activeProduct)',
    '        if not design:',
    '            ui.messageBox("Please open a Fusion 360 Design workspace first.")',
    '            return',
    '        root = design.rootComponent',
    '        up = design.userParameters',
    ''
  ];

  // Put profile points into formatted Python tuples (chunks of 6 per line for cleanliness)
  const emitPtsVar = (varName, pts) => {
    lines.push(`        ${varName} = [`);
    for (let i = 0; i < pts.length; i += 5) {
      const slice = pts.slice(i, i + 5).map(p => `(${fmt(p.x, 4)}, ${fmt(p.y, 4)})`).join(', ');
      lines.push(`            ${slice},`);
    }
    lines.push('        ]');
  };

  if (drive === 'planetary') {
    const sunPts = samplePts2D(r.sunProfile.map(p => p.x), r.sunProfile.map(p => p.y), 140);
    const planPts = samplePts2D(r.planetProfile0.map(p => p.x), r.planetProfile0.map(p => p.y), 140);
    lines.push(
      `        add_param(up, "Zs_SunTeeth", ${r.zs}, "", "Sun gear teeth")`,
      `        add_param(up, "Zp_PlanetTeeth", ${r.zp}, "", "Planet gear teeth")`,
      `        add_param(up, "Zr_RingTeeth", ${r.zr}, "", "Ring gear teeth")`,
      `        add_param(up, "Np_PlanetCount", ${r.np}, "", "Number of planets")`,
      `        add_param(up, "Module_m", ${fmt(r.m * 0.1)}, "mm", "Gear module")`,
      `        add_param(up, "FaceWidth_b", ${fmt(r.b * 0.1)}, "mm", "Gear face width")`
    );
    emitPtsVar('sun_pts', sunPts);
    emitPtsVar('planet_pts', planPts);
    lines.push(
      `        extrude_closed_pts(root, "Sun_Gear", sun_pts, ${fmt(r.b)}, 0.0, [(0.0, 0.0, ${fmt(inp.inputShaftDia_mm * 0.5)})])`,
      `        for j in range(${r.np}):`,
      `            ang = 2.0 * math.pi * j / ${r.np}`,
      `            ph = ${fmt(r.planetPhase0)} - ((${r.zs} + ${r.zp}) / ${r.zp}) * ang`,
      `            ox, oy = ${fmt(r.orbitR)} * math.cos(ang), ${fmt(r.orbitR)} * math.sin(ang)`,
      `            cp, sp = math.cos(ph), math.sin(ph)`,
      `            rot_pts = [(cp * x - sp * y + ox, sp * x + cp * y + oy) for (x, y) in planet_pts]`,
      `            extrude_closed_pts(root, f"Planet_{j+1}", rot_pts, ${fmt(r.b)}, 0.0, [(ox, oy, ${fmt(r.planetPinR)})])`
    );
  } else if (drive === 'strainwave') {
    lines.push(
      `        add_param(up, "Zf_FlexTeeth", ${r.zf}, "", "Flexspline teeth")`,
      `        add_param(up, "Zc_CircTeeth", ${r.zc}, "", "Circular spline teeth")`,
      `        add_param(up, "Module_m", ${fmt(r.m * 0.1)}, "mm", "Tooth module")`,
      `        add_param(up, "w0_Deflection", ${fmt(r.w0 * 0.1)}, "mm", "Elliptical wave deflection")`,
      `        add_param(up, "CupLength_L", ${fmt(r.cupL * 0.1)}, "mm", "Flexspline cup length")`
    );
    emitPtsVar('flex_pts', profPts);
    lines.push(
      `        extrude_closed_pts(root, "Flexspline_ToothRim", flex_pts, ${fmt(r.toothW)}, 0.0, [(0.0, 0.0, ${fmt(r.rWallIn)})])`
    );
  } else {
    lines.push(
      `        add_param(up, "Zp_Pins", ${r1.zp}, "", "Fixed ring pin count")`,
      `        add_param(up, "Zc_Lobes", ${r1.zc}, "", "Cycloidal disc lobes")`,
      `        add_param(up, "Rw_PitchRadius", ${fmt(r1.rw * 0.1)}, "mm", "Ring pin pitch radius")`,
      `        add_param(up, "e_Eccentricity", ${fmt(r1.e * 0.1)}, "mm", "Eccentricity")`,
      `        add_param(up, "t_DiscWidth", ${fmt(inp.discWidth_mm * 0.1)}, "mm", "Single disc width")`,
      `        add_param(up, "R_out_Pitch", ${fmt(inp.outputPitchRadius_mm * 0.1)}, "mm", "Output hole pitch radius")`,
      `        add_param(up, "D_out_Hole", ${fmt(r1.outputHoleDia_mm * 0.1)}, "mm", "Output hole diameter")`
    );
    emitPtsVar('disc1_pts', profPts);
    const holes1 = [
      `(${fmt(r1.e)}, 0.0, ${fmt(r1.boreRadius)})`,
      ...r1.disc1Holes.map(h => `(${fmt(h.cx + r1.e)}, ${fmt(h.cy)}, ${fmt(h.r)})`)
    ];
    lines.push(`        disc1_world = [(x + ${fmt(r1.e)}, y) for (x, y) in disc1_pts]`);
    lines.push(`        holes1 = [${holes1.join(', ')}]`);
    lines.push(`        extrude_closed_pts(root, "Cycloidal_Disc_1", disc1_world, ${fmt(inp.discWidth_mm)}, 0.0, holes1)`);
    if (inp.dualDisc && r1.disc2ProfileX) {
      const disc2Pts = samplePts2D(r1.disc2ProfileX, r1.disc2ProfileY, 144);
      emitPtsVar('disc2_pts', disc2Pts);
      const holes2 = [
        `(${fmt(-r1.e)}, 0.0, ${fmt(r1.boreRadius)})`,
        ...r1.disc2Holes.map(h => `(${fmt(h.cx - r1.e)}, ${fmt(h.cy)}, ${fmt(h.r)})`)
      ];
      lines.push(`        disc2_world = [(x - ${fmt(r1.e)}, y) for (x, y) in disc2_pts]`);
      lines.push(`        holes2 = [${holes2.join(', ')}]`);
      lines.push(
        `        extrude_closed_pts(root, "Cycloidal_Disc_2", disc2_world, ${fmt(inp.discWidth_mm)}, ${fmt(inp.discWidth_mm + inp.spacerWidth_mm)}, holes2)`
      );
    }
    lines.push(
      `        pin_sk = root.sketches.add(root.xYConstructionPlane)`,
      `        pin_sk.name = "Ring_Pins_Sketch"`,
      `        for j in range(${r1.zp}):`,
      `            a = 2.0 * math.pi * j / ${r1.zp}`,
      `            pin_sk.sketchCurves.sketchCircles.addByCenterRadius(adsk.core.Point3D.create(${fmt(r1.rw)} * 0.1 * math.cos(a), ${fmt(r1.rw)} * 0.1 * math.sin(a), 0.0), ${fmt(r1.rp * 0.1)})`
    );
  }

  lines.push(
    `        ui.messageBox("CycloReducto parametric geometry created successfully!\\nEdit dimensions anytime via Modify -> Change Parameters.")`,
    '    except Exception:',
    '        if ui:',
    '            ui.messageBox("Error running script:\\n" + traceback.format_exc())'
  );
  return cleanAscii(lines.join('\n'));
}

export function exportFreeCadScript(asm) {
  const drive = asm.driveType || asm.result?.driveType || 'cycloidal';
  const inp = asm.input;
  const r = asm.result;
  const r1 = (drive === 'cycloidal' && r.isTandem) ? r.stage1 : r;
  const profPts = profilePtsForDrive(asm);

  const lines = [
    '# CycloReducto 2.0 - FreeCAD Parametric Python B-Rep Script',
    '# HOW TO RUN: FreeCAD -> Macro -> Execute macro (or open in Python console)',
    '# Builds native editable B-Rep solids + Spreadsheet Parameters.',
    '# DISCLAIMER: Educational / preliminary design only. NO LIABILITY.',
    '',
    'import math',
    'import FreeCAD as App',
    'import Part',
    '',
    'doc = App.newDocument("CycloReducto_Parametric")',
    'sheet = doc.addObject("Spreadsheet::Sheet", "Parameters")',
    '',
    'def set_p(row, name, val):',
    '    sheet.set(f"A{row}", str(name))',
    '    sheet.set(f"B{row}", str(val))',
    '',
    'def make_extruded_part(name, pts_2d, depth, z0=0.0, holes=None):',
    '    vecs = [App.Vector(x, y, z0) for (x, y) in pts_2d]',
    '    vecs.append(vecs[0])',
    '    wire = Part.makePolygon(vecs)',
    '    face = Part.Face(wire)',
    '    solid = face.extrude(App.Vector(0, 0, depth))',
    '    if holes:',
    '        for (hx, hy, hr) in holes:',
    '            cyl = Part.makeCylinder(hr, depth + 2.0, App.Vector(hx, hy, z0 - 1.0))',
    '            solid = solid.cut(cyl)',
    '    obj = doc.addObject("Part::Feature", name)',
    '    obj.Shape = solid',
    '    return obj',
    ''
  ];

  lines.push(`pts_main = [`);
  for (let i = 0; i < profPts.length; i += 5) {
    lines.push('    ' + profPts.slice(i, i + 5).map(p => `(${fmt(p.x, 4)}, ${fmt(p.y, 4)})`).join(', ') + ',');
  }
  lines.push(']');

  if (drive === 'planetary') {
    lines.push(
      `set_p(1, "Zs", ${r.zs})`,
      `set_p(2, "Zp", ${r.zp})`,
      `set_p(3, "Zr", ${r.zr})`,
      `set_p(4, "Np", ${r.np})`,
      `set_p(5, "Module_mm", ${fmt(r.m)})`,
      `make_extruded_part("Sun_Gear", pts_main, ${fmt(r.b)}, 0.0, [(0.0, 0.0, ${fmt(inp.inputShaftDia_mm * 0.5)})])`
    );
  } else if (drive === 'strainwave') {
    lines.push(
      `set_p(1, "Zf", ${r.zf})`,
      `set_p(2, "Zc", ${r.zc})`,
      `set_p(3, "Module_mm", ${fmt(r.m)})`,
      `set_p(4, "w0_mm", ${fmt(r.w0)})`,
      `make_extruded_part("Flexspline_Rim", pts_main, ${fmt(r.toothW)}, 0.0, [(0.0, 0.0, ${fmt(r.rWallIn)})])`
    );
  } else {
    const holes = [
      `(${fmt(r1.e)}, 0.0, ${fmt(r1.boreRadius)})`,
      ...r1.disc1Holes.map(h => `(${fmt(h.cx + r1.e)}, ${fmt(h.cy)}, ${fmt(h.r)})`)
    ];
    lines.push(
      `set_p(1, "Zp", ${r1.zp})`,
      `set_p(2, "Zc", ${r1.zc})`,
      `set_p(3, "Rw_mm", ${fmt(r1.rw)})`,
      `set_p(4, "e_mm", ${fmt(r1.e)})`,
      `set_p(5, "DiscWidth_mm", ${fmt(inp.discWidth_mm)})`,
      `disc1_world = [(x + ${fmt(r1.e)}, y) for (x, y) in pts_main]`,
      `make_extruded_part("Cycloidal_Disc_1", disc1_world, ${fmt(inp.discWidth_mm)}, 0.0, [${holes.join(', ')}])`
    );
  }

  lines.push('doc.recompute()');
  return cleanAscii(lines.join('\n'));
}

export function exportCadGuideTxt(asm) {
  const drive = asm.driveType || asm.result?.driveType || 'cycloidal';
  return cleanAscii([
    '========================================================================',
    'CYCLOREDUCTO 2.0 - SOLIDWORKS 2020+, FUSION 360 & FREECAD KULLANIM REHBERI',
    '========================================================================',
    'UYARI: Egitim ve on tasarim amaclidir. Hicbir uretim/kullanim sorumlulugu kabul edilmez.',
    '',
    `Aktif Mimari: ${drive.toUpperCase()}`,
    '',
    '1) EVRENSEL B-REP KATI MODEL (STEP AP214 - .step)',
    '   - SolidWorks 2020+, Autodesk Fusion 360, Inventor, CATIA, Onshape ve FreeCAD ile direkt acilir.',
    '   - File -> Open -> 00_full_assembly.step (veya step/ klasorundeki tekil parcalar).',
    '   - SolidWorks icerisinde feature agaci duzenlemek isterseniz sag tik -> FeatureWorks -> Recognize Features',
    '     veya asagidaki NATIVE PARAMETRIK makroyu kullanin.',
    '',
    '2) SOLIDWORKS 2020+ NATIVE DUZENLENEBILIR PARCA (.SLDPRT OLUSTURMA)',
    '   - solidworks_2020_parametric.bas dosyasini indirin.',
    '   - SolidWorks 2020 (veya ustu) acin -> Tools -> Macro -> Run (Araclar -> Makro -> Calistir).',
    '   - .bas dosyasini secin. Program otomatik olarak Global Degiskenleri (Equations), Spline Cizimini,',
    '     Boss-Extrude ve Delik kesimlerini yerel SolidWorks agacinda olusturur.',
    '   - Ardindan File -> Save As -> .SLDPRT olarak kaydedin; Tools -> Equations uzerinden olculeri duzenleyin.',
    '   - Ayrica solidworks_equations.txt dosyasi Tools -> Equations -> Import ile her parcaya aktarilabilir.',
    '',
    '3) AUTODESK FUSION 360 NATIVE PARAMETRIK TIMELINE (.py)',
    '   - fusion360_parametric.py dosyasini indirin.',
    '   - Fusion 360 -> Utilities -> Scripts and Add-Ins -> Scripts -> (+) Create (Python) -> icerigi yapistirip Run deyin.',
    '   - Modify -> Change Parameters menusunde tum olculer canli duzenlenebilir olarak tanimlanir.',
    '',
    '4) FREECAD ACIK KAYNAK PARAMETRIK MODEL (.py)',
    '   - freecad_parametric.py dosyasini Macro -> Execute macro ile calistirin.',
    '   - Parameters tablosu ve duzenlenebilir B-Rep kati govde otomatik olusturulur.'
  ].join('\r\n'));
}
