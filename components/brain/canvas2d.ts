import { brainField, folds, rng, type V3 } from './anatomy';
import type { BrainNode } from './scene';

/**
 * Same brain without WebGL: a 2D canvas that projects the particles itself. Used when the device
 * can't make a WebGL context (old phones, low-power mode, headless browsers).
 */
export class LifeBrainCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private shell: { p: V3; b: number }[] = [];
  private fibres: V3[][] = [];
  private nodes: BrainNode[] = [];
  private edges: [number, number][] = [];
  private yaw = 0.9;
  private pitch = 0.15;
  private raf = 0;
  private t = 0;
  private dragging: { x: number; y: number; yaw: number; pitch: number; moved: boolean } | null = null;
  private auto = true;
  private selected = -1;
  private hue = '#4f8dff';
  private ro: ResizeObserver;
  private dpr = Math.min(2, window.devicePixelRatio || 1);

  constructor(private host: HTMLElement, private onSelect: (n: BrainNode | null) => void) {
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none';
    host.appendChild(this.canvas);
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('No 2D canvas');
    this.ctx = ctx;
    this.build();
    this.canvas.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    this.loop();
  }

  private build() {
    const r = rng(7);
    let tries = 0;
    while (this.shell.length < 4200 && tries < 160000) {
      tries++;
      const p: V3 = [(r() * 2 - 1) * 1.2, -1.3 + r() * 2.3, (r() * 2 - 1) * 1.4];
      const f = brainField(p);
      if (f >= 1 || f < 0.84) continue;
      const fold = folds(p);
      if (Math.abs(fold) < 0.27) continue;
      this.shell.push({ p, b: 0.25 + 0.75 * Math.min(1, Math.abs(fold)) });
    }
    for (let f = 0; f < 260; f++) {
      let p: V3 = [(r() * 2 - 1) * 1.1, -1.2 + r() * 2.1, (r() * 2 - 1) * 1.3];
      if (brainField(p) >= 0.95) {
        f--;
        continue;
      }
      const j: V3 = [r() - 0.5, r() - 0.5, r() - 0.5];
      const pts: V3[] = [p];
      for (let s = 0; s < 14; s++) {
        const [x, y, z] = p;
        const d: V3 = [Math.sin(3.1 * y + 1.7 * z) + 0.5 * Math.sin(5 * z) + j[0], Math.sin(2.7 * z + 2.1 * x) + j[1], Math.cos(3.3 * x + 1.9 * y) + j[2]];
        const len = Math.hypot(...d) || 1;
        const next: V3 = [x + (d[0] / len) * 0.04, y + (d[1] / len) * 0.04, z + (d[2] / len) * 0.04];
        if (brainField(next) >= 1) break;
        pts.push(next);
        p = next;
      }
      if (pts.length > 2) this.fibres.push(pts);
    }
  }

  setData(nodes: BrainNode[], edges: [string, string][]) {
    this.nodes = nodes;
    const idx = new Map(nodes.map((n, i) => [n.id, i]));
    this.edges = edges.flatMap(([a, b]) => {
      const ia = idx.get(a);
      const ib = idx.get(b);
      return ia === undefined || ib === undefined ? [] : [[ia, ib] as [number, number]];
    });
    this.selected = -1;
    this.onSelect(null);
  }

  setHue(hex: string) {
    this.hue = hex;
  }

  private project(p: V3, w: number, h: number): [number, number, number] {
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const x1 = p[0] * cy - p[2] * sy;
    const z1 = p[0] * sy + p[2] * cy;
    const y1 = p[1] * cp - z1 * sp;
    const z2 = p[1] * sp + z1 * cp;
    const dist = 4.4;
    const s = (Math.min(w, h) * 1.45) / (dist - z2);
    return [w / 2 + x1 * s, h / 2 - (y1 + 0.08) * s, s];
  }

  private resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    this.canvas.width = Math.max(1, w * this.dpr);
    this.canvas.height = Math.max(1, h * this.dpr);
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    this.t += 1 / 60;
    if (this.auto && !this.dragging) this.yaw += 0.003;
    const { ctx } = this;
    const w = this.canvas.width, h = this.canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = this.hue;
    ctx.lineWidth = 0.7 * this.dpr;
    ctx.globalAlpha = 0.22;
    for (const f of this.fibres) {
      ctx.beginPath();
      f.forEach((p, i) => {
        const [x, y] = this.project(p, w, h);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
    ctx.fillStyle = this.hue;
    for (const s of this.shell) {
      const [x, y, sc] = this.project(s.p, w, h);
      ctx.globalAlpha = 0.28 + 0.6 * s.b * (0.85 + 0.15 * Math.sin(this.t * 0.7 + s.p[0] * 9));
      const r = Math.max(0.8 * this.dpr, sc * 0.005);
      ctx.fillRect(x - r / 2, y - r / 2, r, r);
    }
    for (const [a, b] of this.edges) {
      const na = this.nodes[a]!, nb = this.nodes[b]!;
      const [x1, y1] = this.project(na.pos, w, h);
      const [x2, y2] = this.project(nb.pos, w, h);
      ctx.globalAlpha = 0.1 + 0.4 * Math.min(na.hub ? 1 : na.strength, nb.hub ? 1 : nb.strength);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    this.nodes.forEach((n, i) => {
      const [x, y, sc] = this.project(n.pos, w, h);
      const str = n.hub ? 1 : n.strength;
      const r = (n.hub ? 0.05 : 0.022 + str * 0.018) * sc * (1 + 0.15 * str * Math.sin(this.t * 3 + n.pos[0] * 10));
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.25, this.hue);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.35 + 0.65 * str;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.2, 0, Math.PI * 2);
      ctx.fill();
      if (i === this.selected) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = this.hue;
      }
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };

  private onDown = (e: PointerEvent) => {
    this.dragging = { x: e.clientX, y: e.clientY, yaw: this.yaw, pitch: this.pitch, moved: false };
  };

  private onMove = (e: PointerEvent) => {
    if (!this.dragging) return;
    const dx = e.clientX - this.dragging.x, dy = e.clientY - this.dragging.y;
    if (Math.hypot(dx, dy) > 6) this.dragging.moved = true;
    this.yaw = this.dragging.yaw + dx * 0.008;
    this.pitch = Math.max(-0.9, Math.min(0.9, this.dragging.pitch + dy * 0.006));
  };

  private onUp = (e: PointerEvent) => {
    const d = this.dragging;
    this.dragging = null;
    if (!d || d.moved) return;
    const rect = this.canvas.getBoundingClientRect();
    let best = -1, bestD = 28;
    this.nodes.forEach((n, i) => {
      const [x, y] = this.project(n.pos, this.canvas.width, this.canvas.height);
      const dist = Math.hypot(x / this.dpr + rect.left - e.clientX, y / this.dpr + rect.top - e.clientY);
      if (dist < bestD) {
        bestD = dist;
        best = i;
      }
    });
    this.selected = best === this.selected ? -1 : best;
    this.auto = this.selected < 0;
    this.onSelect(this.selected >= 0 ? this.nodes[this.selected] ?? null : null);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    this.canvas.remove();
  }
}
