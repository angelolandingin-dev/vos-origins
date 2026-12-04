import { useEffect, useRef } from 'react';
import { CircleOff, Snowflake, Sparkles } from 'lucide-react';

import { useSeasonalEffects, type SeasonalMode } from '../app/seasonal';
import { cx } from './ui/cx';

const OPTIONS: Array<{ value: SeasonalMode; label: string; icon: typeof Sparkles }> = [
  { value: 'auto', label: 'Auto (Dec)', icon: Sparkles },
  { value: 'on', label: 'On', icon: Snowflake },
  { value: 'off', label: 'Off', icon: CircleOff },
];

export function SeasonalControl() {
  const { mode, setMode } = useSeasonalEffects();

  return (
    <div
      role="radiogroup"
      aria-label="Seasonal effects"
      className="inline-flex items-center gap-0.5 rounded-md border border-line-strong bg-surface p-0.5"
    >
      {OPTIONS.map((option) => {
        const Icon = option.icon;
        const selected = mode === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`Seasonal effects ${option.label}`}
            title={`Seasonal effects: ${option.label}`}
            onClick={() => setMode(option.value)}
            className={cx(
              'inline-flex h-[21px] items-center gap-1.5 rounded-[3px] px-2 text-[11px] font-medium transition-colors',
              selected ? 'bg-selection text-fg' : 'text-muted hover:bg-hover hover:text-fg',
            )}
          >
            <Icon className="h-3 w-3" aria-hidden="true" />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

const BULB_PALETTE = [
  { color: '#fde68a', glow: 'rgba(253, 230, 138, 0.55)' }, // warm ivory
  { color: '#93c5fd', glow: 'rgba(147, 197, 253, 0.5)' }, // frost blue
  { color: '#fca5a5', glow: 'rgba(252, 165, 165, 0.5)' }, // soft red
  { color: '#6ee7b7', glow: 'rgba(110, 231, 183, 0.45)' }, // pine mint
  { color: '#fcd34d', glow: 'rgba(252, 211, 77, 0.55)' }, // soft gold
];

const SEGMENT_WIDTH = 160;
const SEGMENT_COUNT = 20; // covers up to 3200px wide displays seamlessly
const BULBS_PER_SEGMENT = [
  { x: 24, y: 5.5, angle: 8 },
  { x: 60, y: 8.5, angle: 3 },
  { x: 98, y: 8.5, angle: -3 },
  { x: 136, y: 5.5, angle: -8 },
];

export function HolidayLights() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-full z-20 h-[15px] overflow-hidden select-none"
    >
      <svg
        width={SEGMENT_WIDTH * SEGMENT_COUNT}
        height="15"
        viewBox={`0 0 ${SEGMENT_WIDTH * SEGMENT_COUNT} 15`}
        className="block h-[15px]"
      >
        {Array.from({ length: SEGMENT_COUNT }, (_, segIndex) => {
          const offset = segIndex * SEGMENT_WIDTH;
          return (
            <g key={segIndex} transform={`translate(${offset}, 0)`}>
              <path
                d={`M 0 1 Q ${SEGMENT_WIDTH / 2} 11 ${SEGMENT_WIDTH} 1`}
                fill="none"
                stroke="currentColor"
                strokeWidth="0.9"
                className="text-muted/45"
              />
              {BULBS_PER_SEGMENT.map((bulb, bulbIndex) => {
                const paletteIndex =
                  (segIndex * BULBS_PER_SEGMENT.length + bulbIndex) % BULB_PALETTE.length;
                const palette = BULB_PALETTE[paletteIndex] ?? {
                  color: '#fde68a',
                  glow: 'rgba(253, 230, 138, 0.55)',
                };
                const delayMs = ((segIndex * 3 + bulbIndex * 7) % 11) * 380;
                return (
                  <g
                    key={bulbIndex}
                    transform={`translate(${bulb.x}, ${bulb.y}) rotate(${bulb.angle})`}
                  >
                    <rect
                      x="-1.1"
                      y="-1"
                      width="2.2"
                      height="2"
                      rx="0.5"
                      fill="currentColor"
                      className="text-muted/65"
                    />
                    <ellipse
                      cx="0"
                      cy="3.2"
                      rx="1.9"
                      ry="2.7"
                      fill={palette.color}
                      className="holiday-bulb"
                      style={{
                        animationDelay: `${delayMs}ms`,
                        filter: `drop-shadow(0 0 3px ${palette.glow})`,
                      }}
                    />
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface Flake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  opacity: number;
}

export function SnowfallCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const BUCKET_PX = 8;
    const MAX_PILE = 10;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let flakes: Flake[] = [];
    let pile = new Float32Array(Math.ceil(width / BUCKET_PX) + 1);
    let groundY = height;
    let lastGroundCheck = 0;
    let rafId = 0;
    let lastTime = performance.now();

    // Taper smoothly to 0 at the left/right window edges so there are no sharp vertical cliffs.
    const edgeTaper = (i: number, len: number) => {
      const dist = Math.min(i, len - 1 - i);
      const t = Math.min(1, dist / 4);
      return t * t * (3 - 2 * t);
    };

    const floorAt = (i: number, len: number) => {
      const wave =
        Math.sin(i * 0.14) * 0.8 + Math.sin(i * 0.29 + 1.4) * 0.5 + Math.cos(i * 0.08 + 0.6) * 0.4;
      return Math.max(0.2, 1.1 + wave) * edgeTaper(i, len);
    };

    const ceilingAt = (i: number, len: number) => {
      const wave = Math.sin(i * 0.12) * 2.1 + Math.cos(i * 0.27 + 0.9) * 1.2;
      return Math.min(MAX_PILE, Math.max(4.5, 7.2 + wave)) * edgeTaper(i, len);
    };

    const measureGroundY = () => {
      const footer = document.querySelector<HTMLElement>('main footer');
      if (footer) {
        const rect = footer.getBoundingClientRect();
        if (rect.height > 0 && rect.top > 120 && rect.top <= height) {
          return Math.round(rect.top);
        }
      }
      return height;
    };

    const seedPile = (arr: Float32Array) => {
      for (let i = 0; i < arr.length; i++) {
        // Low, wavy initial snow base (0–3px) that builds up softly as flakes land.
        const rolling =
          Math.sin(i * 0.14) * 1.1 +
          Math.sin(i * 0.29 + 1.4) * 0.65 +
          Math.cos(i * 0.08 + 0.6) * 0.45;
        const raw = Math.min(3.0, Math.max(0, 1.4 + rolling)) * edgeTaper(i, arr.length);
        arr[i] = Math.min(ceilingAt(i, arr.length), raw);
      }
    };

    const createFlake = (randomY: boolean): Flake => {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * Math.max(100, groundY) : -8 - Math.random() * 24,
        r: 1.2 + depth * 2.2,
        speedY: 16 + depth * 26,
        driftAmp: 6 + depth * 12,
        driftFreq: 0.4 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.26 + depth * 0.48,
      };
    };

    const depositSnow = (x: number, radius: number) => {
      const center = Math.round(x / BUCKET_PX);
      const amount = 0.42 + radius * 0.24;
      const spread = [0.15, 0.45, 0.8, 1.0, 0.8, 0.45, 0.15];
      for (let offset = -3; offset <= 3; offset++) {
        const idx = center + offset;
        if (idx < 0 || idx >= pile.length) continue;
        const w = spread[offset + 3] ?? 0;
        const next = (pile[idx] ?? 0) + amount * w * edgeTaper(idx, pile.length);
        pile[idx] = Math.min(ceilingAt(idx, pile.length), next);
      }
      // Three gentle smoothing passes keep curves broad and pillowy.
      for (let pass = 0; pass < 3; pass++) {
        for (let offset = -4; offset <= 4; offset++) {
          const idx = center + offset;
          if (idx <= 0 || idx >= pile.length - 1) continue;
          const left = pile[idx - 1] ?? 0;
          const mid = pile[idx] ?? 0;
          const right = pile[idx + 1] ?? 0;
          pile[idx] = Math.min(ceilingAt(idx, pile.length), mid * 0.56 + (left + right) * 0.22);
        }
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      groundY = measureGroundY();
      const nextLen = Math.ceil(width / BUCKET_PX) + 1;
      if (pile.length !== nextLen) {
        const nextPile = new Float32Array(nextLen);
        seedPile(nextPile);
        const copyLen = Math.min(pile.length, nextLen);
        for (let i = 0; i < copyLen; i++) {
          nextPile[i] = Math.max(nextPile[i] ?? 0, pile[i] ?? 0);
        }
        pile = nextPile;
      }

      const targetCount = Math.max(36, Math.min(76, Math.round(width / 22)));
      if (flakes.length < targetCount) {
        while (flakes.length < targetCount) flakes.push(createFlake(true));
      } else if (flakes.length > targetCount) {
        flakes = flakes.slice(0, targetCount);
      }
    };

    seedPile(pile);
    resize();

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = now / 1000;

      if (now - lastGroundCheck > 400) {
        lastGroundCheck = now;
        groundY = measureGroundY();
      }

      const root = document.documentElement;
      const isDark =
        root.classList.contains('dark') ||
        (!root.classList.contains('light') &&
          window.matchMedia?.('(prefers-color-scheme: dark)').matches);
      const rgb = isDark ? '226, 240, 255' : '125, 152, 186';

      ctx.clearRect(0, 0, width, height);

      // Draw falling flakes and accumulate on the snowline.
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!f) continue;
        f.y += f.speedY * dt;
        const drawX = f.x + Math.sin(elapsed * f.driftFreq + f.phase) * f.driftAmp;
        const col = Math.max(0, Math.min(pile.length - 1, Math.round(drawX / BUCKET_PX)));
        const surfaceY = groundY - (pile[col] ?? 0);
        if (f.y + f.r * 0.5 >= surfaceY) {
          depositSnow(drawX, f.r);
          flakes[i] = createFlake(false);
          continue;
        }
        const grad = ctx.createRadialGradient(drawX, f.y, 0, drawX, f.y, f.r);
        grad.addColorStop(0, `rgba(${rgb}, ${f.opacity})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(drawX, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gently settle/melt elevated mounds so drifts stay wavy instead of flattening out.
      const melt = 0.11 * dt;
      for (let i = 0; i < pile.length; i++) {
        const current = pile[i] ?? 0;
        const base = floorAt(i, pile.length);
        if (current > base) {
          pile[i] = Math.max(base, current - melt);
        }
      }

      // Draw the accumulated snow ridge sitting flush on top of the footer line.
      if (pile.length > 2) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(0, groundY - (pile[0] ?? 0));
        for (let i = 1; i < pile.length - 1; i++) {
          const x = i * BUCKET_PX;
          const y = groundY - (pile[i] ?? 0);
          const nextX = (i + 1) * BUCKET_PX;
          const nextY = groundY - (pile[i + 1] ?? 0);
          ctx.quadraticCurveTo(x, y, (x + nextX) * 0.5, (y + nextY) * 0.5);
        }
        ctx.lineTo(width, groundY - (pile[pile.length - 1] ?? 0));
        ctx.lineTo(width, groundY);
        ctx.closePath();

        const snowGrad = ctx.createLinearGradient(0, groundY - MAX_PILE, 0, groundY);
        if (isDark) {
          snowGrad.addColorStop(0, '#f5f8fc');
          snowGrad.addColorStop(0.65, '#e8eef6');
          snowGrad.addColorStop(1, '#d6e0ec');
          ctx.shadowColor = 'rgba(235, 245, 255, 0.35)';
          ctx.shadowBlur = 4;
          ctx.shadowOffsetY = -0.5;
        } else {
          snowGrad.addColorStop(0, '#ffffff');
          snowGrad.addColorStop(0.65, '#f1f5fa');
          snowGrad.addColorStop(1, '#dfe8f2');
          ctx.shadowColor = 'rgba(148, 163, 184, 0.35)';
          ctx.shadowBlur = 3;
          ctx.shadowOffsetY = -0.5;
        }
        ctx.fillStyle = snowGrad;
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    const start = () => {
      if (rafId) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(render);
    };

    const stop = () => {
      if (!rafId) return;
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const onVisibilityChange = () => {
      if (document.hidden) stop();
      else start();
    };

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibilityChange);
    if (!document.hidden) start();

    return () => {
      stop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-30" />
  );
}
