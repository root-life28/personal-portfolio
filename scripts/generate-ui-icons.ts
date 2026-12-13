import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Zero-dependency 4x-supersampled raster generator for crisp publication metadata
 * and action UI icons under src/assets/icons/ui/ (zero SVG processing under SEC-001).
 */

const OUTPUT_DIR = path.resolve(process.cwd(), 'src/assets/icons/ui');
const SIZE = 96;
const SS = 4; // 384x384 supersampled grid -> sharp anti-aliased 96x96 PNGs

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

function sdSegment(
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

function sdRoundedBox(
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

function renderIcon(
  color: [number, number, number],
  evalSample: (x: number, y: number) => boolean,
): Buffer {
  const rgba = new Uint8Array(SIZE * SIZE * 4);
  const scale = 24 / (SIZE * SS); // Normalized 24x24 icon coordinate space
  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      let hits = 0;
      for (let sy = 0; sy < SS; sy++) {
        const ny = (py * SS + sy + 0.5) * scale;
        for (let sx = 0; sx < SS; sx++) {
          const nx = (px * SS + sx + 0.5) * scale;
          if (evalSample(nx, ny)) hits++;
        }
      }
      const alpha = Math.round((hits / (SS * SS)) * 255);
      const o = (py * SIZE + px) * 4;
      rgba[o] = color[0];
      rgba[o + 1] = color[1];
      rgba[o + 2] = color[2];
      rgba[o + 3] = alpha;
    }
  }
  return encodePng(SIZE, SIZE, rgba);
}

/**
 * 1. Recognizable academic citation double-quote mark (❝) in electric cyan.
 */
function renderCitationIcon(
  color: [number, number, number] = [56, 189, 248],
): Buffer {
  const quoteMark = (x: number, y: number, ox: number): boolean => {
    // Crisp Lucide-style opening quotation mark: rounded lower square + clean curved upper stem
    const lowerBox = sdRoundedBox(x, y, ox + 3.4, 15.2, 3.0, 3.0, 1.35) <= 0;
    // Smooth sweeping upper stem arching from left side up and right
    const stem =
      sdSegment(x, y, ox + 1.35, 13.8, ox + 1.9, 10.0) <= 1.25 ||
      sdSegment(x, y, ox + 1.9, 10.0, ox + 4.9, 7.2) <= 1.25;
    return lowerBox || stem;
  };
  return renderIcon(
    color,
    (x, y) => quoteMark(x, y, 2.2) || quoteMark(x, y, 12.6),
  );
}

/**
 * 2. Recognizable folded-corner document icon for DOI lines in crisp slate-blue.
 */
function renderDocumentIcon(
  color: [number, number, number] = [148, 163, 184],
): Buffer {
  return renderIcon(color, (x, y) => {
    const stroke = 1.05;
    // Outer page outline (4.5..19.5, 2.5..21.5) with top-right fold corner (14.5,2.5 -> 19.5,7.5)
    const left = sdSegment(x, y, 5, 3, 5, 21) <= stroke;
    const bottom = sdSegment(x, y, 5, 21, 19, 21) <= stroke;
    const right = sdSegment(x, y, 19, 8, 19, 21) <= stroke;
    const top = sdSegment(x, y, 5, 3, 14, 3) <= stroke;
    const diag = sdSegment(x, y, 14, 3, 19, 8) <= stroke;
    const foldV = sdSegment(x, y, 14, 3, 14, 8) <= stroke * 0.9;
    const foldH = sdSegment(x, y, 14, 8, 19, 8) <= stroke * 0.9;
    // Two interior text lines
    const line1 = sdSegment(x, y, 8.5, 12.5, 15.5, 12.5) <= stroke * 0.9;
    const line2 = sdSegment(x, y, 8.5, 16.5, 14.2, 16.5) <= stroke * 0.9;
    return (
      left || bottom || right || top || diag || foldV || foldH || line1 || line2
    );
  });
}

/**
 * 3. Recognizable external-link open-box + diagonal arrow icon in electric cyan.
 */
function renderExternalLinkIcon(
  color: [number, number, number] = [34, 184, 240],
): Buffer {
  return renderIcon(color, (x, y) => {
    const stroke = 1.15;
    // Open box on left/bottom/partial-top/partial-right
    const left = sdSegment(x, y, 4.5, 6.5, 4.5, 19.5) <= stroke;
    const bottom = sdSegment(x, y, 4.5, 19.5, 17.5, 19.5) <= stroke;
    const topLeft = sdSegment(x, y, 4.5, 6.5, 11.2, 6.5) <= stroke;
    const rightBot = sdSegment(x, y, 17.5, 12.8, 17.5, 19.5) <= stroke;
    // Diagonal arrow pointing out top-right
    const shaft = sdSegment(x, y, 10.5, 13.5, 19.5, 4.5) <= stroke;
    const headH = sdSegment(x, y, 14.0, 4.5, 19.5, 4.5) <= stroke;
    const headV = sdSegment(x, y, 19.5, 4.5, 19.5, 10.0) <= stroke;
    return left || bottom || topLeft || rightBot || shaft || headH || headV;
  });
}

/**
 * 4. Recognizable overlapping dual-sheet clipboard/copy icon in crisp slate-white.
 */
function renderCopyIcon(
  color: [number, number, number] = [203, 213, 225],
): Buffer {
  return renderIcon(color, (x, y) => {
    const stroke = 1.05;
    // Front rounded sheet (9..20, 8..20.5)
    const frontSdf = sdRoundedBox(x, y, 14.5, 14.25, 5.5, 6.25, 1.8);
    const frontOutline = Math.abs(frontSdf) <= stroke;
    // Back offset sheet (4..15, 3.5..16) clipped outside front sheet interior
    const backSdf = sdRoundedBox(x, y, 9.5, 9.75, 5.5, 6.25, 1.8);
    const backOutline = Math.abs(backSdf) <= stroke && frontSdf > 1.2;
    return frontOutline || backOutline;
  });
}

function main(): void {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const lightAccent: [number, number, number] = [3, 105, 161]; // #0369A1
  const lightSlate: [number, number, number] = [51, 65, 85]; // #334155
  const icons: Record<string, Buffer> = {
    'citation.png': renderCitationIcon(),
    'citation-light.png': renderCitationIcon(lightAccent),
    'document.png': renderDocumentIcon(),
    'document-light.png': renderDocumentIcon(lightSlate),
    'external-link.png': renderExternalLinkIcon(),
    'external-link-light.png': renderExternalLinkIcon(lightAccent),
    'copy.png': renderCopyIcon(),
    'copy-light.png': renderCopyIcon(lightSlate),
  };
  for (const [name, buf] of Object.entries(icons)) {
    const outPath = path.join(OUTPUT_DIR, name);
    fs.writeFileSync(outPath, buf);
    console.log(
      `Generated ${path.relative(process.cwd(), outPath)} (${(buf.length / 1024).toFixed(1)} KB, ${SIZE}x${SIZE})`,
    );
  }
}

main();
