import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  MapPin,
  Wind,
  Droplets,
  Sun,
  Gauge,
  Calendar,
  CloudRain,
  Layers,
  Play,
  Pause,
  RefreshCw,
  Navigation,
} from 'lucide-react';
import { WeatherData, CityOption, POPULAR_CITIES, searchCities } from '../utils/weatherApi';
import { SolarTimer } from './SolarTimer';

interface LiveWeatherSandboxProps {
  weather: WeatherData | null;
  loading: boolean;
  selectedCityName: string;
  onSelectCityOption: (city: CityOption) => void;
  onRefresh: () => void;
  onGeolocation: () => void;
}

export const LiveWeatherSandbox: React.FC<LiveWeatherSandboxProps> = ({
  weather,
  loading,
  selectedCityName,
  onSelectCityOption,
  onRefresh,
  onGeolocation,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CityOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [activeLayer, setActiveLayer] = useState<'rain' | 'clouds' | 'wind'>('rain');
  const [radarPlaying, setRadarPlaying] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const angleRef = useRef<number>(0);

  // Debounced search
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      const results = await searchCities(searchQuery);
      setSearchResults(results);
      setSearching(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Radar animation loop (paused automatically when scrolled offscreen)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let sweep = 0;
    let isVisible = true;
    let stopped = false;

    const render = () => {
      if (stopped || !isVisible) return;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.min(cx, cy) - 20;

      // Clear dark oceanic background
      ctx.fillStyle = '#06162d';
      ctx.fillRect(0, 0, w, h);

      // Draw Range Rings
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.lineWidth = 1;
      for (let r = maxR / 4; r <= maxR; r += maxR / 4) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw crosshairs
      ctx.beginPath();
      ctx.moveTo(cx - maxR, cy);
      ctx.lineTo(cx + maxR, cy);
      ctx.moveTo(cx, cy - maxR);
      ctx.lineTo(cx, cy + maxR);
      ctx.stroke();

      // Simulated weather precipitation echoes
      const time = Date.now() * 0.001;
      const blobs = [
        {
          x: cx + Math.sin(time * 0.3) * 60,
          y: cy + Math.cos(time * 0.2) * 50,
          r: 45,
          density: 0.5,
        },
        { x: cx - 50 + Math.sin(time * 0.2) * 30, y: cy - 40, r: 60, density: 0.7 },
        { x: cx + 70, y: cy - 60 + Math.sin(time * 0.4) * 20, r: 35, density: 0.4 },
      ];

      blobs.forEach((b) => {
        const radGrad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        if (activeLayer === 'rain') {
          radGrad.addColorStop(0, `rgba(56, 189, 248, ${0.45 * b.density})`);
          radGrad.addColorStop(0.5, `rgba(14, 165, 233, ${0.25 * b.density})`);
          radGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        } else if (activeLayer === 'clouds') {
          radGrad.addColorStop(0, `rgba(226, 232, 240, ${0.4 * b.density})`);
          radGrad.addColorStop(0.6, `rgba(148, 163, 184, ${0.2 * b.density})`);
          radGrad.addColorStop(1, 'rgba(148, 163, 184, 0)');
        } else {
          radGrad.addColorStop(0, `rgba(52, 211, 153, ${0.4 * b.density})`);
          radGrad.addColorStop(0.7, `rgba(16, 185, 129, ${0.15 * b.density})`);
          radGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        }
        ctx.fillStyle = radGrad;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw sweeping beam if playing
      if (radarPlaying) {
        sweep = (sweep + 0.02) % (Math.PI * 2);
        angleRef.current = sweep;
      }
      const curAngle = angleRef.current;

      const beamGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
      beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0.3)');
      beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0.02)');

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, curAngle - 0.45, curAngle);
      ctx.closePath();
      ctx.fillStyle = beamGrad;
      ctx.fill();

      // Sweeper line
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(curAngle) * maxR, cy + Math.sin(curAngle) * maxR);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Center station point
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
      ctx.fillText(`${selectedCityName} · 50km Radar`, 15, h - 15);
      ctx.fillText('LIVE DOPPLER', w - 95, 20);

      animFrameRef.current = requestAnimationFrame(render);
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              const nextVisible = Boolean(entry?.isIntersecting);
              if (nextVisible && !isVisible) {
                isVisible = true;
                animFrameRef.current = requestAnimationFrame(render);
              } else if (!nextVisible && isVisible) {
                isVisible = false;
                if (animFrameRef.current) {
                  cancelAnimationFrame(animFrameRef.current);
                  animFrameRef.current = null;
                }
              }
            },
            { rootMargin: '120px' }
          )
        : null;

    if (observer) {
      observer.observe(canvas);
    }

    render();

    return () => {
      stopped = true;
      observer?.disconnect();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [activeLayer, radarPlaying, selectedCityName]);

  return (
    <section id="direct" className="py-20 relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs uppercase font-mono tracking-widest text-sky-600 dark:text-sky-400 font-semibold">
            Simulateur Atmosphérique
          </span>
          <h2 className="mt-2 text-3xl sm:text-4xl font-display font-extrabold text-[#0c1e38] dark:text-slate-100 tracking-tight">
            Météo en direct &amp; Radar interactif
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            Explorez les flux météorologiques en haute résolution. Recherchez n’importe quelle ville
            ou utilisez votre géolocalisation.
          </p>
        </div>

        {/* Search Bar & City Selector Bar */}
        <div className="glass-panel rounded-2xl p-4 sm:p-5 mb-8 shadow-xl">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input with dropdown */}
            <div className="relative flex-1">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher une ville (ex. Tunis, Paris, Lyon, Montréal, Sousse...)"
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-white/90 dark:bg-white/5 border border-slate-300/80 dark:border-white/10 text-sm text-[#0c1e38] dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400/50 focus:ring-2 focus:ring-sky-400/20 transition-all"
                />
                {searching && (
                  <RefreshCw className="w-4 h-4 text-sky-600 dark:text-sky-400 animate-spin absolute right-3.5" />
                )}
              </div>

              {/* Autocomplete Dropdown */}
              {searchResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 z-30 rounded-xl glass-panel shadow-2xl p-1.5 border border-slate-200 dark:border-white/15">
                  {searchResults.map((city, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        onSelectCityOption(city);
                        setSearchQuery('');
                        setSearchResults([]);
                      }}
                      className="w-full text-left px-3.5 py-2.5 rounded-lg hover:bg-sky-500/15 dark:hover:bg-sky-500/20 hover:text-sky-800 dark:hover:text-sky-200 text-sm text-slate-800 dark:text-slate-200 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                        <span className="font-medium">{city.name}</span>
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {city.country}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={onGeolocation}
                className="h-11 px-4 rounded-xl glass-card hover:bg-white dark:hover:bg-white/10 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                title="Utiliser ma géolocalisation actuelle"
              >
                <Navigation className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span className="hidden sm:inline">Ma position</span>
              </button>

              <button
                onClick={onRefresh}
                disabled={loading}
                className="h-11 px-3.5 rounded-xl glass-card hover:bg-white dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 hover:text-[#0c1e38] dark:hover:text-white transition-colors cursor-pointer"
                title="Actualiser les données"
                aria-label="Actualiser"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loading ? 'animate-spin text-sky-600 dark:text-sky-400' : ''}`}
                />
              </button>
            </div>
          </div>

          {/* Quick city pills */}
          <div className="mt-4 pt-3 border-t border-slate-200 dark:border-white/10 flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
            <span className="text-xs text-slate-600 dark:text-slate-400 font-medium shrink-0 mr-1">
              Villes suggérées :
            </span>
            {POPULAR_CITIES.map((c) => (
              <button
                key={c.name}
                onClick={() => onSelectCityOption(c)}
                className={`px-3 py-1 text-xs rounded-lg font-medium whitespace-nowrap transition-all cursor-pointer ${
                  selectedCityName === c.name
                    ? 'bg-sky-600 dark:bg-sky-400 text-white dark:text-slate-950 font-semibold shadow-sm'
                    : 'bg-slate-200/70 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Dashboard Grid: Left Weather Breakdown, Right Interactive Doppler Radar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Metrics & 5-Day Outlook */}
          <div className="lg:col-span-7 space-y-6">
            {/* Primary Status Card */}
            <div className="glass-panel rounded-3xl p-6 sm:p-7 border border-slate-200/80 dark:border-white/10 shadow-xl relative overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <MapPin className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <span className="font-semibold text-[#0c1e38] dark:text-slate-200">
                      {weather?.cityName ?? 'Tunis'}, {weather?.country ?? 'Tunisie'}
                    </span>
                  </div>
                  <h3 className="mt-2 text-5xl font-display font-extrabold text-[#0c1e38] dark:text-slate-100 tracking-tight tabular-nums">
                    {weather?.temperature ?? 22}°C
                  </h3>
                  <p className="mt-1 text-slate-700 dark:text-slate-300 text-sm font-medium">
                    {weather?.weatherDescription ?? 'Partiellement nuageux'} · Ressenti{' '}
                    <span className="text-sky-700 dark:text-sky-300 font-semibold">
                      {weather?.apparentTemperature ?? 21}°C
                    </span>
                  </p>
                </div>

                <div className="flex flex-col items-end text-right">
                  <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/15 dark:bg-emerald-500/10 border border-emerald-600/25 dark:border-emerald-500/20 px-2.5 py-1 rounded-full">
                    Station Open-Meteo
                  </span>
                  <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Coords: {weather?.latitude.toFixed(2)}°N, {weather?.longitude.toFixed(2)}°E
                  </div>
                </div>
              </div>

              {/* 4 Telemetry Metrics */}
              <div className="mt-6 pt-6 border-t border-slate-200 dark:border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-100/90 dark:bg-white/5 border border-slate-200/70 dark:border-white/5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                    <Droplets className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    <span>Pluie</span>
                  </div>
                  <div className="mt-1 text-base font-bold text-[#0c1e38] dark:text-slate-100 font-display tabular-nums">
                    {weather?.precipitationProbability ?? 10}%
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {weather?.precipitation ?? 0} mm/h
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-100/90 dark:bg-white/5 border border-slate-200/70 dark:border-white/5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                    <Wind className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    <span>Vent</span>
                  </div>
                  <div className="mt-1 text-base font-bold text-[#0c1e38] dark:text-slate-100 font-display tabular-nums">
                    {weather?.windSpeed ?? 14} km/h
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Cap {weather?.windDirection ?? 180}°
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-100/90 dark:bg-white/5 border border-slate-200/70 dark:border-white/5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                    <Sun className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                    <span>Indice UV</span>
                  </div>
                  <div className="mt-1 text-base font-bold text-[#0c1e38] dark:text-slate-100 font-display tabular-nums">
                    UV {weather?.uvIndex ?? 3}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {(weather?.uvIndex ?? 3) >= 6 ? 'Élevé' : 'Modéré'}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-100/90 dark:bg-white/5 border border-slate-200/70 dark:border-white/5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                    <Gauge className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Pression</span>
                  </div>
                  <div className="mt-1 text-base font-bold text-[#0c1e38] dark:text-slate-100 font-display tabular-nums">
                    {weather?.surfacePressure ?? 1015} hPa
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Stable</div>
                </div>
              </div>
            </div>

            {/* 5-Day Forecast Card */}
            <div className="glass-panel rounded-3xl p-6 border border-slate-200/80 dark:border-white/10 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <h3 className="font-display font-bold text-[#0c1e38] dark:text-slate-100 text-base">
                    Prévisions sur 5 jours
                  </h3>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  Horizon étendu
                </span>
              </div>

              <div className="space-y-2.5">
                {weather?.daily?.map((d, index) => (
                  <div
                    key={index}
                    className="p-3 rounded-2xl bg-slate-100/85 dark:bg-white/5 border border-slate-200/70 dark:border-white/5 flex items-center justify-between gap-4"
                  >
                    <div className="w-24 text-sm font-semibold text-[#0c1e38] dark:text-slate-200">
                      {d.dayName}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 flex-1">
                      <CloudRain className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                      <span className="tabular-nums text-slate-600 dark:text-slate-400">
                        {d.precipitationProbability}% pluie
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-right">
                      <span className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                        {d.tempMin}°
                      </span>
                      <div className="w-16 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 overflow-hidden relative">
                        <div
                          className="h-full bg-gradient-to-r from-sky-500 to-amber-400 rounded-full"
                          style={{
                            width: `${Math.min(100, Math.max(20, (d.tempMax - d.tempMin) * 8))}%`,
                          }}
                        />
                      </div>
                      <span className="text-sm font-bold text-[#0c1e38] dark:text-slate-100 tabular-nums">
                        {d.tempMax}°
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Doppler Radar Canvas */}
          <div className="lg:col-span-5">
            <div className="glass-panel rounded-3xl p-6 border border-slate-200/80 dark:border-white/10 shadow-2xl flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <h3 className="font-display font-bold text-[#0c1e38] dark:text-slate-100 text-base">
                    Radar Météorologique
                  </h3>
                </div>

                <button
                  onClick={() => setRadarPlaying(!radarPlaying)}
                  className="p-2 rounded-xl bg-slate-200/70 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5 text-xs cursor-pointer"
                  title={radarPlaying ? 'Mettre en pause' : 'Lancer le balayage'}
                >
                  {radarPlaying ? (
                    <Pause className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span>{radarPlaying ? 'Pause' : 'Lecture'}</span>
                </button>
              </div>

              {/* Layer Selection buttons */}
              <div className="grid grid-cols-3 gap-2 mb-4 p-1 rounded-xl bg-slate-200/70 dark:bg-white/5 border border-slate-300/60 dark:border-white/10">
                <button
                  onClick={() => setActiveLayer('rain')}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    activeLayer === 'rain'
                      ? 'bg-sky-600 dark:bg-sky-400 text-white dark:text-slate-950 shadow-sm'
                      : 'text-slate-700 dark:text-slate-300 hover:text-[#0c1e38] dark:hover:text-white'
                  }`}
                >
                  Pluie &amp; Averses
                </button>
                <button
                  onClick={() => setActiveLayer('clouds')}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    activeLayer === 'clouds'
                      ? 'bg-sky-600 dark:bg-sky-400 text-white dark:text-slate-950 shadow-sm'
                      : 'text-slate-700 dark:text-slate-300 hover:text-[#0c1e38] dark:hover:text-white'
                  }`}
                >
                  Nuages
                </button>
                <button
                  onClick={() => setActiveLayer('wind')}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    activeLayer === 'wind'
                      ? 'bg-sky-600 dark:bg-sky-400 text-white dark:text-slate-950 shadow-sm'
                      : 'text-slate-700 dark:text-slate-300 hover:text-[#0c1e38] dark:hover:text-white'
                  }`}
                >
                  Flux de vent
                </button>
              </div>

              {/* Radar Screen Canvas */}
              <div className="relative rounded-2xl overflow-hidden border border-sky-500/30 dark:border-sky-400/20 shadow-inner aspect-square w-full max-w-[420px] mx-auto bg-[#06162d]">
                <canvas ref={canvasRef} width={420} height={420} className="w-full h-full block" />
              </div>

              {/* Radar legend */}
              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500 dark:bg-sky-400" />
                  <span>Précipitations actives</span>
                </div>
                <span>Fréquence : 5 min</span>
              </div>
            </div>
          </div>
        </div>

        {/* Visual Solar Countdown Timer (Live Sunrise & Sunset) */}
        <SolarTimer weather={weather} className="mt-8" />
      </div>
    </section>
  );
};
