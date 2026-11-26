// CycloReducto 2.0 — Three.js 3D Full-Assembly (Single & Tandem), Exploded View & Live Multi-Stage Animation Viewer
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class Viewer3D {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 5000);
    this.camera.up.set(0, 0, 1);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;

    this.scene.add(new THREE.HemisphereLight(0xf1f5f9, 0x334155, 1.15));
    const key = new THREE.DirectionalLight(0xffffff, 1.35);
    key.position.set(120, 140, 220);
    this.scene.add(key);
    const fill = new THREE.DirectionalLight(0x93c5fd, 0.55);
    fill.position.set(-130, -90, 60);
    this.scene.add(fill);

    const grid = new THREE.GridHelper(260, 26, 0x334155, 0x1e293b);
    grid.rotation.x = Math.PI / 2;
    grid.position.z = -1.0;
    this.scene.add(grid);

    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    this.partEntries = [];
    this.asm = null;
    this.explodeFactor = 0.0;
    this.housingXray = false;
    this.animating = false;
    this.speed = 1.0;
    this.direction = 1;
    this.phi = 0.0;
    this.radius = 60.0;

    const ro = new ResizeObserver(() => this.resize());
    ro.observe(this.container);
    this.resize();
    this._loop();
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
    while (this.rootGroup.children.length > 0) {
      const ch = this.rootGroup.children[0];
      ch.geometry?.dispose();
      ch.material?.dispose();
      this.rootGroup.remove(ch);
    }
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

      const baseOpacity = part.opacity;
      const isHousing = part.fileSlug === '01_housing_base' || part.fileSlug === '08_housing_cover' || part.fileSlug === '10_interstage_housing';
      const op = (this.housingXray && isHousing) ? 0.22 : baseOpacity;

      const mat = new THREE.MeshStandardMaterial({
        color: part.colorHex,
        metalness: 0.45,
        roughness: 0.38,
        transparent: op < 0.99,
        opacity: op,
        side: THREE.DoubleSide,
        depthWrite: op >= 0.99
      });

      const mesh = new THREE.Mesh(geo, mat);
      this.rootGroup.add(mesh);
      this.partEntries.push({ part, mesh, baseOpacity, isHousing, visible: true });
    }

    this.radius = Math.max(25, asm.result.commonHousingOuterR || asm.result.housingOuterR || 50);
    this.updateTransforms();
    this.setView('iso');
  }

  setPartVisible(fileSlug, vis) {
    const e = this.partEntries.find(x => x.part.fileSlug === fileSlug);
    if (e) { e.visible = vis; e.mesh.visible = vis; }
  }

  setExplode(percent) {
    this.explodeFactor = Math.max(0, Math.min(1, percent / 100.0));
    this.updateTransforms();
  }

  setHousingXray(on) {
    this.housingXray = on;
    for (const e of this.partEntries) {
      if (!e.isHousing) continue;
      const op = on ? 0.22 : e.baseOpacity;
      e.mesh.material.opacity = op;
      e.mesh.material.transparent = op < 0.99;
      e.mesh.material.depthWrite = op >= 0.99;
      e.mesh.material.needsUpdate = true;
    }
  }

  setAnimating(on) { this.animating = on; }
  setSpeed(mult) { this.speed = Math.max(0.1, mult); }
  setDirection(dir) { this.direction = dir >= 0 ? 1 : -1; }
  setPhi(rad) { this.phi = rad; this.updateTransforms(); }
  resetPhi() { this.phi = 0; this.updateTransforms(); }

  setView(preset) {
    const d = this.radius * 3.1;
    const zMid = (this.asm?.result.totalHeight_mm || 30) * 0.5;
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

  updateTransforms() {
    if (!this.asm) return;
    const r = this.asm.result;
    const r1 = r.isTandem ? r.stage1 : r;
    const r2 = r.isTandem ? r.stage2 : r;

    const rot1 = (-r1.toothDiff * this.phi) / Math.max(1, r1.zc);
    const cx1 = r1.e * Math.cos(this.phi), cy1 = r1.e * Math.sin(this.phi);

    // Stage 2 input shaft rotates at rot1; Stage 2 discs & final output rotate at thetaOut = rot1 * (-k2/Zc2)
    const phi2 = rot1;
    const thetaOut = (-r2.toothDiff * phi2) / Math.max(1, r2.zc);
    const cx2 = r2.e * Math.cos(phi2), cy2 = r2.e * Math.sin(phi2);

    for (const { part, mesh } of this.partEntries) {
      const ez = part.explodeZ * this.explodeFactor;
      switch (part.animGroup) {
        case 0: // Fixed housing / pins / spacers / bearings
          mesh.rotation.set(0, 0, 0);
          mesh.position.set(part.assembledOffset.x, part.assembledOffset.y, part.assembledOffset.z + ez);
          break;
        case 1: // Stage 1 eccentric input shaft
          mesh.rotation.set(0, 0, this.phi);
          mesh.position.set(0, 0, ez);
          break;
        case 2: // Stage 1 Disc 1
          mesh.rotation.set(0, 0, rot1);
          mesh.position.set(cx1, cy1, part.assembledOffset.z + ez);
          break;
        case 3: // Stage 1 Disc 2
          mesh.rotation.set(0, 0, rot1);
          mesh.position.set(-cx1, -cy1, part.assembledOffset.z + ez);
          break;
        case 4: // Single-stage Output Carrier
        case 5: // Tandem Interstage Carrier + Stage 2 Eccentric Shaft
          mesh.rotation.set(0, 0, rot1);
          mesh.position.set(0, 0, ez);
          break;
        case 6: // Tandem Stage 2 Disc 1
          mesh.rotation.set(0, 0, thetaOut);
          mesh.position.set(cx2, cy2, part.assembledOffset.z + ez);
          break;
        case 7: // Tandem Stage 2 Disc 2
          mesh.rotation.set(0, 0, thetaOut);
          mesh.position.set(-cx2, -cy2, part.assembledOffset.z + ez);
          break;
        case 8: // Tandem Final Stage 2 Output Carrier
          mesh.rotation.set(0, 0, thetaOut);
          mesh.position.set(0, 0, ez);
          break;
      }
    }
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    if (this.animating) {
      this.phi += 0.045 * this.speed * this.direction;
      this.updateTransforms();
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
