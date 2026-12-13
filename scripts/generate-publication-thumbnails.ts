import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Zero-dependency procedural RGBA raster generator for Publication Card thumbnails.
 * Produces 7 distinctive 660x440 (exact 3:2 landscape) dark-blue luminous technical
 * compositions under src/assets/publications/ with zero SVG processing (SEC-001).
 */

const OUTPUT_DIR = path.resolve(process.cwd(), 'src/assets/publications');
const W = 660;
const H = 440;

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
  readonly w: number;
  readonly h: number;
  readonly r: Float32Array;
  readonly g: Float32Array;
  readonly b: Float32Array;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.r = new Float32Array(w * h);
    this.g = new Float32Array(w * h);
    this.b = new Float32Array(w * h);
  }

  fillBaseBackdrop(cx = 0.5, cy = 0.48, glowStrength = 1.0): void {
    for (let y = 0; y < this.h; y++) {
      const ny = y / this.h;
      for (let x = 0; x < this.w; x++) {
        const nx = x / this.w;
        const idx = y * this.w + x;

        // Deep midnight blue vertical gradient
        let cr = 5 + ny * 4;
        let cg = 11 + ny * 9;
        let cb = 22 + ny * 18;

        // Central luminous nebula haze
        const dx = (nx - cx) * 1.18;
        const dy = ny - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const core = Math.exp(-dist * dist * 5.2) * glowStrength;
        const wide = Math.exp(-dist * dist * 1.9) * glowStrength;

        cr += wide * 8 + core * 14;
        cg += wide * 38 + core * 78;
        cb += wide * 74 + core * 130;

        // Subtle vignette toward corners
        const vx = nx - 0.5;
        const vy = ny - 0.5;
        const vig = Math.max(0.55, 1 - (vx * vx + vy * vy) * 0.95);
        this.r[idx] = cr * vig;
        this.g[idx] = cg * vig;
        this.b[idx] = cb * vig;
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
    const clamped = Math.min(1, a);
    const inv = 1 - clamped;
    const idx = y * this.w + x;
    this.r[idx] = this.r[idx]! * inv + r * clamped;
    this.g[idx] = this.g[idx]! * inv + g * clamped;
    this.b[idx] = this.b[idx]! * inv + b * clamped;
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
        const a = Math.exp(-d2 * 1.45) * intensity;
        this.addPixel(x, y, r, g, b, a);
      }
    }
  }

  drawCircle(
    cx: number,
    cy: number,
    radius: number,
    r: number,
    g: number,
    b: number,
    alpha: number,
    additive = false,
  ): void {
    const x0 = Math.max(0, Math.floor(cx - radius - 2));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + radius + 2));
    const y0 = Math.max(0, Math.floor(cy - radius - 2));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + radius + 2));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const d = Math.hypot(x - cx, y - cy) - radius;
        const cov = Math.max(0, Math.min(1, 0.5 - d));
        if (cov > 0) {
          if (additive) this.addPixel(x, y, r, g, b, cov * alpha);
          else this.blendPixel(x, y, r, g, b, cov * alpha);
        }
      }
    }
  }

  drawRing(
    cx: number,
    cy: number,
    radius: number,
    thickness: number,
    r: number,
    g: number,
    b: number,
    alpha: number,
    additive = true,
    glow = 0,
  ): void {
    const pad = thickness + glow * 2.5 + 3;
    const x0 = Math.max(0, Math.floor(cx - radius - pad));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + radius + pad));
    const y0 = Math.max(0, Math.floor(cy - radius - pad));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + radius + pad));
    const half = thickness * 0.5;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const d = Math.abs(Math.hypot(x - cx, y - cy) - radius);
        const core = Math.max(0, Math.min(1, half + 0.6 - d));
        let a = core * alpha;
        if (glow > 0 && d < glow * 2.6) {
          a += Math.exp(-(d * d) / (glow * glow)) * alpha * 0.45;
        }
        if (a > 0.001) {
          if (additive) this.addPixel(x, y, r, g, b, a);
          else this.blendPixel(x, y, r, g, b, Math.min(1, a));
        }
      }
    }
  }

  drawRoundedRect(
    x: number,
    y: number,
    w: number,
    h: number,
    rad: number,
    r: number,
    g: number,
    b: number,
    alpha: number,
    fill = true,
    strokeWidth = 2,
    additive = false,
    glow = 0,
  ): void {
    const pad = strokeWidth + glow * 2.5 + 3;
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
            if (additive) this.addPixel(px, py, r, g, b, cov * alpha);
            else this.blendPixel(px, py, r, g, b, cov * alpha);
          }
        } else {
          const d = Math.abs(sdf);
          const core = Math.max(0, Math.min(1, strokeWidth * 0.5 + 0.6 - d));
          let a = core * alpha;
          if (glow > 0 && d < glow * 2.6) {
            a += Math.exp(-(d * d) / (glow * glow)) * alpha * 0.5;
          }
          if (a > 0.001) {
            if (additive) this.addPixel(px, py, r, g, b, a);
            else this.blendPixel(px, py, r, g, b, Math.min(1, a));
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
    thickness: number,
    r: number,
    g: number,
    b: number,
    alpha: number,
    additive = true,
    glow = 0,
  ): void {
    const pad = thickness + glow * 2.5 + 3;
    const minX = Math.max(0, Math.floor(Math.min(x1, x2) - pad));
    const maxX = Math.min(this.w - 1, Math.ceil(Math.max(x1, x2) + pad));
    const minY = Math.max(0, Math.floor(Math.min(y1, y2) - pad));
    const maxY = Math.min(this.h - 1, Math.ceil(Math.max(y1, y2) + pad));
    const vx = x2 - x1;
    const vy = y2 - y1;
    const len2 = vx * vx + vy * vy || 1;
    const half = thickness * 0.5;

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const t = Math.max(
          0,
          Math.min(1, ((x - x1) * vx + (y - y1) * vy) / len2),
        );
        const px = x1 + t * vx;
        const py = y1 + t * vy;
        const d = Math.hypot(x - px, y - py);
        const core = Math.max(0, Math.min(1, half + 0.6 - d));
        let a = core * alpha;
        if (glow > 0 && d < glow * 2.5) {
          a += Math.exp(-(d * d) / (glow * glow)) * alpha * 0.48;
        }
        if (a > 0.001) {
          if (additive) this.addPixel(x, y, r, g, b, a);
          else this.blendPixel(x, y, r, g, b, Math.min(1, a));
        }
      }
    }
  }

  drawGridLines(step = 34, alpha = 0.07): void {
    for (let x = step; x < this.w; x += step) {
      for (let y = 0; y < this.h; y++) {
        const fade = Math.sin((y / this.h) * Math.PI);
        this.addPixel(x, y, 42, 165, 235, alpha * fade);
      }
    }
    for (let y = step; y < this.h; y += step) {
      for (let x = 0; x < this.w; x++) {
        const fade = Math.sin((x / this.w) * Math.PI);
        this.addPixel(x, y, 42, 165, 235, alpha * fade);
      }
    }
  }

  drawAmbientStars(seed: number, count = 75): void {
    let s = seed >>> 0;
    const next = (): number => {
      s = (1664525 * s + 1013904223) >>> 0;
      return s / 0xffffffff;
    };
    for (let i = 0; i < count; i++) {
      const x = next() * this.w;
      const y = next() * this.h;
      const rad = 0.7 + next() * 1.6;
      const bright = 0.14 + next() * 0.55;
      this.drawCircle(x, y, rad, 130, 224, 255, bright, true);
      if (next() > 0.78) {
        this.addGlow(x, y, rad * 4, rad * 4, 34, 184, 240, bright * 0.25);
      }
    }
  }

  /**
   * Draws a luminous volumetric cloud shape using smooth union of circles + flat base.
   */
  drawLuminousCloud(
    cx: number,
    cy: number,
    scale: number,
    fillAlpha = 0.2,
    rimStrength = 1.0,
  ): void {
    const lobes: [number, number, number][] = [
      [-86 * scale, 18 * scale, 56 * scale],
      [-36 * scale, -26 * scale, 68 * scale],
      [30 * scale, -18 * scale, 64 * scale],
      [88 * scale, 20 * scale, 52 * scale],
    ];
    const baseTop = cy + 6 * scale;
    const baseBot = cy + 72 * scale;
    const baseLeft = cx - 90 * scale;
    const baseRight = cx + 90 * scale;

    const cloudSdf = (px: number, py: number): number => {
      // Smooth min over lobes and bottom capsule
      let d = 1e6;
      for (const [lx, ly, lr] of lobes) {
        const ld = Math.hypot(px - (cx + lx), py - (cy + ly)) - lr;
        // Smooth union
        const k = 18 * scale;
        const h = Math.max(k - Math.abs(d - ld), 0) / k;
        d = Math.min(d, ld) - h * h * k * 0.25;
      }
      // Flat bottom fill box
      const bx = (baseRight - baseLeft) * 0.5;
      const by = (baseBot - baseTop) * 0.5;
      const qx = Math.abs(px - cx) - bx;
      const qy = Math.abs(py - (baseTop + by)) - by;
      const boxD =
        Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
        Math.min(Math.max(qx, qy), 0) -
        8 * scale;
      const k2 = 12 * scale;
      const h2 = Math.max(k2 - Math.abs(d - boxD), 0) / k2;
      return Math.min(d, boxD) - h2 * h2 * k2 * 0.25;
    };

    const x0 = Math.max(0, Math.floor(cx - 185 * scale));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + 185 * scale));
    const y0 = Math.max(0, Math.floor(cy - 135 * scale));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + 125 * scale));

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const sdf = cloudSdf(x, y);
        if (sdf < 34) {
          // Outer luminous bloom
          const outerGlow =
            Math.exp(-Math.max(0, sdf) * 0.085) * 0.32 * rimStrength;
          this.addPixel(x, y, 22, 165, 240, outerGlow);

          // Crisp glowing rim
          const rim = Math.exp(-(sdf * sdf) / 10.5) * 0.95 * rimStrength;
          this.addPixel(x, y, 165, 238, 255, rim);

          // Interior luminous fill
          if (sdf < 0) {
            const innerDepth = Math.min(1, -sdf / (34 * scale));
            const topLight = Math.max(
              0,
              1 - (y - (cy - 90 * scale)) / (180 * scale),
            );
            this.blendPixel(
              x,
              y,
              12 + topLight * 18,
              52 + topLight * 60,
              96 + topLight * 74,
              fillAlpha * (0.65 + innerDepth * 0.35),
            );
            this.addPixel(x, y, 42, 185, 250, innerDepth * 0.16 * rimStrength);
          }
        }
      }
    }
  }

  /**
   * Draws a crisp cyber shield SDF (filled dark glass + glowing cyan outline).
   */
  drawShield(
    cx: number,
    cy: number,
    scale: number,
    rimWidth = 3.2,
    glow = 9,
  ): void {
    const shieldSdf = (px: number, py: number): number => {
      const dx = Math.abs(px - cx) / scale;
      const dy = (py - cy) / scale;
      // Shield silhouette: tapered pointed bottom, slightly curved top shoulders
      const topY = -58 + dx * dx * 0.0022;
      let widthAtY: number;
      if (dy < 8) {
        widthAtY = 50 - Math.max(0, dy + 24) * 0.06;
      } else {
        const t = Math.min(1, (dy - 8) / 58);
        widthAtY = 48 * (1 - t * t * 0.96);
      }
      const dTop = topY - dy;
      const dSide = dx - widthAtY;
      const dBot = dy - 66;
      return Math.max(dTop, dSide, dBot) * scale;
    };

    const x0 = Math.max(0, Math.floor(cx - 90 * scale));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + 90 * scale));
    const y0 = Math.max(0, Math.floor(cy - 90 * scale));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + 95 * scale));

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const sdf = shieldSdf(x, y);
        if (sdf < 0) {
          this.blendPixel(x, y, 9, 26, 48, 0.72);
          const innerHighlight = Math.max(0, 1 + sdf / (26 * scale));
          this.addPixel(x, y, 36, 185, 245, innerHighlight * 0.22);
        }
        const d = Math.abs(sdf);
        if (d < glow * 2.4) {
          const core = Math.max(0, Math.min(1, rimWidth * 0.5 + 0.6 - d));
          const halo = Math.exp(-(d * d) / (glow * glow)) * 0.55;
          this.addPixel(x, y, 165, 238, 255, core * 0.95);
          this.addPixel(x, y, 34, 184, 240, halo);
        }
      }
    }
  }

  toPngBuffer(): Buffer {
    const rgba = new Uint8Array(this.w * this.h * 4);
    for (let i = 0; i < this.w * this.h; i++) {
      const o = i * 4;
      // Soft filmic clamp so glowing peaks stay luminous without harsh clipping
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

/**
 * 1. Malware Detection & Memory Forensics
 * Luminous glowing cyan padlock over volatile memory hex-block matrix & scan beams.
 */
function renderMalware(): Buffer {
  const c = new Canvas(W, H);
  c.fillBaseBackdrop(0.5, 0.5, 1.15);

  // Subtle vertical volatile memory byte-stream columns
  let s = 1337;
  const rand = (): number => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
  for (let col = 1; col <= 18; col++) {
    const x = col * 35;
    const distCenter = Math.abs(x - W * 0.5) / (W * 0.5);
    const colAlpha = 0.05 + (1 - distCenter) * 0.12;
    c.drawSegment(x, 24, x, H - 24, 1, 42, 178, 242, colAlpha * 0.5, true);
    for (let row = 0; row < 12; row++) {
      if (rand() > 0.42) {
        const y = 34 + row * 32;
        const bw = 10 + Math.floor(rand() * 14);
        const a = (0.08 + rand() * 0.22) * (1 - distCenter * 0.55);
        c.drawRoundedRect(
          x - bw * 0.5,
          y,
          bw,
          5,
          2,
          56,
          200,
          255,
          a,
          true,
          1,
          true,
        );
      }
    }
  }

  // Subtle horizontal memory address scan line
  c.drawSegment(48, 250, W - 48, 250, 1.5, 56, 210, 255, 0.26, true, 6);

  // Central cyan energy halo behind padlock
  c.addGlow(W * 0.5, H * 0.52, 130, 115, 28, 178, 245, 0.72);
  c.addGlow(W * 0.5, H * 0.52, 58, 54, 150, 236, 255, 0.45);

  // Padlock shackle (semi-circular arch)
  const cx = W * 0.5;
  const shackleCy = 176;
  const shackleR = 54;
  for (let y = 95; y <= 205; y++) {
    for (let x = Math.floor(cx - 85); x <= Math.ceil(cx + 85); x++) {
      let d: number;
      if (y <= shackleCy) {
        d = Math.abs(Math.hypot(x - cx, y - shackleCy) - shackleR);
      } else {
        d = Math.min(
          Math.abs(x - (cx - shackleR)),
          Math.abs(x - (cx + shackleR)),
        );
      }
      if (d < 24) {
        const core = Math.max(0, Math.min(1, 7.5 - d));
        const innerBright = Math.max(0, Math.min(1, 3.2 - d));
        const halo = Math.exp(-(d * d) / 72) * 0.55;
        c.addPixel(x, y, 42, 190, 250, halo);
        c.blendPixel(x, y, 22, 115, 175, core * 0.75);
        c.addPixel(x, y, 170, 240, 255, innerBright * 0.92);
      }
    }
  }

  // Padlock body (dark glass interior + crisp luminous rim)
  const bodyW = 178;
  const bodyH = 148;
  const bodyX = cx - bodyW * 0.5;
  const bodyY = 198;
  c.drawRoundedRect(bodyX, bodyY, bodyW, bodyH, 22, 8, 24, 44, 0.84, true);
  // Subtle scan lines inside padlock body
  for (let sy = bodyY + 18; sy < bodyY + bodyH - 14; sy += 12) {
    c.drawSegment(
      bodyX + 14,
      sy,
      bodyX + bodyW - 14,
      sy,
      1,
      56,
      200,
      255,
      0.14,
      true,
    );
  }
  c.drawRoundedRect(
    bodyX,
    bodyY,
    bodyW,
    bodyH,
    22,
    145,
    232,
    255,
    0.96,
    false,
    4.2,
    true,
    10,
  );
  c.drawRoundedRect(
    bodyX + 10,
    bodyY + 10,
    bodyW - 20,
    bodyH - 20,
    14,
    56,
    200,
    255,
    0.38,
    false,
    1.5,
    true,
  );

  // Glowing keyhole
  c.addGlow(cx, bodyY + 62, 32, 34, 56, 215, 255, 0.72);
  c.drawCircle(cx, bodyY + 58, 14, 185, 245, 255, 0.96, true);
  c.drawRoundedRect(
    cx - 6.5,
    bodyY + 62,
    13,
    38,
    5,
    185,
    245,
    255,
    0.95,
    true,
    1,
    true,
  );

  // Subtle side circuit brackets framing memory inspection
  c.drawSegment(95, 150, 150, 150, 1.5, 56, 200, 255, 0.35, true, 4);
  c.drawSegment(150, 150, 175, 175, 1.5, 56, 200, 255, 0.35, true, 4);
  c.drawCircle(95, 150, 4, 150, 235, 255, 0.85, true);

  c.drawSegment(W - 95, 285, W - 150, 285, 1.5, 56, 200, 255, 0.35, true, 4);
  c.drawSegment(W - 150, 285, W - 175, 260, 1.5, 56, 200, 255, 0.35, true, 4);
  c.drawCircle(W - 95, 285, 4, 150, 235, 255, 0.85, true);

  c.drawAmbientStars(101, 65);
  return c.toPngBuffer();
}

/**
 * 2. Explainable Artificial Intelligence (XAI)
 * Multi-layer neural attribution graph with glowing weighted pathways + feature attribution bars.
 */
function renderExplainableAi(): Buffer {
  const c = new Canvas(W, H);
  c.fillBaseBackdrop(0.45, 0.5, 1.05);
  c.drawGridLines(36, 0.055);

  const layers: [number, number][][] = [
    [
      [115, 118],
      [115, 220],
      [115, 322],
    ],
    [
      [255, 92],
      [255, 178],
      [255, 264],
      [255, 350],
    ],
    [
      [395, 145],
      [395, 225],
      [395, 305],
    ],
  ];

  // Glow behind active attribution path
  c.addGlow(265, 215, 155, 125, 24, 165, 240, 0.52);
  c.addGlow(520, 220, 105, 115, 34, 184, 240, 0.38);

  // Connect layers with varying weight brightness (highlighting an explainable path)
  for (let l = 0; l < layers.length - 1; l++) {
    const aLayer = layers[l]!;
    const bLayer = layers[l + 1]!;
    for (let i = 0; i < aLayer.length; i++) {
      for (let j = 0; j < bLayer.length; j++) {
        const [x1, y1] = aLayer[i]!;
        const [x2, y2] = bLayer[j]!;
        const isPrimary =
          (l === 0 && i === 1 && (j === 1 || j === 2)) ||
          (l === 1 && (i === 1 || i === 2) && j === 1);
        c.drawSegment(
          x1,
          y1,
          x2,
          y2,
          isPrimary ? 2.8 : 1.2,
          isPrimary ? 140 : 48,
          isPrimary ? 232 : 178,
          255,
          isPrimary ? 0.85 : 0.24,
          true,
          isPrimary ? 7 : 0,
        );
      }
    }
  }

  // Draw glowing neural nodes
  for (let l = 0; l < layers.length; l++) {
    for (let i = 0; i < layers[l]!.length; i++) {
      const [x, y] = layers[l]![i]!;
      const active =
        (l === 0 && i === 1) ||
        (l === 1 && (i === 1 || i === 2)) ||
        (l === 2 && i === 1);
      if (active) c.addGlow(x, y, 28, 28, 42, 200, 255, 0.65);
      c.drawCircle(x, y, active ? 13 : 9.5, 10, 28, 52, 0.92, false);
      c.drawRing(
        x,
        y,
        active ? 13 : 9.5,
        active ? 2.6 : 1.8,
        active ? 175 : 72,
        active ? 242 : 204,
        255,
        0.95,
        true,
        active ? 5 : 2,
      );
      c.drawCircle(
        x,
        y,
        active ? 5.5 : 3.5,
        active ? 210 : 96,
        245,
        255,
        0.95,
        true,
      );
    }
  }

  // Right-side XAI Feature Attribution Inspector card (glass panel + glowing SHAP-style horizontal bars)
  const panelX = 452;
  const panelY = 104;
  const panelW = 158;
  const panelH = 232;
  c.drawRoundedRect(panelX, panelY, panelW, panelH, 14, 9, 24, 46, 0.78, true);
  c.drawRoundedRect(
    panelX,
    panelY,
    panelW,
    panelH,
    14,
    72,
    210,
    255,
    0.65,
    false,
    1.8,
    true,
    5,
  );

  // Connector beam from output layer to attribution inspector
  c.drawSegment(408, 225, panelX, 225, 2.2, 130, 228, 255, 0.78, true, 6);

  // Attribution bars inside panel
  const barWidths = [114, 92, 74, 54, 38];
  for (let i = 0; i < barWidths.length; i++) {
    const by = panelY + 34 + i * 36;
    const bw = barWidths[i]!;
    // Track
    c.drawRoundedRect(panelX + 20, by, 118, 12, 6, 20, 56, 92, 0.55, true);
    // Luminous attribution bar
    const bright = 1 - i * 0.12;
    c.drawRoundedRect(
      panelX + 20,
      by,
      bw,
      12,
      6,
      56 + bright * 90,
      192 + bright * 50,
      255,
      0.92,
      true,
      1,
      true,
    );
    c.addGlow(panelX + 20 + bw * 0.5, by + 6, bw * 0.5, 14, 34, 184, 240, 0.25);
  }

  c.drawAmbientStars(202, 55);
  return c.toPngBuffer();
}

/**
 * 3. Cybersecurity & Cyber-Resilient Computing
 * Luminous cyber shield flanked by parallel transformer/compute energy streams & hexagonal ring.
 */
function renderCybersecurity(): Buffer {
  const c = new Canvas(W, H);
  c.fillBaseBackdrop(0.5, 0.5, 1.12);
  c.drawGridLines(40, 0.045);

  const cx = W * 0.5;
  const cy = H * 0.5;

  // Flowing horizontal high-throughput compute wave streams behind shield
  for (let k = -3; k <= 3; k++) {
    const baseY = cy + k * 28;
    const amp = 14 + Math.abs(k) * 3;
    const phase = k * 0.65;
    let prevX = 36;
    let prevY = baseY + Math.sin(phase) * amp;
    for (let x = 52; x <= W - 36; x += 16) {
      const nx = x / W;
      const y = baseY + Math.sin(nx * Math.PI * 3.2 + phase) * amp;
      const fade = Math.sin(nx * Math.PI);
      c.drawSegment(
        prevX,
        prevY,
        x,
        y,
        k === 0 ? 2.2 : 1.3,
        56,
        205,
        255,
        fade * (k === 0 ? 0.45 : 0.24),
        true,
        k === 0 ? 5 : 2,
      );
      prevX = x;
      prevY = y;
    }
  }

  // Concentric orbital radar rings around shield
  c.addGlow(cx, cy, 148, 128, 22, 168, 240, 0.72);
  c.drawRing(cx, cy, 136, 1.5, 56, 200, 255, 0.35, true, 4);
  c.drawRing(cx, cy, 108, 1.2, 110, 224, 255, 0.25, true, 2);

  // Orbital perimeter nodes
  for (let a = 0; a < 8; a++) {
    const rad = (a * Math.PI) / 4;
    const nx = cx + Math.cos(rad) * 136;
    const ny = cy + Math.sin(rad) * 136;
    c.drawCircle(nx, ny, 4.5, 165, 240, 255, 0.9, true);
    c.addGlow(nx, ny, 14, 14, 34, 184, 240, 0.45);
  }

  // Central high-impact cyber shield
  c.drawShield(cx, cy, 1.48, 4.0, 11);

  // Inner core checkmark / resilient node inside shield
  c.addGlow(cx, cy, 38, 38, 70, 220, 255, 0.55);
  c.drawSegment(
    cx - 26,
    cy + 4,
    cx - 6,
    cy + 24,
    4.5,
    190,
    246,
    255,
    0.96,
    true,
    6,
  );
  c.drawSegment(
    cx - 6,
    cy + 24,
    cx + 30,
    cy - 18,
    4.5,
    190,
    246,
    255,
    0.96,
    true,
    6,
  );

  c.drawAmbientStars(303, 60);
  return c.toPngBuffer();
}

/**
 * 4. Cloud Computing
 * Luminous volumetric glowing cloud with embedded security shield & orbital node links.
 * Directly inspired by Card #1 of the approved Publications design reference.
 */
function renderCloudComputing(): Buffer {
  const c = new Canvas(W, H);
  c.fillBaseBackdrop(0.5, 0.48, 1.22);

  const cx = W * 0.5;
  const cy = H * 0.52;

  // Radiant light rays & horizon atmosphere behind cloud
  c.addGlow(cx, cy + 12, 190, 120, 24, 175, 245, 0.78);
  c.addGlow(cx, cy - 6, 95, 75, 120, 232, 255, 0.48);

  // Perspective dotted cloud-network floor below cloud
  for (let row = 0; row < 5; row++) {
    const y = 328 + row * 20;
    const spread = 1 + row * 0.22;
    for (let col = -8; col <= 8; col++) {
      const x = cx + col * 32 * spread;
      const a = Math.max(0, 0.36 - Math.abs(col) * 0.036 - row * 0.04);
      if (a > 0.03) {
        c.drawCircle(x, y, 1.8, 72, 210, 255, a, true);
      }
    }
  }

  // Subtle circuit connection links radiating from cloud
  c.drawSegment(76, 170, 162, 170, 1.4, 56, 200, 255, 0.32, true, 3);
  c.drawCircle(76, 170, 4, 140, 232, 255, 0.85, true);
  c.drawSegment(W - 76, 160, W - 160, 160, 1.4, 56, 200, 255, 0.32, true, 3);
  c.drawCircle(W - 76, 160, 4, 140, 232, 255, 0.85, true);
  c.drawSegment(94, 274, 178, 274, 1.4, 56, 200, 255, 0.28, true, 3);
  c.drawCircle(94, 274, 3.5, 140, 232, 255, 0.8, true);

  // Volumetric luminous blue cloud
  c.drawLuminousCloud(cx, cy - 10, 1.38, 0.32, 1.15);

  // Embedded glowing shield + keyhole inside cloud
  c.drawShield(cx, cy + 4, 0.84, 3.0, 7);
  c.drawCircle(cx, cy - 2, 7.5, 195, 246, 255, 0.95, true);
  c.drawRoundedRect(
    cx - 3.5,
    cy + 2,
    7,
    17,
    3,
    195,
    246,
    255,
    0.95,
    true,
    1,
    true,
  );

  c.drawAmbientStars(404, 72);
  return c.toPngBuffer();
}

/**
 * 5. Software Engineering & Performance
 * Dark silhouetted enterprise server racks with glowing cloud-performance telemetry bars above.
 * Directly inspired by Card #3 of the approved Publications design reference.
 */
function renderSoftwarePerformance(): Buffer {
  const c = new Canvas(W, H);
  c.fillBaseBackdrop(0.54, 0.44, 1.15);

  // Glowing cloud silhouette in upper center-right with rising throughput bar chart
  const cloudX = 355;
  const cloudY = 178;
  c.addGlow(cloudX, cloudY, 170, 110, 24, 175, 245, 0.68);
  c.drawLuminousCloud(cloudX, cloudY, 1.02, 0.25, 1.0);

  // Rising performance bar chart inside cloud
  const barHeights = [26, 42, 58, 76, 94];
  const baseLine = cloudY + 46;
  const startX = cloudX - 66;
  for (let i = 0; i < barHeights.length; i++) {
    const bh = barHeights[i]!;
    const bx = startX + i * 28;
    const by = baseLine - bh;
    c.drawRoundedRect(bx, by, 17, bh, 3.5, 115, 228, 255, 0.92, true, 1, true);
    c.addGlow(bx + 8.5, by + bh * 0.5, 18, bh * 0.5, 34, 184, 240, 0.32);
  }
  // Upward acceleration arrow curve across bar tops
  c.drawSegment(
    startX + 6,
    baseLine - 34,
    startX + 124,
    baseLine - 104,
    2.6,
    210,
    248,
    255,
    0.9,
    true,
    5,
  );
  c.drawSegment(
    startX + 124,
    baseLine - 104,
    startX + 109,
    baseLine - 104,
    2.6,
    210,
    248,
    255,
    0.9,
    true,
    4,
  );
  c.drawSegment(
    startX + 124,
    baseLine - 104,
    startX + 124,
    baseLine - 89,
    2.6,
    210,
    248,
    255,
    0.9,
    true,
    4,
  );

  // Foreground dark server racks (left and lower-right architectural silhouettes)
  const drawServerTower = (
    x: number,
    y: number,
    w: number,
    h: number,
    units: number,
  ) => {
    c.drawRoundedRect(x, y, w, h, 8, 7, 16, 30, 0.94, true);
    c.drawRoundedRect(x, y, w, h, 8, 56, 175, 235, 0.48, false, 1.6, true, 3);
    const slotH = Math.floor((h - 24) / units);
    for (let u = 0; u < units; u++) {
      const sy = y + 14 + u * slotH;
      c.drawRoundedRect(
        x + 12,
        sy,
        w - 24,
        slotH - 8,
        3,
        12,
        26,
        46,
        0.85,
        true,
      );
      // Glowing cyan rack status LEDs
      c.drawCircle(
        x + 22,
        sy + (slotH - 8) * 0.5,
        2.8,
        96,
        228,
        255,
        0.95,
        true,
      );
      c.drawCircle(
        x + 33,
        sy + (slotH - 8) * 0.5,
        2.2,
        42,
        185,
        245,
        0.65,
        true,
      );
      // Horizontal vent slit
      c.drawSegment(
        x + 48,
        sy + (slotH - 8) * 0.5,
        x + w - 20,
        sy + (slotH - 8) * 0.5,
        1.5,
        56,
        190,
        245,
        0.28,
        true,
      );
    }
  };

  drawServerTower(64, 198, 126, 230, 6);
  drawServerTower(204, 264, 114, 164, 4);
  drawServerTower(482, 244, 122, 184, 5);

  c.drawAmbientStars(505, 55);
  return c.toPngBuffer();
}

/**
 * 6. Predictive Analytics
 * Glowing precision forecast curve, translucent confidence band, scatter nodes & metric bars.
 */
function renderPredictiveAnalytics(): Buffer {
  const c = new Canvas(W, H);
  c.fillBaseBackdrop(0.52, 0.52, 1.08);
  c.drawGridLines(38, 0.06);

  // Subtle axis lines
  c.drawSegment(68, 356, 596, 356, 1.6, 86, 196, 245, 0.42, true);
  c.drawSegment(68, 80, 68, 356, 1.6, 86, 196, 245, 0.42, true);

  // Rising histogram bars along base
  const hist = [52, 74, 66, 98, 118, 112, 146, 174, 166, 204, 224];
  for (let i = 0; i < hist.length; i++) {
    const bx = 94 + i * 44;
    const bh = hist[i]!;
    const isForecast = i >= 7;
    c.drawRoundedRect(
      bx,
      354 - bh,
      24,
      bh,
      4,
      isForecast ? 48 : 24,
      isForecast ? 195 : 130,
      245,
      isForecast ? 0.28 : 0.18,
      true,
      1,
      true,
    );
    c.drawRoundedRect(
      bx,
      354 - bh,
      24,
      bh,
      4,
      isForecast ? 110 : 56,
      isForecast ? 226 : 185,
      255,
      isForecast ? 0.55 : 0.28,
      false,
      1.2,
      true,
    );
  }

  // Smooth predictive curve function
  const curveY = (x: number): number => {
    const t = (x - 86) / 496;
    return 316 - t * 206 - Math.sin(t * Math.PI * 2.2) * 28;
  };

  // Translucent confidence-interval band around forecast half
  for (let x = 86; x <= 582; x++) {
    const t = (x - 86) / 496;
    const edgeFade = Math.min(1, (582 - x) / 42);
    const cy = curveY(x);
    const band = 14 + t * 38;
    const y0 = Math.max(0, Math.floor(cy - band));
    const y1 = Math.min(H - 1, Math.ceil(cy + band));
    for (let y = y0; y <= y1; y++) {
      const dist = Math.abs(y - cy) / band;
      const a = (1 - dist * dist) * (0.08 + t * 0.14) * edgeFade;
      c.addPixel(x, y, 34, 184, 240, a);
    }
  }

  // Luminous primary predictive curve
  let px = 86;
  let py = curveY(px);
  for (let x = 96; x <= 582; x += 10) {
    const ny = curveY(x);
    c.drawSegment(px, py, x, ny, 3.8, 175, 242, 255, 0.96, true, 8);
    px = x;
    py = ny;
  }

  // Glowing milestone data points along curve
  const points = [106, 194, 282, 370, 458, 546];
  for (const x of points) {
    const y = curveY(x);
    c.addGlow(x, y, 22, 22, 42, 200, 255, 0.65);
    c.drawCircle(x, y, 7.5, 10, 28, 52, 0.95, false);
    c.drawRing(x, y, 7.5, 2.4, 185, 245, 255, 0.98, true, 4);
    c.drawCircle(x, y, 3.2, 225, 250, 255, 1.0, true);
  }

  c.drawAmbientStars(606, 52);
  return c.toPngBuffer();
}

/**
 * 7. Healthcare & Biomedical AI
 * Luminous diagnostic ECG/biomedical pulse wave across an optical cellular focus ring + helix nodes.
 */
function renderHealthcareAi(): Buffer {
  const c = new Canvas(W, H);
  c.fillBaseBackdrop(0.5, 0.5, 1.12);

  const cx = W * 0.5;
  const cy = H * 0.5;

  // Soft teal-cyan biomedical atmospheric bloom
  c.addGlow(cx, cy, 155, 125, 22, 195, 232, 0.65);
  c.addGlow(cx, cy, 68, 68, 130, 242, 250, 0.42);

  // Subtle double-helix sine strands in background
  for (let strand = 0; strand < 2; strand++) {
    const phase = strand * Math.PI;
    let prevX = 44;
    let prevY = cy + Math.sin(phase) * 76;
    for (let x = 58; x <= W - 44; x += 14) {
      const t = (x - 44) / (W - 88);
      const y = cy + Math.sin(t * Math.PI * 3.4 + phase) * 74;
      const fade = Math.sin(t * Math.PI);
      c.drawSegment(
        prevX,
        prevY,
        x,
        y,
        1.8,
        52,
        210,
        235,
        fade * 0.34,
        true,
        4,
      );
      if (strand === 0 && (x - 44) % 42 === 0) {
        const yOpp = cy + Math.sin(t * Math.PI * 3.4 + Math.PI) * 74;
        c.drawSegment(x, y, x, yOpp, 1.1, 72, 215, 240, fade * 0.2, true);
      }
      prevX = x;
      prevY = y;
    }
  }

  // Optical diagnostic lens rings
  c.drawRing(cx, cy, 118, 2.6, 125, 235, 255, 0.85, true, 8);
  c.drawRing(cx, cy, 94, 1.4, 56, 205, 245, 0.48, true, 3);
  c.drawCircle(cx, cy, 92, 8, 26, 46, 0.52, false);

  // Subtle diagnostic medical cross glow in upper center of optical lens
  c.drawRoundedRect(
    cx - 5,
    cy - 68,
    10,
    28,
    3,
    130,
    238,
    255,
    0.45,
    true,
    1,
    true,
  );
  c.drawRoundedRect(
    cx - 14,
    cy - 59,
    28,
    10,
    3,
    130,
    238,
    255,
    0.45,
    true,
    1,
    true,
  );

  // Crisp luminous ECG / biomedical diagnostic waveform
  const ecgPoints: [number, number][] = [
    [48, cy + 8],
    [176, cy + 8],
    [206, cy + 8],
    [224, cy - 16],
    [242, cy + 8],
    [264, cy + 8],
    [282, cy + 28],
    [306, cy - 82],
    [332, cy + 56],
    [354, cy + 8],
    [388, cy + 8],
    [414, cy - 22],
    [442, cy + 8],
    [612, cy + 8],
  ];

  for (let i = 0; i < ecgPoints.length - 1; i++) {
    const [x1, y1] = ecgPoints[i]!;
    const [x2, y2] = ecgPoints[i + 1]!;
    c.drawSegment(x1, y1, x2, y2, 3.6, 185, 248, 255, 0.96, true, 8);
  }
  c.addGlow(306, cy - 82, 24, 24, 140, 245, 255, 0.8);
  c.drawCircle(306, cy - 82, 5, 235, 252, 255, 1.0, true);

  c.drawAmbientStars(707, 58);
  return c.toPngBuffer();
}

function main(): void {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const assets: Record<string, () => Buffer> = {
    'malware.png': renderMalware,
    'explainable-ai.png': renderExplainableAi,
    'cybersecurity.png': renderCybersecurity,
    'cloud-computing.png': renderCloudComputing,
    'software-performance.png': renderSoftwarePerformance,
    'predictive-analytics.png': renderPredictiveAnalytics,
    'healthcare-ai.png': renderHealthcareAi,
  };

  for (const [filename, render] of Object.entries(assets)) {
    const buf = render();
    const outPath = path.join(OUTPUT_DIR, filename);
    fs.writeFileSync(outPath, buf);
    console.log(
      `Generated ${path.relative(process.cwd(), outPath)} (${(buf.length / 1024).toFixed(1)} KB, ${W}x${H})`,
    );
  }
}

main();
