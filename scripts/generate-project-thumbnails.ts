import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Zero-dependency procedural RGBA raster generator for default Engineering Project
 * category thumbnails under src/assets/projects/ (600x400, 3:2 landscape, zero SVG).
 */

const OUTPUT_DIR = path.resolve(process.cwd(), 'src/assets/projects');
const W = 600;
const H = 400;

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    crc ^= buffer[i]!;
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width: number, height: number, rgba: Uint8Array): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (stride + 1);
    raw[row] = 0;
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), row + 1);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

class Canvas {
  readonly w = W;
  readonly h = H;
  readonly r = new Float32Array(W * H);
  readonly g = new Float32Array(W * H);
  readonly b = new Float32Array(W * H);

  fillBackdrop(cx = 0.5, cy = 0.48, strength = 1.0): void {
    for (let y = 0; y < this.h; y++) {
      const ny = y / this.h;
      for (let x = 0; x < this.w; x++) {
        const nx = x / this.w;
        const idx = y * this.w + x;
        const dx = (nx - cx) * 1.15;
        const dy = ny - cy;
        const d2 = dx * dx + dy * dy;
        const core = Math.exp(-d2 * 4.8) * strength;
        const wide = Math.exp(-d2 * 1.8) * strength;
        const vx = nx - 0.5;
        const vy = ny - 0.5;
        const vig = Math.max(0.58, 1 - (vx * vx + vy * vy) * 0.9);
        this.r[idx] = (6 + ny * 3 + wide * 7 + core * 12) * vig;
        this.g[idx] = (12 + ny * 8 + wide * 34 + core * 68) * vig;
        this.b[idx] = (23 + ny * 16 + wide * 68 + core * 118) * vig;
      }
    }
  }

