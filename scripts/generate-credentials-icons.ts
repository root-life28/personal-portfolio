import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Zero-dependency 4x-supersampled raster generator for:
 * 1. Dark & light technical icons under src/assets/icons/credentials/
 * 2. Fictional demonstration organization logos & award emblems under src/assets/credentials/
 * Zero SVG assets or SVGO processing under SEC-001.
 */

const ICON_DIR = path.resolve(process.cwd(), 'src/assets/icons/credentials');
const ASSET_DIR = path.resolve(process.cwd(), 'src/assets/credentials');

const ICON_SIZE = 96;
const LOGO_SIZE = 128;
const SS = 4;

type RGB = [number, number, number];

const DARK_CYAN: RGB = [56, 189, 248]; // #38BDF8
const LIGHT_ACCENT: RGB = [3, 105, 161]; // #0369A1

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

function sdSeg(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = Math.max(
    0,
    Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay + 1e-9)),
  );
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function sdRoundBox(
  px: number,
  py: number,
  cx: number,
  cy: number,
  hx: number,
  hy: number,
  r: number,
): number {
  const qx = Math.abs(px - cx) - hx + r;
  const qy = Math.abs(py - cy) - hy + r;
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
    Math.min(Math.max(qx, qy), 0) -
    r
  );
}

function sdRing(
  px: number,
  py: number,
  cx: number,
  cy: number,
  r: number,
): number {
  return Math.abs(Math.hypot(px - cx, py - cy) - r);
}

function sdHex(px: number, py: number, cx: number, cy: number, r: number) {
  const x = Math.abs(px - cx);
  const y = Math.abs(py - cy);
  const k = Math.max(x * 0.8660254 + y * 0.5, y);
  return k - r;
}

function renderIcon(
  size: number,
  distFn: (x: number, y: number) => number,
  color: RGB,
): Buffer {
  const rgba = new Uint8Array(size * size * 4);
  const stroke = 0.036;
  const aa = 0.016;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let acc = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const u = (px + (sx + 0.5) / SS) / size;
          const v = (py + (sy + 0.5) / SS) / size;
          const d = distFn(u, v) - stroke;
          acc += Math.max(0, Math.min(1, 0.5 - d / aa));
        }
      }
      const alpha = acc / (SS * SS);
      if (alpha > 0.002) {
        const idx = (py * size + px) * 4;
        rgba[idx] = color[0];
        rgba[idx + 1] = color[1];
        rgba[idx + 2] = color[2];
        rgba[idx + 3] = Math.round(alpha * 255);
      }
    }
  }
  return encodePng(size, size, rgba);
}

