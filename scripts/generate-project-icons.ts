import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Zero-dependency 4x-supersampled raster generator for all 12 technical project
 * category and architecture icons under src/assets/icons/projects/ (zero SVG).
 */

const OUTPUT_DIR = path.resolve(process.cwd(), 'src/assets/icons/projects');
const SIZE = 96;
const SS = 4; // 384x384 supersampled grid -> sharp anti-aliased 96x96 PNGs
const CYAN: [number, number, number] = [56, 189, 248]; // #38BDF8 on dark mode
const LIGHT_ACCENT: [number, number, number] = [3, 105, 161]; // #0369A1 on light mode
let activeRgb: [number, number, number] = CYAN;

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

function renderIcon(evalFn: (x: number, y: number) => boolean): Buffer {
  const rgba = new Uint8Array(SIZE * SIZE * 4);
  const scale = 24 / (SIZE * SS);
  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      let hits = 0;
      for (let sy = 0; sy < SS; sy++) {
        const ny = (py * SS + sy + 0.5) * scale;
        for (let sx = 0; sx < SS; sx++) {
          const nx = (px * SS + sx + 0.5) * scale;
          if (evalFn(nx, ny)) hits++;
        }
      }
      const o = (py * SIZE + px) * 4;
      rgba[o] = activeRgb[0];
      rgba[o + 1] = activeRgb[1];
      rgba[o + 2] = activeRgb[2];
      rgba[o + 3] = Math.round((hits / (SS * SS)) * 255);
    }
  }
  return encodePng(SIZE, SIZE, rgba);
}

/** Crisp volumetric cloud outline (SDF union of 3 lobes + flat base) */
function renderCloud(): Buffer {
  const cloudSdf = (x: number, y: number): number => {
    const c1 = sdCircle(x, y, 7.6, 13.8, 4.1);
    const c2 = sdCircle(x, y, 12.2, 10.6, 4.9);
    const c3 = sdCircle(x, y, 16.8, 14.0, 3.8);
    const base = sdBox(x, y, 12.2, 15.6, 5.2, 2.3, 0.8);
    return Math.min(c1, c2, c3, base);
  };
  return renderIcon((x, y) => Math.abs(cloudSdf(x, y)) <= 0.95);
}

/** AI / ML neural nodes & edges */
function renderNodes(): Buffer {
  const s = 0.78;
  const pts: [number, number][] = [
    [5.6, 7.2],
    [18.4, 7.2],
    [12, 18.4],
    [12, 11.4],
  ];
  return renderIcon((x, y) => {
    const e1 = sdSeg(x, y, 5.6, 7.2, 18.4, 7.2) <= s;
    const e2 = sdSeg(x, y, 5.6, 7.2, 12, 18.4) <= s;
    const e3 = sdSeg(x, y, 18.4, 7.2, 12, 18.4) <= s;
    const e4 = sdSeg(x, y, 12, 11.4, 5.6, 7.2) <= s * 0.85;
    const e5 = sdSeg(x, y, 12, 11.4, 18.4, 7.2) <= s * 0.85;
    const e6 = sdSeg(x, y, 12, 11.4, 12, 18.4) <= s * 0.85;
    let inHole = false;
    let onRing = false;
    for (const [cx, cy] of pts) {
      const d = Math.hypot(x - cx, y - cy);
      if (d < 1.35) inHole = true;
      if (d >= 1.35 && d <= 2.65) onRing = true;
    }
    return onRing || (!inHole && (e1 || e2 || e3 || e4 || e5 || e6));
  });
}

/** Cybersecurity shield with inner checkmark */
function renderShield(): Buffer {
  const shieldSdf = (x: number, y: number): number => {
    const dx = Math.abs(x - 12);
    const dy = y - 12;
    const topY = -8.4 + dx * dx * 0.025;
    const widthAtY =
      dy < 0.8
        ? 7.6 - Math.max(0, dy + 4) * 0.08
        : Math.max(
            0,
            7.3 * (1 - Math.pow(Math.min(1, (dy - 0.8) / 8.8), 1.75)),
          );
    return Math.max(topY - dy, dx - widthAtY, dy - 9.8);
  };
  return renderIcon((x, y) => {
    const rim = Math.abs(shieldSdf(x, y)) <= 0.95;
    const chk1 = sdSeg(x, y, 8.8, 12.2, 11.1, 14.5) <= 0.95;
    const chk2 = sdSeg(x, y, 11.1, 14.5, 15.6, 9.8) <= 0.95;
    return rim || chk1 || chk2;
  });
}

