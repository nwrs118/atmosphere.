import React, { useState, useEffect } from 'react';
import {
  CloudSun,
  ArrowRight,
  Sparkles,
  MapPin,
  Wind,
  Droplets,
  Sun,
  Volume2,
  ShieldCheck,
  Compass,
  ChevronDown,
} from 'lucide-react';
import { WeatherData, POPULAR_CITIES } from '../utils/weatherApi';

interface HeroProps {
  weather: WeatherData | null;
  selectedCityName: string;
  onSelectCity: (cityName: string) => void;
  onScrollToSection: (id: string) => void;
  onStartSound: () => void;
  onOpenApp: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  weather,
  selectedCityName,
  onSelectCity,
  onScrollToSection,
  onStartSound,
  onOpenApp,
}) => {
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const todayDate = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);

  return (
    <section className="relative pt-32 pb-16 md:pt-40 md:pb-24 overflow-hidden">
      {/* Background ambient lighting orbs */}
      <div
        className="pointer-events-none absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-sky-400/20 dark:bg-sky-500/15 blur-[120px] ambient-glow"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-1/3 -left-20 w-80 h-80 rounded-full bg-blue-400/15 dark:bg-blue-600/10 blur-[100px]"
        aria-hidden="true"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Value Proposition */}
          <div className="lg:col-span-7 flex flex-col items-start hero-enter">
            {/* Clean metadata kicker */}
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-400 bg-sky-500/10 dark:bg-sky-400/10 border border-sky-600/20 dark:border-sky-400/20 px-3 py-1.5 rounded-full mb-6 backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-sky-600 dark:bg-sky-400 animate-pulse" />
              <span>Gratuit · Sans publicité · Données satellitaires ouvertes</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-extrabold text-[#0c1e38] dark:text-slate-50 tracking-tight leading-[1.08] text-balance">
              La météo,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-600 via-sky-500 to-blue-600 dark:from-sky-300 dark:via-sky-400 dark:to-blue-400">
                en perspective.
              </span>
            </h1>

            <p className="mt-6 text-base sm:text-lg text-slate-700 dark:text-slate-300 leading-relaxed max-w-xl">
              Prévisions haute précision à l’heure locale, radar interactif temps réel, ambiance
              sonore relaxante et un assistant météo intelligent qui répond en français :{' '}
              <span className="text-[#0c1e38] dark:text-slate-100 font-semibold">
                « Faut-il un parapluie aujourd&apos;hui ? »
              </span>
              .
            </p>

            {/* CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={onOpenApp}
                className="px-6 py-3.5 rounded-xl font-display font-bold text-sm text-white dark:text-slate-950 bg-gradient-to-r from-sky-600 to-sky-500 hover:from-sky-500 hover:to-sky-400 dark:from-sky-400 dark:to-sky-300 dark:hover:from-sky-300 dark:hover:to-sky-200 shadow-xl shadow-sky-600/25 dark:shadow-sky-500/25 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-white dark:text-slate-950" />
                <span>Ouvrir l’application météo</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => onScrollToSection('direct')}
                className="px-6 py-3.5 rounded-xl font-display font-semibold text-sm text-slate-800 dark:text-slate-200 hover:text-[#0c1e38] dark:hover:text-white glass-card hover:bg-white dark:hover:bg-white/10 hover:border-sky-400/40 dark:hover:border-white/20 transition-all duration-200 cursor-pointer"
              >
                Voir le simulateur direct
              </button>

              <button
                onClick={onStartSound}
                className="px-4 py-3.5 rounded-xl font-display font-semibold text-sm text-sky-700 dark:text-sky-300 hover:text-sky-800 dark:hover:text-sky-200 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-600/25 dark:border-sky-400/20 transition-all duration-200 flex items-center gap-2 cursor-pointer"
                title="Lancer un paysage sonore"
              >
                <Volume2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span className="hidden sm:inline">Écouter la météo</span>
              </button>
            </div>

            {/* Adjacent Trust & Claim Evidence */}
            <div className="mt-10 pt-6 border-t border-slate-300/70 dark:border-white/10 w-full flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-slate-600 dark:text-slate-400 font-medium">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Respect absolu de la vie privée</span>
              </div>
              <span className="text-slate-400 dark:text-slate-600 hidden sm:inline">·</span>
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>Modèles météorologiques ECMWF & GFS</span>
              </div>
              <span className="text-slate-400 dark:text-slate-600 hidden sm:inline">·</span>
              <span>Actualisation continue</span>
            </div>
          </div>

          {/* Right Column: Hero Live Glass Card */}
          <div className="lg:col-span-5 relative hero-enter-delayed">
            {/* Glowing background halo */}
            <div className="absolute inset-0 bg-gradient-to-tr from-sky-400/25 to-blue-500/15 dark:from-sky-500/20 dark:to-blue-600/10 rounded-3xl blur-2xl transform scale-95" />

            {/* Glassmorphic Live Weather Card */}
            <div className="relative glass-nav rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-200/80 dark:border-white/15">
              {/* City quick chips header */}
              <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-200 dark:border-white/10">
                <div className="flex items-center gap-1.5 overflow-x-auto py-1 max-w-[280px] scrollbar-none">
                  {POPULAR_CITIES.slice(0, 4).map((city) => (
                    <button
                      key={city.name}
                      onClick={() => onSelectCity(city.name)}
                      className={`px-2.5 py-1 text-xs rounded-lg font-medium whitespace-nowrap transition-all cursor-pointer ${
                        selectedCityName === city.name
                          ? 'bg-sky-600 dark:bg-sky-400 text-white dark:text-slate-950 font-semibold shadow-sm'
                          : 'bg-slate-200/70 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                      }`}
                    >
                      {city.name}
                    </button>
                  ))}
                </div>

                <div className="font-mono text-xs text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-950/60 px-2.5 py-1 rounded-lg border border-sky-300/70 dark:border-sky-400/20 tabular-nums shrink-0 font-semibold">
                  {currentTime || '12:00:00'}
                </div>
              </div>

              {/* City & Date header */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    <span>
                      {weather?.cityName ?? 'Tunis'}, {weather?.country ?? 'Tunisie'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {capitalize(todayDate)}
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/15 dark:bg-emerald-500/10 border border-emerald-600/25 dark:border-emerald-500/20 px-2 py-0.5 rounded-full">
                    En direct
                  </span>
                </div>
              </div>

              {/* Main Temperature Display */}
              <div className="mt-5 flex items-baseline justify-between">
                <div>
                  <div className="font-display font-extrabold text-6xl text-[#0c1e38] dark:text-slate-100 tracking-tight tabular-nums">
                    {weather ? `${weather.temperature}°` : '22°'}
                  </div>
                  <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mt-1 flex items-center gap-2">
                    <span>{weather ? weather.weatherDescription : 'Partiellement nuageux'}</span>
                    <span className="text-slate-400 dark:text-slate-500">·</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      ressenti {weather ? `${weather.apparentTemperature}°` : '21°'}
                    </span>
                  </div>
                </div>

                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-500/15 to-blue-500/10 dark:from-sky-400/20 dark:to-blue-500/10 border border-sky-500/25 dark:border-sky-400/30 flex items-center justify-center shadow-inner gentle-float">
                  <CloudSun className="w-9 h-9 text-sky-600 dark:text-sky-300" />
                </div>
              </div>

              {/* Metric Triad: Humidity, Wind, UV */}
              <div className="mt-6 grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-2xl bg-slate-100/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/5 text-center">
                  <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    <Droplets className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                    <span>Humidité</span>
                  </div>
                  <div className="font-display font-bold text-base text-[#0c1e38] dark:text-slate-100 mt-1 tabular-nums">
                    {weather ? `${weather.humidity}%` : '55%'}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-100/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/5 text-center">
                  <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    <Wind className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                    <span>Vent</span>
                  </div>
                  <div className="font-display font-bold text-base text-[#0c1e38] dark:text-slate-100 mt-1 tabular-nums">
                    {weather ? `${weather.windSpeed} km/h` : '12 km/h'}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-100/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/5 text-center">
                  <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    <Sun className="w-3 h-3 text-amber-500 dark:text-amber-400" />
                    <span>Indice UV</span>
                  </div>
                  <div className="font-display font-bold text-base text-[#0c1e38] dark:text-slate-100 mt-1 tabular-nums">
                    {weather ? `UV ${weather.uvIndex}` : 'UV 3'}
                  </div>
                </div>
              </div>

              {/* Hourly strip mini forecast */}
              {weather && weather.hourly && weather.hourly.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-200 dark:border-white/10">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold mb-2.5">
                    Prochaines heures
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {weather.hourly.slice(0, 4).map((h, i) => (
                      <div
                        key={i}
                        className="py-2 px-1.5 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-slate-200/70 dark:border-transparent text-center flex flex-col items-center justify-center"
                      >
                        <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400">
                          {h.time}
                        </span>
                        <span className="font-bold text-xs text-[#0c1e38] dark:text-slate-100 my-1 tabular-nums">
                          {h.temperature}°
                        </span>
                        <span className="text-[10px] text-sky-700 dark:text-sky-300 font-semibold tabular-nums">
                          {h.precipitationProbability}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Animated Scroll Down Indicator Arrow */}
        <div className="mt-14 flex justify-center">
          <button
            onClick={() => onScrollToSection('direct')}
            className="group flex flex-col items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-300 transition-colors cursor-pointer"
            aria-label="Faire défiler vers le bas"
          >
            <span className="text-[11px] uppercase font-mono tracking-widest text-slate-600 dark:text-slate-400 group-hover:text-sky-700 dark:group-hover:text-sky-300 transition-colors">
              Explorer le radar en direct
            </span>
            <div className="w-10 h-10 rounded-full glass-nav flex items-center justify-center border border-slate-200 dark:border-white/10 group-hover:border-sky-500/40 dark:group-hover:border-sky-400/40 group-hover:bg-sky-500/15 shadow-lg transition-all animate-bounce">
              <ChevronDown className="w-5 h-5 text-sky-600 dark:text-sky-400 group-hover:translate-y-0.5 transition-transform" />
            </div>
          </button>
        </div>
      </div>
    </section>
  );
};
