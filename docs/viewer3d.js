// CycloReducto 2.0 — Multi-Architecture 3D Viewer (Cycloidal Single/Tandem, Planetary & Strain Wave Elastic Cup)
// Author: Dr. Iskender OZKUL (2026)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';

const HOUSING_SLUGS = new Set([
  '01_housing_base',
  '08_housing_cover',
  '10_interstage_housing',
  '01_planetary_housing_ring',
  '05_housing_cover',
  '05_housing_base',
  '06_output_cover'
]);

export class Viewer3D {
  constructor(container, measureLayer = null) {
    this.container = container;
    this.measureLayer = measureLayer;
    this.scene = new THREE.Scene();
    this.perspCamera = new THREE.PerspectiveCamera(42, 1, 0.1, 5000);
    this.perspCamera.up.set(0, 0, 1);
    this.orthoCamera = new THREE.OrthographicCamera(-60, 60, 60, -60, -2000, 5000);
    this.orthoCamera.up.set(0, 0, 1);
    this.isOrtho = false;
    this.orthoHalfH = 70;
    this.camera = this.perspCamera;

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
    this.indicatorGroup = new THREE.Group();
    this.scene.add(this.indicatorGroup);
    this.measureGroup = new THREE.Group();
    this.scene.add(this.measureGroup);

    this.partEntries = [];
    this.importedEntries = [];
    this.selectedSlugs = new Set();
    this.asm = null;
    this.explodeFactor = 0.0;
    this.housingXray = false;
    this.showEdges = true;
    this.showIndicators = true;
    this.animating = false;
    this.speed = 1.0;
    this.direction = 1;
    this.phi = 0.0;
    this.radius = 60.0;
    this.lastTickMs = performance.now();

    this.inputArrow = null;
    this.outputArrow = null;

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

  _updateOrthoFrustum() {
    const w = Math.max(10, this.container.clientWidth);
    const h = Math.max(10, this.container.clientHeight);
    const asp = w / h;
    this.orthoCamera.left = -this.orthoHalfH * asp;
    this.orthoCamera.right = this.orthoHalfH * asp;
    this.orthoCamera.top = this.orthoHalfH;
    this.orthoCamera.bottom = -this.orthoHalfH;
    this.orthoCamera.updateProjectionMatrix();
  }

  setProjection(ortho) {
    const next = !!ortho;
    if (this.isOrtho === next) return;
    const prevCam = this.camera;
    const dist = Math.max(10, prevCam.position.distanceTo(this.controls.target));
    this.isOrtho = next;
    if (this.isOrtho) {
      this.orthoHalfH = dist * Math.tan((42 * Math.PI) / 360);
      this.orthoCamera.position.copy(prevCam.position);
      this.orthoCamera.up.set(0, 0, 1);
      this.orthoCamera.zoom = 1;
      this._updateOrthoFrustum();
      this.camera = this.orthoCamera;
    } else {
      const targetDist = Math.max(20, (this.orthoHalfH / Math.max(0.2, this.orthoCamera.zoom)) / Math.tan((42 * Math.PI) / 360));
      const dir = new THREE.Vector3().subVectors(prevCam.position, this.controls.target);
      if (dir.lengthSq() < 1e-6) dir.set(0.72, -0.72, 0.65);
      dir.normalize();
      this.perspCamera.position.copy(this.controls.target).addScaledVector(dir, targetDist);
      this.perspCamera.up.set(0, 0, 1);
      this.perspCamera.updateProjectionMatrix();
      this.camera = this.perspCamera;
    }
    this.controls.object = this.camera;
    this.controls.update();
    this.onStateChange?.();
  }

  resize() {
    const w = Math.max(10, this.container.clientWidth);
    const h = Math.max(10, this.container.clientHeight);
    this.perspCamera.aspect = w / h;
    this.perspCamera.updateProjectionMatrix();
    this._updateOrthoFrustum();
    this.renderer.setSize(w, h, false);
  }

  _buildGeometryFromTris(tris) {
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
    return geo;
  }

  _buildFlexCache(geo, meta) {
    const pos = geo.getAttribute('position');
    const count = pos.count;
    const baseR = new Float32Array(count);
    const cosA = new Float32Array(count);
    const sinA = new Float32Array(count);
    const cos2A = new Float32Array(count);
    const sin2A = new Float32Array(count);
    const baseZ = new Float32Array(count);
    const eta = new Float32Array(count);
    const toothZ0 = meta.toothZ0 ?? meta.zMax;
    const skirtSpan = Math.max(1e-3, toothZ0 - meta.zMin);

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const r = Math.hypot(x, y);
      const ang = Math.atan2(y, x);
      baseR[i] = r;
      cosA[i] = Math.cos(ang);
      sinA[i] = Math.sin(ang);
      cos2A[i] = Math.cos(2.0 * ang);
      sin2A[i] = Math.sin(2.0 * ang);
      baseZ[i] = z;
      if (z >= toothZ0 - 0.05) {
        eta[i] = 1.0;
      } else {
        const u = Math.max(0, Math.min(1, (z - meta.zMin) / skirtSpan));
        eta[i] = u <= 0.14 ? 0 : Math.pow((u - 0.14) / 0.86, 1.35);
      }
    }
    return { count, baseR, cosA, sinA, cos2A, sin2A, baseZ, eta, w0: meta.w0, zf: meta.zf };
  }

