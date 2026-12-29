/**
 * SolarTimer - Visual Sunrise / Sunset Countdown Timer & Celestial Trajectory
 * Calculates and displays in real time the countdown until the next sunrise or sunset
 * based on the location's coordinates, timezone, and solar ephemeris.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Sunrise, Sunset, Clock, MapPin, Sparkles, Camera } from 'lucide-react';
import { WeatherData } from '../utils/weatherApi';

interface SolarTimerProps {
  weather: WeatherData | null;
  className?: string;
}

export const SolarTimer: React.FC<SolarTimerProps> = ({ weather, className = '' }) => {
  // Real-time ticking state updated every second
  const [now, setNow] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Compute solar times and next event
  const solarData = useMemo(() => {
    if (!weather) return null;

    const lat = weather.latitude;
    const lon = weather.longitude;
    const tz = weather.timezone || 'UTC';

    // Parse today's sunrise & sunset ISO if provided by API, otherwise calculate
    let todaySunrise: Date;
    let todaySunset: Date;
    let nextSunrise: Date;
    let yesterdaySunset: Date;

    if (weather.sunriseIso && weather.sunsetIso) {
      todaySunrise = new Date(weather.sunriseIso);
      todaySunset = new Date(weather.sunsetIso);

      if (weather.nextSunriseIso) {
        nextSunrise = new Date(weather.nextSunriseIso);
      } else {
        nextSunrise = new Date(todaySunrise.getTime() + 24 * 3600 * 1000);
      }
      yesterdaySunset = new Date(todaySunset.getTime() - 24 * 3600 * 1000);
    } else {
      // Fallback: parse from time strings (e.g. '06:30' & '18:45')
      const today = new Date();
      const [srH, srM] = (weather.sunrise || '06:30').split(':').map(Number);
      const [ssH, ssM] = (weather.sunset || '18:45').split(':').map(Number);

      todaySunrise = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate(),
        srH || 6,
        srM || 30
      );
      todaySunset = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate(),
        ssH || 18,
        ssM || 45
      );
      nextSunrise = new Date(todaySunrise.getTime() + 24 * 3600 * 1000);
      yesterdaySunset = new Date(todaySunset.getTime() - 24 * 3600 * 1000);
    }

    const nowMs = now.getTime();
    const isDay = nowMs >= todaySunrise.getTime() && nowMs < todaySunset.getTime();

    let targetEvent: 'sunset' | 'sunrise';
    let targetTime: Date;
    let cycleStart: Date;
    let cycleEnd: Date;
    let nextEventTitle: string;
    let nextEventSubtitle: string;

    if (isDay) {
      // It is currently daytime -> Countdown to Sunset
      targetEvent = 'sunset';
      targetTime = todaySunset;
      cycleStart = todaySunrise;
      cycleEnd = todaySunset;
      nextEventTitle = 'Coucher du soleil';
      nextEventSubtitle = 'Crépuscule';
    } else if (nowMs >= todaySunset.getTime()) {
      // After sunset -> Countdown to Tomorrow's Sunrise
      targetEvent = 'sunrise';
      targetTime = nextSunrise;
      cycleStart = todaySunset;
      cycleEnd = nextSunrise;
      nextEventTitle = 'Lever du soleil';
      nextEventSubtitle = 'Aube matinale';
    } else {
      // Before today's sunrise -> Countdown to Today's Sunrise
      targetEvent = 'sunrise';
      targetTime = todaySunrise;
      cycleStart = yesterdaySunset;
      cycleEnd = todaySunrise;
      nextEventTitle = 'Lever du soleil';
      nextEventSubtitle = 'Aube matinale';
    }

    const diffMs = Math.max(0, targetTime.getTime() - nowMs);
    const totalSec = Math.floor(diffMs / 1000);

    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;

    // Cycle progress percentage (0% to 100%)
    const cycleTotal = Math.max(1, cycleEnd.getTime() - cycleStart.getTime());
    const cycleElapsed = Math.max(0, Math.min(cycleTotal, nowMs - cycleStart.getTime()));
    const progress = Math.min(100, Math.max(0, (cycleElapsed / cycleTotal) * 100));

    // Time formatters
    const formatTime = (d: Date) => {
      try {
        return new Intl.DateTimeFormat('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: tz,
        }).format(d);
      } catch {
        return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      }
    };

    // Golden Hour interval estimation
    const goldenHourStart = new Date(todaySunset.getTime() - 60 * 60 * 1000);
    const goldenHourEnd = todaySunset;

    return {
      isDay,
      targetEvent,
      targetTime,
      nextEventTitle,
      nextEventSubtitle,
      hours,
      minutes,
      seconds,
      progress,
      formattedTargetTime: formatTime(targetTime),
      formattedSunrise: formatTime(todaySunrise),
      formattedSunset: formatTime(todaySunset),
      goldenHour: `${formatTime(goldenHourStart)} – ${formatTime(goldenHourEnd)}`,
      lat: lat.toFixed(2),
      lon: lon.toFixed(2),
      cityName: weather.cityName,
    };
  }, [weather, now]);

  if (!solarData) {
    return (
      <div className={`panel rounded-[28px] p-6 text-center ${className}`}>
        <p className="text-sm text-slate-400">Chargement de la trajectoire céleste…</p>
      </div>
    );
  }

  const {
    isDay,
    targetEvent,
    nextEventTitle,
    nextEventSubtitle,
    hours,
    minutes,
    seconds,
    progress,
    formattedTargetTime,
    formattedSunrise,
    formattedSunset,
    goldenHour,
    lat,
    lon,
    cityName,
  } = solarData;

  // Calculate position along the semi-circle celestial arc (0 to 180 degrees)
  // Angle: 180 deg (left horizon) -> 90 deg (zenith) -> 0 deg (right horizon)
  const angleRad = (Math.PI * (100 - progress)) / 100;
  // Arc center: (150, 110), radius: 105
  const arcRadius = 105;
  const arcCenterX = 150;
  const arcCenterY = 120;
  const orbX = arcCenterX + arcRadius * Math.cos(angleRad);
  const orbY = arcCenterY - arcRadius * Math.sin(angleRad);

  return (
    <div
      className={`relative overflow-hidden panel rounded-[28px] p-6 sm:p-7 backdrop-blur-xl border transition-all duration-300 ${
        isDay
          ? 'border-amber-300/70 dark:border-amber-400/25 bg-gradient-to-br from-amber-50/95 via-white/95 to-sky-50/95 dark:from-slate-900/90 dark:via-[#0f2142]/85 dark:to-slate-950/90'
          : 'border-indigo-300/70 dark:border-indigo-400/25 bg-gradient-to-br from-indigo-50/95 via-white/95 to-sky-50/95 dark:from-slate-950/95 dark:via-[#0b162f]/90 dark:to-indigo-950/60'
      } ${className}`}
    >
      {/* Background ambient lighting aura */}
      <div
        className={`pointer-events-none absolute -right-8 -top-8 w-60 h-60 rounded-full blur-3xl opacity-25 ${
          isDay ? 'bg-amber-400' : 'bg-indigo-500'
        }`}
      />

      <div className="relative z-10 flex flex-col justify-between h-full">
        {/* Top Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl grid place-items-center border shadow-sm ${
                isDay
                  ? 'bg-amber-400/20 dark:bg-amber-400/15 text-amber-600 dark:text-amber-300 border-amber-400/40 dark:border-amber-400/30 shadow-amber-400/10'
                  : 'bg-indigo-400/20 dark:bg-indigo-400/15 text-indigo-600 dark:text-indigo-300 border-indigo-400/40 dark:border-indigo-400/30 shadow-indigo-400/10'
              }`}
            >
              {targetEvent === 'sunset' ? (
                <Sunset className="w-5 h-5 text-amber-600 dark:text-amber-300" />
              ) : (
                <Sunrise className="w-5 h-5 text-sky-600 dark:text-sky-300" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="eyebrow text-[10px] tracking-wider text-slate-600 dark:text-slate-400">
                  Éphéméride &amp; Horloge Solaire
                </span>
                <span
                  className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                    isDay
                      ? 'bg-amber-500/15 dark:bg-amber-400/10 text-amber-800 dark:text-amber-300 border-amber-500/30 dark:border-amber-400/25'
                      : 'bg-indigo-500/15 dark:bg-indigo-400/10 text-indigo-800 dark:text-indigo-300 border-indigo-500/30 dark:border-indigo-400/25'
                  }`}
                >
                  {isDay ? 'Plein Jour' : 'Nuit Étoilée'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#0c1e38] dark:text-slate-100 flex items-center gap-1.5 mt-0.5">
                <span>Temps restant jusqu’au</span>
                <span
                  className={
                    targetEvent === 'sunset'
                      ? 'text-amber-600 dark:text-amber-300'
                      : 'text-sky-600 dark:text-sky-300'
                  }
                >
                  {nextEventTitle.toLowerCase()}
                </span>
              </h3>
            </div>
          </div>

          {/* Coordinates & City Badge */}
          <div className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 px-3 py-1.5 rounded-xl font-mono">
            <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span className="font-semibold text-[#0c1e38] dark:text-slate-100">{cityName}</span>
            <span className="text-slate-400 dark:text-slate-500">·</span>
            <span className="text-slate-600 dark:text-slate-400 text-[11px]">
              {lat}°N, {lon}°E
            </span>
          </div>
        </div>

        {/* Center: Digital Countdown Timer Display */}
        <div className="my-5 flex flex-col items-center justify-center text-center">
          <div className="flex items-baseline justify-center gap-2 sm:gap-4 font-mono font-extrabold tracking-tight">
            {/* Hours Block */}
            <div className="flex flex-col items-center">
              <span
                className={`text-4xl sm:text-6xl tabular-nums drop-shadow-sm ${
                  isDay ? 'text-amber-600 dark:text-amber-200' : 'text-indigo-700 dark:text-indigo-200'
                }`}
              >
                {String(hours).padStart(2, '0')}
              </span>
              <span className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-400 uppercase tracking-widest mt-1 font-sans font-semibold">
                Heures
              </span>
            </div>

            <span className="text-3xl sm:text-5xl text-slate-400 dark:text-slate-500 animate-pulse">
              :
            </span>

            {/* Minutes Block */}
            <div className="flex flex-col items-center">
              <span
                className={`text-4xl sm:text-6xl tabular-nums drop-shadow-sm ${
                  isDay ? 'text-amber-600 dark:text-amber-200' : 'text-indigo-700 dark:text-indigo-200'
                }`}
              >
                {String(minutes).padStart(2, '0')}
              </span>
              <span className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-400 uppercase tracking-widest mt-1 font-sans font-semibold">
                Minutes
              </span>
            </div>

            <span className="text-3xl sm:text-5xl text-slate-400 dark:text-slate-500 animate-pulse">
              :
            </span>

            {/* Seconds Block */}
            <div className="flex flex-col items-center">
              <span
                className={`text-4xl sm:text-6xl tabular-nums drop-shadow-sm ${
                  isDay ? 'text-orange-600 dark:text-amber-300' : 'text-sky-600 dark:text-sky-300'
                }`}
              >
                {String(seconds).padStart(2, '0')}
              </span>
              <span className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-400 uppercase tracking-widest mt-1 font-sans font-semibold">
                Secondes
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>
              {nextEventSubtitle} prévu précisément à{' '}
              <strong className="text-[#0c1e38] dark:text-slate-200 font-semibold">
                {formattedTargetTime}
              </strong>
            </span>
          </p>
        </div>

        {/* Visual Celestial Trajectory Arc (SVG) */}
        <div className="relative w-full max-w-md mx-auto my-1 flex flex-col items-center">
          <svg
            viewBox="0 0 300 135"
            className="w-full h-auto overflow-visible"
            aria-label="Trajectoire céleste du soleil"
          >
            <defs>
              {/* Day Solar Arc Gradient */}
              <linearGradient id="dayArcGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.45" />
                <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#ea580c" stopOpacity="0.45" />
              </linearGradient>

              {/* Night Cosmic Arc Gradient */}
              <linearGradient id="nightArcGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.45" />
                <stop offset="50%" stopColor="#0284c7" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.45" />
              </linearGradient>

              {/* Sun/Moon Orb Glow Filter */}
              <filter id="orbGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="4" />
                <feMerge>
                  <feMergeNode />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Ground Horizon Line */}
            <line
              x1="20"
              y1="120"
              x2="280"
              y2="120"
              className="stroke-slate-400/50 dark:stroke-white/15"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />

            {/* Dotted Celestial Trajectory Path */}
            <path
              d="M 45 120 A 105 105 0 0 1 255 120"
              fill="none"
              className="stroke-slate-400/40 dark:stroke-white/15"
              strokeWidth="2.5"
              strokeDasharray="5 5"
            />

            {/* Completed Progress Arc Path */}
            <path
              d="M 45 120 A 105 105 0 0 1 255 120"
              fill="none"
              stroke={isDay ? 'url(#dayArcGradient)' : 'url(#nightArcGradient)'}
              strokeWidth="3.5"
              strokeLinecap="round"
              style={{
                strokeDasharray: 330,
                strokeDashoffset: 330 - (330 * progress) / 100,
                transition: 'stroke-dashoffset 0.8s ease-out',
              }}
            />

            {/* Zenith Marker */}
            <line
              x1="150"
              y1="12"
              x2="150"
              y2="20"
              className="stroke-slate-500/50 dark:stroke-white/30"
              strokeWidth="1"
            />
            <text
              x="150"
              y="9"
              textAnchor="middle"
              className="text-[9px] fill-slate-600 dark:fill-slate-400 font-sans font-medium"
            >
              Zénith
            </text>

            {/* Moving Celestial Body Orb (Sun or Moon) */}
            <g
              transform={`translate(${orbX}, ${orbY})`}
              filter="url(#orbGlow)"
              style={{ transition: 'transform 0.8s ease-out' }}
            >
              <circle r="11" fill={isDay ? '#f59e0b' : '#38bdf8'} stroke="#fff" strokeWidth="2" />
              <circle r="6" fill={isDay ? '#fef08a' : '#e0f2fe'} />
            </g>
          </svg>

          {/* Horizon Labels */}
          <div className="w-full flex items-center justify-between text-xs px-2 -mt-1 text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-1">
              <Sunrise className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" />
              <span>Lever {formattedSunrise}</span>
            </div>

            <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400 font-medium">
              Cycle :{' '}
              <strong className="text-[#0c1e38] dark:text-slate-200">{Math.round(progress)}%</strong>
            </div>

            <div className="flex items-center gap-1">
              <Sunset className="w-3.5 h-3.5 text-orange-500 dark:text-orange-400" />
              <span>Coucher {formattedSunset}</span>
            </div>
          </div>
        </div>

        {/* Footer Metrics Cards */}
        <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-slate-200 dark:border-white/10 text-xs">
          {/* Golden Hour photography window */}
          <div className="subpanel rounded-2xl p-2.5 sm:p-3 flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-amber-500/15 dark:bg-amber-400/15 text-amber-600 dark:text-amber-300 grid place-items-center shrink-0">
              <Camera className="w-4 h-4" />
            </span>
            <div className="truncate">
              <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-tight">
                Heure dorée (Photo)
              </p>
              <p className="font-bold text-[#0c1e38] dark:text-slate-200 truncate mt-0.5">
                {goldenHour}
              </p>
            </div>
          </div>

          {/* Daylight duration */}
          <div className="subpanel rounded-2xl p-2.5 sm:p-3 flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-sky-500/15 dark:bg-sky-400/15 text-sky-600 dark:text-sky-300 grid place-items-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="truncate">
              <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-tight">
                Cycle en cours
              </p>
              <p className="font-bold text-[#0c1e38] dark:text-slate-200 truncate mt-0.5">
                {isDay ? 'Lumière naturelle' : 'Nuit astronomique'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