  addPixel(
    x: number,
    y: number,
    r: number,
    g: number,
    b: number,
    a: number,
  ): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
    const idx = y * this.w + x;
    this.r[idx] = this.r[idx]! + r * a;
    this.g[idx] = this.g[idx]! + g * a;
    this.b[idx] = this.b[idx]! + b * a;
  }

  blendPixel(
    x: number,
    y: number,
    r: number,
    g: number,
    b: number,
    a: number,
  ): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
    const c = Math.min(1, a);
    const inv = 1 - c;
    const idx = y * this.w + x;
    this.r[idx] = this.r[idx]! * inv + r * c;
    this.g[idx] = this.g[idx]! * inv + g * c;
    this.b[idx] = this.b[idx]! * inv + b * c;
  }

  addGlow(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    r: number,
    g: number,
    b: number,
    intensity: number,
  ): void {
    const x0 = Math.max(0, Math.floor(cx - rx * 2.4));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + rx * 2.4));
    const y0 = Math.max(0, Math.floor(cy - ry * 2.4));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + ry * 2.4));
    for (let y = y0; y <= y1; y++) {
      const dy = (y - cy) / ry;
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rx;
        const d2 = dx * dx + dy * dy;
        if (d2 > 5.8) continue;
        this.addPixel(x, y, r, g, b, Math.exp(-d2 * 1.45) * intensity);
      }
    }
  }

  drawGrid(step = 32, alpha = 0.065): void {
    for (let x = step; x < this.w; x += step) {
      for (let y = 0; y < this.h; y++) {
        this.addPixel(
          x,
          y,
          42,
          165,
          235,
          alpha * Math.sin((y / this.h) * Math.PI),
        );
      }
    }
    for (let y = step; y < this.h; y += step) {
      for (let x = 0; x < this.w; x++) {
        this.addPixel(
          x,
          y,
          42,
          165,
          235,
          alpha * Math.sin((x / this.w) * Math.PI),
        );
      }
    }
  }

  drawCircle(
    cx: number,
    cy: number,
    rad: number,
    r: number,
    g: number,
    b: number,
    a: number,
    add = true,
  ): void {
    const x0 = Math.max(0, Math.floor(cx - rad - 2));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + rad + 2));
    const y0 = Math.max(0, Math.floor(cy - rad - 2));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + rad + 2));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const cov = Math.max(
          0,
          Math.min(1, 0.5 - (Math.hypot(x - cx, y - cy) - rad)),
        );
        if (cov > 0) {
          if (add) this.addPixel(x, y, r, g, b, cov * a);
          else this.blendPixel(x, y, r, g, b, cov * a);
        }
      }
    }
  }

  drawRing(
    cx: number,
    cy: number,
    rad: number,
    thick: number,
    r: number,
    g: number,
    b: number,
    a: number,
    glow = 0,
  ): void {
    const pad = thick + glow * 2.4 + 3;
    const x0 = Math.max(0, Math.floor(cx - rad - pad));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + rad + pad));
    const y0 = Math.max(0, Math.floor(cy - rad - pad));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + rad + pad));
    const half = thick * 0.5;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const d = Math.abs(Math.hypot(x - cx, y - cy) - rad);
        let alpha = Math.max(0, Math.min(1, half + 0.6 - d)) * a;
        if (glow > 0 && d < glow * 2.5)
          alpha += Math.exp(-(d * d) / (glow * glow)) * a * 0.45;
        if (alpha > 0.001) this.addPixel(x, y, r, g, b, alpha);
      }
    }
  }

  drawRect(
    x: number,
    y: number,
    w: number,
    h: number,
    rad: number,
    r: number,
    g: number,
    b: number,
    a: number,
    fill = true,
    stroke = 2,
    add = false,
    glow = 0,
  ): void {
    const pad = stroke + glow * 2.5 + 3;
    const x0 = Math.max(0, Math.floor(x - pad));
    const x1 = Math.min(this.w - 1, Math.ceil(x + w + pad));
    const y0 = Math.max(0, Math.floor(y - pad));
    const y1 = Math.min(this.h - 1, Math.ceil(y + h + pad));
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const bx = w * 0.5 - rad;
    const by = h * 0.5 - rad;
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const qx = Math.abs(px - cx) - bx;
        const qy = Math.abs(py - cy) - by;
        const sdf =
          Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
          Math.min(Math.max(qx, qy), 0) -
          rad;
        if (fill) {
          const cov = Math.max(0, Math.min(1, 0.5 - sdf));
          if (cov > 0) {
            if (add) this.addPixel(px, py, r, g, b, cov * a);
            else this.blendPixel(px, py, r, g, b, cov * a);
          }
        } else {
          const d = Math.abs(sdf);
          let alpha = Math.max(0, Math.min(1, stroke * 0.5 + 0.6 - d)) * a;
          if (glow > 0 && d < glow * 2.5)
            alpha += Math.exp(-(d * d) / (glow * glow)) * a * 0.45;
          if (alpha > 0.001) {
            if (add) this.addPixel(px, py, r, g, b, alpha);
            else this.blendPixel(px, py, r, g, b, Math.min(1, alpha));
          }
        }
      }
    }
  }

  drawSegment(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    thick: number,
    r: number,
    g: number,
    b: number,
    a: number,
    glow = 0,
  ): void {
    const pad = thick + glow * 2.5 + 3;
    const minX = Math.max(0, Math.floor(Math.min(x1, x2) - pad));
    const maxX = Math.min(this.w - 1, Math.ceil(Math.max(x1, x2) + pad));
    const minY = Math.max(0, Math.floor(Math.min(y1, y2) - pad));
    const maxY = Math.min(this.h - 1, Math.ceil(Math.max(y1, y2) + pad));
    const vx = x2 - x1;
    const vy = y2 - y1;
    const len2 = vx * vx + vy * vy || 1;
    const half = thick * 0.5;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const t = Math.max(
          0,
          Math.min(1, ((x - x1) * vx + (y - y1) * vy) / len2),
        );
        const d = Math.hypot(x - (x1 + t * vx), y - (y1 + t * vy));
        let alpha = Math.max(0, Math.min(1, half + 0.6 - d)) * a;
        if (glow > 0 && d < glow * 2.5)
          alpha += Math.exp(-(d * d) / (glow * glow)) * a * 0.48;
        if (alpha > 0.001) this.addPixel(x, y, r, g, b, alpha);
      }
    }
  }

  toPng(): Buffer {
    const rgba = new Uint8Array(this.w * this.h * 4);
    for (let i = 0; i < this.w * this.h; i++) {
      const o = i * 4;
      const tone = (v: number): number => {
        const c = Math.max(0, v);
        return Math.min(255, Math.round((c / (1 + c / 680)) * 1.12));
      };
      rgba[o] = tone(this.r[i]!);
      rgba[o + 1] = tone(this.g[i]!);
      rgba[o + 2] = tone(this.b[i]!);
      rgba[o + 3] = 255;
    }
    return encodePng(this.w, this.h, rgba);
  }
}

