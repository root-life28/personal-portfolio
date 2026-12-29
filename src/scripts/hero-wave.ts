import { THEME_CHANGE_EVENT } from '../lib/theme.ts';
import { HERO_WAVE_GRID, projectWavePoint } from '../lib/wave-geometry.ts';

const MAX_DPR = 1.5;
const FRAME_INTERVAL_MS = 1000 / 30; // Cap at 30 fps for calm efficiency
const SQUARE_DOT_MAX_RADIUS = 0.8;

const quantize = (value: number, step: number): number =>
  Math.min(255, Math.round(value / step) * step);

function initHeroWave(): void {
  const root = document.querySelector<HTMLElement>('[data-hero-wave]');
  if (!root || root.dataset.waveInitialized === 'true') return;

  const canvas = root.querySelector<HTMLCanvasElement>('[data-wave-canvas]');
  const fallbacks = Array.from(
    root.querySelectorAll<HTMLImageElement>('[data-wave-fallback]'),
  );
  const toggleBtn = root.querySelector<HTMLButtonElement>('[data-wave-toggle]');
  if (!canvas || fallbacks.length === 0) return;

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  );

  // Respect prefers-reduced-motion: never allocate animation loop when reduced motion is active.
  if (prefersReducedMotion.matches) {
    return;
  }

  root.dataset.waveInitialized = 'true';

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let phase = 0;
  let rafId = 0;
  let lastTick = 0;
  let inViewport = true;
  let userPaused = false;

  function resize(): void {
    const rect = root!.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    width = Math.max(320, Math.round(rect.width));
    height = Math.max(200, Math.round(rect.height));
    canvas!.width = Math.round(width * dpr);
    canvas!.height = Math.round(height * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function renderFrame(): void {
    if (!ctx || width === 0 || height === 0) return;
    const isLight = document.documentElement.dataset.theme === 'light';
    ctx.clearRect(0, 0, width, height);

    // Subtle coordinate background grid
    ctx.lineWidth = 1;
    ctx.strokeStyle = isLight
      ? 'rgba(100, 116, 139, 0.085)'
      : 'rgba(148, 163, 184, 0.045)';
    const step = Math.max(36, Math.round(width / 18));
    ctx.beginPath();
    for (let x = step; x < width; x += step) {
      ctx.moveTo(x + 0.5, 24);
      ctx.lineTo(x + 0.5, height - 24);
    }
    for (let y = step; y < height; y += step) {
      ctx.moveTo(28, y + 0.5);
      ctx.lineTo(width - 28, y + 0.5);
    }
    ctx.stroke();

    // Restrained accent axis lines & upper-left crosshair tick
    const axisLeft = Math.round(width * 0.14) + 0.5;
    const axisTop = Math.round(height * 0.22) + 0.5;
    const axisBottom = Math.round(height * 0.85) + 0.5;
    const axisRight = Math.round(width * 0.92);

    ctx.strokeStyle = isLight
      ? 'rgba(3, 105, 161, 0.22)'
      : 'rgba(34, 184, 240, 0.26)';
    ctx.beginPath();
    ctx.moveTo(axisLeft, axisTop);
    ctx.lineTo(axisLeft, axisBottom);
    ctx.lineTo(axisRight, axisBottom);
    ctx.stroke();

    ctx.strokeStyle = isLight
      ? 'rgba(2, 132, 199, 0.55)'
      : 'rgba(56, 198, 250, 0.55)';
    ctx.beginPath();
    ctx.moveTo(axisLeft - 7, axisTop);
    ctx.lineTo(axisLeft + 7, axisTop);
    ctx.moveTo(axisLeft, axisTop - 7);
    ctx.lineTo(axisLeft, axisTop + 7);
    ctx.stroke();

    // Soft volumetric crest glows aligned with twin peaks
    const glow1 = ctx.createRadialGradient(
      width * 0.38,
      height * 0.42,
      0,
      width * 0.38,
      height * 0.42,
      width * 0.2,
    );
    if (isLight) {
      glow1.addColorStop(0, 'rgba(14, 165, 233, 0.14)');
      glow1.addColorStop(0.5, 'rgba(3, 105, 161, 0.06)');
      glow1.addColorStop(1, 'rgba(3, 105, 161, 0)');
    } else {
      glow1.addColorStop(0, 'rgba(34, 184, 240, 0.32)');
      glow1.addColorStop(0.5, 'rgba(14, 165, 233, 0.12)');
      glow1.addColorStop(1, 'rgba(14, 165, 233, 0)');
    }
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, width, height);

    const glow2 = ctx.createRadialGradient(
      width * 0.62,
      height * 0.5,
      0,
      width * 0.62,
      height * 0.5,
      width * 0.18,
    );
    if (isLight) {
      glow2.addColorStop(0, 'rgba(2, 132, 199, 0.11)');
      glow2.addColorStop(0.5, 'rgba(14, 165, 233, 0.05)');
      glow2.addColorStop(1, 'rgba(14, 165, 233, 0)');
    } else {
      glow2.addColorStop(0, 'rgba(56, 198, 250, 0.26)');
      glow2.addColorStop(0.5, 'rgba(34, 184, 240, 0.1)');
      glow2.addColorStop(1, 'rgba(34, 184, 240, 0)');
    }
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, width, height);

    // 3D dotted-wave landscape. Dots are grouped by near-identical colour and
    // opacity so a frame issues a few hundred fills instead of one per dot.
    const batches = new Map<string, Path2D>();
    for (let row = HERO_WAVE_GRID.rows - 1; row >= 0; row--) {
      for (let col = 0; col < HERO_WAVE_GRID.cols; col++) {
        const dot = projectWavePoint(
          col,
          row,
          width,
          height,
          phase,
          HERO_WAVE_GRID,
        );
        if (dot.alpha < 0.03) continue;
        let r = dot.r;
        let g = dot.g;
        let b = dot.b;
        let a = dot.alpha;
        if (isLight) {
          const t = Math.max(0, Math.min(1, dot.intensity));
          r = 14 - t * 11;
          g = 138 - t * 48;
          b = 212 - t * 48;
          a = Math.min(0.92, a * 0.92);
        }
        const style = `rgba(${quantize(r, 12)}, ${quantize(g, 12)}, ${quantize(b, 12)}, ${(Math.max(1, Math.round(a * 20)) / 20).toFixed(2)})`;
        let batch = batches.get(style);
        if (!batch) {
          batch = new Path2D();
          batches.set(style, batch);
        }
        if (dot.radius < SQUARE_DOT_MAX_RADIUS) {
          // At this size a square of equal area looks the same and draws faster.
          const side = dot.radius * Math.sqrt(Math.PI);
          batch.rect(dot.x - side / 2, dot.y - side / 2, side, side);
        } else {
          batch.moveTo(dot.x + dot.radius, dot.y);
          batch.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
        }
      }
    }
    for (const [style, batch] of batches) {
      ctx.fillStyle = style;
      ctx.fill(batch);
    }
  }

  function tick(now: number): void {
    if (
      !inViewport ||
      userPaused ||
      document.hidden ||
      prefersReducedMotion.matches
    ) {
      rafId = 0;
      return;
    }
    if (now - lastTick >= FRAME_INTERVAL_MS) {
      const dt =
        lastTick === 0 ? 0.033 : Math.min(0.1, (now - lastTick) / 1000);
      lastTick = now;
      phase += dt * 0.55;
      renderFrame();
    }
    rafId = window.requestAnimationFrame(tick);
  }

  function start(): void {
    if (
      rafId !== 0 ||
      userPaused ||
      !inViewport ||
      document.hidden ||
      prefersReducedMotion.matches
    ) {
      return;
    }
    lastTick = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function stop(): void {
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  resize();
  renderFrame();
  canvas.dataset.ready = 'true';
  for (const fb of fallbacks) fb.dataset.canvasActive = 'true';

  if (toggleBtn) {
    toggleBtn.hidden = false;
    toggleBtn.addEventListener('click', () => {
      userPaused = !userPaused;
      toggleBtn.setAttribute('aria-pressed', String(userPaused));
      toggleBtn.textContent = userPaused ? 'Resume wave' : 'Pause wave';
      if (userPaused) {
        stop();
      } else {
        start();
      }
    });
  }

  const resizeObserver = new ResizeObserver(() => {
    resize();
    renderFrame();
  });
  resizeObserver.observe(root);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      inViewport = entries.some((entry) => entry.isIntersecting);
      if (inViewport) start();
      else stop();
    },
    { threshold: 0.05 },
  );
  intersectionObserver.observe(root);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  prefersReducedMotion.addEventListener('change', (event) => {
    if (event.matches) {
      stop();
      canvas.dataset.ready = 'false';
      for (const fb of fallbacks) fb.dataset.canvasActive = 'false';
      if (toggleBtn) toggleBtn.hidden = true;
    }
  });

  window.addEventListener(THEME_CHANGE_EVENT, () => {
    renderFrame();
  });

  start();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHeroWave, { once: true });
} else {
  initHeroWave();
}
