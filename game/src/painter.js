// A tiny dependency-free painter. It targets either a 2D canvas context or an RGB buffer.
const COLOR_CACHE = new Map();

function rgb(color) {
  if (Array.isArray(color)) return color;
  if (COLOR_CACHE.has(color)) return COLOR_CACHE.get(color);
  let value = color.replace('#', '');
  if (value.length === 3) value = value.split('').map(c => c + c).join('');
  const parsed = [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
  COLOR_CACHE.set(color, parsed);
  return parsed;
}

const GLYPHS = {
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  C: ['01111','10000','10000','10000','10000','10000','01111'],
  D: ['11110','10001','10001','10001','10001','10001','11110'],
  E: ['11111','10000','10000','11110','10000','10000','11111'],
  F: ['11111','10000','10000','11110','10000','10000','10000'],
  G: ['01111','10000','10000','10111','10001','10001','01111'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  I: ['11111','00100','00100','00100','00100','00100','11111'],
  J: ['00111','00010','00010','00010','10010','10010','01100'],
  K: ['10001','10010','10100','11000','10100','10010','10001'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  N: ['10001','11001','10101','10011','10001','10001','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
  P: ['11110','10001','10001','11110','10000','10000','10000'],
  Q: ['01110','10001','10001','10001','10101','10010','01101'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  V: ['10001','10001','10001','10001','10001','01010','00100'],
  W: ['10001','10001','10001','10101','10101','10101','01010'],
  X: ['10001','10001','01010','00100','01010','10001','10001'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'],
  Z: ['11111','00001','00010','00100','01000','10000','11111'],
  '0': ['01110','10001','10011','10101','11001','10001','01110'],
  '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00010','00100','01000','11111'],
  '3': ['11110','00001','00001','01110','00001','00001','11110'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'],
  '5': ['11111','10000','10000','11110','00001','00001','11110'],
  '6': ['01110','10000','10000','11110','10001','10001','01110'],
  '7': ['11111','00001','00010','00100','01000','01000','01000'],
  '8': ['01110','10001','10001','01110','10001','10001','01110'],
  '9': ['01110','10001','10001','01111','00001','00001','01110'],
  '.': ['00000','00000','00000','00000','00000','00110','00110'],
  ',': ['00000','00000','00000','00000','00110','00110','00100'],
  ':': ['00000','00110','00110','00000','00110','00110','00000'],
  ';': ['00000','00110','00110','00000','00110','00110','00100'],
  '!': ['00100','00100','00100','00100','00100','00000','00100'],
  '?': ['01110','10001','00001','00010','00100','00000','00100'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'],
  '+': ['00000','00100','00100','11111','00100','00100','00000'],
  '/': ['00001','00001','00010','00100','01000','10000','10000'],
  '\\': ['10000','10000','01000','00100','00010','00001','00001'],
  '&': ['01100','10010','10100','01000','10101','10010','01101'],
  "'": ['00100','00100','00010','00000','00000','00000','00000'],
  '(': ['00010','00100','01000','01000','01000','00100','00010'],
  ')': ['01000','00100','00010','00010','00010','00100','01000'],
  'x': ['00000','00000','10001','01010','00100','01010','10001'],
  '%': ['11001','11010','00100','01000','10110','00110','00000'],
};

function pointInPolygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const xi = points[i][0], yi = points[i][1];
    const xj = points[j][0], yj = points[j][1];
    const cross = ((yi > y) !== (yj > y)) &&
      (x < (xj - xi) * (y - yi) / ((yj - yi) || 0.00001) + xi);
    if (cross) inside = !inside;
  }
  return inside;
}

export class Painter {
  constructor(target, width, height) {
    if (typeof target === 'number') {
      this.width = target;
      this.height = width;
      this.ctx = null;
      this.pixels = new Uint8ClampedArray(this.width * this.height * 3);
    } else {
      this.ctx = target;
      this.width = width || target.canvas.width;
      this.height = height || target.canvas.height;
      this.pixels = null;
    }
    this.tx = 0;
    this.ty = 0;
    this.clip = { x: 0, y: 0, w: this.width, h: this.height };
    this.stack = [];
  }

  clear(color = '#000000') {
    if (this.ctx) {
      this.ctx.save();
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.fillStyle = color;
      this.ctx.fillRect(0, 0, this.width, this.height);
      this.ctx.restore();
      return;
    }
    const [r, g, b] = rgb(color);
    for (let i = 0; i < this.pixels.length; i += 3) {
      this.pixels[i] = r;
      this.pixels[i + 1] = g;
      this.pixels[i + 2] = b;
    }
  }

  save() {
    this.stack.push({ tx: this.tx, ty: this.ty, clip: { ...this.clip } });
    if (this.ctx) this.ctx.save();
  }

  restore() {
    const previous = this.stack.pop();
    if (previous) {
      this.tx = previous.tx;
      this.ty = previous.ty;
      this.clip = previous.clip;
    }
    if (this.ctx) this.ctx.restore();
  }

  translate(x, y) {
    this.tx += x;
    this.ty += y;
    if (this.ctx) this.ctx.translate(x, y);
  }

  clipRect(x, y, w, h) {
    const gx = x + this.tx, gy = y + this.ty;
    const x1 = Math.max(this.clip.x, gx);
    const y1 = Math.max(this.clip.y, gy);
    const x2 = Math.min(this.clip.x + this.clip.w, gx + w);
    const y2 = Math.min(this.clip.y + this.clip.h, gy + h);
    this.clip = { x: x1, y: y1, w: Math.max(0, x2 - x1), h: Math.max(0, y2 - y1) };
    if (this.ctx) {
      this.ctx.beginPath();
      this.ctx.rect(x, y, w, h);
      this.ctx.clip();
    }
  }

  _pixel(x, y, color, alpha) {
    if (alpha <= 0 || x < this.clip.x || y < this.clip.y ||
        x >= this.clip.x + this.clip.w || y >= this.clip.y + this.clip.h ||
        x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = (Math.floor(y) * this.width + Math.floor(x)) * 3;
    const [r, g, b] = rgb(color);
    const a = Math.min(1, alpha);
    this.pixels[i] = Math.round(this.pixels[i] * (1 - a) + r * a);
    this.pixels[i + 1] = Math.round(this.pixels[i + 1] * (1 - a) + g * a);
    this.pixels[i + 2] = Math.round(this.pixels[i + 2] * (1 - a) + b * a);
  }

  _shape(x, y, w, h, color, alpha, contains) {
    const gx = x + this.tx, gy = y + this.ty;
    const x0 = Math.max(Math.floor(this.clip.x), Math.floor(gx), 0);
    const y0 = Math.max(Math.floor(this.clip.y), Math.floor(gy), 0);
    const x1 = Math.min(Math.ceil(this.clip.x + this.clip.w), Math.ceil(gx + w), this.width);
    const y1 = Math.min(Math.ceil(this.clip.y + this.clip.h), Math.ceil(gy + h), this.height);
    const samples = [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]];
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        let coverage = 0;
        for (const [sx, sy] of samples) {
          if (contains(px + sx - gx, py + sy - gy)) coverage++;
        }
        if (coverage) this._pixel(px, py, color, alpha * coverage / 4);
      }
    }
  }

  rect(x, y, w, h, color, alpha = 1, radius = 0) {
    if (w <= 0 || h <= 0 || alpha <= 0) return;
    if (this.ctx) {
      const c = this.ctx;
      c.save();
      c.globalAlpha = alpha;
      c.fillStyle = color;
      c.beginPath();
      if (radius && c.roundRect) c.roundRect(x, y, w, h, Math.min(radius, w / 2, h / 2));
      else c.rect(x, y, w, h);
      c.fill();
      c.restore();
      return;
    }
    if (radius > 0) {
      const r = Math.min(radius, w / 2, h / 2);
      this._shape(x, y, w, h, color, alpha, (px, py) => {
        const qx = Math.abs(px - w / 2) - (w / 2 - r);
        const qy = Math.abs(py - h / 2) - (h / 2 - r);
        return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
          Math.min(Math.max(qx, qy), 0) <= r;
      });
      return;
    }
    const gx = x + this.tx, gy = y + this.ty;
    const x0 = Math.max(Math.floor(this.clip.x), Math.floor(gx), 0);
    const y0 = Math.max(Math.floor(this.clip.y), Math.floor(gy), 0);
    const x1 = Math.min(Math.ceil(this.clip.x + this.clip.w), Math.ceil(gx + w), this.width);
    const y1 = Math.min(Math.ceil(this.clip.y + this.clip.h), Math.ceil(gy + h), this.height);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) this._pixel(px, py, color, alpha);
    }
  }

  circle(x, y, radius, color, alpha = 1) {
    if (radius <= 0 || alpha <= 0) return;
    if (this.ctx) {
      const c = this.ctx;
      c.save();
      c.globalAlpha = alpha;
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, radius, 0, Math.PI * 2);
      c.fill();
      c.restore();
      return;
    }
    this._shape(x - radius, y - radius, radius * 2, radius * 2, color, alpha,
      (px, py) => Math.hypot(px - radius, py - radius) <= radius);
  }

  ellipse(x, y, rx, ry, color, alpha = 1) {
    if (rx <= 0 || ry <= 0 || alpha <= 0) return;
    if (this.ctx) {
      const c = this.ctx;
      c.save();
      c.globalAlpha = alpha;
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
      return;
    }
    this._shape(x - rx, y - ry, rx * 2, ry * 2, color, alpha, (px, py) => {
      const dx = (px - rx) / rx, dy = (py - ry) / ry;
      return dx * dx + dy * dy <= 1;
    });
  }

  ring(x, y, radius, color, width = 2, alpha = 1) {
    if (radius <= 0 || width <= 0 || alpha <= 0) return;
    if (this.ctx) {
      const c = this.ctx;
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.arc(x, y, radius, 0, Math.PI * 2);
      c.stroke();
      c.restore();
      return;
    }
    const outer = radius + width / 2;
    this._shape(x - outer, y - outer, outer * 2, outer * 2, color, alpha, (px, py) => {
      const distance = Math.hypot(px - outer, py - outer);
      return Math.abs(distance - radius) <= width / 2;
    });
  }

  poly(points, color, alpha = 1) {
    if (!points.length || alpha <= 0) return;
    if (this.ctx) {
      const c = this.ctx;
      c.save();
      c.globalAlpha = alpha;
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) c.lineTo(points[i][0], points[i][1]);
      c.closePath();
      c.fill();
      c.restore();
      return;
    }
    const xs = points.map(point => point[0]);
    const ys = points.map(point => point[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    this._shape(x, y, w, h, color, alpha,
      (px, py) => pointInPolygon(px + x, py + y, points));
  }

  line(x1, y1, x2, y2, color, width = 1, alpha = 1) {
    if (width <= 0 || alpha <= 0) return;
    if (this.ctx) {
      const c = this.ctx;
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = color;
      c.lineWidth = width;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
      c.restore();
      return;
    }
    const half = width / 2;
    const x = Math.min(x1, x2) - half, y = Math.min(y1, y2) - half;
    const w = Math.abs(x2 - x1) + width, h = Math.abs(y2 - y1) + width;
    const length2 = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1;
    this._shape(x, y, w, h, color, alpha, (px0, py0) => {
      const px = px0 + x, py = py0 + y;
      const t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / length2));
      return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1))) <= half;
    });
  }

  text(value, x, y, size, color, align = 'left', alpha = 1, weight = 600) {
    const text = String(value);
    if (!text || alpha <= 0) return;
    if (this.ctx) {
      const c = this.ctx;
      c.save();
      c.globalAlpha = alpha;
      c.fillStyle = color;
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.font = `${weight} ${size}px "Trebuchet MS", "Avenir Next", Arial, sans-serif`;
      c.fillText(text, x, y);
      c.restore();
      return;
    }
    const upper = text.toUpperCase();
    const scale = size / 7;
    const width = Math.max(0, (upper.length * 6 - 1) * scale);
    let start = x;
    if (align === 'center') start -= width / 2;
    if (align === 'right') start -= width;
    for (let index = 0; index < upper.length; index++) {
      const char = upper[index];
      if (char === ' ') continue;
      const glyph = GLYPHS[char] || GLYPHS['?'];
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (glyph[row][col] === '1') {
            this.rect(start + (index * 6 + col) * scale,
              y - size / 2 + row * scale, scale + 0.08, scale + 0.08, color, alpha);
          }
        }
      }
    }
  }

  magnify(x, y, radius, zoom = 2) {
    const gx = x + this.tx, gy = y + this.ty;
    if (this.ctx) {
      const c = this.ctx;
      const sourceRadius = radius / zoom;
      c.save();
      c.beginPath();
      c.arc(x, y, radius, 0, Math.PI * 2);
      c.clip();
      c.imageSmoothingEnabled = true;
      c.drawImage(c.canvas,
        gx - sourceRadius, gy - sourceRadius, sourceRadius * 2, sourceRadius * 2,
        x - radius, y - radius, radius * 2, radius * 2);
      c.restore();
      return;
    }
    const copy = new Uint8ClampedArray(this.pixels);
    const r = Math.ceil(radius);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > radius * radius) continue;
        const px = Math.floor(gx + dx), py = Math.floor(gy + dy);
        if (px < this.clip.x || py < this.clip.y ||
            px >= this.clip.x + this.clip.w || py >= this.clip.y + this.clip.h) continue;
        const sx = Math.max(this.clip.x, Math.min(this.clip.x + this.clip.w - 1,
          Math.floor(gx + dx / zoom)));
        const sy = Math.max(this.clip.y, Math.min(this.clip.y + this.clip.h - 1,
          Math.floor(gy + dy / zoom)));
        const source = (Math.floor(sy) * this.width + Math.floor(sx)) * 3;
        const dest = (py * this.width + px) * 3;
        this.pixels[dest] = copy[source];
        this.pixels[dest + 1] = copy[source + 1];
        this.pixels[dest + 2] = copy[source + 2];
      }
    }
  }
}

export function createPainter(target, width, height) {
  return new Painter(target, width, height);
}
