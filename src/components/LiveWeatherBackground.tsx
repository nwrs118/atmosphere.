import React, { useEffect, useMemo, useRef } from 'react';
import { WeatherData } from '../utils/weatherApi';
import { useAppSelector } from '../store/hooks';

export type WeatherScene =
  | 'sunny'
  | 'partly'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'storm'
  | 'snow'
  | 'night';

export function getWeatherScene(weather: WeatherData | null): WeatherScene {
  if (!weather) return 'sunny';
  const code = weather.weatherCode;
  const isDay = weather.isDay;

  if (code >= 95) return 'storm';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code === 45 || code === 48) return 'fog';
  if (code === 3) return 'cloudy';
  if (code === 2) return isDay ? 'partly' : 'night';
  if (code <= 1) return isDay ? 'sunny' : 'night';
  return isDay ? 'partly' : 'night';
}

interface LiveWeatherBackgroundProps {
  weather: WeatherData | null;
}

interface DropParticle {
  x: number;
  y: number;
  len: number;
  speed: number;
  depth: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface SnowFlake {
  x: number;
  y: number;
  r: number;
  speed: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
}

interface Star {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
  tint: string;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  length: number;
}

interface CloudPuff {
  x: number;
  y: number;
  rx: number;
  ry: number;
  speed: number;
  alpha: number;
  layer: number;
}

interface SunMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

interface BoltSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
}

function generateLightningBolt(width: number, height: number): BoltSegment[] {
  const segments: BoltSegment[] = [];
  let x = width * (0.18 + Math.random() * 0.64);
  let y = 0;
  const maxY = height * (0.45 + Math.random() * 0.28);
  const stepY = 26 + Math.random() * 14;

  const branch = (sx: number, sy: number, depth: number, steps: number, widthPx: number) => {
    let cx = sx;
    let cy = sy;
    for (let i = 0; i < steps; i++) {
      const nx = cx + (Math.random() - 0.5) * (depth === 0 ? 48 : 34);
      const ny = cy + stepY * (depth === 0 ? 1 : 0.72) * (0.75 + Math.random() * 0.5);
      segments.push({ x1: cx, y1: cy, x2: nx, y2: ny, width: widthPx });
      if (depth < 2 && Math.random() < (depth === 0 ? 0.28 : 0.18)) {
        branch(nx, ny, depth + 1, Math.max(2, Math.floor((steps - i) * 0.5)), widthPx * 0.55);
      }
      cx = nx;
      cy = ny;
      if (cy >= maxY && depth === 0) break;
    }
  };

  branch(x, y, 0, Math.ceil(maxY / stepY), 2.8);
  return segments;
}