/** 1. AI / ML: Multi-layer neural pipeline + decision contour wave */
function renderAiMl(): Buffer {
  const c = new Canvas();
  c.fillBackdrop(0.5, 0.5, 1.05);
  c.drawGrid(34, 0.055);
  c.addGlow(300, 200, 170, 115, 24, 175, 245, 0.55);

  const cols: [number, number][][] = [
    [
      [118, 120],
      [118, 200],
      [118, 280],
    ],
    [
      [246, 92],
      [246, 164],
      [246, 236],
      [246, 308],
    ],
    [
      [374, 120],
      [374, 200],
      [374, 280],
    ],
    [
      [486, 162],
      [486, 238],
    ],
  ];

  for (let l = 0; l < cols.length - 1; l++) {
    for (let i = 0; i < cols[l]!.length; i++) {
      for (let j = 0; j < cols[l + 1]!.length; j++) {
        const [x1, y1] = cols[l]![i]!;
        const [x2, y2] = cols[l + 1]![j]!;
        const hot =
          (l === 0 && i === 1 && j === 1) ||
          (l === 1 && i === 1 && j === 1) ||
          (l === 2 && i === 1 && j === 0);
        c.drawSegment(
          x1,
          y1,
          x2,
          y2,
          hot ? 2.6 : 1.1,
          hot ? 145 : 46,
          hot ? 236 : 178,
          255,
          hot ? 0.9 : 0.22,
          hot ? 6 : 0,
        );
      }
    }
  }
  for (let l = 0; l < cols.length; l++) {
    for (let i = 0; i < cols[l]!.length; i++) {
      const [x, y] = cols[l]![i]!;
      const hot =
        (l === 0 && i === 1) ||
        (l === 1 && i === 1) ||
        (l === 2 && i === 1) ||
        (l === 3 && i === 0);
      if (hot) c.addGlow(x, y, 24, 24, 34, 195, 255, 0.55);
      c.drawCircle(x, y, hot ? 12 : 8.5, 10, 26, 48, 0.94, false);
      c.drawRing(
        x,
        y,
        hot ? 12 : 8.5,
        hot ? 2.5 : 1.6,
        hot ? 175 : 70,
        hot ? 242 : 204,
        255,
        0.95,
        hot ? 4 : 1,
      );
      c.drawCircle(
        x,
        y,
        hot ? 4.5 : 2.8,
        hot ? 220 : 105,
        246,
        255,
        0.95,
        true,
      );
    }
  }
  return c.toPng();
}

/** 2. Cybersecurity: Anomaly detection waveform with glowing threat spike */
function renderCybersecurity(): Buffer {
  const c = new Canvas();
  c.fillBackdrop(0.54, 0.52, 1.05);
  c.drawGrid(32, 0.06);

  // Subtle threshold line
  c.drawSegment(48, 175, 552, 175, 1.2, 56, 189, 248, 0.28, 2);

  // Telemetry waveform with prominent anomaly spike at x=376
  const pts: [number, number][] = [
    [48, 280],
    [82, 274],
    [116, 286],
    [150, 262],
    [184, 278],
    [218, 252],
    [252, 276],
    [286, 268],
    [320, 246],
    [348, 272],
    [376, 102],
    [404, 268],
    [438, 256],
    [472, 274],
    [506, 260],
    [552, 272],
  ];

  // Soft vertical fill glow under curve
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i]!;
    const [x2, y2] = pts[i + 1]!;
    const isSpike = x1 === 348 || x1 === 376;
    c.drawSegment(
      x1,
      y1,
      x2,
      y2,
      isSpike ? 3.4 : 2.8,
      isSpike ? 251 : 120,
      isSpike ? 113 : 228,
      isSpike ? 133 : 255,
      0.94,
      isSpike ? 8 : 6,
    );
  }

  // Highlighted anomaly alert beacon
  c.addGlow(376, 102, 52, 52, 251, 113, 133, 0.72);
  c.drawRing(376, 102, 18, 2.0, 251, 113, 133, 0.85, 5);
  c.drawCircle(376, 102, 6.5, 255, 210, 218, 1.0, true);

  // Lower baseline telemetry nodes
  for (const [x, y] of [pts[3]!, pts[5]!, pts[8]!, pts[12]!]) {
    c.drawCircle(x, y, 4.5, 165, 238, 255, 0.92, true);
    c.addGlow(x, y, 16, 16, 34, 184, 240, 0.42);
  }
  return c.toPng();
}

/** 3. Cloud & Systems: Layered API + distributed microservice topology */
function renderCloudSystems(): Buffer {
  const c = new Canvas();
  c.fillBackdrop(0.5, 0.48, 1.0);
  c.drawGrid(32, 0.055);
  c.addGlow(300, 195, 180, 120, 28, 175, 245, 0.48);

  // Top Control/Dashboard container
  c.drawRect(195, 62, 210, 86, 12, 10, 26, 46, 0.9, true);
  c.drawRect(195, 62, 210, 86, 12, 86, 214, 255, 0.82, false, 2.2, true, 5);
  // Mini dashboard bars inside top box
  for (let i = 0; i < 4; i++) {
    c.drawRect(
      220 + i * 42,
      86 + (i % 2) * 14,
      28,
      42 - (i % 2) * 14,
      4,
      48,
      195,
      250,
      0.55,
      true,
      1,
      true,
    );
  }

  // Central API gateway node
  c.drawRect(228, 182, 144, 54, 10, 12, 32, 56, 0.94, true);
  c.drawRect(228, 182, 144, 54, 10, 140, 232, 255, 0.92, false, 2.4, true, 6);
  c.drawSegment(256, 209, 344, 209, 3, 165, 240, 255, 0.8, 4);

  // Two lower worker/engine nodes
  c.drawRect(102, 280, 164, 62, 10, 10, 24, 44, 0.92, true);
  c.drawRect(102, 280, 164, 62, 10, 68, 204, 250, 0.78, false, 2.0, true, 4);
  c.drawCircle(128, 311, 6, 56, 210, 255, 0.9, true);
  c.drawSegment(148, 304, 236, 304, 2.2, 148, 218, 248, 0.65);
  c.drawSegment(148, 318, 212, 318, 2.0, 96, 180, 224, 0.45);

  c.drawRect(334, 280, 164, 62, 10, 10, 24, 44, 0.92, true);
  c.drawRect(334, 280, 164, 62, 10, 68, 204, 250, 0.78, false, 2.0, true, 4);
  c.drawCircle(360, 311, 6, 56, 210, 255, 0.9, true);
  c.drawSegment(380, 304, 468, 304, 2.2, 148, 218, 248, 0.65);
  c.drawSegment(380, 318, 444, 318, 2.0, 96, 180, 224, 0.45);

  // Connecting bus lines
  c.drawSegment(300, 148, 300, 182, 2.4, 130, 228, 255, 0.85, 4);
  c.drawSegment(266, 236, 184, 280, 2.2, 96, 216, 255, 0.78, 4);
  c.drawSegment(334, 236, 416, 280, 2.2, 96, 216, 255, 0.78, 4);
  c.drawSegment(266, 311, 334, 311, 1.8, 56, 195, 245, 0.5, 3);
  return c.toPng();
}

