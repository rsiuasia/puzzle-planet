// Draws the maze board in the same look as the approved picture: pale floor, raised round walls,
// soft shadows up and to the right, gold trail, teal start ring.
import { rng } from '../rng.js';

const canvas = (size) => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };

export class MazeBoard {
  constructor(p, el) { this.p = p; this.el = el; this.g = el.getContext('2d'); }

  resize(cssSize) {
    const size = Math.round(cssSize * Math.min(3, window.devicePixelRatio || 1));
    if (!size) return;
    this.el.width = this.el.height = size;
    this.size = size;
    this.edge = size * 0.0076;                         // light rim around the board
    this.cell = (size - this.edge * 2) / this.p.n;
    this.floor = this.makeFloor();
    this.walls = this.makeWalls();
  }
  at(v) { return this.edge + (v + 0.5) * this.cell; }
  xy(c) { return [this.at(c % this.p.n), this.at(Math.floor(c / this.p.n))]; }

  wallPath(g) { // every wall as one path; joined straight pieces are one line
    const { n, open } = this.p, { edge, cell } = this;
    g.beginPath();
    const line = (x1, y1, x2, y2) => { g.moveTo(edge + x1 * cell, edge + y1 * cell); g.lineTo(edge + x2 * cell, edge + y2 * cell); };
    for (let k = 1; k < n; k++) {
      for (let i = 0, from = -1; i <= n; i++) { // between row k-1 and row k
        const wall = i < n && !(open[(k - 1) * n + i] & 4);
        if (wall && from < 0) from = i;
        if (!wall && from >= 0) { line(from, k, i, k); from = -1; }
      }
      for (let i = 0, from = -1; i <= n; i++) {
        const wall = i < n && !(open[i * n + k - 1] & 2);
        if (wall && from < 0) from = i;
        if (!wall && from >= 0) { line(k, from, k, i); from = -1; }
      }
    }
    const a = cell * 0.02; // outer walls, pulled in a little
    g.rect(edge + a, edge + a, n * cell - a * 2, n * cell - a * 2);
  }

  makeFloor() {
    const { size, cell } = this, c = canvas(size), g = c.getContext('2d'), r = rng(this.p.seed || 1);
    const round = size * 0.008;
    g.beginPath(); g.roundRect(0, 0, size, size, round); g.clip();
    const base = g.createLinearGradient(0, 0, size, size);
    base.addColorStop(0, '#D2D6F0'); base.addColorStop(1, '#DCDDF2');
    g.fillStyle = base; g.fillRect(0, 0, size, size);
    for (let i = 0; i < 46; i++) { // very light clouds
      const x = r.next() * size, y = r.next() * size, w = size * (0.06 + r.next() * 0.13);
      const cloud = g.createRadialGradient(x, y, 0, x, y, w), rgb = i % 2 ? '236,232,244' : '200,208,240';
      cloud.addColorStop(0, `rgba(${rgb},.5)`); cloud.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = cloud; g.fillRect(x - w, y - w, w * 2, w * 2);
    }
    // Shadow: the walls smeared up and right, then softened with shadowBlur (Safari has no canvas blur filter).
    const s = canvas(size), sg = s.getContext('2d');
    sg.lineCap = 'round'; sg.lineWidth = cell * 0.12; sg.strokeStyle = '#000';
    const steps = Math.max(6, Math.ceil(cell * 0.09));
    for (let i = 0; i <= steps; i++) { sg.save(); sg.translate((cell * 0.19 * i) / steps, (-cell * 0.26 * i) / steps); this.wallPath(sg); sg.stroke(); sg.restore(); }
    g.save();
    g.shadowColor = 'rgba(66,80,136,.56)'; g.shadowBlur = cell * 0.09; g.shadowOffsetX = size * 2;
    g.drawImage(s, -size * 2, 0);
    g.restore();
    return c;
  }

  makeWalls() {
    const { size, cell } = this, c = canvas(size), g = c.getContext('2d');
    g.lineCap = 'round'; g.lineJoin = 'round';
    const coat = (color, width, dx = 0, dy = 0) => { g.save(); g.translate(dx * cell, dy * cell); this.wallPath(g); g.strokeStyle = color; g.lineWidth = cell * width; g.stroke(); g.restore(); };
    coat('#4A5AB4', 0.155);
    coat('#5B70CC', 0.112, -0.012, 0.014);
    coat('#6F82DC', 0.05, -0.026, 0.034);
    g.beginPath(); g.roundRect(this.edge * 0.25, this.edge * 0.25, size - this.edge * 0.5, size - this.edge * 0.5, size * 0.008);
    g.strokeStyle = '#C3CDF3'; g.lineWidth = this.edge * 0.5; g.stroke();
    return c;
  }