// 1. Technical icons (dark + light pairs)
const ICONS: Record<string, (x: number, y: number) => number> = {
  // Ribbon certification medallion
  'cert-badge': (x, y) =>
    Math.min(
      sdRing(x, y, 0.5, 0.4, 0.24),
      sdSeg(x, y, 0.41, 0.4, 0.48, 0.47),
      sdSeg(x, y, 0.48, 0.47, 0.61, 0.33),
      sdSeg(x, y, 0.38, 0.61, 0.34, 0.86),
      sdSeg(x, y, 0.34, 0.86, 0.45, 0.78),
      sdSeg(x, y, 0.45, 0.78, 0.5, 0.85),
      sdSeg(x, y, 0.62, 0.61, 0.66, 0.86),
      sdSeg(x, y, 0.66, 0.86, 0.55, 0.78),
      sdSeg(x, y, 0.55, 0.78, 0.5, 0.85),
    ),

  // Trophy cup for awards & recognition
  'award-trophy': (x, y) =>
    Math.min(
      Math.abs(sdRoundBox(x, y, 0.5, 0.34, 0.2, 0.2, 0.08)),
      sdSeg(x, y, 0.3, 0.24, 0.19, 0.26),
      sdSeg(x, y, 0.19, 0.26, 0.21, 0.42),
      sdSeg(x, y, 0.21, 0.42, 0.31, 0.44),
      sdSeg(x, y, 0.7, 0.24, 0.81, 0.26),
      sdSeg(x, y, 0.81, 0.26, 0.79, 0.42),
      sdSeg(x, y, 0.79, 0.42, 0.69, 0.44),
      sdSeg(x, y, 0.5, 0.54, 0.5, 0.74),
      sdSeg(x, y, 0.34, 0.76, 0.66, 0.76),
      sdSeg(x, y, 0.28, 0.85, 0.72, 0.85),
    ),

  // Interconnected professional membership guild
  'membership-guild': (x, y) =>
    Math.min(
      sdRing(x, y, 0.5, 0.32, 0.13),
      sdRing(x, y, 0.24, 0.42, 0.09),
      sdRing(x, y, 0.76, 0.42, 0.09),
      sdSeg(x, y, 0.3, 0.76, 0.35, 0.57),
      sdSeg(x, y, 0.35, 0.57, 0.65, 0.57),
      sdSeg(x, y, 0.65, 0.57, 0.7, 0.76),
      sdSeg(x, y, 0.13, 0.75, 0.17, 0.62),
      sdSeg(x, y, 0.17, 0.62, 0.3, 0.62),
      sdSeg(x, y, 0.87, 0.75, 0.83, 0.62),
      sdSeg(x, y, 0.83, 0.62, 0.7, 0.62),
    ),

  // Verified shield check
  'verified-check': (x, y) =>
    Math.min(
      sdSeg(x, y, 0.5, 0.14, 0.78, 0.24),
      sdSeg(x, y, 0.78, 0.24, 0.76, 0.54),
      sdSeg(x, y, 0.76, 0.54, 0.5, 0.84),
      sdSeg(x, y, 0.5, 0.84, 0.24, 0.54),
      sdSeg(x, y, 0.24, 0.54, 0.22, 0.24),
      sdSeg(x, y, 0.22, 0.24, 0.5, 0.14),
      sdSeg(x, y, 0.39, 0.49, 0.47, 0.58),
      sdSeg(x, y, 0.47, 0.58, 0.63, 0.39),
    ),

  // Calendar date icon
  calendar: (x, y) =>
    Math.min(
      Math.abs(sdRoundBox(x, y, 0.5, 0.54, 0.32, 0.28, 0.06)),
      sdSeg(x, y, 0.18, 0.42, 0.82, 0.42),
      sdSeg(x, y, 0.34, 0.18, 0.34, 0.32),
      sdSeg(x, y, 0.66, 0.18, 0.66, 0.32),
      sdSeg(x, y, 0.34, 0.58, 0.42, 0.58),
      sdSeg(x, y, 0.54, 0.58, 0.66, 0.58),
    ),

  // Certificate document viewer icon
  document: (x, y) =>
    Math.min(
      Math.abs(sdRoundBox(x, y, 0.5, 0.5, 0.28, 0.34, 0.05)),
      sdSeg(x, y, 0.34, 0.36, 0.66, 0.36),
      sdSeg(x, y, 0.34, 0.5, 0.66, 0.5),
      sdSeg(x, y, 0.34, 0.64, 0.54, 0.64),
    ),
};

// 2. Crisp rounded badge emblems for fictional issuers, awards, and organizations
interface EmblemSpec {
  bgTop: RGB;
  bgBottom: RGB;
  accent: RGB;
  glyph: (x: number, y: number) => number;
}

function renderEmblem(spec: EmblemSpec): Buffer {
  const size = LOGO_SIZE;
  const rgba = new Uint8Array(size * size * 4);
  const stroke = 0.028;
  const aa = 0.012;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;

      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const u = (px + (sx + 0.5) / SS) / size;
          const v = (py + (sy + 0.5) / SS) / size;

          const boxD = sdRoundBox(u, v, 0.5, 0.5, 0.45, 0.45, 0.18);
          const bgCov = Math.max(0, Math.min(1, 0.5 - boxD / aa));
          if (bgCov <= 0) continue;

          // Subtle top-to-bottom slate/navy gradient + inner radial accent glow
          const gradT = v;
          const glowDist = Math.hypot(u - 0.5, v - 0.38);
          const glow = Math.max(0, 1 - glowDist / 0.55) * 0.22;

          let cr =
            spec.bgTop[0] * (1 - gradT) +
            spec.bgBottom[0] * gradT +
            spec.accent[0] * glow;
          let cg =
            spec.bgTop[1] * (1 - gradT) +
            spec.bgBottom[1] * gradT +
            spec.accent[1] * glow;
          let cb =
            spec.bgTop[2] * (1 - gradT) +
            spec.bgBottom[2] * gradT +
            spec.accent[2] * glow;

          // Subtle inner rim
          const rimD = Math.abs(boxD + 0.02) - 0.012;
          const rimCov = Math.max(0, Math.min(1, 0.5 - rimD / aa)) * 0.45;
          cr = cr * (1 - rimCov) + spec.accent[0] * rimCov;
          cg = cg * (1 - rimCov) + spec.accent[1] * rimCov;
          cb = cb * (1 - rimCov) + spec.accent[2] * rimCov;

          // Crisp geometric emblem glyph
          const gd = spec.glyph(u, v) - stroke;
          const gCov = Math.max(0, Math.min(1, 0.5 - gd / aa));
          cr = cr * (1 - gCov) + spec.accent[0] * gCov;
          cg = cg * (1 - gCov) + spec.accent[1] * gCov;
          cb = cb * (1 - gCov) + spec.accent[2] * gCov;

          rSum += Math.min(255, cr) * bgCov;
          gSum += Math.min(255, cg) * bgCov;
          bSum += Math.min(255, cb) * bgCov;
          aSum += bgCov;
        }
      }

      if (aSum > 0.002) {
        const idx = (py * size + px) * 4;
        rgba[idx] = Math.round(rSum / aSum);
        rgba[idx + 1] = Math.round(gSum / aSum);
        rgba[idx + 2] = Math.round(bSum / aSum);
        rgba[idx + 3] = Math.round((aSum / (SS * SS)) * 255);
      }
    }
  }

  return encodePng(size, size, rgba);
}