/** Quantitative / Analytics rising bar chart + axis */
function renderChart(): Buffer {
  return renderIcon((x, y) => {
    const axis =
      sdSeg(x, y, 4.2, 19.5, 19.8, 19.5) <= 0.9 ||
      sdSeg(x, y, 4.2, 4.5, 4.2, 19.5) <= 0.9;
    const b1 = sdBox(x, y, 8.0, 15.5, 1.35, 3.0, 0.5) <= 0;
    const b2 = sdBox(x, y, 12.5, 13.0, 1.35, 5.5, 0.5) <= 0;
    const b3 = sdBox(x, y, 17.0, 10.0, 1.35, 8.5, 0.5) <= 0;
    return axis || b1 || b2 || b3;
  });
}

/** ML / AI Processor Chip with pins */
function renderChip(): Buffer {
  return renderIcon((x, y) => {
    const outer = Math.abs(sdBox(x, y, 12, 12, 5.4, 5.4, 1.4)) <= 0.92;
    const inner = Math.abs(sdBox(x, y, 12, 12, 2.3, 2.3, 0.5)) <= 0.82;
    let pins = false;
    for (const p of [9.5, 12, 14.5]) {
      if (
        sdSeg(x, y, p, 3.6, p, 6.2) <= 0.8 ||
        sdSeg(x, y, p, 17.8, p, 20.4) <= 0.8 ||
        sdSeg(x, y, 3.6, p, 6.2, p) <= 0.8 ||
        sdSeg(x, y, 17.8, p, 20.4, p) <= 0.8
      ) {
        pins = true;
      }
    }
    return outer || inner || pins;
  });
}

/** Stacked Data Pipeline Layers */
function renderLayers(): Buffer {
  const s = 0.88;
  return renderIcon((x, y) => {
    // Top diamond
    const t1 = sdSeg(x, y, 12, 4.2, 20, 8.5) <= s;
    const t2 = sdSeg(x, y, 20, 8.5, 12, 12.8) <= s;
    const t3 = sdSeg(x, y, 12, 12.8, 4, 8.5) <= s;
    const t4 = sdSeg(x, y, 4, 8.5, 12, 4.2) <= s;
    // Middle chevron
    const m1 = sdSeg(x, y, 4, 12.5, 12, 16.6) <= s;
    const m2 = sdSeg(x, y, 12, 16.6, 20, 12.5) <= s;
    // Bottom chevron
    const b1 = sdSeg(x, y, 4, 16.2, 12, 20.2) <= s;
    const b2 = sdSeg(x, y, 12, 20.2, 20, 16.2) <= s;
    return t1 || t2 || t3 || t4 || m1 || m2 || b1 || b2;
  });
}

/** Security Padlock */
function renderLock(): Buffer {
  return renderIcon((x, y) => {
    const body = Math.abs(sdBox(x, y, 12, 15.2, 6.2, 4.6, 1.5)) <= 0.92;
    const archDist = Math.abs(Math.hypot(x - 12, y - 8.8) - 3.6);
    const arch =
      y <= 8.8
        ? archDist <= 0.92
        : y <= 10.6 &&
          (Math.abs(x - 8.4) <= 0.92 || Math.abs(x - 15.6) <= 0.92);
    const keyhole =
      sdCircle(x, y, 12, 14.8, 1.15) <= 0 ||
      sdSeg(x, y, 12, 15.2, 12, 17.0) <= 0.7;
    return body || arch || keyhole;
  });
}

/** Database Cylinder */
function renderDatabase(): Buffer {
  const ellipseSdf = (x: number, y: number, cy: number): number => {
    const nx = (x - 12) / 6.8;
    const ny = (y - cy) / 2.6;
    return (Math.hypot(nx, ny) - 1) * 3.8;
  };
  return renderIcon((x, y) => {
    const topOval = Math.abs(ellipseSdf(x, y, 6.8)) <= 0.9;
    const midArc = y >= 12.0 && Math.abs(ellipseSdf(x, y, 12.0)) <= 0.88;
    const botArc = y >= 17.2 && Math.abs(ellipseSdf(x, y, 17.2)) <= 0.9;
    const sides =
      y >= 6.8 &&
      y <= 17.2 &&
      (Math.abs(x - 5.2) <= 0.9 || Math.abs(x - 18.8) <= 0.9);
    return topOval || midArc || botArc || sides;
  });
}

