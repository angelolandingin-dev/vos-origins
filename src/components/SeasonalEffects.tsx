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

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let flakes: Flake[] = [];
    let rafId = 0;
    let lastTime = performance.now();

    const createFlake = (randomY: boolean): Flake => {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -8 - Math.random() * 24,
        r: 1.1 + depth * 2.1,
        speedY: 14 + depth * 24,
        driftAmp: 6 + depth * 12,
        driftFreq: 0.4 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.16 + depth * 0.34,
      };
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

      const targetCount = Math.max(28, Math.min(64, Math.round(width / 26)));
      if (flakes.length < targetCount) {
        while (flakes.length < targetCount) flakes.push(createFlake(true));
      } else if (flakes.length > targetCount) {
        flakes = flakes.slice(0, targetCount);
      }
    };

    resize();

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = now / 1000;
      const isDark = document.documentElement.dataset['theme'] === 'dark';
      const rgb = isDark ? '226, 238, 255' : '125, 152, 186';

      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!f) continue;
        f.y += f.speedY * dt;
        const drawX = f.x + Math.sin(elapsed * f.driftFreq + f.phase) * f.driftAmp;
        if (f.y - f.r > height) {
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

function FrostCornerSvg({ id, className }: { id: string; className?: string }) {
  return (
    <svg
      width="132"
      height="132"
      viewBox="0 0 132 132"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient
          id={id}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="scale(128)"
        >
          <stop offset="0%" stopColor="var(--frost-tint)" stopOpacity="0.32" />
          <stop offset="48%" stopColor="var(--frost-tint)" stopOpacity="0.1" />
          <stop offset="100%" stopColor="var(--frost-tint)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="132" height="132" fill={`url(#${id})`} />
      <g stroke="var(--frost-crystal)" strokeLinecap="round" strokeWidth="1" opacity="0.5">
        <path d="M2 2 L54 54 M18 18 L18 32 M18 18 L32 18 M34 34 L34 45 M34 34 L45 34" />
        <path d="M2 2 L76 22 M28 9 L36 2 M48 14 L54 6 M48 14 L42 24" />
        <path d="M2 2 L22 76 M9 28 L2 36 M14 48 L6 54 M14 48 L24 42" />
        <path d="M2 2 L92 6 M38 3 L45 10 M66 4 L72 11" opacity="0.6" />
        <path d="M2 2 L6 92 M3 38 L10 45 M4 66 L11 72" opacity="0.6" />
      </g>
      <g fill="var(--frost-crystal)" opacity="0.42">
        <circle cx="58" cy="24" r="1.2" />
        <circle cx="24" cy="58" r="1.2" />
        <circle cx="42" cy="42" r="1.4" />
        <circle cx="72" cy="14" r="0.9" />
        <circle cx="14" cy="72" r="0.9" />
      </g>
    </svg>
  );
}

export function FrostedCorners() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none"
    >
      <FrostCornerSvg id="frost-glow-tl" className="absolute top-0 left-0" />
      <FrostCornerSvg id="frost-glow-tr" className="absolute top-0 right-0 -scale-x-100" />
      <FrostCornerSvg
        id="frost-glow-bl"
        className="absolute bottom-0 left-0 -scale-y-100 opacity-75"
      />
      <FrostCornerSvg
        id="frost-glow-br"
        className="absolute right-0 bottom-0 -scale-x-100 -scale-y-100 opacity-75"
      />
    </div>
  );
}