/** 4. Quantitative / Trading: Candlestick market structure & equilibrium zone */
function renderQuantTrading(): Buffer {
  const c = new Canvas();
  c.fillBackdrop(0.52, 0.5, 0.98);
  c.drawGrid(32, 0.06);

  // Highlighted fair-value / structure band
  c.drawRect(280, 212, 248, 48, 6, 34, 184, 240, 0.14, true, 1, true);
  c.drawRect(280, 212, 248, 48, 6, 56, 198, 250, 0.36, false, 1.2, true);

  // Candles: [x, openY, closeY, highY, lowY, bullish]
  const candles: [number, number, number, number, number, boolean][] = [
    [76, 310, 272, 254, 326, true],
    [114, 274, 294, 260, 312, false],
    [152, 290, 244, 228, 304, true],
    [190, 246, 214, 194, 262, true],
    [228, 216, 248, 200, 266, false],
    [266, 246, 192, 174, 258, true],
    [304, 194, 220, 178, 240, false],
    [342, 218, 172, 152, 234, true],
    [380, 174, 146, 126, 192, true],
    [418, 148, 170, 134, 188, false],
    [456, 168, 120, 98, 180, true],
    [494, 122, 92, 74, 138, true],
    [532, 96, 114, 80, 132, false],
  ];

  // Subtle moving average ribbon
  for (let i = 0; i < candles.length - 1; i++) {
    const a = candles[i]!;
    const b = candles[i + 1]!;
    c.drawSegment(
      a[0],
      (a[1] + a[2]) * 0.5 + 16,
      b[0],
      (b[1] + b[2]) * 0.5 + 16,
      2.2,
      56,
      200,
      255,
      0.65,
      5,
    );
  }

  for (const [x, oy, cy, hy, ly, bull] of candles) {
    const r = bull ? 52 : 244;
    const g = bull ? 211 : 104;
    const b = bull ? 153 : 126;
    c.drawSegment(x, hy, x, ly, 2.0, r, g, b, 0.82, 2);
    const top = Math.min(oy, cy);
    const height = Math.max(10, Math.abs(cy - oy));
    c.drawRect(x - 8, top, 16, height, 3, r, g, b, 0.88, true, 1, true);
    c.addGlow(x, top + height * 0.5, 16, height * 0.6, r, g, b, 0.22);
  }

  // Structure break horizontal level
  c.drawSegment(170, 146, 460, 146, 1.4, 148, 232, 255, 0.45, 3);
  return c.toPng();
}

