import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUTPUT_DIR = path.resolve(process.cwd(), 'src/assets/icons');
const SIZE = 128;
const SUPERSAMPLE = 4; // 512x512 virtual grid -> crisp 4x4 box-filtered anti-aliasing

type Point = [number, number];
type Polygon = Point[];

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

function encodeRgbaPng(
  width: number,
  height: number,
  rgba: Uint8Array,
): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter none
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), rowStart + 1);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

/**
 * Minimal geometric path parser supporting M, m, L, l, H, h, V, v, C, c, S, s, Q, q, Z, z
 * flattened into high-resolution polygons for deterministic supersampled rasterization.
 */
function parsePathToPolygons(d: string): Polygon[] {
  const tokens =
    d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? [];
  const polygons: Polygon[] = [];
  let current: Polygon = [];
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let lastCtrlX = 0;
  let lastCtrlY = 0;
  let lastCmd = '';
  let i = 0;

  const nextNum = (): number => Number(tokens[i++]!);
  const isCmd = (tok: string | undefined): boolean =>
    tok !== undefined && /^[a-zA-Z]$/.test(tok);

  const sampleCubic = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number,
    steps = 18,
  ) => {
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const mt = 1 - t;
      const x =
        mt * mt * mt * x0 +
        3 * mt * mt * t * x1 +
        3 * mt * t * t * x2 +
        t * t * t * x3;
      const y =
        mt * mt * mt * y0 +
        3 * mt * mt * t * y1 +
        3 * mt * t * t * y2 +
        t * t * t * y3;
      current.push([x, y]);
    }
  };

  const sampleQuad = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    steps = 14,
  ) => {
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const mt = 1 - t;
      const x = mt * mt * x0 + 2 * mt * t * x1 + t * t * x2;
      const y = mt * mt * y0 + 2 * mt * t * y1 + t * t * y2;
      current.push([x, y]);
    }
  };

  let cmd = '';
  while (i < tokens.length) {
    if (isCmd(tokens[i])) {
      cmd = tokens[i++]!;
    }
    switch (cmd) {
      case 'M':
      case 'm': {
        if (current.length > 2) polygons.push(current);
        const x = nextNum();
        const y = nextNum();
        cx = cmd === 'm' ? cx + x : x;
        cy = cmd === 'm' ? cy + y : y;
        sx = cx;
        sy = cy;
        current = [[cx, cy]];
        lastCtrlX = cx;
        lastCtrlY = cy;
        cmd = cmd === 'm' ? 'l' : 'L';
        break;
      }
      case 'L':
      case 'l': {
        const x = nextNum();
        const y = nextNum();
        cx = cmd === 'l' ? cx + x : x;
        cy = cmd === 'l' ? cy + y : y;
        current.push([cx, cy]);
        lastCtrlX = cx;
        lastCtrlY = cy;
        break;
      }
      case 'H':
      case 'h': {
        const x = nextNum();
        cx = cmd === 'h' ? cx + x : x;
        current.push([cx, cy]);
        lastCtrlX = cx;
        lastCtrlY = cy;
        break;
      }
      case 'V':
      case 'v': {
        const y = nextNum();
        cy = cmd === 'v' ? cy + y : y;
        current.push([cx, cy]);
        lastCtrlX = cx;
        lastCtrlY = cy;
        break;
      }
      case 'C':
      case 'c': {
        const x1 = nextNum();
        const y1 = nextNum();
        const x2 = nextNum();
        const y2 = nextNum();
        const x3 = nextNum();
        const y3 = nextNum();
        const ax1 = cmd === 'c' ? cx + x1 : x1;
        const ay1 = cmd === 'c' ? cy + y1 : y1;
        const ax2 = cmd === 'c' ? cx + x2 : x2;
        const ay2 = cmd === 'c' ? cy + y2 : y2;
        const ax3 = cmd === 'c' ? cx + x3 : x3;
        const ay3 = cmd === 'c' ? cy + y3 : y3;
        sampleCubic(cx, cy, ax1, ay1, ax2, ay2, ax3, ay3);
        lastCtrlX = ax2;
        lastCtrlY = ay2;
        cx = ax3;
        cy = ay3;
        break;
      }
      case 'S':
      case 's': {
        const x2 = nextNum();
        const y2 = nextNum();
        const x3 = nextNum();
        const y3 = nextNum();
        const isPrevCubic = /[CcSs]/.test(lastCmd);
        const ax1 = isPrevCubic ? 2 * cx - lastCtrlX : cx;
        const ay1 = isPrevCubic ? 2 * cy - lastCtrlY : cy;
        const ax2 = cmd === 's' ? cx + x2 : x2;
        const ay2 = cmd === 's' ? cy + y2 : y2;
        const ax3 = cmd === 's' ? cx + x3 : x3;
        const ay3 = cmd === 's' ? cy + y3 : y3;
        sampleCubic(cx, cy, ax1, ay1, ax2, ay2, ax3, ay3);
        lastCtrlX = ax2;
        lastCtrlY = ay2;
        cx = ax3;
        cy = ay3;
        break;
      }
      case 'Q':
      case 'q': {
        const x1 = nextNum();
        const y1 = nextNum();
        const x2 = nextNum();
        const y2 = nextNum();
        const ax1 = cmd === 'q' ? cx + x1 : x1;
        const ay1 = cmd === 'q' ? cy + y1 : y1;
        const ax2 = cmd === 'q' ? cx + x2 : x2;
        const ay2 = cmd === 'q' ? cy + y2 : y2;
        sampleQuad(cx, cy, ax1, ay1, ax2, ay2);
        lastCtrlX = ax1;
        lastCtrlY = ay1;
        cx = ax2;
        cy = ay2;
        break;
      }
      case 'Z':
      case 'z': {
        if (current.length > 0) {
          current.push([sx, sy]);
          polygons.push(current);
          current = [];
        }
        cx = sx;
        cy = sy;
        lastCtrlX = cx;
        lastCtrlY = cy;
        break;
      }
      default:
        throw new Error(`Unsupported path command: ${cmd}`);
    }
    lastCmd = cmd;
  }
  if (current.length > 2) polygons.push(current);
  return polygons;
}

