import React from 'react';
import {
  Volume2,
  VolumeX,
  CloudRain,
  CloudLightning,
  Wind,
  Bird,
  Moon,
  Sparkles,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setVolume } from '../store/slices/soundSlice';
import { audioEngine } from '../utils/audioEngine';
import { WeatherData } from '../utils/weatherApi';

interface AmbientSoundPlayerProps {
  weather: WeatherData | null;
  activeSound: string | null;
  setActiveSound: (type: string | null) => void;
  onToast: (msg: string) => void;
}

export const AmbientSoundPlayer: React.FC<AmbientSoundPlayerProps> = ({
  weather,
  activeSound,
  setActiveSound,
  onToast,
}) => {
  const dispatch = useAppDispatch();
  const volume = useAppSelector((state) => state.sound.volume);

  const soundPresets = [
    {
      id: 'rain',
      name: 'Pluie douce',
      desc: 'Gouttes apaisantes sur vitre et feuillage',
      icon: CloudRain,
      color: 'from-sky-500/20 to-blue-600/10',
      border: 'hover:border-sky-400/40',
    },
    {
      id: 'thunder',
      name: 'Orage lointain',
      desc: 'Grondements graves et pluie enveloppante',
      icon: CloudLightning,
      color: 'from-indigo-500/20 to-purple-600/10',
      border: 'hover:border-indigo-400/40',
    },
    {
      id: 'wind',
      name: 'Brise marine',
      desc: 'Rafales douces et souffle d’air frais',
      icon: Wind,
      color: 'from-teal-500/20 to-emerald-600/10',
      border: 'hover:border-teal-400/40',
    },
    {
      id: 'birds',
      name: 'Oiseaux à l’aube',
      desc: 'Chant matinal sous une brise printanière',
      icon: Bird,
      color: 'from-amber-500/20 to-orange-600/10',
      border: 'hover:border-amber-400/40',
    },
    {
      id: 'crickets',
      name: 'Nuit & Grillons',
      desc: 'Atmosphère calme d’une chaude nuit d’été',
      icon: Moon,
      color: 'from-blue-500/20 to-violet-600/10',
      border: 'hover:border-violet-400/40',
    },
  ];

  const handleToggle = (id: string) => {
    if (activeSound === id) {
      audioEngine.stop();
      setActiveSound(null);
      onToast('Ambiance sonore désactivée');
    } else {
      audioEngine.play(id as 'rain' | 'wind' | 'thunder' | 'crickets' | 'birds', volume);
      setActiveSound(id);
      const name = soundPresets.find((s) => s.id === id)?.name || id;
      onToast(`Ambiance activée : ${name}`);
    }
  };

  const handleVolumeChange = (newVol: number) => {
    dispatch(setVolume(newVol));
    audioEngine.setVolume(newVol);
  };

  const handleSyncWithWeather = () => {
    if (!weather) {
      handleToggle('rain');
      return;
    }
    const code = weather.weatherCode;
    let chosen = 'birds';
    if (code >= 95) {
      chosen = 'thunder';
    } else if (code >= 51 && code <= 82) {
      chosen = 'rain';
    } else if (weather.windSpeed > 20 || code >= 2) {
      chosen = 'wind';
    } else if (!weather.isDay) {
      chosen = 'crickets';
    } else {
      chosen = 'birds';
    }
    handleToggle(chosen);
  };

  return (
    <section id="ambiance" className="py-20 relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="glass-panel rounded-3xl p-8 sm:p-10 border border-slate-200/80 dark:border-white/10 shadow-2xl relative overflow-hidden">
          {/* Ambient light glow behind */}
          <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-sky-400/15 dark:bg-sky-500/10 blur-[100px]" />

          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 pb-8 border-b border-slate-200 dark:border-white/10">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400 font-mono">
                <Volume2 className="w-4 h-4" />
                <span>Pixabay Sound Effects · Audio Ambiant</span>
              </div>
              <h2 className="mt-2 text-2xl sm:text-3xl font-display font-extrabold text-[#0c1e38] dark:text-slate-100 tracking-tight">
                Ambiance sonore immersive
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-xl">
                Ambiances jouées immédiatement via la synthèse Web Audio intégrée (hors ligne), et
                automatiquement remplacées par vos fichiers MP3 Pixabay dès qu’ils sont placés dans{' '}
                <code className="text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-transparent px-1 py-0.5 rounded font-mono text-xs">
                  public/sounds/
                </code>
                .
              </p>
            </div>

            {/* Controls: Volume + Sync */}
            <div className="flex flex-wrap items-center gap-4 w-full lg:w-auto">
              {/* Sync button */}
              <button
                onClick={handleSyncWithWeather}
                className="px-4 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-600/25 dark:border-sky-400/30 text-sky-800 dark:text-sky-300 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer"
                title="Détecter la météo actuelle et lancer le son correspondant"
              >
                <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>Synchroniser météo ({weather?.cityName ?? 'Tunis'})</span>
              </button>

              {/* Volume Slider */}
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                <Volume2 className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-24 accent-sky-600 dark:accent-sky-400 cursor-pointer"
                  title="Volume de l'ambiance"
                />
                <span className="text-xs font-mono text-slate-700 dark:text-slate-400 tabular-nums w-8">
                  {Math.round(volume * 100)}%
                </span>
              </div>

              {activeSound && (
                <button
                  onClick={() => {
                    audioEngine.stop();
                    setActiveSound(null);
                    onToast('Ambiance arrêtée');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-700 dark:text-red-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <VolumeX className="w-4 h-4" />
                  <span>Couper</span>
                </button>
              )}
            </div>
          </div>

          {/* Sound Presets Cards */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {soundPresets.map((preset) => {
              const Icon = preset.icon;
              const isPlayingThis = activeSound === preset.id;

              return (
                <button
                  key={preset.id}
                  onClick={() => handleToggle(preset.id)}
                  className={`text-left p-5 rounded-2xl border transition-all duration-200 relative group flex flex-col justify-between cursor-pointer ${
                    isPlayingThis
                      ? 'bg-sky-500/15 dark:bg-sky-500/20 border-sky-500 dark:border-sky-400 shadow-lg shadow-sky-500/20 ring-1 ring-sky-500 dark:ring-sky-400'
                      : `bg-slate-100/85 dark:bg-white/5 border-slate-200/80 dark:border-white/10 ${preset.border} hover:bg-white dark:hover:bg-white/10`
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                          isPlayingThis
                            ? 'bg-sky-600 dark:bg-sky-400 text-white dark:text-slate-950 shadow-md'
                            : 'bg-sky-500/10 dark:bg-white/10 text-sky-600 dark:text-sky-300 group-hover:bg-sky-500/20 dark:group-hover:bg-sky-400/20'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>

                      {isPlayingThis && (
                        <span className="flex items-center gap-1">
                          <span className="w-1 h-3 bg-sky-600 dark:bg-sky-400 animate-pulse rounded-full" />
                          <span className="w-1 h-5 bg-sky-500 dark:bg-sky-300 animate-pulse delay-75 rounded-full" />
                          <span className="w-1 h-2 bg-sky-600 dark:bg-sky-400 animate-pulse delay-150 rounded-full" />
                        </span>
                      )}
                    </div>

                    <h3 className="font-display font-bold text-[#0c1e38] dark:text-slate-100 text-sm">
                      {preset.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {preset.desc}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200 dark:border-white/10 text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                    {isPlayingThis ? 'En cours de lecture · Cliquer pour arrêter' : 'Écouter'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