/** Monitoring ECG Pulse Waveform */
function renderPulse(): Buffer {
  const s = 0.95;
  return renderIcon((x, y) => {
    return (
      sdSeg(x, y, 3.2, 12.5, 7.4, 12.5) <= s ||
      sdSeg(x, y, 7.4, 12.5, 9.8, 6.2) <= s ||
      sdSeg(x, y, 9.8, 6.2, 13.4, 18.2) <= s ||
      sdSeg(x, y, 13.4, 18.2, 16.0, 12.5) <= s ||
      sdSeg(x, y, 16.0, 12.5, 20.8, 12.5) <= s
    );
  });
}

/** Alerts Notification Bell */
function renderBell(): Buffer {
  return renderIcon((x, y) => {
    const domeDist = Math.abs(Math.hypot(x - 12, y - 10.6) - 5.0);
    const dome = y <= 10.6 && domeDist <= 0.92;
    const leftWall = sdSeg(x, y, 7.0, 10.6, 5.4, 16.6) <= 0.92;
    const rightWall = sdSeg(x, y, 17.0, 10.6, 18.6, 16.6) <= 0.92;
    const base = sdSeg(x, y, 4.6, 16.6, 19.4, 16.6) <= 0.92;
    const clapper =
      y >= 17.2 && Math.abs(Math.hypot(x - 12, y - 17.2) - 2.1) <= 0.9;
    const topKnob = sdCircle(x, y, 12, 4.6, 1.0) <= 0;
    return dome || leftWall || rightWall || base || clapper || topKnob;
  });
}

/** Cog / Method Processing */
function renderCog(): Buffer {
  return renderIcon((x, y) => {
    const r = Math.hypot(x - 12, y - 12);
    const angle = Math.atan2(y - 12, x - 12);
    const tooth = Math.cos(angle * 8) > 0.35 ? 1.8 : 0;
    const outer = Math.abs(r - (6.4 + tooth * 0.55)) <= 0.95;
    const inner = Math.abs(r - 2.7) <= 0.85;
    return outer || inner;
  });
}

/** Dashboard / Monitor Display */
function renderCube(): Buffer {
  return renderIcon((x, y) => {
    const screen = Math.abs(sdBox(x, y, 12, 10.2, 7.6, 5.4, 1.4)) <= 0.92;
    const stand = sdSeg(x, y, 12, 15.6, 12, 19.2) <= 0.95;
    const foot = sdSeg(x, y, 8.2, 19.4, 15.8, 19.4) <= 0.95;
    // Mini dashboard telemetry bar inside monitor
    const bar1 = sdBox(x, y, 8.6, 11.4, 1.0, 1.8, 0.3) <= 0;
    const bar2 = sdBox(x, y, 11.8, 10.4, 1.0, 2.8, 0.3) <= 0;
    const bar3 = sdBox(x, y, 15.0, 9.6, 1.0, 3.6, 0.3) <= 0;
    return screen || stand || foot || bar1 || bar2 || bar3;
  });
}

function main(): void {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const icons: Record<string, () => Buffer> = {
    cloud: renderCloud,
    nodes: renderNodes,
    shield: renderShield,
    chart: renderChart,
    chip: renderChip,
    layers: renderLayers,
    lock: renderLock,
    database: renderDatabase,
    pulse: renderPulse,
    bell: renderBell,
    cog: renderCog,
    cube: renderCube,
  };
  for (const [name, fn] of Object.entries(icons)) {
    activeRgb = CYAN;
    const darkBuf = fn();
    const darkPath = path.join(OUTPUT_DIR, `${name}.png`);
    fs.writeFileSync(darkPath, darkBuf);

    activeRgb = LIGHT_ACCENT;
    const lightBuf = fn();
    const lightPath = path.join(OUTPUT_DIR, `${name}-light.png`);
    fs.writeFileSync(lightPath, lightBuf);

    console.log(
      `Generated ${path.relative(process.cwd(), darkPath)} & ${path.basename(lightPath)}`,
    );
  }
}

main();