/** 5. Document AI: Structured document parsing with glowing field extraction & token pipeline */
function renderDocumentAi(): Buffer {
  const c = new Canvas();
  c.fillBackdrop(0.45, 0.5, 0.96);
  c.drawGrid(30, 0.055);

  // Document card frame on the left
  c.drawRect(88, 62, 224, 276, 12, 10, 22, 42, 0.92, true);
  c.drawRect(88, 62, 224, 276, 12, 56, 198, 250, 0.72, false, 2.0, true, 4);

  // Header & text lines inside document
  c.drawRect(114, 90, 96, 12, 4, 148, 232, 255, 0.85, true);
  c.drawSegment(114, 124, 282, 124, 2.2, 148, 195, 228, 0.48);
  c.drawSegment(114, 142, 258, 142, 2.0, 148, 195, 228, 0.4);

  // Highlighted extracted entity bounding box 1
  c.drawRect(110, 162, 178, 44, 7, 34, 184, 240, 0.16, true);
  c.drawRect(110, 162, 178, 44, 7, 68, 212, 255, 0.88, false, 1.8, true, 4);
  c.drawSegment(124, 178, 242, 178, 2.4, 190, 242, 255, 0.82);
  c.drawSegment(124, 194, 210, 194, 2.0, 118, 206, 245, 0.65);

  // Highlighted extracted entity bounding box 2
  c.drawRect(110, 224, 178, 44, 7, 52, 211, 153, 0.13, true);
  c.drawRect(110, 224, 178, 44, 7, 52, 211, 153, 0.78, false, 1.6, true, 3);
  c.drawSegment(124, 240, 256, 240, 2.2, 168, 248, 220, 0.78);
  c.drawSegment(124, 256, 198, 256, 2.0, 112, 214, 186, 0.58);

  // Lower summary lines
  c.drawSegment(114, 292, 266, 292, 2.0, 148, 195, 228, 0.36);
  c.drawSegment(114, 310, 224, 310, 2.0, 148, 195, 228, 0.3);

  // Structured JSON output cards on the right
  const targets = [
    { y: 104, r: 56, g: 204, b: 255 },
    { y: 186, r: 56, g: 204, b: 255 },
    { y: 268, r: 52, g: 211, b: 153 },
  ];
  for (const t of targets) {
    c.drawRect(384, t.y - 24, 134, 48, 9, 10, 24, 44, 0.92, true);
    c.drawRect(
      384,
      t.y - 24,
      134,
      48,
      9,
      t.r,
      t.g,
      t.b,
      0.78,
      false,
      1.8,
      true,
      4,
    );
    c.drawCircle(404, t.y, 5, t.r, t.g, t.b, 0.95, true);
    c.drawSegment(418, t.y - 6, 496, t.y - 6, 2.2, 186, 232, 255, 0.72);
    c.drawSegment(418, t.y + 8, 470, t.y + 8, 1.8, 118, 190, 226, 0.52);
  }

  // Extraction flow connectors
  c.drawSegment(288, 184, 384, 104, 1.8, 96, 216, 255, 0.65, 3);
  c.drawSegment(288, 184, 384, 186, 2.2, 130, 228, 255, 0.85, 4);
  c.drawSegment(288, 246, 384, 268, 2.0, 52, 211, 153, 0.78, 4);
  c.addGlow(336, 196, 70, 50, 34, 184, 240, 0.25);
  return c.toPng();
}

/** 6. Cloud Monitor: Live telemetry waveform, latency bars, and cluster health beacons */
function renderCloudMonitor(): Buffer {
  const c = new Canvas();
  c.fillBackdrop(0.5, 0.46, 0.98);
  c.drawGrid(28, 0.06);

  // Top telemetry panel frame
  c.drawRect(74, 58, 452, 174, 12, 9, 20, 38, 0.9, true);
  c.drawRect(74, 58, 452, 174, 12, 56, 198, 250, 0.65, false, 1.8, true, 4);

  // Horizontal telemetry reference rules
  for (const gy of [104, 146, 188]) {
    c.drawSegment(94, gy, 506, gy, 1.0, 148, 163, 184, 0.2);
  }

  // Multi-point telemetry pulse curve
  const pts: [number, number][] = [
    [98, 182],
    [136, 172],
    [172, 178],
    [210, 148],
    [248, 156],
    [284, 110],
    [322, 132],
    [360, 92],
    [398, 126],
    [436, 142],
    [472, 120],
    [504, 134],
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    c.drawSegment(a[0], a[1], b[0], b[1], 2.6, 56, 212, 255, 0.92, 6);
  }
  for (const [px, py] of pts) {
    c.drawCircle(px, py, 4.5, 190, 244, 255, 0.95, true);
  }
  c.addGlow(360, 92, 42, 42, 56, 212, 255, 0.55);

  // Bottom three cluster status cards
  const nodes = [
    { x: 74, r: 52, g: 211, b: 153 },
    { x: 232, r: 56, g: 204, b: 255 },
    { x: 390, r: 52, g: 211, b: 153 },
  ];
  for (const n of nodes) {
    c.drawRect(n.x, 260, 136, 82, 10, 10, 23, 42, 0.92, true);
    c.drawRect(n.x, 260, 136, 82, 10, 56, 196, 248, 0.65, false, 1.6, true, 3);
    c.drawCircle(n.x + 24, 286, 6, n.r, n.g, n.b, 0.95, true);
    c.addGlow(n.x + 24, 286, 18, 18, n.r, n.g, n.b, 0.35);
    c.drawSegment(n.x + 40, 286, n.x + 114, 286, 2.2, 180, 230, 255, 0.72);
    // Mini utilization bar
    c.drawRect(n.x + 18, 312, 100, 10, 4, 20, 42, 70, 0.9, true);
    c.drawRect(n.x + 18, 312, 68, 10, 4, n.r, n.g, n.b, 0.85, true);
    // Connector stem to top telemetry panel
    c.drawSegment(n.x + 68, 232, n.x + 68, 260, 1.8, 72, 206, 255, 0.65, 3);
  }
  return c.toPng();
}