  // s = { trail, dots, hasKey }, tip = where the rover is right now (it glides between cells)
  draw(s, tip) {
    const { g, cell, p } = this;
    if (!this.size) return;
    g.clearRect(0, 0, this.size, this.size);
    g.drawImage(this.floor, 0, 0);
    const pts = s.trail.map((c) => this.xy(c));
    if (tip) { pts.pop(); pts.push(tip); }
    if (pts.length > 1) {
      const path = () => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
      g.lineWidth = cell * 0.42; g.lineJoin = 'miter'; g.lineCap = 'square';
      g.save(); g.translate(cell * 0.025, -cell * 0.035); path(); g.strokeStyle = 'rgba(112,100,130,.6)'; g.stroke(); g.restore();
      path(); g.strokeStyle = '#F2B946'; g.stroke();
    }
    p.doors.forEach((d) => this.door(d));
    if (p.gate) this.gate(p.gate, s.hasKey);
    s.dots.forEach(([x, y]) => this.dot(this.at(x), this.at(y)));
    this.ring(...this.xy(p.start));
    g.drawImage(this.walls, 0, 0);
  }

  ring(x, y) {
    const { g, cell } = this;
    g.beginPath(); g.arc(x + cell * 0.07, y - cell * 0.1, cell * 0.3, 0, 7); g.fillStyle = 'rgba(66,80,136,.4)'; g.fill();
    g.beginPath(); g.arc(x, y, cell * 0.24, 0, 7); g.fillStyle = '#F4F8F8'; g.fill();
    g.strokeStyle = '#1FB5A2'; g.lineWidth = cell * 0.12; g.stroke();
    g.beginPath(); g.arc(x, y, cell * 0.245, 0, 7); g.strokeStyle = '#33CDB9'; g.lineWidth = cell * 0.06; g.stroke();
  }
  dot(x, y) {
    const { g, cell } = this, r = cell * 0.11;
    g.beginPath(); g.ellipse(x + r * 0.55, y - r * 0.65, r * 1.3, r, -0.8, 0, 7); g.fillStyle = 'rgba(66,80,136,.38)'; g.fill();
    const ball = g.createRadialGradient(x - r * 0.2, y + r * 0.35, r * 0.1, x, y, r);
    ball.addColorStop(0, '#6BF5A5'); ball.addColorStop(0.35, '#22DE78'); ball.addColorStop(1, '#17B862');
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = ball; g.fill();
  }
  // Middle of the side between two cells, and the way it points.
  side({ a, b }) { const [x1, y1] = this.xy(a), [x2, y2] = this.xy(b); return { x: (x1 + x2) / 2, y: (y1 + y2) / 2, turn: Math.atan2(y2 - y1, x2 - x1) }; }
  door(d) { // teal arrows on the floor: drive this way only
    const { g, cell } = this, { x, y, turn } = this.side(d);
    g.save(); g.translate(x, y); g.rotate(turn);
    g.fillStyle = '#2FC4B2'; g.strokeStyle = '#17786C'; g.lineWidth = cell * 0.03;
    g.beginPath(); g.roundRect(-cell * 0.2, -cell * 0.4, cell * 0.4, cell * 0.8, cell * 0.1); g.fill(); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = cell * 0.1; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-cell * 0.07, -cell * 0.17); g.lineTo(cell * 0.09, 0); g.lineTo(-cell * 0.07, cell * 0.17); g.stroke();
    g.restore();
  }
  gate(d, isOpen) { // coral bar; when open, two short posts
    const { g, cell } = this, { x, y, turn } = this.side(d);
    g.save(); g.translate(x, y); g.rotate(turn); g.lineCap = 'round';
    const bars = isOpen ? [[-0.46, -0.36], [0.36, 0.46]] : [[-0.44, 0.44]];
    for (const [w, color, dx] of [[0.24, '#C4402E', 0], [0.15, '#FF6B57', -0.015]]) for (const [a, b] of bars) {
      g.beginPath(); g.moveTo(dx * cell, a * cell); g.lineTo(dx * cell, b * cell); g.strokeStyle = color; g.lineWidth = w * cell; g.stroke();
    }
    if (!isOpen) { g.beginPath(); g.arc(0, 0, cell * 0.15, 0, 7); g.fillStyle = '#FFC93C'; g.fill(); g.strokeStyle = '#C4402E'; g.lineWidth = cell * 0.05; g.stroke(); }
    g.restore();
  }
}
