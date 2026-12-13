import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Zero-dependency 4x-supersampled raster generator for Work Experience
 * sidebar and timeline card technical icons under src/assets/icons/experience/
 * (zero SVG under SEC-001).
 */

const OUTPUT_DIR = path.resolve(process.cwd(), 'src/assets/icons/experience');
const SIZE = 96;
const SS = 4;
const CYAN: [number, number, number] = [56, 189, 248]; // #38BDF8
const LIGHT_CYAN: [number, number, number] = [186, 230, 253]; // #BAE6FD
const LIGHT_MODE_ACCENT: [number, number, number] = [3, 105, 161]; // #0369A1
const LIGHT_MODE_CHECK: [number, number, number] = [2, 132, 199]; // #0284C7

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
    Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay || 1)),
  );
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function sdBox(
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

function sdCircle(
  px: number,
  py: number,
  cx: number,
  cy: number,
  r: number,
): number {
  return Math.hypot(px - cx, py - cy) - r;
}

function renderIcon(
  alphaFn: (x: number, y: number) => number,
  color: [number, number, number] = CYAN,
): Buffer {
  const out = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      let acc = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const u = (x + (sx + 0.5) / SS) / SIZE;
          const v = (y + (sy + 0.5) / SS) / SIZE;
          acc += Math.max(0, Math.min(1, alphaFn(u, v)));
        }
      }
      const a = acc / (SS * SS);
      const idx = (y * SIZE + x) * 4;
      out[idx] = color[0];
      out[idx + 1] = color[1];
      out[idx + 2] = color[2];
      out[idx + 3] = Math.round(a * 255);
    }
  }
  return encodePng(SIZE, SIZE, out);
}

function stroke(dist: number, halfWidth = 0.036): number {
  const d = Math.abs(dist) - halfWidth;
  return Math.max(0, Math.min(1, 0.5 - d * 120));
}

function fill(dist: number): number {
  return Math.max(0, Math.min(1, 0.5 - dist * 120));
}

// 1. Glance chart: ascending three-bar column icon
const iconGlanceChart = (x: number, y: number) => {
  const b1 = fill(sdBox(x, y, 0.24, 0.66, 0.075, 0.16, 0.02));
  const b2 = fill(sdBox(x, y, 0.5, 0.52, 0.075, 0.3, 0.02));
  const b3 = fill(sdBox(x, y, 0.76, 0.38, 0.075, 0.44, 0.02));
  return Math.max(b1, b2, b3);
};

// 2. Duration / professional experience: person silhouette with accent badge
const iconDurationBadge = (x: number, y: number) => {
  const head = stroke(sdCircle(x, y, 0.44, 0.34, 0.12), 0.035);
  const shoulders =
    y < 0.75
      ? stroke(sdCircle(x, y, 0.44, 0.84, 0.28), 0.035) *
        (y > 0.54 ? 1 : 0) *
        (x > 0.16 && x < 0.72 ? 1 : 0)
      : 0;
  const baseLine = stroke(sdSeg(x, y, 0.18, 0.74, 0.7, 0.74), 0.032);
  const starV = stroke(sdSeg(x, y, 0.78, 0.22, 0.78, 0.38), 0.028);
  const starH = stroke(sdSeg(x, y, 0.7, 0.3, 0.86, 0.3), 0.028);
  return Math.max(head, shoulders, baseLine, starV, starH);
};

// 3. Organizations: clean briefcase / building emblem
const iconOrganization = (x: number, y: number) => {
  const body = stroke(sdBox(x, y, 0.5, 0.58, 0.32, 0.22, 0.05), 0.034);
  const handle =
    y < 0.37 ? stroke(sdBox(x, y, 0.5, 0.32, 0.12, 0.09, 0.035), 0.032) : 0;
  const clasp = stroke(sdSeg(x, y, 0.18, 0.54, 0.82, 0.54), 0.026);
  const pin = fill(sdCircle(x, y, 0.5, 0.54, 0.042));
  return Math.max(body, handle, clasp, pin);
};

// 4. Projects metric: ascending bar chart inside technical frame
const iconProjectsMetric = (x: number, y: number) => {
  const axisV = stroke(sdSeg(x, y, 0.2, 0.22, 0.2, 0.78), 0.032);
  const axisH = stroke(sdSeg(x, y, 0.2, 0.78, 0.82, 0.78), 0.032);
  const b1 = stroke(sdSeg(x, y, 0.36, 0.76, 0.36, 0.56), 0.042);
  const b2 = stroke(sdSeg(x, y, 0.54, 0.76, 0.54, 0.42), 0.042);
  const b3 = stroke(sdSeg(x, y, 0.72, 0.76, 0.72, 0.28), 0.042);
  return Math.max(axisV, axisH, b1, b2, b3);
};

