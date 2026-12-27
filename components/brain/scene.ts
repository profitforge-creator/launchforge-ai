import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { brainField, folds, rng, type V3 } from './anatomy';

export interface BrainNode {
  id: string;
  label: string;
  area: string;
  pos: V3;
  /** 0–1: how alive this neuron is (14-day completion). Dim, never hidden, when 0. */
  strength: number;
  hub?: boolean;
}

const SHELL_VS = `
attribute float aB;
uniform float uTime; uniform float uScale; uniform float uReveal;
varying float vB;
void main(){
  vec4 mv = modelViewMatrix * vec4(position,1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = 0.016 * (0.5 + aB) * uScale / -mv.z;
  float sweep = clamp(uReveal * 2.6 - (position.z + 1.4) * 0.8, 0.0, 1.0);
  vB = aB * sweep * (0.8 + 0.2 * sin(uTime * 0.7 + position.x * 9.0 + position.z * 7.0));
}`;
const SHELL_FS = `
uniform vec3 uColor; varying float vB;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(uColor * (0.6 + vB), smoothstep(1.0,0.0,d) * vB * 0.62);
}`;
const FIL_VS = `
attribute float aT; attribute float aSeed;
uniform float uTime; uniform float uReveal;
varying float vA;
void main(){
  vec3 p = position + 0.006 * sin(uTime * 0.8 + aSeed * 30.0 + position.yzx * 6.0);
  float show = smoothstep(aSeed - 0.08, aSeed, uReveal);
  vA = sin(3.14159 * aT) * show * (0.55 + 0.45 * sin(uTime * 1.3 + aSeed * 40.0));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
}`;
const FIL_FS = `
uniform vec3 uColor; varying float vA;
void main(){ gl_FragColor = vec4(uColor * (0.55 + 0.9 * vA), vA * 0.45); }`;
const NODE_VS = `
attribute float aSize; attribute float aStr; attribute float aSel;
uniform float uTime; uniform float uScale; uniform float uReveal;
varying float vStr; varying float vSel;
void main(){
  vec4 mv = modelViewMatrix * vec4(position,1.0);
  gl_Position = projectionMatrix * mv;
  float pulse = 1.0 + aStr * 0.3 * sin(uTime * 3.0 + position.x * 10.0);
  gl_PointSize = aSize * pulse * (1.0 + aSel * 0.6) * uScale * smoothstep(0.2,0.9,uReveal) / -mv.z;
  vStr = aStr; vSel = aSel;
}`;
const NODE_FS = `
uniform vec3 uColor; varying float vStr; varying float vSel;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float core = smoothstep(0.42, 0.0, d);
  float glow = pow(1.0 - d, 2.2) * (0.35 + 0.6 * vStr);
  float ring = vSel * smoothstep(0.06, 0.0, abs(d - 0.85));
  vec3 c = mix(uColor, vec3(1.0), core * (0.4 + 0.5 * vStr));
  float a = (core * (0.35 + 0.65 * vStr) + glow) + ring;
  gl_FragColor = vec4(c * a + ring, a);
}`;
const LINE_VS = `attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const LINE_FS = `uniform vec3 uColor; varying float vA; void main(){ gl_FragColor = vec4(uColor, vA); }`;

const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;

/** Lighter, phone-sized port of the Sirius brain: fewer particles, same shape and blue. */
export class LifeBrainScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(38, 1, 0.05, 60);
  private controls: OrbitControls;
  private raf = 0;
  private last = performance.now();
  private t = 0;
  private reveal = 0;
  private color = new THREE.Color('#4f8dff');
  private mats: THREE.ShaderMaterial[] = [];
  private nodeMat: THREE.ShaderMaterial;
  private lineMat: THREE.ShaderMaterial;
  private nodes: THREE.Points | null = null;
  private lines: THREE.LineSegments | null = null;
  private data: BrainNode[] = [];
  private selected = -1;
  private down: { x: number; y: number } | null = null;
  private ro: ResizeObserver;
  private scaleCss = 1;
  private reduced: boolean;

  constructor(private host: HTMLElement, private onSelect: (n: BrainNode | null) => void) {
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none';
    host.appendChild(this.renderer.domElement);

    this.camera.position.set(4.6, 1.1, 2.4);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.2;
    this.controls.maxDistance = 7;
    this.controls.autoRotate = !this.reduced;
    this.controls.autoRotateSpeed = 0.6;
    this.controls.target.set(0, -0.08, 0);

    const shellMat = new THREE.ShaderMaterial({ vertexShader: SHELL_VS, fragmentShader: SHELL_FS, uniforms: { uTime: { value: 0 }, uReveal: { value: 0 }, uScale: { value: 1 }, uColor: { value: this.color } }, ...additive });
    const filMat = new THREE.ShaderMaterial({ vertexShader: FIL_VS, fragmentShader: FIL_FS, uniforms: { uTime: { value: 0 }, uReveal: { value: 0 }, uColor: { value: this.color } }, ...additive });
    this.nodeMat = new THREE.ShaderMaterial({ vertexShader: NODE_VS, fragmentShader: NODE_FS, uniforms: { uTime: { value: 0 }, uReveal: { value: 0 }, uScale: { value: 1 }, uColor: { value: this.color } }, ...additive });
    this.lineMat = new THREE.ShaderMaterial({ vertexShader: LINE_VS, fragmentShader: LINE_FS, uniforms: { uColor: { value: this.color } }, ...additive });
    this.mats = [shellMat, filMat, this.nodeMat];
    this.buildAnatomy(shellMat, filMat);

    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onDown);
    el.addEventListener('pointerup', this.onUp);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    this.loop();
  }

  private buildAnatomy(shellMat: THREE.ShaderMaterial, filMat: THREE.ShaderMaterial) {
    const r = rng(7);
    const shell: number[] = [];
    const bright: number[] = [];
    let tries = 0;
    while (shell.length < 3 * 11000 && tries < 260000) {
      tries++;
      const p: V3 = [(r() * 2 - 1) * 1.2, -1.3 + r() * 2.3, (r() * 2 - 1) * 1.4];
      const f = brainField(p);
      if (f >= 1) continue;
      if (f > 0.84) {
        const fold = folds(p);
        if (Math.abs(fold) < 0.27) continue;
        shell.push(...p);
        bright.push(0.25 + 0.75 * Math.min(1, Math.abs(fold)));
      } else if (r() < 0.05) {
        shell.push(...p);
        bright.push(0.12 + r() * 0.2);
      }
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(shell, 3));
    sg.setAttribute('aB', new THREE.Float32BufferAttribute(bright, 1));
    this.scene.add(new THREE.Points(sg, shellMat));

    const pos: number[] = [];
    const ts: number[] = [];
    const seeds: number[] = [];
    for (let f = 0; f < 1100; f++) {
      let p: V3 = [(r() * 2 - 1) * 1.1, -1.2 + r() * 2.1, (r() * 2 - 1) * 1.3];
      if (brainField(p) >= 0.95) {
        f--;
        continue;
      }
      const seed = r();
      const j: V3 = [r() - 0.5, r() - 0.5, r() - 0.5];
      const pts: V3[] = [p];
      for (let s = 0; s < 14; s++) {
        const [x, y, z] = p;
        const d: V3 = [Math.sin(3.1 * y + 1.7 * z) + 0.5 * Math.sin(5 * z) + j[0], Math.sin(2.7 * z + 2.1 * x) + j[1], Math.cos(3.3 * x + 1.9 * y) + j[2]];
        const len = Math.hypot(...d) || 1;
        const next: V3 = [x + (d[0] / len) * 0.035, y + (d[1] / len) * 0.035, z + (d[2] / len) * 0.035];
        if (brainField(next) >= 1) break;
        pts.push(next);
        p = next;
      }
      for (let i = 1; i < pts.length; i++) {
        pos.push(...pts[i - 1]!, ...pts[i]!);
        ts.push((i - 1) / (pts.length - 1), i / (pts.length - 1));
        seeds.push(seed, seed);
      }
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    fg.setAttribute('aT', new THREE.Float32BufferAttribute(ts, 1));
    fg.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));
    this.scene.add(new THREE.LineSegments(fg, filMat));
  }

  setData(nodes: BrainNode[], edges: [string, string][]) {
    this.data = nodes;
    const index = new Map(nodes.map((n, i) => [n.id, i]));
    if (this.nodes) {
      this.scene.remove(this.nodes);
      this.nodes.geometry.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(nodes.flatMap((n) => n.pos), 3));
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(nodes.map((n) => (n.hub ? 0.26 : 0.1 + n.strength * 0.08)), 1));
    g.setAttribute('aStr', new THREE.Float32BufferAttribute(nodes.map((n) => (n.hub ? 1 : n.strength)), 1));
    g.setAttribute('aSel', new THREE.Float32BufferAttribute(new Float32Array(nodes.length), 1));
    this.nodes = new THREE.Points(g, this.nodeMat);
    this.nodes.renderOrder = 5;
    this.scene.add(this.nodes);

    if (this.lines) {
      this.scene.remove(this.lines);
      this.lines.geometry.dispose();
    }
    const lp: number[] = [];
    const la: number[] = [];
    for (const [a, b] of edges) {
      const ia = index.get(a);
      const ib = index.get(b);
      if (ia === undefined || ib === undefined) continue;
      const na = nodes[ia]!;
      const nb = nodes[ib]!;
      lp.push(...na.pos, ...nb.pos);
      const alpha = 0.08 + 0.4 * Math.min(na.hub ? 1 : na.strength, nb.hub ? 1 : nb.strength);
      la.push(alpha, alpha);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    lg.setAttribute('aA', new THREE.Float32BufferAttribute(la, 1));
    this.lines = new THREE.LineSegments(lg, this.lineMat);
    this.scene.add(this.lines);
    this.select(-1);
  }

  setHue(hex: string) {
    this.color.set(hex);
  }

  private select(i: number) {
    this.selected = i;
    const attr = this.nodes?.geometry.getAttribute('aSel') as THREE.BufferAttribute | undefined;
    if (attr) {
      for (let k = 0; k < attr.count; k++) attr.setX(k, k === i ? 1 : 0);
      attr.needsUpdate = true;
    }
    this.onSelect(i >= 0 ? this.data[i] ?? null : null);
  }

  private onDown = (e: PointerEvent) => {
    this.down = { x: e.clientX, y: e.clientY };
  };

  /** Tap = pick the nearest neuron on screen within 28px. Drags orbit instead. */
  private onUp = (e: PointerEvent) => {
    if (!this.down || Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 6) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const v = new THREE.Vector3();
    let best = -1;
    let bestD = 28;
    this.data.forEach((n, i) => {
      v.set(...n.pos).project(this.camera);
      const sx = ((v.x + 1) / 2) * rect.width + rect.left;
      const sy = ((1 - v.y) / 2) * rect.height + rect.top;
      const d = Math.hypot(sx - e.clientX, sy - e.clientY);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    this.select(best === this.selected ? -1 : best);
    this.controls.autoRotate = best < 0 && !this.reduced;
  };

  private resize() {
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.scaleCss = h * this.renderer.getPixelRatio() * 0.9;
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    this.reveal = this.reduced ? 1 : Math.min(1, this.reveal + dt * 0.45);
    for (const m of this.mats) {
      if (m.uniforms.uTime) m.uniforms.uTime.value = this.t;
      if (m.uniforms.uReveal) m.uniforms.uReveal.value = this.reveal;
      if (m.uniforms.uScale) m.uniforms.uScale.value = this.scaleCss;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.controls.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
    });
    this.mats.forEach((m) => m.dispose());
    this.lineMat.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