/** 7. Malware Analysis: Binary/memory forensic matrix with anomalous block highlights & reticle */
function renderMalwareAnalysis(): Buffer {
  const c = new Canvas();
  c.fillBackdrop(0.5, 0.5, 0.96);
  c.drawGrid(26, 0.05);

  // Memory page block matrix (8 x 5 cells)
  const cols = 8;
  const rows = 5;
  const cellW = 48;
  const cellH = 38;
  const gap = 10;
  const startX = Math.round((W - (cols * cellW + (cols - 1) * gap)) / 2);
  const startY = Math.round((H - (rows * cellH + (rows - 1) * gap)) / 2);

  const flagged = new Set(['2,1', '3,1', '4,2', '5,2', '3,3']);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = startX + col * (cellW + gap);
      const y = startY + row * (cellH + gap);
      const key = `${col},${row}`;
      const isFlagged = flagged.has(key);
      if (isFlagged) {
        c.drawRect(x, y, cellW, cellH, 6, 244, 63, 94, 0.24, true);
        c.drawRect(
          x,
          y,
          cellW,
          cellH,
          6,
          251,
          113,
          133,
          0.88,
          false,
          1.8,
          true,
          4,
        );
        c.addGlow(x + cellW / 2, y + cellH / 2, 34, 30, 251, 113, 133, 0.35);
      } else {
        c.drawRect(x, y, cellW, cellH, 6, 12, 25, 46, 0.85, true);
        c.drawRect(x, y, cellW, cellH, 6, 56, 189, 248, 0.32, false, 1.2, true);
      }
      // Subtle binary/hex bar strokes inside each memory cell
      c.drawSegment(
        x + 10,
        y + 14,
        x + cellW - 10,
        y + 14,
        1.8,
        isFlagged ? 253 : 148,
        isFlagged ? 164 : 214,
        isFlagged ? 175 : 248,
        isFlagged ? 0.85 : 0.42,
      );
      c.drawSegment(
        x + 10,
        y + 24,
        x + cellW - 18,
        y + 24,
        1.6,
        isFlagged ? 251 : 96,
        isFlagged ? 113 : 178,
        isFlagged ? 133 : 220,
        isFlagged ? 0.72 : 0.32,
      );
    }
  }

  // Central cyan inspection reticle ring over flagged memory region
  const rx = 304;
  const ry = 198;
  c.drawRing(rx, ry, 86, 2.2, 56, 212, 255, 0.85, 5);
  c.drawRing(rx, ry, 62, 1.4, 125, 228, 255, 0.45, 2);
  c.drawSegment(rx - 106, ry, rx - 74, ry, 2.0, 125, 228, 255, 0.85, 3);
  c.drawSegment(rx + 74, ry, rx + 106, ry, 2.0, 125, 228, 255, 0.85, 3);
  c.drawSegment(rx, ry - 106, rx, ry - 74, 2.0, 125, 228, 255, 0.85, 3);
  c.drawSegment(rx, ry + 74, rx, ry + 106, 2.0, 125, 228, 255, 0.85, 3);
  return c.toPng();
}

type Rgb = readonly [number, number, number];
const CYAN: Rgb = [72, 206, 255];
const GREEN: Rgb = [52, 211, 153];
const AMBER: Rgb = [251, 191, 36];
const ROSE: Rgb = [251, 113, 133];
const PALE: Rgb = [170, 215, 240];

function tile(
  c: Canvas,
  x: number,
  y: number,
  w: number,
  h: number,
  color: Rgb,
  fill = 0.16,
  stroke = 0.85,
): void {
  c.drawRect(x, y, w, h, 7, 10, 22, 42, 0.9, true);
  c.drawRect(x, y, w, h, 7, ...color, fill, true);
  c.drawRect(x, y, w, h, 7, ...color, stroke, false, 1.8, true, 2);
}

function arrow(c: Canvas, x1: number, x2: number, y: number): void {
  c.drawSegment(x1, y, x2, y, 2.6, ...CYAN, 0.9, 3);
  c.drawSegment(x2 - 11, y - 9, x2, y, 2.6, ...CYAN, 0.9, 2);
  c.drawSegment(x2 - 11, y + 9, x2, y, 2.6, ...CYAN, 0.9, 2);
}

function check(c: Canvas, x: number, y: number, color: Rgb): void {
  c.drawSegment(x - 6, y, x - 1, y + 5, 2.6, ...color, 0.95, 1);
  c.drawSegment(x - 1, y + 5, x + 8, y - 6, 2.6, ...color, 0.95, 1);
}

/** Training families on the left; one family withheld for testing on the right. */
function drawFamilyHoldout(c: Canvas): void {
  tile(c, 52, 76, 316, 248, CYAN, 0.03, 0.5);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const x = 72 + col * 57;
      const y = 100 + row * 70;
      if (row === 1 && col === 4) {
        c.drawRect(x, y, 47, 56, 7, ...AMBER, 0.5, false, 1.4, true);
      } else {
        tile(c, x, y, 47, 56, CYAN, 0.14, 0.75);
        c.drawSegment(x + 11, y + 22, x + 36, y + 22, 2.2, ...PALE, 0.6);
        c.drawSegment(x + 11, y + 35, x + 28, y + 35, 2.2, ...PALE, 0.42);
      }
    }
  }
  arrow(c, 380, 434, 198);
  tile(c, 446, 128, 106, 140, AMBER, 0.05, 0.6);
  tile(c, 470, 156, 58, 70, AMBER, 0.24, 0.95);
  c.drawSegment(483, 182, 515, 182, 2.4, ...AMBER, 0.85);
  c.drawSegment(483, 199, 505, 199, 2.4, ...AMBER, 0.65);
  c.drawSegment(478, 248, 520, 248, 2.2, ...PALE, 0.5);
}