const EMBLEMS: Record<string, EmblemSpec> = {
  // Certification issuers
  'logo-nimbus': {
    bgTop: [15, 29, 48],
    bgBottom: [9, 17, 30],
    accent: [56, 189, 248],
    glyph: (x, y) =>
      Math.min(
        sdRing(x, y, 0.43, 0.48, 0.13),
        sdRing(x, y, 0.58, 0.5, 0.11),
        sdSeg(x, y, 0.32, 0.62, 0.68, 0.62),
      ),
  },
  'logo-aegis': {
    bgTop: [16, 30, 46],
    bgBottom: [9, 16, 28],
    accent: [34, 211, 238],
    glyph: (x, y) =>
      Math.min(
        sdSeg(x, y, 0.5, 0.24, 0.72, 0.33),
        sdSeg(x, y, 0.72, 0.33, 0.7, 0.56),
        sdSeg(x, y, 0.7, 0.56, 0.5, 0.76),
        sdSeg(x, y, 0.5, 0.76, 0.3, 0.56),
        sdSeg(x, y, 0.3, 0.56, 0.28, 0.33),
        sdSeg(x, y, 0.28, 0.33, 0.5, 0.24),
        sdSeg(x, y, 0.42, 0.5, 0.48, 0.56),
        sdSeg(x, y, 0.48, 0.56, 0.6, 0.42),
      ),
  },
  'logo-veridian': {
    bgTop: [14, 34, 44],
    bgBottom: [8, 19, 27],
    accent: [52, 211, 153],
    glyph: (x, y) =>
      Math.min(
        sdRing(x, y, 0.5, 0.32, 0.06),
        sdRing(x, y, 0.33, 0.64, 0.06),
        sdRing(x, y, 0.67, 0.64, 0.06),
        sdSeg(x, y, 0.47, 0.38, 0.36, 0.58),
        sdSeg(x, y, 0.53, 0.38, 0.64, 0.58),
        sdSeg(x, y, 0.39, 0.64, 0.61, 0.64),
      ),
  },
  'logo-helios': {
    bgTop: [22, 30, 52],
    bgBottom: [11, 16, 30],
    accent: [96, 165, 250],
    glyph: (x, y) =>
      Math.min(
        Math.abs(sdHex(x, y, 0.5, 0.5, 0.23)),
        sdRing(x, y, 0.5, 0.5, 0.09),
      ),
  },
  'logo-stratos': {
    bgTop: [18, 28, 46],
    bgBottom: [10, 16, 28],
    accent: [125, 211, 252],
    glyph: (x, y) =>
      Math.min(
        sdSeg(x, y, 0.5, 0.28, 0.72, 0.4),
        sdSeg(x, y, 0.72, 0.4, 0.5, 0.52),
        sdSeg(x, y, 0.5, 0.52, 0.28, 0.4),
        sdSeg(x, y, 0.28, 0.4, 0.5, 0.28),
        sdSeg(x, y, 0.28, 0.54, 0.5, 0.66),
        sdSeg(x, y, 0.5, 0.66, 0.72, 0.54),
        sdSeg(x, y, 0.28, 0.66, 0.5, 0.78),
        sdSeg(x, y, 0.5, 0.78, 0.72, 0.66),
      ),
  },
  'logo-meridian': {
    bgTop: [24, 29, 44],
    bgBottom: [12, 16, 26],
    accent: [251, 191, 36],
    glyph: (x, y) =>
      Math.min(
        sdRing(x, y, 0.5, 0.5, 0.24),
        sdSeg(x, y, 0.5, 0.26, 0.5, 0.74),
        sdSeg(x, y, 0.26, 0.5, 0.74, 0.5),
      ),
  },

  // Award emblems
  'award-research': {
    bgTop: [16, 30, 50],
    bgBottom: [9, 17, 30],
    accent: [56, 189, 248],
    glyph: (x, y) =>
      Math.min(
        sdSeg(x, y, 0.5, 0.24, 0.57, 0.43),
        sdSeg(x, y, 0.57, 0.43, 0.76, 0.5),
        sdSeg(x, y, 0.76, 0.5, 0.57, 0.57),
        sdSeg(x, y, 0.57, 0.57, 0.5, 0.76),
        sdSeg(x, y, 0.5, 0.76, 0.43, 0.57),
        sdSeg(x, y, 0.43, 0.57, 0.24, 0.5),
        sdSeg(x, y, 0.24, 0.5, 0.43, 0.43),
        sdSeg(x, y, 0.43, 0.43, 0.5, 0.24),
      ),
  },
  'award-security': {
    bgTop: [14, 32, 46],
    bgBottom: [8, 18, 28],
    accent: [52, 211, 153],
    glyph: (x, y) =>
      Math.min(
        sdRing(x, y, 0.5, 0.44, 0.2),
        sdSeg(x, y, 0.41, 0.62, 0.37, 0.78),
        sdSeg(x, y, 0.59, 0.62, 0.63, 0.78),
        sdSeg(x, y, 0.43, 0.44, 0.48, 0.49),
        sdSeg(x, y, 0.48, 0.49, 0.58, 0.38),
      ),
  },
  'award-systems': {
    bgTop: [22, 30, 50],
    bgBottom: [11, 16, 28],
    accent: [251, 191, 36],
    glyph: (x, y) =>
      Math.min(
        Math.abs(sdRoundBox(x, y, 0.5, 0.5, 0.22, 0.22, 0.05)),
        sdSeg(x, y, 0.36, 0.58, 0.45, 0.46),
        sdSeg(x, y, 0.45, 0.46, 0.54, 0.53),
        sdSeg(x, y, 0.54, 0.53, 0.64, 0.38),
      ),
  },

  // Membership organization emblems
  'org-csa': {
    bgTop: [15, 29, 48],
    bgBottom: [8, 16, 28],
    accent: [56, 189, 248],
    glyph: (x, y) =>
      Math.min(
        Math.abs(sdHex(x, y, 0.5, 0.5, 0.25)),
        sdSeg(x, y, 0.38, 0.5, 0.5, 0.38),
        sdSeg(x, y, 0.5, 0.38, 0.62, 0.5),
        sdSeg(x, y, 0.62, 0.5, 0.5, 0.62),
        sdSeg(x, y, 0.5, 0.62, 0.38, 0.5),
      ),
  },
  'org-aiml': {
    bgTop: [14, 34, 46],
    bgBottom: [8, 18, 28],
    accent: [52, 211, 153],
    glyph: (x, y) =>
      Math.min(
        sdRing(x, y, 0.5, 0.5, 0.24),
        sdRing(x, y, 0.5, 0.5, 0.08),
        sdSeg(x, y, 0.5, 0.26, 0.5, 0.42),
        sdSeg(x, y, 0.5, 0.58, 0.5, 0.74),
        sdSeg(x, y, 0.26, 0.5, 0.42, 0.5),
        sdSeg(x, y, 0.58, 0.5, 0.74, 0.5),
      ),
  },
  'org-cloud': {
    bgTop: [20, 28, 48],
    bgBottom: [10, 15, 27],
    accent: [125, 211, 252],
    glyph: (x, y) =>
      Math.min(sdRing(x, y, 0.4, 0.5, 0.16), sdRing(x, y, 0.6, 0.5, 0.16)),
  },
};

fs.mkdirSync(ICON_DIR, { recursive: true });
fs.mkdirSync(ASSET_DIR, { recursive: true });

for (const [name, fn] of Object.entries(ICONS)) {
  fs.writeFileSync(
    path.join(ICON_DIR, `${name}.png`),
    renderIcon(ICON_SIZE, fn, DARK_CYAN),
  );
  fs.writeFileSync(
    path.join(ICON_DIR, `${name}-light.png`),
    renderIcon(ICON_SIZE, fn, LIGHT_ACCENT),
  );
}

for (const [name, spec] of Object.entries(EMBLEMS)) {
  fs.writeFileSync(path.join(ASSET_DIR, `${name}.png`), renderEmblem(spec));
}

console.log(
  `Generated ${Object.keys(ICONS).length * 2} dark/light credential icons and ${Object.keys(EMBLEMS).length} organization/award emblems.`,
);
