// CycloReducto 2.0 — Three.js 3D Full-Assembly, Bright CAD Studio, Edges, Part Controls & 3D Measurement Viewer
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class Viewer3D {
  constructor(container, measureLayer = null) {
    this.container = container;
    this.measureLayer = measureLayer;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 5000);
    this.camera.up.set(0, 0, 1);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;

    this._initStudioEnv();

    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.35);
    this.scene.add(this.hemiLight);
    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    this.keyLight.position.set(140, 160, 240);
    this.scene.add(this.keyLight);
    this.fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.85);
    this.fillLight.position.set(-150, -110, 120);
    this.scene.add(this.fillLight);
    this.rimLight = new THREE.DirectionalLight(0xf8fafc, 0.55);
    this.rimLight.position.set(0, 120, -140);
    this.scene.add(this.rimLight);
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
    this.scene.add(this.ambientLight);

    this.isDark = false;
    this.grid = null;
    this._rebuildGrid();

    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);
    this.measureGroup = new THREE.Group();
    this.scene.add(this.measureGroup);

    this.partEntries = [];
    this.selectedSlug = null;
    this.asm = null;
    this.explodeFactor = 0.0;
    this.housingXray = false;
    this.showEdges = true;
    this.animating = false;
    this.speed = 1.0;
    this.direction = 1;
    this.phi = 0.0;
    this.radius = 60.0;

    this.measuring = false;
    this.vertexSnap = true;
    this.pendingPoint = null;
    this.measurements = [];
    this.hoverDot = null;
    this.pendingDot = null;
    this.previewLine = null;
    this.liveTag = null;
    this.liveMid = null;
    this.measCounter = 0;

    this.raycaster = new THREE.Raycaster();
    this.onStateChange = null;
    this.onTelemetry = null;
    this.onMeasureChange = null;

    this._bindPointerEvents();

    const ro = new ResizeObserver(() => this.resize());
    ro.observe(this.container);
    this.resize();
    this._loop();
  }

  _initStudioEnv() {
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0xf1f5f9);
      const panelGeo = new THREE.PlaneGeometry(40, 40);
      const brightMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
      const coolMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide });

      const top = new THREE.Mesh(panelGeo, brightMat);
      top.position.set(0, 0, 25);
      envScene.add(top);

      const left = new THREE.Mesh(panelGeo, coolMat);
      left.position.set(-25, 0, 5);
      left.rotation.y = Math.PI / 2;
      envScene.add(left);

      const right = new THREE.Mesh(panelGeo, brightMat);
      right.position.set(25, 0, 5);
      right.rotation.y = -Math.PI / 2;
      envScene.add(right);

      this.envRT = pmrem.fromScene(envScene, 0.04);
      this.scene.environment = this.envRT.texture;
      panelGeo.dispose();
      brightMat.dispose();
      coolMat.dispose();
      pmrem.dispose();
    } catch {
      // Fallback safely if PMREM is unavailable
    }
  }

  _rebuildGrid() {
    if (this.grid) {
      this.scene.remove(this.grid);
      this.grid.geometry?.dispose();
      if (Array.isArray(this.grid.material)) this.grid.material.forEach(m => m.dispose());
      else this.grid.material?.dispose();
    }
    const cMain = this.isDark ? 0x64748b : 0x94a3b8;
    const cSub = this.isDark ? 0x334155 : 0xcbd5e1;
    this.grid = new THREE.GridHelper(260, 26, cMain, cSub);
    this.grid.rotation.x = Math.PI / 2;
    this.grid.position.z = -1.0;
    this.scene.add(this.grid);
  }

  setTheme(isDark) {
    this.isDark = !!isDark;
    this._rebuildGrid();
    this.hemiLight.intensity = this.isDark ? 1.25 : 1.35;
    this.keyLight.intensity = this.isDark ? 1.55 : 1.45;
    this._applyHighlight();
  }

  resize() {
    const w = Math.max(10, this.container.clientWidth);
    const h = Math.max(10, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  loadAssembly(asm) {
    this.asm = asm;
    this.clearMeasurements();
    while (this.rootGroup.children.length > 0) {
      const ch = this.rootGroup.children[0];
      ch.children?.forEach(c => { c.geometry?.dispose(); c.material?.dispose(); });
      ch.geometry?.dispose();
      ch.material?.dispose();
      this.rootGroup.remove(ch);
    }
    const prevSlugs = new Set(asm.parts.map(p => p.fileSlug));
    if (this.selectedSlug && !prevSlugs.has(this.selectedSlug)) this.selectedSlug = null;
    this.partEntries = [];

    for (const part of asm.parts) {
      const tris = part.triangles;
      const positions = new Float32Array(tris.length * 9);
      const normals = new Float32Array(tris.length * 9);
      let ptr = 0;

      for (const [a, b, c] of tris) {
        const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
        const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const len = Math.hypot(nx, ny, nz) || 1.0;
        nx /= len; ny /= len; nz /= len;

        positions[ptr] = a.x; positions[ptr + 1] = a.y; positions[ptr + 2] = a.z;
        positions[ptr + 3] = b.x; positions[ptr + 4] = b.y; positions[ptr + 5] = b.z;
        positions[ptr + 6] = c.x; positions[ptr + 7] = c.y; positions[ptr + 8] = c.z;

        normals[ptr] = nx; normals[ptr + 1] = ny; normals[ptr + 2] = nz;
        normals[ptr + 3] = nx; normals[ptr + 4] = ny; normals[ptr + 5] = nz;
        normals[ptr + 6] = nx; normals[ptr + 7] = ny; normals[ptr + 8] = nz;
        ptr += 9;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      geo.computeBoundingBox();
      const bboxSize = new THREE.Vector3();
      if (geo.boundingBox) geo.boundingBox.getSize(bboxSize);

      const baseOpacity = part.opacity;
      const isHousing = part.fileSlug === '01_housing_base' || part.fileSlug === '08_housing_cover' || part.fileSlug === '10_interstage_housing';
      const op = (this.housingXray && isHousing) ? 0.20 : baseOpacity;

      const mat = new THREE.MeshStandardMaterial({
        color: part.colorHex,
        metalness: 0.16,
        roughness: 0.42,
        transparent: op < 0.99,
        opacity: op,
        side: THREE.DoubleSide,
        depthWrite: op >= 0.99,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1
      });

      const mesh = new THREE.Mesh(geo, mat);

      const edgeGeo = new THREE.EdgesGeometry(geo, 26);
      const edgeMat = new THREE.LineBasicMaterial({
        color: this.isDark ? 0xe2e8f0 : 0x1e293b,
        transparent: true,
        opacity: this.isDark ? 0.48 : 0.42
      });
      const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
      edgeLines.visible = this.showEdges;
      mesh.add(edgeLines);

      this.rootGroup.add(mesh);
      this.partEntries.push({
        part,
        mesh,
        edgeLines,
        baseOpacity,
        currentOpacity: op,
        isHousing,
        visible: true,
        bboxSize
      });
    }

    this.radius = Math.max(25, asm.result.commonHousingOuterR || asm.result.housingOuterR || 50);
    this.updateTransforms();
    this._applyHighlight();
    this.setView('iso');
    this.onStateChange?.();
  }

  _applyPartOpacity(entry, op) {
    entry.currentOpacity = op;
    entry.mesh.material.opacity = op;
    entry.mesh.material.transparent = op < 0.99;
    entry.mesh.material.depthWrite = op >= 0.99;
    entry.mesh.material.needsUpdate = true;
    entry.edgeLines.material.opacity = op < 0.5 ? 0.22 : (this.isDark ? 0.48 : 0.42);
  }

  _applyHighlight() {
    const defEdge = this.isDark ? 0xe2e8f0 : 0x1e293b;
    const selEdge = this.isDark ? 0x38bdf8 : 0x0284c7;
    for (const e of this.partEntries) {
      const sel = e.part.fileSlug === this.selectedSlug;
      e.mesh.material.emissive.setHex(sel ? 0x0284c7 : 0x000000);
      e.mesh.material.emissiveIntensity = sel ? 0.24 : 0.0;
      e.edgeLines.material.color.setHex(sel ? selEdge : defEdge);
      e.edgeLines.material.opacity = sel ? 0.92 : (e.currentOpacity < 0.5 ? 0.22 : (this.isDark ? 0.48 : 0.42));
    }
  }

  selectPart(fileSlug) {
    this.selectedSlug = fileSlug || null;
    this._applyHighlight();
    this.onStateChange?.();
    this._emitTelemetry();
  }

  getSelectedEntry() {
    return this.partEntries.find(x => x.part.fileSlug === this.selectedSlug) || null;
  }

  getPartStates() {
    return this.partEntries.map(e => ({
      fileSlug: e.part.fileSlug,
      displayName: e.part.displayName,
      visible: e.visible,
      opacity: e.currentOpacity,
      baseOpacity: e.baseOpacity,
      isHousing: e.isHousing,
      selected: e.part.fileSlug === this.selectedSlug,
      bboxSize: e.bboxSize
    }));
  }

  setPartVisible(fileSlug, vis) {
    const e = this.partEntries.find(x => x.part.fileSlug === fileSlug);
    if (!e) return;
    e.visible = vis;
    e.mesh.visible = vis;
    this.onStateChange?.();
  }

  togglePartVisible(fileSlug) {
    const e = this.partEntries.find(x => x.part.fileSlug === fileSlug);
    if (!e) return;
    this.setPartVisible(fileSlug, !e.visible);
  }

  isolatePart(fileSlug) {
    if (!fileSlug) return;
    for (const e of this.partEntries) {
      const v = e.part.fileSlug === fileSlug;
      e.visible = v;
      e.mesh.visible = v;
    }
    this.selectPart(fileSlug);
    this.setView('fit');
  }

  showAllParts() {
    for (const e of this.partEntries) {
      e.visible = true;
      e.mesh.visible = true;
    }
    this.onStateChange?.();
  }

  setPartOpacity(fileSlug, opacity) {
    const e = this.partEntries.find(x => x.part.fileSlug === fileSlug);
    if (!e) return;
    this._applyPartOpacity(e, Math.max(0.08, Math.min(1.0, opacity)));
    this.onStateChange?.();
  }

  togglePartTransparent(fileSlug) {
    const e = this.partEntries.find(x => x.part.fileSlug === fileSlug);
    if (!e) return;
    const next = e.currentOpacity < 0.6 ? e.baseOpacity : 0.25;
    this._applyPartOpacity(e, next);
    this.onStateChange?.();
  }

  resetAllOpacities() {
    this.housingXray = false;
    for (const e of this.partEntries) this._applyPartOpacity(e, e.baseOpacity);
    this.onStateChange?.();
  }

  setShowEdges(on) {
    this.showEdges = !!on;
    for (const e of this.partEntries) e.edgeLines.visible = this.showEdges;
    this.onStateChange?.();
  }

  setExplode(percent) {
    this.explodeFactor = Math.max(0, Math.min(1, percent / 100.0));
    this.updateTransforms();
  }

  setHousingXray(on) {
    this.housingXray = !!on;
    for (const e of this.partEntries) {
      if (!e.isHousing) continue;
      this._applyPartOpacity(e, this.housingXray ? 0.20 : e.baseOpacity);
    }
    this.onStateChange?.();
  }

  setAnimating(on) {
    this.animating = !!on;
    if (this.animating && this.explodeFactor < 0.05) {
      const opaqueHousing = this.partEntries.some(e => e.isHousing && e.visible && e.currentOpacity > 0.5);
      if (opaqueHousing) this.setHousingXray(true);
    }
    this.onStateChange?.();
  }

  stepPhi(deltaRad) {
    this.animating = false;
    this.phi += deltaRad;
    this.updateTransforms();
    this.onStateChange?.();
  }

  setSpeed(mult) { this.speed = Math.max(0.1, mult); }
  setDirection(dir) { this.direction = dir >= 0 ? 1 : -1; }
  setPhi(rad) { this.phi = rad; this.updateTransforms(); }
  resetPhi() { this.phi = 0; this.updateTransforms(); }

  setView(preset) {
    const d = this.radius * 3.0;
    const zMid = (this.asm?.result.totalHeight_mm || 30) * 0.5;
    if (preset === 'fit') {
      const box = new THREE.Box3();
      for (const e of this.partEntries) {
        if (!e.visible) continue;
        e.mesh.updateMatrixWorld(true);
        box.expandByObject(e.mesh);
      }
      if (!box.isEmpty()) {
        const center = new THREE.Vector3();
        const sphere = new THREE.Sphere();
        box.getCenter(center);
        box.getBoundingSphere(sphere);
        const dir = new THREE.Vector3().subVectors(this.camera.position, this.controls.target);
        if (dir.lengthSq() < 1e-6) dir.set(0.72, -0.72, 0.65);
        dir.normalize();
        const dist = Math.max(25, sphere.radius * 2.55);
        this.controls.target.copy(center);
        this.camera.position.copy(center).addScaledVector(dir, dist);
        this.controls.update();
        return;
      }
    }
    this.controls.target.set(0, 0, zMid);
    if (preset === 'top') this.camera.position.set(0.01, 0.01, zMid + d);
    else if (preset === 'front') this.camera.position.set(d, 0.01, zMid + d * 0.08);
    else this.camera.position.set(d * 0.72, -d * 0.72, zMid + d * 0.65);
    this.controls.update();
  }

  capturePng() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  // ---------- 3D Point-to-Point Measurement & Picking ----------
  setMeasuring(on) {
    this.measuring = !!on;
    this.container.classList.toggle('measuring', this.measuring);
    this.cancelPendingMeasure();
    if (!this.measuring && this.hoverDot) {
      this.hoverDot.visible = false;
    }
    this.onStateChange?.();
    this.onMeasureChange?.();
  }

  setVertexSnap(on) {
    this.vertexSnap = !!on;
  }

  cancelPendingMeasure() {
    this.pendingPoint = null;
    if (this.pendingDot) {
      this.measureGroup.remove(this.pendingDot);
      this.pendingDot.geometry?.dispose();
      this.pendingDot.material?.dispose();
      this.pendingDot = null;
    }
    if (this.previewLine) {
      this.measureGroup.remove(this.previewLine);
      this.previewLine.geometry?.dispose();
      this.previewLine.material?.dispose();
      this.previewLine = null;
    }
    if (this.liveTag) {
      this.liveTag.remove();
      this.liveTag = null;
      this.liveMid = null;
    }
  }

  clearMeasurements() {
    this.cancelPendingMeasure();
    if (this.hoverDot) {
      this.measureGroup.remove(this.hoverDot);
      this.hoverDot.geometry?.dispose();
      this.hoverDot.material?.dispose();
      this.hoverDot = null;
    }
    for (const m of this.measurements) {
      m.group.traverse(obj => {
        obj.geometry?.dispose();
        obj.material?.dispose();
      });
      this.measureGroup.remove(m.group);
      m.tagEl?.remove();
    }
    this.measurements = [];
    this.measCounter = 0;
    this.onMeasureChange?.();
  }

  getLastMeasurement() {
    return this.measurements.length > 0 ? this.measurements[this.measurements.length - 1] : null;
  }

  _bindPointerEvents() {
    const dom = this.renderer.domElement;
    let downPos = null;

    dom.addEventListener('pointerdown', e => {
      downPos = { x: e.clientX, y: e.clientY, button: e.button };
    });

    dom.addEventListener('pointermove', e => {
      if (!this.measuring) return;
      const hit = this._raycastPart(e.clientX, e.clientY);
      if (!hit) {
        if (this.hoverDot) this.hoverDot.visible = false;
        if (this.previewLine) this.previewLine.visible = false;
        if (this.liveTag) this.liveTag.style.display = 'none';
        return;
      }
      this._ensureHoverDot();
      this.hoverDot.position.copy(hit.point);
      this.hoverDot.visible = true;

      if (this.pendingPoint) {
        this._updatePreview(this.pendingPoint, hit.point);
      }
    });

    dom.addEventListener('pointerup', e => {
      if (!downPos || downPos.button !== 0 || e.button !== 0) { downPos = null; return; }
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      downPos = null;
      if (moved >= 5) return;

      const hit = this._raycastPart(e.clientX, e.clientY);
      if (this.measuring) {
        if (hit) this._handleMeasureClick(hit.point);
      } else {
        this.selectPart(hit ? hit.entry.part.fileSlug : null);
      }
    });
  }

  _raycastPart(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const visibleEntries = this.partEntries.filter(e => e.visible);
    const meshes = visibleEntries.map(e => e.mesh);
    // Pass recursive=false so child LineSegments outlines are never hit directly
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length === 0) return null;

    const hit = hits[0];
    const entry = visibleEntries.find(e => e.mesh === hit.object);
    if (!entry) return null;

    const pt = hit.point.clone();
    if (this.vertexSnap && hit.face) {
      const posAttr = hit.object.geometry.getAttribute('position');
      const idxs = [hit.face.a, hit.face.b, hit.face.c];
      let bestDistSq = Infinity;
      const vTmp = new THREE.Vector3();
      for (const idx of idxs) {
        vTmp.fromBufferAttribute(posAttr, idx).applyMatrix4(hit.object.matrixWorld);
        const dSq = vTmp.distanceToSquared(hit.point);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          pt.copy(vTmp);
        }
      }
    }
    return { point: pt, entry };
  }

  _ensureHoverDot() {
    if (this.hoverDot) return;
    const r = Math.max(0.45, this.radius * 0.012);
    this.hoverDot = new THREE.Mesh(
      new THREE.SphereGeometry(r, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0x16a34a })
    );
    this.measureGroup.add(this.hoverDot);
  }

  _updatePreview(p1, p2) {
    if (!this.previewLine) {
      const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const mat = new THREE.LineBasicMaterial({ color: 0x0284c7 });
      this.previewLine = new THREE.Line(geo, mat);
      this.measureGroup.add(this.previewLine);
    } else {
      const pos = this.previewLine.geometry.getAttribute('position');
      pos.setXYZ(0, p1.x, p1.y, p1.z);
      pos.setXYZ(1, p2.x, p2.y, p2.z);
      pos.needsUpdate = true;
      this.previewLine.visible = true;
    }

    if (this.measureLayer) {
      if (!this.liveTag) {
        this.liveTag = document.createElement('div');
        this.liveTag.className = 'measure-tag live';
        this.measureLayer.appendChild(this.liveTag);
      }
      const dist = p1.distanceTo(p2);
      this.liveTag.textContent = `${dist.toFixed(2)} mm`;
      this.liveMid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    }
  }

  _handleMeasureClick(pt) {
    const dotR = Math.max(0.55, this.radius * 0.015);
    if (!this.pendingPoint) {
      this.pendingPoint = pt.clone();
      this.pendingDot = new THREE.Mesh(
        new THREE.SphereGeometry(dotR, 14, 12),
        new THREE.MeshBasicMaterial({ color: 0xdc2626 })
      );
      this.pendingDot.position.copy(this.pendingPoint);
      this.measureGroup.add(this.pendingDot);
      this.onMeasureChange?.();
      return;
    }

    const p1 = this.pendingPoint.clone();
    const p2 = pt.clone();
    const dist = p1.distanceTo(p2);
    const dx = Math.abs(p2.x - p1.x);
    const dy = Math.abs(p2.y - p1.y);
    const dz = Math.abs(p2.z - p1.z);
    this.cancelPendingMeasure();

    const grp = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(dotR, 14, 12), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    s1.position.copy(p1);
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(dotR, 14, 12), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    s2.position.copy(p2);
    const cyl = this._createCylinder(p1, p2, Math.max(0.28, dotR * 0.45), 0xea580c);
    grp.add(s1, s2, cyl);
    this.measureGroup.add(grp);

    this.measCounter++;
    let tagEl = null;
    if (this.measureLayer) {
      tagEl = document.createElement('div');
      tagEl.className = 'measure-tag';
      tagEl.textContent = `#${this.measCounter}: ${dist.toFixed(2)} mm`;
      this.measureLayer.appendChild(tagEl);
    }

    this.measurements.push({
      id: this.measCounter,
      p1, p2,
      mid: new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5),
      dist, dx, dy, dz,
      group: grp,
      tagEl
    });
    this.onMeasureChange?.();
  }

  _createCylinder(p1, p2, r, colorHex) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(r, r, Math.max(0.01, len), 10);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    if (len > 1e-6) {
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    }
    return mesh;
  }

  _projectTags() {
    if (!this.measureLayer) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w <= 0 || h <= 0) return;

    const proj = (worldPos, el) => {
      if (!el || !worldPos) return;
      const v = worldPos.clone().project(this.camera);
      if (v.z > 1 || v.z < -1) {
        el.style.display = 'none';
        return;
      }
      el.style.display = 'block';
      el.style.left = `${((v.x * 0.5 + 0.5) * w).toFixed(1)}px`;
      el.style.top = `${((-v.y * 0.5 + 0.5) * h).toFixed(1)}px`;
    };

    for (const m of this.measurements) proj(m.mid, m.tagEl);
    if (this.liveTag && this.liveMid && this.hoverDot?.visible) {
      proj(this.liveMid, this.liveTag);
    }
  }

  _emitTelemetry() {
    if (!this.asm || !this.onTelemetry) return;
    const r = this.asm.result;
    const r1 = r.isTandem ? r.stage1 : r;
    const r2 = r.isTandem ? r.stage2 : r;
    const rot1 = (-r1.toothDiff * this.phi) / Math.max(1, r1.zc);
    const thetaOut = r.isTandem ? (-r2.toothDiff * rot1) / Math.max(1, r2.zc) : rot1;
    const phiDeg = (((this.phi * 180) / Math.PI) % 1080 + 1080) % 1080;
    this.onTelemetry({
      phiDeg,
      theta1Deg: (rot1 * 180) / Math.PI,
      thetaOutDeg: (thetaOut * 180) / Math.PI,
      ratio: r.totalRatio,
      isTandem: r.isTandem
    });
  }

  updateTransforms() {
    if (!this.asm) return;
    const r = this.asm.result;
    const r1 = r.isTandem ? r.stage1 : r;
    const r2 = r.isTandem ? r.stage2 : r;

    const rot1 = (-r1.toothDiff * this.phi) / Math.max(1, r1.zc);
    const cx1 = r1.e * Math.cos(this.phi), cy1 = r1.e * Math.sin(this.phi);

    const phi2 = rot1;
    const thetaOut = (-r2.toothDiff * phi2) / Math.max(1, r2.zc);
    const cx2 = r2.e * Math.cos(phi2), cy2 = r2.e * Math.sin(phi2);

    for (const { part, mesh } of this.partEntries) {
      const ez = part.explodeZ * this.explodeFactor;
      switch (part.animGroup) {
        case 0:
          mesh.rotation.set(0, 0, 0);
          mesh.position.set(part.assembledOffset.x, part.assembledOffset.y, part.assembledOffset.z + ez);
          break;
        case 1:
          mesh.rotation.set(0, 0, this.phi);
          mesh.position.set(0, 0, ez);
          break;
        case 2:
          mesh.rotation.set(0, 0, rot1);
          mesh.position.set(cx1, cy1, part.assembledOffset.z + ez);
          break;
        case 3:
          mesh.rotation.set(0, 0, rot1);
          mesh.position.set(-cx1, -cy1, part.assembledOffset.z + ez);
          break;
        case 4:
        case 5:
          mesh.rotation.set(0, 0, rot1);
          mesh.position.set(0, 0, ez);
          break;
        case 6:
          mesh.rotation.set(0, 0, thetaOut);
          mesh.position.set(cx2, cy2, part.assembledOffset.z + ez);
          break;
        case 7:
          mesh.rotation.set(0, 0, thetaOut);
          mesh.position.set(-cx2, -cy2, part.assembledOffset.z + ez);
          break;
        case 8:
          mesh.rotation.set(0, 0, thetaOut);
          mesh.position.set(0, 0, ez);
          break;
      }
    }
    this._emitTelemetry();
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    if (this.animating) {
      this.phi += 0.045 * this.speed * this.direction;
      this.updateTransforms();
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this._projectTags();
  }
}