  _rebuildIndicators(r, radius) {
    while (this.indicatorGroup.children.length > 0) {
      const ch = this.indicatorGroup.children[0];
      ch.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
      this.indicatorGroup.remove(ch);
    }

    const makeArrow = (colorHex, length, shaftR) => {
      const grp = new THREE.Group();
      const shaftGeo = new THREE.CylinderGeometry(shaftR, shaftR, length, 10);
      const mat = new THREE.MeshBasicMaterial({ color: colorHex });
      const shaft = new THREE.Mesh(shaftGeo, mat);
      shaft.rotation.z = -Math.PI / 2; // +Y -> +X
      shaft.position.set(length * 0.5, 0, 0);
      const coneGeo = new THREE.ConeGeometry(shaftR * 2.4, shaftR * 5.0, 12);
      const cone = new THREE.Mesh(coneGeo, mat);
      cone.rotation.z = -Math.PI / 2;
      cone.position.set(length + shaftR * 2.0, 0, 0);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(shaftR * 1.9, shaftR * 1.9, shaftR * 2.2, 16), mat);
      hub.rotation.x = Math.PI / 2;
      grp.add(shaft, cone, hub);
      return grp;
    };

    const arrowLen = Math.max(14, radius * 0.58);
    this.inputArrow = makeArrow(0xea580c, arrowLen, 0.9);
    this.inputArrow.position.set(0, 0, -4.0);
    this.outputArrow = makeArrow(0x0284c7, arrowLen * 1.05, 1.0);
    this.outputArrow.position.set(0, 0, (r.totalHeight_mm || 30) + 6.5);
    this.indicatorGroup.add(this.inputArrow, this.outputArrow);
    this.indicatorGroup.visible = this.showIndicators;
  }

  loadAssembly(asm) {
    this.asm = asm;
    this.clearMeasurements();
    while (this.rootGroup.children.length > 0) {
      const ch = this.rootGroup.children[0];
      ch.traverse(c => { c.geometry?.dispose(); c.material?.dispose(); });
      this.rootGroup.remove(ch);
    }
    const prevSlugs = new Set(asm.parts.map(p => p.fileSlug));
    for (const s of [...this.selectedSlugs]) {
      if (!prevSlugs.has(s) && !this.importedEntries.some(im => im.part.fileSlug === s)) {
        this.selectedSlugs.delete(s);
      }
    }
    this.partEntries = [];

    for (const part of asm.parts) {
      const baseOpacity = part.opacity ?? 1.0;
      const isHousing = HOUSING_SLUGS.has(part.fileSlug);
      const op = (this.housingXray && isHousing) ? 0.15 : baseOpacity;
      const isFlexSpline = part.animMeta?.type === 'flexspline';

      const createSubMesh = tris => {
        const geo = this._buildGeometryFromTris(tris);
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
        edgeLines.visible = this.showEdges && !isFlexSpline;
        mesh.add(edgeLines);
        return { mesh, edgeLines, geo };
      };

      const entry = {
        part,
        node: null,
        meshes: [],
        subNodes: [],
        baseOpacity,
        currentOpacity: op,
        isHousing,
        isFlexSpline,
        flexCache: null,
        visible: true,
        bboxSize: new THREE.Vector3()
      };

      if (Array.isArray(part.subParts) && part.subParts.length > 0) {
        const grp = new THREE.Group();
        const box = new THREE.Box3();
        for (const sp of part.subParts) {
          const built = createSubMesh(sp.triangles);
          built.mesh.userData.partEntry = entry;
          grp.add(built.mesh);
          entry.meshes.push(built);
          entry.subNodes.push({ mesh: built.mesh, meta: sp });
          if (built.geo.boundingBox) box.union(built.geo.boundingBox);
        }
        if (!box.isEmpty()) box.getSize(entry.bboxSize);
        entry.node = grp;
        this.rootGroup.add(grp);
      } else {
        const built = createSubMesh(part.triangles);
        built.mesh.userData.partEntry = entry;
        if (built.geo.boundingBox) built.geo.boundingBox.getSize(entry.bboxSize);
        if (isFlexSpline) entry.flexCache = this._buildFlexCache(built.geo, part.animMeta);
        entry.node = built.mesh;
        entry.meshes.push(built);
        this.rootGroup.add(built.mesh);
      }

      this.partEntries.push(entry);
    }

    // Re-attach imported external parts into product tree
    for (const im of this.importedEntries) {
      this.rootGroup.add(im.node);
      this.partEntries.push(im);
    }

    this.radius = Math.max(25, asm.result.commonHousingOuterR || asm.result.housingOuterR || 50);
    this._rebuildIndicators(asm.result, this.radius);
    this.updateTransforms();
    this._applyHighlight();
    this.setView('iso');
    this.onStateChange?.();
  }

  _applyPartOpacity(entry, op) {
    entry.currentOpacity = op;
    for (const m of entry.meshes) {
      m.mesh.material.opacity = op;
      m.mesh.material.transparent = op < 0.99;
      m.mesh.material.depthWrite = op >= 0.99;
      m.mesh.material.needsUpdate = true;
      m.edgeLines.material.opacity = op < 0.5 ? 0.20 : (this.isDark ? 0.48 : 0.42);
    }
  }

  _applyHighlight() {
    const defEdge = this.isDark ? 0xe2e8f0 : 0x1e293b;
    const selEdge = this.isDark ? 0x38bdf8 : 0x0284c7;
    for (const e of this.partEntries) {
      const sel = this.selectedSlugs.has(e.part.fileSlug);
      for (const m of e.meshes) {
        m.mesh.material.emissive.setHex(sel ? 0x0284c7 : 0x000000);
        m.mesh.material.emissiveIntensity = sel ? 0.24 : 0.0;
        m.edgeLines.material.color.setHex(sel ? selEdge : defEdge);
        m.edgeLines.material.opacity = sel ? 0.92 : (e.currentOpacity < 0.5 ? 0.20 : (this.isDark ? 0.48 : 0.42));
      }
    }
  }

  get selectedSlug() {
    for (const s of this.selectedSlugs) return s;
    return null;
  }

  selectPart(fileSlug, additive = false) {
    if (!fileSlug) {
      if (!additive) this.selectedSlugs.clear();
    } else if (additive) {
      if (this.selectedSlugs.has(fileSlug)) this.selectedSlugs.delete(fileSlug);
      else this.selectedSlugs.add(fileSlug);
    } else {
      this.selectedSlugs.clear();
      this.selectedSlugs.add(fileSlug);
    }
    this._applyHighlight();
    this.onStateChange?.();
    this._emitTelemetry();
  }

  togglePartSelected(fileSlug) {
    this.selectPart(fileSlug, true);
  }

  selectAllParts() {
    this.selectedSlugs.clear();
    for (const e of this.partEntries) this.selectedSlugs.add(e.part.fileSlug);
    this._applyHighlight();
    this.onStateChange?.();
  }

  clearSelection() {
    this.selectedSlugs.clear();
    this._applyHighlight();
    this.onStateChange?.();
  }

  selectParts(slugs = []) {
    this.selectedSlugs.clear();
    const valid = new Set(this.partEntries.map(e => e.part.fileSlug));
    for (const s of slugs) {
      if (valid.has(s)) this.selectedSlugs.add(s);
    }
    this._applyHighlight();
    this.onStateChange?.();
    this._emitTelemetry();
  }

  setPartsVisible(slugs = [], vis = true) {
    const wanted = new Set(slugs);
    let changed = false;
    for (const e of this.partEntries) {
      if (!wanted.has(e.part.fileSlug)) continue;
      e.visible = !!vis;
      e.node.visible = !!vis;
      changed = true;
    }
    if (changed) this.onStateChange?.();
  }

  setPartsOpacity(slugs = [], opacity = 1.0) {
    const wanted = new Set(slugs);
    const cl = Math.max(0.08, Math.min(1.0, opacity));
    let changed = false;
    for (const e of this.partEntries) {
      if (!wanted.has(e.part.fileSlug)) continue;
      this._applyPartOpacity(e, cl);
      changed = true;
    }
    if (changed) this.onStateChange?.();
  }

  getSelectedEntry() {
    const first = this.selectedSlug;
    return first ? this.partEntries.find(x => x.part.fileSlug === first) || null : null;
  }

  getSelectedEntries() {
    return this.partEntries.filter(x => this.selectedSlugs.has(x.part.fileSlug));
  }

  getPartStates() {
    return this.partEntries.map(e => ({
      fileSlug: e.part.fileSlug,
      displayName: e.part.displayName,
      material: e.part.material || '',
      colorHex: '#' + (e.part.colorHex ?? 0x94a3b8).toString(16).padStart(6, '0'),
      visible: e.visible,
      opacity: e.currentOpacity,
      baseOpacity: e.baseOpacity,
      isHousing: e.isHousing,
      isImported: !!e.isImported,
      selected: this.selectedSlugs.has(e.part.fileSlug),
      bboxSize: e.bboxSize
    }));
  }

  setPartColor(fileSlug, hexInput) {
    const e = this.partEntries.find(x => x.part.fileSlug === fileSlug);
    if (!e) return;
    const hexNum = typeof hexInput === 'number' ? hexInput : parseInt(String(hexInput).replace('#', ''), 16);
    if (Number.isNaN(hexNum)) return;
    e.part.colorHex = hexNum;
    for (const m of e.meshes) m.mesh.material.color.setHex(hexNum);
    this.onStateChange?.();
  }

  async importExternalFile(file) {
    const name = file.name || 'imported_part';
    const lower = name.toLowerCase();
    const rawMeshes = [];

    if (lower.endsWith('.stl')) {
      const buf = await file.arrayBuffer();
      const loader = new STLLoader();
      const geo = loader.parse(buf);
      geo.computeVertexNormals();
      geo.computeBoundingBox();
      rawMeshes.push(geo);
    } else if (lower.endsWith('.obj')) {
      const txt = await file.text();
      const loader = new OBJLoader();
      const grp = loader.parse(txt);
      grp.traverse(ch => {
        if (ch.isMesh && ch.geometry) {
          ch.geometry.computeVertexNormals();
          ch.geometry.computeBoundingBox();
          rawMeshes.push(ch.geometry);
        }
      });
    } else {
      throw new Error('Desteklenen formatlar: .stl ve .obj');
    }

    if (rawMeshes.length === 0) throw new Error('Dosyadan gecerli 3B geometri okunamadi.');

    const slug = `imp_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const colorHex = 0xec4899;
    const grp = new THREE.Group();
    const entry = {
      part: {
        fileSlug: slug,
        displayName: `📥 ${name}`,
        material: 'Disa Aktarilan / Import',
        colorHex,
        opacity: 1.0,
        assembledOffset: { x: 0, y: 0, z: 0 },
        explodeZ: 0,
        animGroup: 0
      },
      node: grp,
      meshes: [],
      subNodes: [],
      baseOpacity: 1.0,
      currentOpacity: 1.0,
      isHousing: false,
      isFlexSpline: false,
      isImported: true,
      flexCache: null,
      visible: true,
      bboxSize: new THREE.Vector3()
    };

    const box = new THREE.Box3();
    for (const geo of rawMeshes) {
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex, metalness: 0.16, roughness: 0.42,
        transparent: false, opacity: 1.0, side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData.partEntry = entry;
      const edgeGeo = new THREE.EdgesGeometry(geo, 26);
      const edgeMat = new THREE.LineBasicMaterial({
        color: this.isDark ? 0xe2e8f0 : 0x1e293b,
        transparent: true, opacity: this.isDark ? 0.48 : 0.42
      });
      const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
      edgeLines.visible = this.showEdges;
      mesh.add(edgeLines);
      grp.add(mesh);
      entry.meshes.push({ mesh, edgeLines, geo });
      if (geo.boundingBox) box.union(geo.boundingBox);
    }
    if (!box.isEmpty()) box.getSize(entry.bboxSize);

    this.rootGroup.add(grp);
    this.importedEntries.push(entry);
    this.partEntries.push(entry);
    this.selectPart(slug);
    this.setView('fit');
    this.onStateChange?.();
    return entry;
  }

  removeImportedPart(fileSlug) {
    const idx = this.partEntries.findIndex(x => x.part.fileSlug === fileSlug && x.isImported);
    if (idx < 0) return;
    const entry = this.partEntries[idx];
    this.rootGroup.remove(entry.node);
    entry.node.traverse(c => { c.geometry?.dispose(); c.material?.dispose(); });
    this.partEntries.splice(idx, 1);
    const iIdx = this.importedEntries.findIndex(x => x.part.fileSlug === fileSlug);
    if (iIdx >= 0) this.importedEntries.splice(iIdx, 1);
    this.selectedSlugs.delete(fileSlug);
    this.onStateChange?.();
  }

  setPartVisible(fileSlug, vis) {
    const e = this.partEntries.find(x => x.part.fileSlug === fileSlug);
    if (!e) return;
    e.visible = vis;
    e.node.visible = vis;
    this.onStateChange?.();
  }

  togglePartVisible(fileSlug) {
    const e = this.partEntries.find(x => x.part.fileSlug === fileSlug);
    if (!e) return;
    this.setPartVisible(fileSlug, !e.visible);
  }

  hideSelectedParts() {
    const sel = this.getSelectedEntries();
    if (sel.length === 0) return;
    const anyVis = sel.some(e => e.visible);
    for (const e of sel) { e.visible = !anyVis; e.node.visible = e.visible; }
    this.onStateChange?.();
  }

  isolateSelectedParts() {
    if (this.selectedSlugs.size === 0) return;
    for (const e of this.partEntries) {
      const v = this.selectedSlugs.has(e.part.fileSlug);
      e.visible = v;
      e.node.visible = v;
    }
    this.setView('fit');
    this.onStateChange?.();
  }

  isolatePart(fileSlug) {
    if (!fileSlug) return;
    this.selectPart(fileSlug);
    this.isolateSelectedParts();
  }

  showAllParts() {
    for (const e of this.partEntries) {
      e.visible = true;
      e.node.visible = true;
    }
    this.onStateChange?.();
  }

  setPartOpacity(fileSlug, opacity) {
    const e = this.partEntries.find(x => x.part.fileSlug === fileSlug);
    if (!e) return;
    this._applyPartOpacity(e, Math.max(0.08, Math.min(1.0, opacity)));
    this.onStateChange?.();
  }

  setSelectedOpacity(opacity) {
    const cl = Math.max(0.08, Math.min(1.0, opacity));
    for (const e of this.getSelectedEntries()) this._applyPartOpacity(e, cl);
    this.onStateChange?.();
  }

  toggleSelectedTransparent() {
    const sel = this.getSelectedEntries();
    if (sel.length === 0) return;
    const anyOpaque = sel.some(e => e.currentOpacity >= 0.6);
    for (const e of sel) this._applyPartOpacity(e, anyOpaque ? 0.25 : e.baseOpacity);
    this.onStateChange?.();
  }

  setAllTransparent(op = 0.25) {
    this.housingXray = false;
    for (const e of this.partEntries) this._applyPartOpacity(e, op);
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
    for (const e of this.partEntries) {
      for (const m of e.meshes) m.edgeLines.visible = this.showEdges && !e.isFlexSpline;
    }
    this.onStateChange?.();
  }

  setShowIndicators(on) {
    this.showIndicators = !!on;
    this.indicatorGroup.visible = this.showIndicators;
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
      this._applyPartOpacity(e, this.housingXray ? 0.15 : e.baseOpacity);
    }
    this.onStateChange?.();
  }

  setAnimating(on) {
    this.animating = !!on;
    if (this.animating) {
      this.lastTickMs = performance.now();
      if (this.explodeFactor < 0.05) {
        const opaqueHousing = this.partEntries.some(e => e.isHousing && e.visible && e.currentOpacity > 0.4);
        if (opaqueHousing) this.setHousingXray(true);
      }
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
        e.node.updateMatrixWorld(true);
        box.expandByObject(e.node);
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
        if (this.isOrtho) {
          this.orthoHalfH = Math.max(15, sphere.radius * 1.25);
          this.orthoCamera.zoom = 1;
          this._updateOrthoFrustum();
        }
        this.controls.update();
        this.onStateChange?.();
        return;
      }
    }
    const orthoFaces = new Set(['top', 'bottom', 'front', 'back', 'left', 'right']);
    if (orthoFaces.has(preset)) {
      this.setProjection(true);
      this.orthoHalfH = this.radius * 1.28;
      this.orthoCamera.zoom = 1;
      this._updateOrthoFrustum();
    } else {
      this.setProjection(false);
    }
    this.controls.target.set(0, 0, zMid);
    if (preset === 'top') this.camera.position.set(0.001, -0.001, zMid + d);
    else if (preset === 'bottom') this.camera.position.set(0.001, -0.001, zMid - d);
    else if (preset === 'front') this.camera.position.set(0.001, -d, zMid);
    else if (preset === 'back') this.camera.position.set(0.001, d, zMid);
    else if (preset === 'right') this.camera.position.set(d, 0.001, zMid);
    else if (preset === 'left') this.camera.position.set(-d, 0.001, zMid);
    else if (preset === 'iso_fl') this.camera.position.set(-d * 0.72, -d * 0.72, zMid + d * 0.65);
    else if (preset === 'iso_br') this.camera.position.set(d * 0.72, d * 0.72, zMid + d * 0.65);
    else if (preset === 'iso_bl') this.camera.position.set(-d * 0.72, d * 0.72, zMid + d * 0.65);
    else this.camera.position.set(d * 0.72, -d * 0.72, zMid + d * 0.65);
    this.controls.update();
    this.onStateChange?.();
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
    if (!this.measuring && this.hoverDot) this.hoverDot.visible = false;
    this.onStateChange?.();
    this.onMeasureChange?.();
  }

  setVertexSnap(on) { this.vertexSnap = !!on; }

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
      m.group.traverse(obj => { obj.geometry?.dispose(); obj.material?.dispose(); });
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
      if (this.pendingPoint) this._updatePreview(this.pendingPoint, hit.point);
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
        this.selectPart(hit ? hit.entry.part.fileSlug : null, !!(e.ctrlKey || e.shiftKey));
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
    const meshes = [];
    for (const e of this.partEntries) {
      if (!e.visible) continue;
      for (const m of e.meshes) meshes.push(m.mesh);
    }
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length === 0) return null;

    const hit = hits[0];
    const entry = hit.object.userData?.partEntry;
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
        if (dSq < bestDistSq) { bestDistSq = dSq; pt.copy(vTmp); }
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
    if (len > 1e-6) mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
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
      if (v.z > 1 || v.z < -1) { el.style.display = 'none'; return; }
      el.style.display = 'block';
      el.style.left = `${((v.x * 0.5 + 0.5) * w).toFixed(1)}px`;
      el.style.top = `${((-v.y * 0.5 + 0.5) * h).toFixed(1)}px`;
    };

    for (const m of this.measurements) proj(m.mid, m.tagEl);
    if (this.liveTag && this.liveMid && this.hoverDot?.visible) proj(this.liveMid, this.liveTag);
  }

  _updateFlexsplineVertices(entry, thetaOut) {
    const fc = entry.flexCache;
    if (!fc) return;
    const pos = entry.meshes[0].geo.getAttribute('position');
    const nrm = entry.meshes[0].geo.getAttribute('normal');
    const d = thetaOut - this.phi;
    const c2d = Math.cos(2.0 * d), s2d = Math.sin(2.0 * d);
    const arr = pos.array;

    for (let i = 0; i < fc.count; i++) {
      const et = fc.eta[i];
      if (et === 0) continue;
      // cos(2*(a + d)) = cos2A*c2d - sin2A*s2d ; sin(2*(a + d)) = sin2A*c2d + cos2A*s2d
      const cosWave = fc.cos2A[i] * c2d - fc.sin2A[i] * s2d;
      const sinWave = fc.sin2A[i] * c2d + fc.cos2A[i] * s2d;
      const dr = et * fc.w0 * cosWave;
      const dtang = -0.5 * et * fc.w0 * sinWave;
      const rNew = fc.baseR[i] + dr;
      const p3 = i * 3;
      arr[p3] = rNew * fc.cosA[i] - dtang * fc.sinA[i];
      arr[p3 + 1] = rNew * fc.sinA[i] + dtang * fc.cosA[i];
    }
    pos.needsUpdate = true;

    // Update flat face normals rapidly
    const nArr = nrm.array;
    for (let i = 0; i < fc.count; i += 3) {
      const p0 = i * 3, p1 = p0 + 3, p2 = p0 + 6;
      const ux = arr[p1] - arr[p0], uy = arr[p1 + 1] - arr[p0 + 1], uz = arr[p1 + 2] - arr[p0 + 2];
      const vx = arr[p2] - arr[p0], vy = arr[p2 + 1] - arr[p0 + 1], vz = arr[p2 + 2] - arr[p0 + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1.0;
      nx /= l; ny /= l; nz /= l;
      nArr[p0] = nx; nArr[p0 + 1] = ny; nArr[p0 + 2] = nz;
      nArr[p1] = nx; nArr[p1 + 1] = ny; nArr[p1 + 2] = nz;
      nArr[p2] = nx; nArr[p2 + 1] = ny; nArr[p2 + 2] = nz;
    }
    nrm.needsUpdate = true;
  }

  _computeOutputAngles() {
    const r = this.asm.result;
    const driveType = this.asm.driveType || r.driveType || 'cycloidal';
    if (driveType === 'planetary') {
      const thetaOut = this.phi / r.totalRatio;
      return { theta1: thetaOut, thetaOut };
    }
    if (driveType === 'strainwave') {
      const thetaOut = (-2.0 * this.phi) / r.zf;
      return { theta1: thetaOut, thetaOut };
    }
    const r1 = r.isTandem ? r.stage1 : r;
    const r2 = r.isTandem ? r.stage2 : r;
    const rot1 = (-r1.toothDiff * this.phi) / Math.max(1, r1.zc);
    const thetaOut = r.isTandem ? (-r2.toothDiff * rot1) / Math.max(1, r2.zc) : rot1;
    return { theta1: rot1, thetaOut };
  }

  _emitTelemetry() {
    if (!this.asm || !this.onTelemetry) return;
    const r = this.asm.result;
    const { theta1, thetaOut } = this._computeOutputAngles();
    const phiDeg = (((this.phi * 180) / Math.PI) % 1080 + 1080) % 1080;
    this.onTelemetry({
      phiDeg,
      theta1Deg: (theta1 * 180) / Math.PI,
      thetaOutDeg: (thetaOut * 180) / Math.PI,
      ratio: r.totalRatio,
      driveType: this.asm.driveType || r.driveType || 'cycloidal',
      isTandem: !!r.isTandem
    });
  }

  updateTransforms() {
    if (!this.asm) return;
    const r = this.asm.result;
    const driveType = this.asm.driveType || r.driveType || 'cycloidal';
    const { thetaOut } = this._computeOutputAngles();

    if (this.inputArrow) this.inputArrow.rotation.set(0, 0, this.phi);
    if (this.outputArrow) {
      this.outputArrow.rotation.set(0, 0, thetaOut);
      this.outputArrow.position.set(0, 0, (r.totalHeight_mm || 30) + 6.5 + 32.0 * this.explodeFactor);
    }

    if (driveType === 'planetary') {
      const thetaC = this.phi / r.totalRatio;
      const sunRot = this.phi + this.direction * (r.sunContactBiasRad || 0);
      for (const e of this.partEntries) {
        if (e.isImported) continue;
        const ez = e.part.explodeZ * this.explodeFactor;
        const type = e.part.animMeta?.type;
        if (type === 'sun') {
          e.node.rotation.set(0, 0, sunRot);
          e.node.position.set(0, 0, ez);
        } else if (type === 'carrier') {
          e.node.rotation.set(0, 0, thetaC);
          e.node.position.set(0, 0, ez);
        } else if (type === 'planets_array') {
          e.node.rotation.set(0, 0, 0);
          e.node.position.set(0, 0, 0);
          for (const sn of e.subNodes) {
            const m = sn.meta;
            const angC = m.orbitAngle0 + thetaC;
            sn.mesh.position.set(m.orbitR * Math.cos(angC), m.orbitR * Math.sin(angC), m.z0 + ez);
            sn.mesh.rotation.set(0, 0, m.phase0 + m.spinRatio * thetaC);
          }
        } else {
          e.node.rotation.set(0, 0, 0);
          e.node.position.set(e.part.assembledOffset.x, e.part.assembledOffset.y, e.part.assembledOffset.z + ez);
        }
      }
      this._emitTelemetry();
      return;
    }

    if (driveType === 'strainwave') {
      const thetaOutS = (-2.0 * this.phi) / r.zf + this.direction * (r.flexContactBiasRad || 0);
      for (const e of this.partEntries) {
        if (e.isImported) continue;
        const ez = e.part.explodeZ * this.explodeFactor;
        const type = e.part.animMeta?.type;
        if (type === 'wavegen') {
          e.node.rotation.set(0, 0, this.phi);
          e.node.position.set(0, 0, ez);
        } else if (type === 'wavegen_balls') {
          if (e.subNodes.length > 0) {
            e.node.rotation.set(0, 0, 0);
            e.node.position.set(0, 0, 0);
            const cp = Math.cos(this.phi), sp = Math.sin(this.phi);
            for (const sn of e.subNodes) {
              const m = sn.meta;
              const rel = (2.0 * Math.PI * m.ballIndex) / m.nBalls - 0.5 * this.phi;
              const lx = m.rx * Math.cos(rel), ly = m.ry * Math.sin(rel);
              sn.mesh.position.set(cp * lx - sp * ly, sp * lx + cp * ly, m.z0 + ez);
              sn.mesh.rotation.set(0, 0, this.phi);
            }
          } else {
            e.node.rotation.set(0, 0, 0.5 * this.phi);
            e.node.position.set(0, 0, ez);
          }
        } else if (type === 'flexspline') {
          e.node.rotation.set(0, 0, thetaOutS);
          e.node.position.set(0, 0, ez);
          this._updateFlexsplineVertices(e, thetaOutS);
        } else {
          e.node.rotation.set(0, 0, 0);
          e.node.position.set(e.part.assembledOffset.x, e.part.assembledOffset.y, e.part.assembledOffset.z + ez);
        }
      }
      this._emitTelemetry();
      return;
    }

    // Cycloidal Single / Tandem Kinematics
    const r1 = r.isTandem ? r.stage1 : r;
    const r2 = r.isTandem ? r.stage2 : r;
    const rot1 = (-r1.toothDiff * this.phi) / Math.max(1, r1.zc);
    const cx1 = r1.e * Math.cos(this.phi), cy1 = r1.e * Math.sin(this.phi);
    const phi2 = rot1;
    const thetaOutCyc = (-r2.toothDiff * phi2) / Math.max(1, r2.zc);
    const cx2 = r2.e * Math.cos(phi2), cy2 = r2.e * Math.sin(phi2);

    for (const e of this.partEntries) {
      if (e.isImported) continue;
      const part = e.part;
      const ez = part.explodeZ * this.explodeFactor;
      if (part.animMeta?.type === 'bearings_array' && e.subNodes.length > 0) {
        e.node.rotation.set(0, 0, 0);
        e.node.position.set(0, 0, 0);
        for (const sn of e.subNodes) {
          const m = sn.meta;
          if (m.bearingAnimGroup === 2) {
            sn.mesh.position.set(cx1, cy1, m.z0 + ez);
            sn.mesh.rotation.set(0, 0, rot1);
          } else if (m.bearingAnimGroup === 3) {
            sn.mesh.position.set(-cx1, -cy1, m.z0 + ez);
            sn.mesh.rotation.set(0, 0, rot1);
          } else if (m.bearingAnimGroup === 6) {
            sn.mesh.position.set(cx2, cy2, m.z0 + ez);
            sn.mesh.rotation.set(0, 0, thetaOutCyc);
          } else if (m.bearingAnimGroup === 7) {
            sn.mesh.position.set(-cx2, -cy2, m.z0 + ez);
            sn.mesh.rotation.set(0, 0, thetaOutCyc);
          } else {
            sn.mesh.position.set(0, 0, m.z0 + ez);
            sn.mesh.rotation.set(0, 0, 0);
          }
        }
        continue;
      }
      switch (part.animGroup) {
        case 0:
          e.node.rotation.set(0, 0, 0);
          e.node.position.set(part.assembledOffset.x, part.assembledOffset.y, part.assembledOffset.z + ez);
          break;
        case 1:
          e.node.rotation.set(0, 0, this.phi);
          e.node.position.set(0, 0, ez);
          break;
        case 2:
          e.node.rotation.set(0, 0, rot1);
          e.node.position.set(cx1, cy1, part.assembledOffset.z + ez);
          break;
        case 3:
          e.node.rotation.set(0, 0, rot1);
          e.node.position.set(-cx1, -cy1, part.assembledOffset.z + ez);
          break;
        case 4:
        case 5:
          e.node.rotation.set(0, 0, rot1);
          e.node.position.set(0, 0, ez);
          break;
        case 6:
          e.node.rotation.set(0, 0, thetaOutCyc);
          e.node.position.set(cx2, cy2, part.assembledOffset.z + ez);
          break;
        case 7:
          e.node.rotation.set(0, 0, thetaOutCyc);
          e.node.position.set(-cx2, -cy2, part.assembledOffset.z + ez);
          break;
        case 8:
          e.node.rotation.set(0, 0, thetaOutCyc);
          e.node.position.set(0, 0, ez);
          break;
      }
    }
    this._emitTelemetry();
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTickMs) / 1000.0));
    this.lastTickMs = now;
    if (this.animating) {
      this.phi += 3.2 * this.speed * this.direction * dt;
      this.updateTransforms();
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this._projectTags();
  }
}
