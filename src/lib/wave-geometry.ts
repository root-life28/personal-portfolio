/**
 * Shared 3D perspective dotted-wave surface math.
 * Used by both the build-time static PNG generator (scripts/generate-hero-wave.mjs)
 * and the lightweight browser Canvas 2D progressive enhancement (src/scripts/hero-wave.ts)
 * so the static fallback and animated states render the exact same topography.
 */

export interface WaveGridConfig {
  cols: number;
  rows: number;
}

export const HERO_WAVE_GRID: WaveGridConfig = {
  cols: 112,
  rows: 58,
};

/**
 * Evaluates normalized surface elevation y in [0, ~1.25] for grid coordinates
 * u in [-1, 1] (left -> right) and v in [0, 1] (near -> far) at phase `phase`.
 * Sculpted to reproduce a dramatic multi-ridge dotted-wave landscape with
 * prominent central-left peak, secondary mid-right ridge, and gentle sweeping flanks.
 */
export function evaluateWaveHeight(
  u: number,
  v: number,
  phase: number,
): number {
  const driftA = phase * 0.52;
  const driftB = phase * 0.34;

  // Primary tall central-left alpine crest (matching reference left peak)
  const dx1 = (u + 0.22) / 0.23;
  const dz1 = (v - 0.56) / 0.24;
  const ridge1 = 1.12 * Math.exp(-(dx1 * dx1 + dz1 * dz1));

  // Distinct secondary ridge crest on mid-right separated by a visible saddle
  const dx2 = (u - 0.32) / 0.24;
  const dz2 = (v - 0.42) / 0.22;
  const ridge2 = 0.78 * Math.exp(-(dx2 * dx2 + dz2 * dz2));

  // Diagonal luminous front swell sweeping from left valley toward center-right
  const sweepCenter = 0.28 + 0.22 * Math.sin(u * 2.4 + driftB * 0.6);
  const dSweep = (v - sweepCenter) / 0.14;
  const frontRibbon =
    0.34 *
    Math.exp(-(dSweep * dSweep)) *
    (0.6 + 0.4 * Math.cos((u - 0.08) * 3.1 + driftA * 0.5));

  // Subtle trailing right-edge undulation
  const dx4 = (u - 0.76) / 0.24;
  const dz4 = (v - 0.3) / 0.22;
  const ridge4 = 0.32 * Math.exp(-(dx4 * dx4 + dz4 * dz4));

  // Subtle fluid ripples
  const ripple =
    0.065 * Math.sin(u * 5.6 + v * 3.8 + driftA) +
    0.04 * Math.cos(u * 9.0 - v * 4.6 + driftB);

  const edgeX = Math.max(0, 1 - Math.pow(Math.abs(u) / 1.04, 2.8));
  const edgeZ = Math.sin(Math.min(1, Math.max(0, v)) * Math.PI);
  const envelope =
    Math.pow(edgeX, 0.75) * (0.28 + 0.72 * Math.pow(edgeZ, 0.55));

  return Math.max(
    0,
    (ridge1 + ridge2 + frontRibbon + ridge4 + 0.12 + ripple) * envelope,
  );
}

export interface ProjectedDot {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  r: number;
  g: number;
  b: number;
  intensity: number;
}

/**
 * Projects a single grid coordinate (col, row) into 2D viewport pixel space.
 */
export function projectWavePoint(
  col: number,
  row: number,
  width: number,
  height: number,
  phase: number,
  grid: WaveGridConfig = HERO_WAVE_GRID,
): ProjectedDot {
  const u = (col / (grid.cols - 1)) * 2 - 1; // -1..1
  const v = row / (grid.rows - 1); // 0 (front) .. 1 (back)

  const elevation = evaluateWaveHeight(u, v, phase);

  // Perspective camera transform (subtle elevation tilt looking across the wave)
  const depth = 1.18 + v * 1.65;
  const persp = 1.38 / depth;

  const worldX = u * 1.34;
  const worldZ = (v - 0.45) * 0.92;
  const worldY = elevation * 0.66 - 0.16;

  const screenX = width * (0.48 + worldX * persp * 0.48);
  const screenY =
    height * (0.64 - worldY * persp * 0.78 + worldZ * persp * 0.24);

  // Edge fade keeps the visualization softly integrated into the dark hero
  const fadeX = Math.max(0, 1 - Math.pow(Math.abs(u) / 1.04, 3.0));
  const fadeZ = Math.max(0, 1 - Math.pow(v, 2.3)) * Math.min(1, v * 5.6 + 0.22);
  const crestFactor = Math.min(1, elevation * 1.24);

  const intensity = Math.min(1, Math.pow(crestFactor, 1.2) * 0.96 + 0.18);
  const alpha = Math.min(0.98, fadeX * fadeZ * (0.18 + intensity * 0.92));

  // Color ramp: deep sapphire-navy in valleys -> vibrant electric blue -> bright ice-cyan crests
  const r = Math.min(255, Math.round(24 + Math.pow(crestFactor, 1.55) * 182));
  const g = Math.min(255, Math.round(122 + Math.pow(crestFactor, 1.1) * 130));
  const b = Math.min(255, Math.round(205 + Math.pow(crestFactor, 0.7) * 50));

  const baseScale = width / 840;
  const radius = Math.max(
    0.65,
    (0.74 + crestFactor * 1.05) * persp * 1.0 * baseScale,
  );

  return { x: screenX, y: screenY, radius, alpha, r, g, b, intensity };
}