export const LiveWeatherBackground: React.FC<LiveWeatherBackgroundProps> = ({ weather }) => {
  const theme = useAppSelector((state) => state.ui.theme);
  const isDark = theme === 'dark';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const scene = useMemo(() => getWeatherScene(weather), [weather]);
  const windFactor = useMemo(() => {
    const speed = weather?.windSpeed ?? 12;
    return Math.max(0.4, Math.min(2.6, speed / 14));
  }, [weather?.windSpeed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Scene-specific particle pools
    const drops: DropParticle[] = [];
    const ripples: Ripple[] = [];
    const flakes: SnowFlake[] = [];
    const stars: Star[] = [];
    const clouds: CloudPuff[] = [];
    const motes: SunMote[] = [];
    let shootingStar: ShootingStar | null = null;
    let bolt: BoltSegment[] = [];
    let flashAlpha = 0;
    let boltLife = 0;
    let nextLightningAt = performance.now() + 2600 + Math.random() * 4800;

    if (scene === 'rain' || scene === 'storm') {
      const count = scene === 'storm' ? 210 : 135;
      for (let i = 0; i < count; i++) {
        const depth = 0.35 + Math.random() * 0.85;
        drops.push({
          x: Math.random() * (width + 200) - 100,
          y: Math.random() * height,
          len: (scene === 'storm' ? 18 : 13) + depth * 18,
          speed: (scene === 'storm' ? 14 : 9.5) + depth * 11,
          depth,
        });
      }
      // Overhead drifting storm clouds
      for (let i = 0; i < 8; i++) {
        clouds.push({
          x: Math.random() * width,
          y: height * (0.04 + Math.random() * 0.22),
          rx: 200 + Math.random() * 260,
          ry: 55 + Math.random() * 65,
          speed: (0.18 + Math.random() * 0.22) * windFactor,
          alpha: scene === 'storm' ? (isDark ? 0.14 : 0.26) : isDark ? 0.08 : 0.2,
          layer: i % 2,
        });
      }
    } else if (scene === 'snow') {
      const count = 115;
      for (let i = 0; i < count; i++) {
        const depth = 0.3 + Math.random() * 0.9;
        flakes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 1.1 + depth * 3.1,
          speed: 0.45 + depth * 1.45,
          swayAmp: 0.35 + Math.random() * 0.85,
          swayFreq: 0.008 + Math.random() * 0.012,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.35 + depth * 0.55,
        });
      }
    } else if (scene === 'night') {
      const starTints = ['#ffffff', '#dbeafe', '#e0e7ff', '#fef3c7'];
      const count = Math.min(180, Math.floor((width * height) / 7200));
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * width,
          y: Math.random() * (height * 0.78),
          size: 0.7 + Math.random() * 1.8,
          speed: 0.0008 + Math.random() * 0.0022,
          phase: Math.random() * Math.PI * 2,
          tint: starTints[i % starTints.length],
        });
      }
    } else if (scene === 'cloudy' || scene === 'partly' || scene === 'fog') {
      const count = scene === 'fog' ? 12 : scene === 'cloudy' ? 11 : 7;
      for (let i = 0; i < count; i++) {
        const layer = i % 3;
        clouds.push({
          x: Math.random() * (width + 400) - 200,
          y:
            scene === 'fog'
              ? height * (0.12 + Math.random() * 0.82)
              : height * (0.06 + Math.random() * (scene === 'cloudy' ? 0.55 : 0.42)),
          rx: (scene === 'fog' ? 320 : 210) + Math.random() * 280,
          ry: scene === 'fog' ? 48 + Math.random() * 68 : 58 + Math.random() * 82,
          speed: (0.09 + layer * 0.09 + Math.random() * 0.08) * windFactor,
          alpha:
            scene === 'fog'
              ? isDark
                ? 0.065 + layer * 0.02
                : 0.3 + layer * 0.08
              : scene === 'cloudy'
                ? isDark
                  ? 0.055 + layer * 0.018
                  : 0.28 + layer * 0.08
                : isDark
                  ? 0.045 + layer * 0.015
                  : 0.32 + layer * 0.08,
          layer,
        });
      }
    }

    if (scene === 'sunny' || scene === 'partly') {
      const moteCount = scene === 'sunny' ? 34 : 18;
      for (let i = 0; i < moteCount; i++) {
        motes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 1.4 + Math.random() * 2.8,
          vx: (0.12 + Math.random() * 0.24) * windFactor,
          vy: -0.06 - Math.random() * 0.14,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.14 + Math.random() * 0.28,
        });
      }
      if (scene === 'sunny') {
        // High delicate cirrus wisps
        for (let i = 0; i < 4; i++) {
          clouds.push({
            x: Math.random() * width,
            y: height * (0.08 + Math.random() * 0.28),
            rx: 260 + Math.random() * 240,
            ry: 28 + Math.random() * 28,
            speed: (0.08 + Math.random() * 0.08) * windFactor,
            alpha: isDark ? 0.035 : 0.22,
            layer: 0,
          });
        }
      }
    }

    const drawCloud = (c: CloudPuff) => {
      const grad = ctx.createRadialGradient(c.x, c.y, c.rx * 0.08, c.x, c.y, c.rx);
      if (scene === 'storm') {
        grad.addColorStop(0, isDark ? `rgba(88, 102, 138, ${c.alpha})` : `rgba(100, 116, 139, ${c.alpha})`);
      } else if (scene === 'rain') {
        grad.addColorStop(0, isDark ? `rgba(110, 132, 168, ${c.alpha})` : `rgba(148, 163, 184, ${c.alpha})`);
      } else if (scene === 'fog') {
        grad.addColorStop(0, isDark ? `rgba(203, 213, 225, ${c.alpha})` : `rgba(255, 255, 255, ${c.alpha})`);
      } else {
        grad.addColorStop(0, isDark ? `rgba(219, 234, 254, ${c.alpha})` : `rgba(255, 255, 255, ${c.alpha})`);
      }
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(1, c.ry / c.rx);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, c.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Clouds / fog layers (behind precipitation)
      if (clouds.length > 0) {
        for (const c of clouds) {
          drawCloud(c);
          if (!prefersReducedMotion) {
            c.x += c.speed;
            if (c.x - c.rx > width + 80) {
              c.x = -c.rx - 80;
            }
          }
        }
      }

      // 2. Warm solar motes for sunny / partly cloudy
      if (motes.length > 0) {
        for (const m of motes) {
          const pulse = prefersReducedMotion ? 1 : 0.65 + 0.35 * Math.sin(now * 0.0012 + m.phase);
          ctx.fillStyle = isDark
            ? `rgba(253, 230, 138, ${m.alpha * pulse})`
            : `rgba(245, 158, 11, ${m.alpha * 0.85 * pulse})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();

          if (!prefersReducedMotion) {
            m.x += m.vx;
            m.y += m.vy;
            if (m.y < -10) {
              m.y = height + 10;
              m.x = Math.random() * width;
            }
            if (m.x > width + 10) m.x = -10;
          }
        }
      }

      // 3. Stars & occasional shooting star for clear night
      if (scene === 'night') {
        for (const s of stars) {
          const twinkle = prefersReducedMotion
            ? 0.75
            : 0.25 + 0.75 * Math.abs(Math.sin(now * s.speed + s.phase));
          const alpha = isDark ? twinkle * 0.88 : twinkle * 0.45;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = s.tint;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        if (!prefersReducedMotion) {
          if (!shootingStar && Math.random() < 0.0018) {
            shootingStar = {
              x: width * (0.15 + Math.random() * 0.55),
              y: height * (0.04 + Math.random() * 0.22),
              vx: 7.5 + Math.random() * 4,
              vy: 3.4 + Math.random() * 2,
              life: 0,
              maxLife: 42 + Math.floor(Math.random() * 20),
              length: 90 + Math.random() * 70,
            };
          }
          if (shootingStar) {
            const p = shootingStar.life / shootingStar.maxLife;
            const alpha = Math.sin(p * Math.PI) * (isDark ? 0.85 : 0.4);
            const tx = shootingStar.x - shootingStar.vx * (shootingStar.length / 9);
            const ty = shootingStar.y - shootingStar.vy * (shootingStar.length / 9);
            const grad = ctx.createLinearGradient(shootingStar.x, shootingStar.y, tx, ty);
            grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
            grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(shootingStar.x, shootingStar.y);
            ctx.lineTo(tx, ty);
            ctx.stroke();

            shootingStar.x += shootingStar.vx;
            shootingStar.y += shootingStar.vy;
            shootingStar.life += 1;
            if (shootingStar.life >= shootingStar.maxLife) {
              shootingStar = null;
            }
          }
        }
      }

      // 4. Rain & Thunderstorm streaks + horizon ripples + branching lightning
      if (scene === 'rain' || scene === 'storm') {
        const slant = -1.6 * windFactor;
        ctx.lineCap = 'round';
        for (const d of drops) {
          const alpha = (scene === 'storm' ? 0.34 : 0.25) * d.depth;
          ctx.strokeStyle = isDark
            ? `rgba(186, 220, 255, ${alpha})`
            : `rgba(30, 64, 118, ${alpha * 0.9})`;
          ctx.lineWidth = 0.8 + d.depth * 0.8;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + slant * (d.len / 12), d.y + d.len);
          ctx.stroke();

          if (!prefersReducedMotion) {
            d.y += d.speed;
            d.x += slant * (d.speed / 12);
            if (d.y > height + 20) {
              // Occasional subtle splash ripple along the bottom band
              if (d.depth > 0.85 && ripples.length < 14 && Math.random() < 0.2) {
                ripples.push({
                  x: d.x,
                  y: height - (10 + Math.random() * 55),
                  radius: 2,
                  maxRadius: 12 + Math.random() * 14,
                  alpha: isDark ? 0.24 : 0.22,
                });
              }
              d.y = -25 - Math.random() * 40;
              d.x = Math.random() * (width + 240) - 80;
            }
          }
        }

        // Splash ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const r = ripples[i];
          ctx.strokeStyle = isDark
            ? `rgba(186, 230, 253, ${r.alpha})`
            : `rgba(2, 132, 199, ${r.alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.32, 0, 0, Math.PI * 2);
          ctx.stroke();
          r.radius += 0.65;
          r.alpha *= 0.93;
          if (r.radius >= r.maxRadius || r.alpha < 0.01) {
            ripples.splice(i, 1);
          }
        }

        // Procedural lightning bolt on thunderstorms
        if (scene === 'storm' && !prefersReducedMotion) {
          if (now >= nextLightningAt && boltLife <= 0) {
            bolt = generateLightningBolt(width, height);
            boltLife = 16;
            flashAlpha = isDark ? 0.22 : 0.32;
            nextLightningAt = now + 3800 + Math.random() * 6500;
          }

          if (flashAlpha > 0.005) {
            ctx.fillStyle = `rgba(224, 242, 254, ${flashAlpha})`;
            ctx.fillRect(0, 0, width, height);
            flashAlpha *= 0.82;
          }

          if (boltLife > 0 && bolt.length > 0) {
            const bAlpha = Math.min(1, boltLife / 10);
            ctx.save();
            ctx.shadowColor = 'rgba(186, 230, 253, 0.9)';
            ctx.shadowBlur = 18;
            ctx.lineCap = 'round';
            for (const seg of bolt) {
              ctx.strokeStyle = `rgba(240, 249, 255, ${bAlpha * 0.85})`;
              ctx.lineWidth = seg.width;
              ctx.beginPath();
              ctx.moveTo(seg.x1, seg.y1);
              ctx.lineTo(seg.x2, seg.y2);
              ctx.stroke();
            }
            ctx.restore();
            boltLife -= 1;
          }
        }
      }

      // 5. Layered snowfall
      if (scene === 'snow') {
        for (const f of flakes) {
          ctx.fillStyle = isDark
            ? `rgba(241, 245, 249, ${f.alpha})`
            : `rgba(100, 145, 196, ${f.alpha * 0.6})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();

          if (!prefersReducedMotion) {
            f.y += f.speed;
            f.x += Math.sin(f.y * f.swayFreq + f.phase) * f.swayAmp + 0.28 * windFactor;
            if (f.y > height + 10) {
              f.y = -10;
              f.x = Math.random() * width;
            }
            if (f.x > width + 10) f.x = -10;
            if (f.x < -10) f.x = width + 10;
          }
        }
      }

      if (!prefersReducedMotion) {
        animId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame(performance.now());

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [scene, isDark, windFactor]);

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden app-scene-bg transition-colors duration-700"
      data-scene={scene}
      style={{ zIndex: 0 }}
      aria-hidden="true"
    >
      {/* Celestial Solar Glow & Volumetric Rays (Sunny / Partly) */}
      {(scene === 'sunny' || scene === 'partly') && (
        <>
          <div
            className={`absolute -top-36 -right-36 w-[560px] h-[560px] rounded-full blur-3xl transition-opacity duration-700 ${
              scene === 'sunny' ? 'opacity-80' : 'opacity-45'
            }`}
            style={{
              background: isDark
                ? 'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(56,189,248,0.14) 45%, transparent 72%)'
                : 'radial-gradient(circle, rgba(251,191,36,0.42) 0%, rgba(254,240,138,0.22) 42%, transparent 72%)',
            }}
          />
          {scene === 'sunny' && (
            <div
              className="absolute -top-64 -right-64 w-[820px] h-[820px] rounded-full sunbeams-spin opacity-35"
              style={{
                background: isDark
                  ? 'conic-gradient(from 0deg, transparent 0deg, rgba(253,224,71,0.18) 18deg, transparent 36deg, transparent 72deg, rgba(253,224,71,0.12) 90deg, transparent 108deg, transparent 160deg, rgba(253,224,71,0.15) 180deg, transparent 200deg, transparent 260deg, rgba(253,224,71,0.12) 280deg, transparent 300deg)'
                  : 'conic-gradient(from 0deg, transparent 0deg, rgba(245,158,11,0.22) 18deg, transparent 36deg, transparent 72deg, rgba(245,158,11,0.14) 90deg, transparent 108deg, transparent 160deg, rgba(245,158,11,0.18) 180deg, transparent 200deg, transparent 260deg, rgba(245,158,11,0.14) 280deg, transparent 300deg)',
              }}
            />
          )}
        </>
      )}

      {/* Luminous Moon Halo (Clear Night) */}
      {scene === 'night' && (
        <div
          className="absolute top-14 right-[10%] w-28 h-28 sm:w-36 sm:h-36 rounded-full"
          style={{
            background: isDark
              ? 'radial-gradient(circle at 38% 38%, rgba(248,250,252,0.88) 0%, rgba(203,213,225,0.45) 38%, rgba(99,102,241,0.18) 62%, transparent 74%)'
              : 'radial-gradient(circle at 38% 38%, rgba(255,255,255,0.8) 0%, rgba(165,180,252,0.35) 50%, transparent 74%)',
            boxShadow: isDark
              ? '0 0 80px 18px rgba(147, 197, 253, 0.2), 0 0 160px 45px rgba(99, 102, 241, 0.14)'
              : '0 0 60px 12px rgba(99, 102, 241, 0.15)',
          }}
        />
      )}

      {/* Subtle atmospheric horizon glow for rain / snow / storm */}
      {(scene === 'rain' || scene === 'storm' || scene === 'snow') && (
        <div
          className="absolute inset-x-0 bottom-0 h-56 opacity-60"
          style={{
            background:
              scene === 'storm'
                ? isDark
                  ? 'linear-gradient(to top, rgba(30, 27, 75, 0.55), transparent)'
                  : 'linear-gradient(to top, rgba(148, 163, 184, 0.35), transparent)'
                : scene === 'snow'
                  ? isDark
                    ? 'linear-gradient(to top, rgba(148, 163, 184, 0.24), transparent)'
                    : 'linear-gradient(to top, rgba(255, 255, 255, 0.7), transparent)'
                  : isDark
                    ? 'linear-gradient(to top, rgba(15, 23, 42, 0.55), transparent)'
                    : 'linear-gradient(to top, rgba(186, 230, 253, 0.45), transparent)',
          }}
        />
      )}

      {/* Live Canvas Particle & Atmospheric Effects Layer */}
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};