/** Request rows compared with a learned profile; one departs and scores high. */
function drawRequestAnomaly(c: Canvas): void {
  for (let row = 0; row < 5; row++) {
    const y = 66 + row * 56;
    const flagged = row === 3;
    const color = flagged ? ROSE : CYAN;
    tile(c, 48, y, 336, 42, color, flagged ? 0.12 : 0.05, flagged ? 0.95 : 0.5);
    c.drawRect(60, y + 12, 40, 18, 4, ...color, 0.55, true);
    c.drawSegment(114, y + 21, 206, y + 21, 3, ...PALE, 0.62);
    c.drawSegment(224, y + 21, 268, y + 21, 3, ...PALE, 0.45);
    if (flagged) {
      c.drawRect(282, y + 9, 88, 24, 4, ...ROSE, 0.45, true);
      c.drawSegment(292, y + 21, 360, y + 21, 3, 255, 214, 222, 0.85);
    } else {
      c.drawSegment(286, y + 21, 322, y + 21, 3, ...PALE, 0.45);
    }
    arrow(c, 394, 424, y + 21);
    c.drawRect(438, y + 14, 114, 14, 5, ...PALE, 0.14, true);
    c.drawRect(438, y + 14, flagged ? 98 : 12, 14, 5, ...color, 0.85, true);
  }
}

/** Alert on the left flows into an ordered response checklist. */
function drawTriageChecklist(c: Canvas): void {
  c.addGlow(132, 200, 40, 40, ...AMBER, 0.2);
  c.drawSegment(132, 138, 72, 246, 4, ...AMBER, 0.95, 4);
  c.drawSegment(132, 138, 192, 246, 4, ...AMBER, 0.95, 4);
  c.drawSegment(72, 246, 192, 246, 4, ...AMBER, 0.95, 4);
  c.drawSegment(132, 178, 132, 212, 5, ...AMBER, 0.95, 1);
  c.drawCircle(132, 229, 4, ...AMBER, 0.95, true);
  arrow(c, 212, 270, 200);
  tile(c, 286, 58, 264, 284, CYAN, 0.04, 0.65);
  for (let row = 0; row < 6; row++) {
    const y = 90 + row * 44;
    const done = row < 3;
    tile(c, 308, y - 11, 22, 22, done ? GREEN : CYAN, done ? 0.2 : 0.04, 0.8);
    if (done) check(c, 318, y, GREEN);
    c.drawSegment(348, y - 5, 512 - (row % 3) * 24, y - 5, 3, ...PALE, 0.62);
    c.drawSegment(348, y + 8, 452 - (row % 2) * 30, y + 8, 2, ...PALE, 0.34);
  }
}

/** Signed feature contributions translated into a written report. */
function drawAttributionReport(c: Canvas): void {
  const bars = [92, 70, 48, -36, 30, -58];
  c.drawSegment(156, 72, 156, 328, 2, ...PALE, 0.55);
  bars.forEach((len, i) => {
    const y = 80 + i * 42;
    const color = len > 0 ? ROSE : GREEN;
    const x = len > 0 ? 160 : 152 + len;
    c.drawRect(x, y, Math.abs(len), 24, 4, ...color, 0.72, true);
    c.drawRect(x, y, Math.abs(len), 24, 4, ...color, 0.9, false, 1.4, true, 2);
  });
  arrow(c, 274, 328, 200);
  tile(c, 344, 56, 206, 288, CYAN, 0.04, 0.7);
  c.drawRect(364, 78, 104, 14, 4, ...CYAN, 0.8, true);
  [0, 1, 2].forEach((i) => {
    const y = 122 + i * 40;
    c.drawCircle(372, y, 5, ...ROSE, 0.9, true);
    c.drawSegment(390, y - 4, 526, y - 4, 2.6, ...PALE, 0.6);
    c.drawSegment(390, y + 8, 482, y + 8, 2, ...PALE, 0.36);
  });
  c.drawSegment(364, 238, 530, 238, 1.2, ...CYAN, 0.45);
  c.drawCircle(372, 264, 5, ...GREEN, 0.9, true);
  c.drawSegment(390, 264, 516, 264, 2.6, ...PALE, 0.6);
  check(c, 372, 304, CYAN);
  c.drawSegment(390, 304, 498, 304, 2.6, ...PALE, 0.6);
}

