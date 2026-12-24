// 96 frames of the frozen orbit. Files are fetched coarse to fine; only frames near the view are kept decoded.
export const LAST = 95;
// which set of pictures suits this screen: s for phones, h (1920 x 1080) for the rest, l when the connection is slow
export const tier = () => {
  const d = devicePixelRatio || 1, net = navigator.connection || {};
  if (innerWidth < 821 && Math.min(innerWidth, innerHeight) * d < 1000) return 's';
  return innerWidth * d < 1300 || net.saveData || /2g|3g/.test(net.effectiveType) ? 'l' : 'h';
};
export class Orbit {
  constructor(folder, last = LAST) { this.folder = folder; this.last = last; this.blobs = []; this.pics = new Map(); this.busy = new Set(); }
  async load() {
    const order = []; for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i <= this.last; i += step) if (!order.includes(i)) order.push(i);
    let k = 0; const worker = async () => { while (k < order.length) { const i = order[k++]; try { const r = await fetch(`${this.folder}/${String(i).padStart(2, '0')}.webp`); if (r.ok) this.blobs[i] = await r.blob(); } catch { /* the nearest frame is used instead */ } } };
    await Promise.all(Array.from({ length: 6 }, worker));
  }
  want(pos, dir) {
    const c = Math.round(pos), wish = [c]; for (let i = 1; i <= 9; i++) { wish.push(c + i * dir); if (i < 5) wish.push(c - i * dir); }
    for (const i of wish) if (this.blobs[i] && !this.pics.has(i) && !this.busy.has(i) && this.busy.size < 5) {
      this.busy.add(i); createImageBitmap(this.blobs[i]).then(b => this.pics.set(i, b)).catch(() => { delete this.blobs[i]; }).finally(() => this.busy.delete(i));
    }
    this.trim(c, 20);
  }
  // full pictures are 8 MB each once decoded, so only the ones round the view stay
  trim(c, keep) {
    if (this.pics.size > keep) for (const i of [...this.pics.keys()].sort((a, b) => Math.abs(b - c) - Math.abs(a - c)).slice(0, this.pics.size - keep)) { if (i) { this.pics.get(i).close(); this.pics.delete(i); } }
  }
  near(pos) { let best = -1, d = 1e9; for (const i of this.pics.keys()) { const e = Math.abs(i - pos); if (e < d) { d = e; best = i; } } return best; }
}