function pointInPolygonsEvenOdd(
  x: number,
  y: number,
  polygons: readonly Polygon[],
): boolean {
  let inside = false;
  for (const poly of polygons) {
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i]!;
      const [xj, yj] = poly[j]!;
      const intersect =
        yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
  }
  return inside;
}

function distToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function roundedRectSdf(
  x: number,
  y: number,
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  r: number,
): number {
  const qx = Math.abs(x - cx) - (hw - r);
  const qy = Math.abs(y - cy) - (hh - r);
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
    Math.min(Math.max(qx, qy), 0) -
    r
  );
}

function renderIcon(
  sampleFn: (vx: number, vy: number) => boolean,
  rgb: readonly [number, number, number] = [241, 245, 249],
): Buffer {
  const rgba = new Uint8Array(SIZE * SIZE * 4);
  const samples = SUPERSAMPLE * SUPERSAMPLE;

  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      let hits = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++) {
        const vy = ((py + (sy + 0.5) / SUPERSAMPLE) / SIZE) * 24;
        for (let sx = 0; sx < SUPERSAMPLE; sx++) {
          const vx = ((px + (sx + 0.5) / SUPERSAMPLE) / SIZE) * 24;
          if (sampleFn(vx, vy)) hits++;
        }
      }
      if (hits > 0) {
        const idx = (py * SIZE + px) * 4;
        rgba[idx] = rgb[0];
        rgba[idx + 1] = rgb[1];
        rgba[idx + 2] = rgb[2];
        rgba[idx + 3] = Math.round((hits / samples) * 255);
      }
    }
  }

  return encodeRgbaPng(SIZE, SIZE, rgba);
}

// 1. Official GitHub Invertocat mark (24x24 viewBox)
const GITHUB_POLYGONS = parsePathToPolygons(
  'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12Z',
);

// 2. Official LinkedIn monochrome rounded-square mark (24x24 viewBox, even-odd cutouts)
const LINKEDIN_POLYGONS = parsePathToPolygons(
  'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
);