// 5. Core areas: crisp isometric stacked layers
const iconCoreAreas = (x: number, y: number) => {
  const t1 = stroke(sdSeg(x, y, 0.5, 0.16, 0.84, 0.34), 0.034);
  const t2 = stroke(sdSeg(x, y, 0.84, 0.34, 0.5, 0.52), 0.034);
  const t3 = stroke(sdSeg(x, y, 0.5, 0.52, 0.16, 0.34), 0.034);
  const t4 = stroke(sdSeg(x, y, 0.16, 0.34, 0.5, 0.16), 0.034);
  const m1 = stroke(sdSeg(x, y, 0.16, 0.52, 0.5, 0.7), 0.032);
  const m2 = stroke(sdSeg(x, y, 0.5, 0.7, 0.84, 0.52), 0.032);
  const b1 = stroke(sdSeg(x, y, 0.16, 0.68, 0.5, 0.86), 0.032);
  const b2 = stroke(sdSeg(x, y, 0.5, 0.86, 0.84, 0.68), 0.032);
  return Math.max(t1, t2, t3, t4, m1, m2, b1, b2);
};

// 6. Key Responsibilities: precision target reticle with arrow
const iconResponsibilities = (x: number, y: number) => {
  const outer = stroke(sdCircle(x, y, 0.46, 0.54, 0.3), 0.034);
  const inner = stroke(sdCircle(x, y, 0.46, 0.54, 0.16), 0.03);
  const dot = fill(sdCircle(x, y, 0.46, 0.54, 0.055));
  const shaft = stroke(sdSeg(x, y, 0.48, 0.52, 0.82, 0.18), 0.03);
  const tip1 = stroke(sdSeg(x, y, 0.82, 0.18, 0.66, 0.18), 0.028);
  const tip2 = stroke(sdSeg(x, y, 0.82, 0.18, 0.82, 0.34), 0.028);
  return Math.max(outer, inner, dot, shaft, tip1, tip2);
};

// 7. Key Achievements: crisp minimalist trophy cup
const iconAchievements = (x: number, y: number) => {
  const cupTop = stroke(sdSeg(x, y, 0.28, 0.2, 0.72, 0.2), 0.034);
  const cupL = stroke(sdSeg(x, y, 0.28, 0.2, 0.34, 0.48), 0.034);
  const cupR = stroke(sdSeg(x, y, 0.72, 0.2, 0.66, 0.48), 0.034);
  const cupBot = stroke(sdSeg(x, y, 0.34, 0.48, 0.66, 0.48), 0.034);
  const handleL = x < 0.3 ? stroke(sdCircle(x, y, 0.27, 0.34, 0.11), 0.028) : 0;
  const handleR = x > 0.7 ? stroke(sdCircle(x, y, 0.73, 0.34, 0.11), 0.028) : 0;
  const stem = stroke(sdSeg(x, y, 0.5, 0.48, 0.5, 0.74), 0.036);
  const base = stroke(sdSeg(x, y, 0.32, 0.78, 0.68, 0.78), 0.038);
  return Math.max(cupTop, cupL, cupR, cupBot, handleL, handleR, stem, base);
};

// 8. Checkmark: crisp light-cyan tick for Key Achievements bullets
const iconCheckmark = (x: number, y: number) => {
  const s1 = stroke(sdSeg(x, y, 0.18, 0.54, 0.4, 0.76), 0.052);
  const s2 = stroke(sdSeg(x, y, 0.4, 0.76, 0.84, 0.26), 0.052);
  return Math.max(s1, s2);
};

// 9. Code brackets </> for Technical Highlights
const iconCodeBrackets = (x: number, y: number) => {
  const l1 = stroke(sdSeg(x, y, 0.3, 0.3, 0.12, 0.5), 0.038);
  const l2 = stroke(sdSeg(x, y, 0.12, 0.5, 0.3, 0.7), 0.038);
  const r1 = stroke(sdSeg(x, y, 0.7, 0.3, 0.88, 0.5), 0.038);
  const r2 = stroke(sdSeg(x, y, 0.88, 0.5, 0.7, 0.7), 0.038);
  const slash = stroke(sdSeg(x, y, 0.57, 0.24, 0.43, 0.76), 0.034);
  return Math.max(l1, l2, r1, r2, slash);
};

function main(): void {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const icons: Record<
    string,
    { fn: (x: number, y: number) => number; color?: [number, number, number] }
  > = {
    'glance-chart.png': { fn: iconGlanceChart },
    'duration-badge.png': { fn: iconDurationBadge },
    'organization.png': { fn: iconOrganization },
    'projects-metric.png': { fn: iconProjectsMetric },
    'core-areas.png': { fn: iconCoreAreas },
    'responsibilities.png': { fn: iconResponsibilities },
    'achievements.png': { fn: iconAchievements },
    'checkmark.png': { fn: iconCheckmark, color: LIGHT_CYAN },
    'code-brackets.png': { fn: iconCodeBrackets },
  };
  for (const [name, spec] of Object.entries(icons)) {
    const darkBuf = renderIcon(spec.fn, spec.color ?? CYAN);
    const darkOut = path.join(OUTPUT_DIR, name);
    fs.writeFileSync(darkOut, darkBuf);

    const lightColor =
      name === 'checkmark.png' ? LIGHT_MODE_CHECK : LIGHT_MODE_ACCENT;
    const lightBuf = renderIcon(spec.fn, lightColor);
    const lightOut = path.join(
      OUTPUT_DIR,
      name.replace(/\.png$/, '-light.png'),
    );
    fs.writeFileSync(lightOut, lightBuf);

    console.log(
      `Generated ${path.relative(process.cwd(), darkOut)} & ${path.basename(lightOut)}`,
    );
  }
}

main();