/** Two conceptual score distributions separated by a calibrated threshold. */
function drawAlarmThreshold(c: Canvas): void {
  const base = 312;
  const curve = (x: number, mu: number, sd: number, h: number) =>
    h * Math.exp(-((x - mu) ** 2) / (2 * sd * sd));
  const threshold = 330;
  for (const [mu, sd, h, color] of [
    [214, 52, 190, CYAN],
    [440, 46, 168, ROSE],
  ] as const) {
    for (let x = 56; x < 544; x++) {
      const top = base - curve(x, mu, sd, h);
      const next = base - curve(x + 1, mu, sd, h);
      if (base - top < 0.8) continue;
      c.drawRect(x, top, 1, base - top, 0, ...color, 0.16, true, 0, true);
      c.drawSegment(x, top, x + 1, next, 2.4, ...color, 0.5);
    }
  }
  c.drawSegment(52, base, 548, base, 2, ...PALE, 0.6);
  for (let y = 70; y < base; y += 16) {
    c.drawSegment(threshold, y, threshold, y + 9, 3, ...AMBER, 0.95, 3);
  }
  c.drawCircle(threshold, 62, 8, ...AMBER, 0.95, true);
  arrow(c, threshold + 14, threshold + 62, 90);
  for (let x = 72; x < 540; x += 36) {
    c.drawSegment(x, base + 6, x, base + 13, 1.6, ...PALE, 0.45);
  }
}

/** Five base classifiers with unequal vote weights feeding one ensemble. */
function drawWeightedEnsemble(c: Canvas): void {
  const weights = [1.4, 3, 3.8, 6, 8.5];
  weights.forEach((weight, i) => {
    const y = 72 + i * 64;
    c.drawSegment(166, y, 340, 200, weight, ...CYAN, 0.34 + weight * 0.05, 2);
    tile(c, 62, y - 23, 104, 46, CYAN, 0.12, 0.8);
    c.drawCircle(84, y, 6, ...CYAN, 0.9, true);
    c.drawSegment(102, y, 148, y, 3, ...PALE, 0.6);
  });
  c.addGlow(356, 200, 44, 44, ...CYAN, 0.3);
  c.drawCircle(356, 200, 44, 10, 24, 46, 0.96, false);
  c.drawRing(356, 200, 44, 3.4, ...CYAN, 0.95, 5);
  c.drawSegment(336, 200, 376, 200, 4, ...PALE, 0.95, 1);
  c.drawSegment(356, 180, 356, 220, 4, ...PALE, 0.95, 1);
  arrow(c, 408, 456, 200);
  tile(c, 468, 164, 84, 72, GREEN, 0.16, 0.95);
  check(c, 509, 200, GREEN);
}

/**
 * Real-project artwork drawn once per theme. The light variant re-inks the same
 * drawing onto a pale surface, keeping each accent hue but darkening it.
 */
function renderThemed(draw: (c: Canvas) => void, light: boolean): Buffer {
  const c = new Canvas();
  c.fillBackdrop(0.5, 0.5, light ? 0 : 0.8);
  c.drawGrid(34, 0.055);
  draw(c);
  if (light) {
    const surface: Rgb = [241, 246, 251];
    for (let i = 0; i < W * H; i++) {
      const rgb = [c.r[i]!, c.g[i]!, c.b[i]!];
      const peak = Math.max(...rgb, 1);
      const ink = Math.min(1, Math.max(0, (peak - 38) / 190));
      const out = rgb.map(
        (v, ch) => surface[ch]! * (1 - ink) + (v / peak) * 178 * ink,
      );
      c.r[i] = out[0]! / 1.12;
      c.g[i] = out[1]! / 1.12;
      c.b[i] = out[2]! / 1.12;
      // Undo the soft-clip in toPng() so the pale surface stays exact.
      for (const plane of [c.r, c.g, c.b]) {
        plane[i] = plane[i]! / (1 - plane[i]! / 680);
      }
    }
  }
  return c.toPng();
}

const THEMED_PROJECTS: Record<string, (c: Canvas) => void> = {
  'malmem-family-holdout': drawFamilyHoldout,
  'web-request-anomaly': drawRequestAnomaly,
  'csf-malware-triage': drawTriageChecklist,
  'alert-explain': drawAttributionReport,
  'alarm-budget': drawAlarmThreshold,
  'awv-ecc': drawWeightedEnsemble,
};

function main(): void {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const assets: Record<string, () => Buffer> = {
    'ai-ml.png': renderAiMl,
    'cybersecurity.png': renderCybersecurity,
    'cloud-systems.png': renderCloudSystems,
    'quant-trading.png': renderQuantTrading,
    'document-ai.png': renderDocumentAi,
    'cloud-monitor.png': renderCloudMonitor,
    'malware-analysis.png': renderMalwareAnalysis,
  };
  for (const [slug, draw] of Object.entries(THEMED_PROJECTS)) {
    assets[`${slug}.png`] = () => renderThemed(draw, false);
    assets[`${slug}-light.png`] = () => renderThemed(draw, true);
  }
  for (const [name, fn] of Object.entries(assets)) {
    const buf = fn();
    const out = path.join(OUTPUT_DIR, name);
    fs.writeFileSync(out, buf);
    console.log(
      `Generated ${path.relative(process.cwd(), out)} (${(buf.length / 1024).toFixed(1)} KB, ${W}x${H})`,
    );
  }
}

main();