// 3. Official Google Scholar mark (mortarboard cap + scholar circle, 24x24 viewBox)
const SCHOLAR_CAP = parsePathToPolygons(
  'M12 24L0 14.35L12 4.7L24 14.35L12 24Z',
);
const SCHOLAR_POLYGONS = parsePathToPolygons(
  'M5.242 13.769L0 9.5 12 0l12 9.5-5.242 4.269C17.548 11.249 14.978 9.5 12 9.5c-2.977 0-5.548 1.748-6.758 4.269zM12 10.75c-3.314 0-6 2.686-6 6s2.686 6 6 6 6-2.686 6-6-2.686-6-6-6z',
);
void SCHOLAR_CAP;

// 4. Clean Email envelope outline (24x24 viewBox)
function sampleEmail(x: number, y: number): boolean {
  const halfStroke = 0.92;
  const box = roundedRectSdf(x, y, 12, 12, 9.8, 7.2, 2.2);
  if (Math.abs(box) <= halfStroke) return true;
  if (box <= 0) {
    const d1 = distToSegment(x, y, 3.4, 6.2, 12, 12.6);
    const d2 = distToSegment(x, y, 20.6, 6.2, 12, 12.6);
    if (d1 <= halfStroke || d2 <= halfStroke) return true;
  }
  return false;
}

// 5. Clean Contact speech-bubble icon (24x24 viewBox)
function sampleContact(x: number, y: number): boolean {
  const halfStroke = 0.92;
  const bubble = roundedRectSdf(x, y, 12, 10.4, 9.4, 7.0, 2.8);
  // Bottom-left pointer cutout gap
  const inGap = y > 16.2 && x > 5.3 && x < 9.5;
  if (!inGap && Math.abs(bubble) <= halfStroke) return true;
  // Smooth pointer tail legs
  const leg1 = distToSegment(x, y, 5.4, 17.2, 4.4, 21.2);
  const leg2 = distToSegment(x, y, 4.4, 21.2, 9.5, 17.4);
  if (leg1 <= halfStroke || leg2 <= halfStroke) return true;
  // Two crisp horizontal message lines inside
  const line1 = distToSegment(x, y, 7.4, 8.8, 16.6, 8.8);
  const line2 = distToSegment(x, y, 7.4, 12.2, 13.8, 12.2);
  if (line1 <= 0.82 || line2 <= 0.82) return true;
  return false;
}

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const DARK_RGB: readonly [number, number, number] = [241, 245, 249]; // #F1F5F9 on dark mode
const LIGHT_RGB: readonly [number, number, number] = [15, 23, 42]; // #0F172A on light mode

const icons: Record<string, Buffer> = {
  'github.png': renderIcon(
    (x, y) => pointInPolygonsEvenOdd(x, y, GITHUB_POLYGONS),
    DARK_RGB,
  ),
  'github-light.png': renderIcon(
    (x, y) => pointInPolygonsEvenOdd(x, y, GITHUB_POLYGONS),
    LIGHT_RGB,
  ),
  'linkedin.png': renderIcon(
    (x, y) => pointInPolygonsEvenOdd(x, y, LINKEDIN_POLYGONS),
    DARK_RGB,
  ),
  'linkedin-light.png': renderIcon(
    (x, y) => pointInPolygonsEvenOdd(x, y, LINKEDIN_POLYGONS),
    LIGHT_RGB,
  ),
  'google-scholar.png': renderIcon(
    (x, y) => pointInPolygonsEvenOdd(x, y, SCHOLAR_POLYGONS),
    DARK_RGB,
  ),
  'google-scholar-light.png': renderIcon(
    (x, y) => pointInPolygonsEvenOdd(x, y, SCHOLAR_POLYGONS),
    LIGHT_RGB,
  ),
  'email.png': renderIcon(sampleEmail, DARK_RGB),
  'email-light.png': renderIcon(sampleEmail, LIGHT_RGB),
  'contact.png': renderIcon(sampleContact, DARK_RGB),
  'contact-light.png': renderIcon(sampleContact, LIGHT_RGB),
};

for (const [filename, png] of Object.entries(icons)) {
  const target = path.join(OUTPUT_DIR, filename);
  fs.writeFileSync(target, png);
  console.log(`Generated ${filename}: ${png.length} bytes (${SIZE}x${SIZE})`);
}
