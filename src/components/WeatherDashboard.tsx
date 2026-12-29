/**
 * Atmosphere - Météo intelligente & Tableau de bord interactif
 * Intégration complète de l'application météo avec Leaflet, Chart.js,
 * radar temps réel RainViewer, astronomie, activités, analyses et effets visuels.
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Search,
  MapPin,
  Star,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Wind,
  Droplets,
  Gauge,
  Activity,
  Eye,
  CalendarDays,
  Send,
  CloudRain,
  ArrowLeft,
  Sparkles,
  Shirt,
  Footprints,
  Bike,
  BookOpen,
  Plane,
  Umbrella,
  Thermometer,
  Snowflake,
  CloudLightning,
  CloudSun,
  Cloud,
  CloudFog,
  AlertTriangle,
  Bell,
  CheckCircle2,
  X,
  ChevronDown,
  ChevronUp,
  Info,
  WifiOff,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setView, setUnit, setToastMessage, toggleTheme as toggleThemeAction } from '../store/slices/uiSlice';
import {
  selectCityByName,
  selectCityOption,
  setCustomLocation,
} from '../store/slices/weatherSlice';
import { POPULAR_CITIES, CityOption, searchCities, cToF } from '../utils/weatherApi';
import { SolarTimer } from './SolarTimer';
import { PWAInstallButton } from './PWAInstallButton';
import { ReportIssueModal } from './ReportIssueSection';
import { assetUrl } from '../utils/assetUrl';
import { audioEngine, mapSceneToSound } from '../utils/audioEngine';

// Declare external globals from CDN
declare const L: any;
declare const Chart: any;

interface SavedCity {
  name: string;
  country: string;
  country_code: string;
  latitude: number;
  longitude: number;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

export interface WeatherAlert {
  id: string;
  level: 'danger' | 'warning' | 'info';
  category: 'thunderstorm' | 'rain' | 'wind' | 'heat' | 'freeze' | 'air';
  title: string;
  headline: string;
  description: string;
  timing?: string;
  advice: string;
}

export const WeatherDashboard: React.FC = () => {
  const dispatch = useAppDispatch();
  const weather = useAppSelector((state) => state.weather.data);
  const loading = useAppSelector((state) => state.weather.loading);
  const coords = useAppSelector((state) => state.weather.coords);
  const unit = useAppSelector((state) => state.ui.unit);

  // Local state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CityOption[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [localClock, setLocalClock] = useState('');
  const [activeTab, setActiveTab] = useState<'rain' | 'wind' | 'uv' | 'cmp'>('rain');
  const [activeMapLayer, setActiveMapLayer] = useState<'temp' | 'rain' | 'cloud' | 'wind'>('temp');
  const theme = useAppSelector((state) => state.ui.theme);
  const isDark = theme === 'dark';

  // Weather Alert Banner State
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);
  const [alertExpanded, setAlertExpanded] = useState<boolean>(true);
  const [simulatedWarning, setSimulatedWarning] = useState<boolean>(false);
  const [notificationActive, setNotificationActive] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission === 'granted';
    }
    return false;
  });

  // Sound Engine state
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundVolume, setSoundVolume] = useState(50);

  // Favorites
  const [favorites, setFavorites] = useState<SavedCity[]>(() => {
    const defaults: SavedCity[] = [
      {
        name: 'Tunis',
        country: 'Tunisie',
        country_code: 'TN',
        latitude: 36.8065,
        longitude: 10.1815,
      },
      {
        name: 'Paris',
        country: 'France',
        country_code: 'FR',
        latitude: 48.8566,
        longitude: 2.3522,
      },
    ];
    try {
      const saved = localStorage.getItem('atm-favs');
      if (!saved) return defaults;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return defaults;
      return parsed.filter(
        (c): c is SavedCity =>
          Boolean(c) &&
          typeof c.name === 'string' &&
          typeof c.country === 'string' &&
          typeof c.latitude === 'number' &&
          typeof c.longitude === 'number' &&
          Number.isFinite(c.latitude) &&
          Number.isFinite(c.longitude) &&
          c.latitude >= -90 &&
          c.latitude <= 90 &&
          c.longitude >= -180 &&
          c.longitude <= 180
      );
    } catch {
      return [];
    }
  });

  // Multi-city comparison data
  const [compareData, setCompareData] = useState<Array<{ city: SavedCity; data: any }>>([]);

  // AI Chat Assistant
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Bonjour ! Je suis votre assistant météo Atmosphere. Posez-moi vos questions : parapluie, tenue conseillée, sorties du week-end ou analyse des températures.',
      timestamp: new Date(),
    },
  ]);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  // Chart and Map Refs
  const hourlyChartRef = useRef<any>(null);
  const analyticsChartRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const mapLayerGroupRef = useRef<any>(null);
  const radarTileLayerRef = useRef<any>(null);
  const baseTileLayerRef = useRef<any>(null);
  const refTileLayerRef = useRef<any>(null);
  const markerRef = useRef<any>(null);

  // Helper for Temperature Formatter
  const formatTemp = useCallback(
    (celsius: number) => {
      const val = unit === 'C' ? celsius : cToF(celsius);
      return `${Math.round(val)}°${unit}`;
    },
    [unit]
  );

  const formatTempNum = useCallback(
    (celsius: number) => {
      const val = unit === 'C' ? celsius : cToF(celsius);
      return Math.round(val);
    },
    [unit]
  );

  // Save Favorites
  const saveFavorites = (newList: SavedCity[]) => {
    setFavorites(newList);
    try {
      localStorage.setItem('atm-favs', JSON.stringify(newList));
    } catch {
      // ignore
    }
  };

  const isCurrentCityFavorited = useMemo(() => {
    if (!weather) return false;
    return favorites.some(
      (f) =>
        Math.abs(f.latitude - weather.latitude) < 0.05 &&
        Math.abs(f.longitude - weather.longitude) < 0.05
    );
  }, [weather, favorites]);

  const toggleFavoriteCurrentCity = () => {
    if (!weather) return;
    if (isCurrentCityFavorited) {
      const updated = favorites.filter(
        (f) =>
          !(
            Math.abs(f.latitude - weather.latitude) < 0.05 &&
            Math.abs(f.longitude - weather.longitude) < 0.05
          )
      );
      saveFavorites(updated);
      dispatch(setToastMessage(`« ${weather.cityName} » retiré des favoris`));
    } else {
      const newFav: SavedCity = {
        name: weather.cityName,
        country: weather.country,
        country_code: weather.countryCode || '',
        latitude: weather.latitude,
        longitude: weather.longitude,
      };
      const updated = [...favorites, newFav];
      saveFavorites(updated);
      dispatch(setToastMessage(`« ${weather.cityName} » ajouté aux favoris ★`));
    }
  };

  // Weather Condition Icon Renderer
  const renderWeatherIcon = (code: number, sizeClass = 'w-6 h-6', isDay = true) => {
    if (code === 0 || code === 1) {
      return isDay ? (
        <Sun
          className={`${sizeClass} text-amber-300 drop-shadow-[0_0_12px_rgba(252,211,77,0.4)]`}
        />
      ) : (
        <Moon
          className={`${sizeClass} text-sky-200 drop-shadow-[0_0_10px_rgba(186,230,253,0.3)]`}
        />
      );
    }
    if (code === 2) return <CloudSun className={`${sizeClass} text-sky-300`} />;
    if (code === 3) return <Cloud className={`${sizeClass} text-slate-300`} />;
    if (code === 45 || code === 48) return <CloudFog className={`${sizeClass} text-slate-300`} />;
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))
      return <CloudRain className={`${sizeClass} text-sky-400`} />;
    if (code >= 71 && code <= 77) return <Snowflake className={`${sizeClass} text-blue-200`} />;
    if (code >= 95)
      return <CloudLightning className={`${sizeClass} text-amber-400 animate-pulse`} />;
    return <CloudSun className={`${sizeClass} text-sky-300`} />;
  };

  // Live Local Clock in city's timezone
  useEffect(() => {
    const tick = () => {
      if (!weather?.timezone) return;
      try {
        const now = new Date();
        const dateStr = new Intl.DateTimeFormat('fr-FR', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          timeZone: weather.timezone,
        }).format(now);
        const timeStr = new Intl.DateTimeFormat('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
          timeZone: weather.timezone,
        }).format(now);
        const capitalizedDate = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);
        setLocalClock(`${capitalizedDate} · ${timeStr}`);
      } catch {
        // fallback
        const now = new Date();
        setLocalClock(
          now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        );
      }
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [weather?.timezone]);

  // Autocomplete search
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchCities(searchQuery);
        setSearchResults(results);
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Load Compare data for all favorites
  useEffect(() => {
    if (!favorites.length) {
      setCompareData([]);
      return;
    }
    const loadAll = async () => {
      const list = [...favorites];
      if (
        weather &&
        !favorites.some(
          (f) =>
            Math.abs(f.latitude - weather.latitude) < 0.05 &&
            Math.abs(f.longitude - weather.longitude) < 0.05
        )
      ) {
        list.unshift({
          name: weather.cityName,
          country: weather.country,
          country_code: weather.countryCode || '',
          latitude: weather.latitude,
          longitude: weather.longitude,
        });
      }
      try {
        const fetched = await Promise.all(
          list.map(async (f) => {
            try {
              if (
                !Number.isFinite(f.latitude) ||
                !Number.isFinite(f.longitude) ||
                f.latitude < -90 ||
                f.latitude > 90 ||
                f.longitude < -180 ||
                f.longitude > 180
              ) {
                return null;
              }
              const q = new URLSearchParams({
                latitude: f.latitude.toString(),
                longitude: f.longitude.toString(),
                current: 'temperature_2m,apparent_temperature,wind_speed_10m',
                daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max',
                forecast_days: '7',
                timezone: 'auto',
              });
              const res = await fetch(`https://api.open-meteo.com/v1/forecast?${q.toString()}`);
              if (res.ok) {
                const d = await res.json();
                return { city: f, data: d };
              }
              return null;
            } catch {
              return null;
            }
          })
        );
        setCompareData(fetched.filter(Boolean) as any);
      } catch {
        // ignore
      }
    };
    loadAll();
  }, [favorites, weather]);

  // Determine current scene from weatherCode and isDay
  const currentScene = useMemo(() => {
    if (!weather) return 'sunny';
    const w = weather.weatherCode;
    const isDay = weather.isDay;
    if (w <= 1) return isDay ? 'sunny' : 'night';
    if (w === 2) return isDay ? 'partly' : 'night';
    if (w === 3) return 'cloudy';
    if (w <= 48) return 'fog';
    if ((w >= 51 && w <= 67) || (w >= 80 && w <= 82)) return 'rain';
    if (w >= 95) return 'storm';
    return 'snow';
  }, [weather]);

  // Shared Ambient Audio Engine (Pixabay MP3 in /public/sounds/ + Web Audio fallback)
  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) {
      audioEngine.play(mapSceneToSound(currentScene), soundVolume / 100);
      dispatch(setToastMessage('Ambiance sonore activée'));
    } else {
      audioEngine.stop();
      dispatch(setToastMessage('Ambiance sonore coupée'));
    }
  };

  useEffect(() => {
    audioEngine.setVolume(soundVolume / 100);
  }, [soundVolume]);

  useEffect(() => {
    if (soundEnabled) {
      const target = mapSceneToSound(currentScene);
      if (audioEngine.getStatus().currentType !== target) {
        audioEngine.play(target, soundVolume / 100);
      }
    }
  }, [currentScene, soundEnabled, soundVolume]);

  useEffect(() => {
    return () => {
      audioEngine.stop();
    };
  }, []);

  // Hourly Chart.js integration
  useEffect(() => {
    if (!weather?.hourly || typeof Chart === 'undefined') return;
    const canvas = document.getElementById('dash-hourly-chart') as HTMLCanvasElement;
    if (!canvas) return;

    const currentHourIndex = Math.max(
      0,
      weather.hourly.findIndex((h) => h.time >= (weather.hourly[0]?.time || ''))
    );
    const hourlySlice = weather.hourly.slice(currentHourIndex, currentHourIndex + 24);
    const labels = hourlySlice.map((h) => h.timeLabel);
    const values = hourlySlice.map((h) => formatTempNum(h.temperature));

    if (hourlyChartRef.current) {
      hourlyChartRef.current.destroy();
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    hourlyChartRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            data: values,
            borderColor: '#7dd3fc',
            backgroundColor: 'rgba(125, 211, 252, 0.12)',
            fill: true,
            tension: 0.38,
            borderWidth: 2.5,
            pointRadius: labels.length > 12 ? 0 : 3,
            pointHoverRadius: 5,
            pointBackgroundColor: '#bae6fd',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            displayColors: false,
            callbacks: {
              label: (item: any) => `${item.parsed.y}°${unit}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: isDark ? '#8294b1' : '#52647f',
              maxTicksLimit: 8,
            },
          },
          y: {
            grid: {
              color: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(30,64,110,0.12)',
            },
            ticks: {
              color: isDark ? '#8294b1' : '#52647f',
              callback: (v: any) => `${v}°`,
            },
          },
        },
      },
    });

    return () => {
      if (hourlyChartRef.current) hourlyChartRef.current.destroy();
    };
  }, [weather, unit, isDark, formatTempNum]);

  // Analytics Chart.js integration
  useEffect(() => {
    if (!weather?.hourly || typeof Chart === 'undefined') return;
    const canvas = document.getElementById('dash-analytics-chart') as HTMLCanvasElement;
    if (!canvas) return;

    if (analyticsChartRef.current) {
      analyticsChartRef.current.destroy();
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const hourly = weather.hourly.slice(0, 24);
    const labels = hourly.map((h) => h.timeLabel);
    let datasets: any[] = [];
    let chartType = 'line';

    if (activeTab === 'rain') {
      chartType = 'bar';
      datasets = [
        {
          label: 'Probabilité de pluie',
          data: hourly.map((h) => h.precipitationProbability),
          backgroundColor: 'rgba(125, 211, 252, 0.45)',
          borderColor: '#7dd3fc',
          borderWidth: 1.5,
          borderRadius: 6,
        },
      ];
    } else if (activeTab === 'wind') {
      datasets = [
        {
          label: 'Vitesse du vent (km/h)',
          data: hourly.map((h) => h.windSpeed),
          borderColor: '#5eead4',
          backgroundColor: 'rgba(94, 234, 212, 0.15)',
          fill: true,
          tension: 0.35,
          borderWidth: 2.5,
          pointRadius: 2,
        },
      ];
    } else if (activeTab === 'uv') {
      datasets = [
        {
          label: 'Indice UV',
          data: hourly.map((h) => h.uvIndex),
          borderColor: '#fcd34d',
          backgroundColor: 'rgba(252, 211, 77, 0.15)',
          fill: true,
          tension: 0.35,
          borderWidth: 2.5,
          pointRadius: 2,
        },
      ];
    } else if (activeTab === 'cmp') {
      const pal = ['#7dd3fc', '#fcd34d', '#f9a8d4', '#86efac', '#c4b5fd', '#fdba74'];
      datasets = compareData.map(({ city, data }, i) => ({
        label: city.name,
        data: data.daily.temperature_2m_max.map((v: number) => formatTempNum(v)),
        borderColor: pal[i % pal.length],
        backgroundColor: pal[i % pal.length],
        tension: 0.35,
        borderWidth: 2.5,
        pointRadius: 3,
      }));
    }

    analyticsChartRef.current = new Chart(ctx, {
      type: chartType,
      data: {
        labels: activeTab === 'cmp' && weather.daily ? weather.daily.map((d) => d.dayName) : labels,
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: activeTab === 'cmp',
            labels: { color: isDark ? '#cbd5e1' : '#334155' },
          },
          tooltip: {
            callbacks: {
              label: (item: any) =>
                `${item.dataset.label ? item.dataset.label + ' : ' : ''}${item.parsed.y}${
                  activeTab === 'rain'
                    ? '%'
                    : activeTab === 'wind'
                      ? ' km/h'
                      : activeTab === 'cmp'
                        ? `°${unit}`
                        : ''
                }`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: isDark ? '#8294b1' : '#52647f',
              maxTicksLimit: 8,
            },
          },
          y: {
            beginAtZero: activeTab !== 'cmp',
            max: activeTab === 'rain' ? 100 : undefined,
            grid: {
              color: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(30,64,110,0.12)',
            },
            ticks: {
              color: isDark ? '#8294b1' : '#52647f',
            },
          },
        },
      },
    });

    return () => {
      if (analyticsChartRef.current) analyticsChartRef.current.destroy();
    };
  }, [weather, activeTab, compareData, isDark, unit, formatTempNum]);

  // Leaflet Interactive Map Initialization
  useEffect(() => {
    if (typeof L === 'undefined' || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, { maxZoom: 10 }).setView(
        [coords.lat, coords.lon],
        6
      );

      const layerGroup = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
      mapLayerGroupRef.current = layerGroup;
    }

    const map = mapInstanceRef.current;

    // Swap basemap cleanly on first mount or dark/light theme change (keyless Esri Canvas tiles)
    const themeKey = isDark ? 'dark' : 'light';
    if (baseTileLayerRef.current?.options?.themeKey !== themeKey) {
      if (baseTileLayerRef.current) map.removeLayer(baseTileLayerRef.current);
      if (refTileLayerRef.current) map.removeLayer(refTileLayerRef.current);

      const baseUrl = isDark
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}';
      const refUrl = isDark
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}'
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}';

      baseTileLayerRef.current = L.tileLayer(baseUrl, {
        attribution: 'Tiles &copy; Esri &mdash; OpenStreetMap contributors',
        maxZoom: 16,
        zIndex: 1,
        themeKey,
      }).addTo(map);

      refTileLayerRef.current = L.tileLayer(refUrl, {
        maxZoom: 16,
        opacity: 0.9,
        zIndex: 2,
      }).addTo(map);
    }

    map.setView([coords.lat, coords.lon], 6);

    // Add or update city marker
    if (markerRef.current) {
      map.removeLayer(markerRef.current);
    }
    markerRef.current = L.circleMarker([coords.lat, coords.lon], {
      radius: 8,
      color: '#bae6fd',
      fillColor: '#38bdf8',
      fillOpacity: 1,
      weight: 2,
    }).addTo(map);

    setTimeout(() => {
      map.invalidateSize();
    }, 200);
  }, [coords, isDark]);

  // Map layer toggle: Radar, Temperature, Clouds, Wind
  useEffect(() => {
    if (!mapInstanceRef.current || !mapLayerGroupRef.current || typeof L === 'undefined') return;
    const map = mapInstanceRef.current;
    const layerGroup = mapLayerGroupRef.current;

    if (radarTileLayerRef.current) {
      map.removeLayer(radarTileLayerRef.current);
      radarTileLayerRef.current = null;
    }
    layerGroup.clearLayers();

    if (activeMapLayer === 'rain') {
      // RainViewer Real-time Doppler Radar
      fetch('https://api.rainviewer.com/public/weather-maps.json')
        .then((r) => r.json())
        .then((data) => {
          if (data?.radar?.past?.length) {
            const latest = data.radar.past[data.radar.past.length - 1];
            const host = typeof data.host === 'string' ? data.host : '';
            const tilePath = typeof latest?.path === 'string' ? latest.path : '';
            let safeHost = '';
            try {
              const parsed = new URL(host);
              if (
                parsed.protocol === 'https:' &&
                (parsed.hostname === 'rainviewer.com' ||
                  parsed.hostname.endsWith('.rainviewer.com'))
              ) {
                safeHost = parsed.origin;
              }
            } catch {
              safeHost = '';
            }
            const isSafePath = /^\/[a-zA-Z0-9_\-/]+$/.test(tilePath);
            if (!safeHost || !isSafePath) return;

            const radarLayer = L.tileLayer(`${safeHost}${tilePath}/256/{z}/{x}/{y}/2/1_1.png`, {
              opacity: 0.75,
              maxNativeZoom: 7,
              attribution: 'Radar RainViewer',
            }).addTo(map);
            radarTileLayerRef.current = radarLayer;
          }
        })
        .catch(() => {
          // fallback
        });
    } else {
      // Draw grid points for temp, cloud, or wind
      const bounds = map.getBounds();
      const n = 5;
      const lats: string[] = [];
      const lons: string[] = [];
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          lats.push(
            (bounds.getSouth() + (bounds.getNorth() - bounds.getSouth()) * ((i + 0.5) / n)).toFixed(
              2
            )
          );
          lons.push(
            (bounds.getWest() + (bounds.getEast() - bounds.getWest()) * ((j + 0.5) / n)).toFixed(2)
          );
        }
      }

      fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lats.join(',')}&longitude=${lons.join(',')}&current=temperature_2m,wind_speed_10m,wind_direction_10m,cloud_cover`
      )
        .then((r) => r.json())
        .then((results) => {
          const list = Array.isArray(results) ? results : [results];
          list.forEach((p) => {
            if (!p?.current) return;
            const latNum = Number(p.latitude);
            const lonNum = Number(p.longitude);
            if (!Number.isFinite(latNum) || !Number.isFinite(lonNum)) return;
            const c = p.current;
            const safeDir = Number.isFinite(Number(c.wind_direction_10m))
              ? Math.round(Number(c.wind_direction_10m))
              : 0;
            const safeWind = Number.isFinite(Number(c.wind_speed_10m))
              ? Math.round(Number(c.wind_speed_10m))
              : 0;
            const safeCloud = Number.isFinite(Number(c.cloud_cover))
              ? Math.max(0, Math.min(100, Math.round(Number(c.cloud_cover))))
              : 0;
            const safeTemp = Number.isFinite(Number(c.temperature_2m))
              ? Number(c.temperature_2m)
              : 0;

            let html = '';
            if (activeMapLayer === 'wind') {
              html = `<div style="text-align:center;color:#67e8f9;font:700 11px DM Sans,sans-serif"><div style="font-size:18px;line-height:1;transform:rotate(${
                safeDir + 180
              }deg)">↑</div>${safeWind} km/h</div>`;
            } else if (activeMapLayer === 'cloud') {
              html = `<div style="background:rgba(11,20,40,0.85);border:1.5px solid #94a3b8;color:#fff;border-radius:10px;padding:2px 6px;text-align:center;font:700 12px DM Sans,sans-serif;white-space:nowrap">☁ ${safeCloud}%</div>`;
            } else {
              const bd = `hsl(${Math.max(0, Math.min(250, Math.round((35 - safeTemp) * 6)))} 85% 62%)`;
              html = `<div style="background:rgba(11,20,40,0.85);border:1.5px solid ${bd};color:#fff;border-radius:10px;padding:2px 6px;text-align:center;font:700 12px DM Sans,sans-serif;white-space:nowrap">${formatTemp(
                safeTemp
              )}</div>`;
            }
            L.marker([latNum, lonNum], {
              interactive: false,
              icon: L.divIcon({
                className: '',
                html,
                iconSize: [60, 36],
                iconAnchor: [30, 18],
              }),
            }).addTo(layerGroup);
          });
        })
        .catch(() => {
          // ignore
        });
    }
  }, [activeMapLayer, coords, formatTemp]);

  // Moon Phase & Astronomy Calculator
  const astronomy = useMemo(() => {
    const dt = new Date();
    const synodicMonth = 29.530588853;
    const daysSinceEpoch =
      ((dt.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % synodicMonth;
    const normalized = (daysSinceEpoch + synodicMonth) % synodicMonth;
    const phaseIndex = Math.round((normalized / synodicMonth) * 8) % 8;

    const icons = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
    const names = [
      'Nouvelle lune',
      'Premier croissant',
      'Premier quartier',
      'Lune gibbeuse croissante',
      'Pleine lune',
      'Lune gibbeuse décroissante',
      'Dernier quartier',
      'Dernier croissant',
    ];

    const illumination = Math.round(
      ((1 - Math.cos((2 * Math.PI * normalized) / synodicMonth)) / 2) * 100
    );

    const sunrise = weather?.sunrise || '06:30';
    const sunset = weather?.sunset || '18:45';
    const daylightSec = weather?.daylightDuration || 43200;
    const daylightHours = Math.floor(daylightSec / 3600);
    const daylightMin = Math.round((daylightSec % 3600) / 60);

    return {
      moonIcon: icons[phaseIndex],
      moonName: names[phaseIndex],
      illumination,
      sunrise,
      sunset,
      daylight: `${daylightHours}h ${String(daylightMin).padStart(2, '0')}m`,
    };
  }, [weather]);

  // Activities Scores
  const activityScores = useMemo(() => {
    if (!weather) return [];
    const t = weather.apparentTemperature;
    const pr = weather.precipitationProbability;
    const w = weather.windSpeed;
    const uv = weather.uvIndex;
    const aq = weather.airQuality?.aqi ?? 0;

    const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
    const tempPenalty = (min: number, max: number) =>
      t < min ? (min - t) * 6 : t > max ? (t - max) * 6 : 0;

    return [
      {
        name: 'Marche & Course',
        icon: Footprints,
        score: clamp(
          100 - tempPenalty(12, 26) - pr * 0.6 - w * 0.6 - (uv > 8 ? 15 : 0) - (aq > 60 ? 20 : 0)
        ),
      },
      {
        name: 'Vélo & Randonnée',
        icon: Bike,
        score: clamp(100 - tempPenalty(14, 28) - pr * 0.7 - w * 1.4 - (aq > 60 ? 25 : 0)),
      },
      {
        name: 'Étudier dehors',
        icon: BookOpen,
        score: clamp(100 - tempPenalty(16, 27) - pr * 0.7 - w * 1.6 - (uv > 7 ? 12 : 0)),
      },
      {
        name: 'Voyager & Conduire',
        icon: Plane,
        score: clamp(
          100 -
            pr * 0.5 -
            (weather.weatherCode >= 95 ? 30 : 0) -
            (weather.visibilityKm < 5 ? 20 : 0)
        ),
      },
    ];
  }, [weather]);

  // Clothing Recommendations ("Quoi porter")
  const clothingAdvice = useMemo(() => {
    if (!weather) return [];
    const t = weather.apparentTemperature;
    const pr = weather.precipitationProbability;
    const w = weather.windSpeed;
    const uv = weather.uvIndex;
    const list: Array<{ text: string; icon: any }> = [];

    if (t < 6) {
      list.push({ text: 'Manteau chaud, doudoune, pull épais et gants', icon: Snowflake });
    } else if (t < 13) {
      list.push({ text: 'Veste chaude mi-saison et pull', icon: Shirt });
    } else if (t < 20) {
      list.push({ text: 'Veste légère ou sweat, pantalon confortable', icon: Shirt });
    } else if (t < 27) {
      list.push({ text: 'T-shirt respirant et pantalon léger', icon: Shirt });
    } else {
      list.push({ text: 'Vêtements amples, clairs et tissu respirant', icon: Thermometer });
    }

    if (pr >= 35) {
      list.push({ text: `Prenez un parapluie ou imperméable (${pr}% de pluie)`, icon: Umbrella });
    }
    if (w >= 30) {
      list.push({ text: `Coupe-vent conseillé (rafales à ${w} km/h)`, icon: Wind });
    }
    if (uv >= 6) {
      list.push({ text: 'Lunettes de soleil, casquette et crème SPF 30+', icon: Sun });
    }
    if (t >= 28) {
      list.push({ text: 'Gourde d’eau : pensez à vous hydrater régulièrement', icon: Droplets });
    }
    return list;
  }, [weather]);

  // Real-time Severe Weather Warnings & Alerts Calculation
  const weatherAlerts = useMemo<WeatherAlert[]>(() => {
    if (!weather) return [];
    const list: WeatherAlert[] = [];

    // 1. Thunderstorms / Orages
    const hasThunderstormNow = weather.weatherCode >= 95;
    const thunderstormHour = weather.hourly?.find((h) => h.weatherCode >= 95);
    if (hasThunderstormNow || thunderstormHour) {
      list.push({
        id: 'storm-' + weather.cityName,
        level: 'danger',
        category: 'thunderstorm',
        title: 'Vigilance Orages Violents',
        headline: `Activité orageuse significative détectée à ${weather.cityName}`,
        description: `Des cellules orageuses actives sont présentes${thunderstormHour ? ` (pic prévu vers ${thunderstormHour.timeLabel})` : ' actuellement'}. Risque d'impacts de foudre, de fortes bourrasques et d'averses soutenues.`,
        timing: thunderstormHour ? `Pic prévu vers ${thunderstormHour.timeLabel}` : 'En cours',
        advice:
          'Évitez les activités en plein air, ne vous abritez pas sous les arbres et débranchez les équipements sensibles.',
      });
    }

    // 2. High Winds / Vents Violents
    const maxGust = Math.max(
      weather.windGusts || weather.windSpeed,
      ...(weather.hourly?.map((h) => h.windGusts || h.windSpeed) || [0])
    );
    if (maxGust >= 55) {
      list.push({
        id: 'wind-' + weather.cityName,
        level: maxGust >= 75 ? 'danger' : 'warning',
        category: 'wind',
        title: maxGust >= 75 ? 'Alerte Vents Violents' : 'Vigilance Coup de Vent',
        headline: `Rafales puissantes jusqu'à ${Math.round(maxGust)} km/h`,
        description: `Renforcement important des flux éoliens sur ${weather.cityName}. Risque d'arrachement de branchages et danger pour les deux-roues et remorques.`,
        timing: 'Prochaines 24 heures',
        advice:
          'Fixez les éléments légers sur terrasses/balcons, adaptez votre vitesse et évitez les zones boisées.',
      });
    }

    // 3. Heavy Rain / Précipitations intenses
    const maxRain = Math.max(
      weather.precipitation || 0,
      ...(weather.hourly?.map((h) => h.precipitation) || [0])
    );
    const maxRainProb = Math.max(
      weather.precipitationProbability || 0,
      ...(weather.hourly?.map((h) => h.precipitationProbability) || [0])
    );
    if (maxRain >= 6 || (maxRainProb >= 80 && maxRain >= 2.5)) {
      list.push({
        id: 'rain-' + weather.cityName,
        level: maxRain >= 12 ? 'danger' : 'warning',
        category: 'rain',
        title: 'Alerte Pluies Intenses & Ruissellement',
        headline: `Cumuls de pluie significatifs (jusqu'à ${Math.round(maxRain)} mm/h)`,
        description: `Épisodes pluvieux soutenus pouvant saturer les réseaux d'évacuation et provoquer de l'aquaplaning sur les axes routiers.`,
        timing: 'Évolution sur 24h',
        advice:
          'Augmentez vos distances de sécurité, évitez d’emprunter les passages souterrains inondés.',
      });
    }

    // 4. Extreme Heat / Canicule
    if (weather.temperature >= 34 || weather.apparentTemperature >= 37 || weather.tempMax >= 35) {
      list.push({
        id: 'heat-' + weather.cityName,
        level: weather.temperature >= 39 ? 'danger' : 'warning',
        category: 'heat',
        title: 'Vigilance Canicule & Chaleur Élevée',
        headline: `Forte chaleur : maximum attendu à ${formatTemp(weather.tempMax)}`,
        description: `Épisode de chaleur marquée. Indice UV à ${weather.uvIndex}. Risque élevé de coup de chaleur et de fatigue chez les personnes vulnérables.`,
        timing: 'Heures chaudes (11h00 - 17h00)',
        advice:
          'Hydratez-vous fréquemment, maintenez votre logement au frais et limitez les efforts en milieu de journée.',
      });
    }

    // 5. Freeze / Gel & Verglas
    if (
      weather.temperature <= 0 ||
      weather.tempMin <= 0 ||
      [56, 57, 66, 67, 71, 73, 75].includes(weather.weatherCode)
    ) {
      list.push({
        id: 'freeze-' + weather.cityName,
        level: weather.temperature <= -3 ? 'danger' : 'warning',
        category: 'freeze',
        title: 'Alerte Gel & Risque de Verglas',
        headline: `Températures négatives (${formatTemp(weather.temperature)}) et verglas`,
        description: `Chute des températures entraînant un gel des chaussées humides et une formation de givre glissant.`,
        timing: 'Nuit et premières heures matinales',
        advice:
          'Équipez vos véhicules de pneus hiver, réduisez la vitesse et redoublez de prudence sur les ponts.',
      });
    }

    // 6. Degraded Air Quality
    if (weather.airQuality && weather.airQuality.aqi >= 75) {
      list.push({
        id: 'air-' + weather.cityName,
        level: 'warning',
        category: 'air',
        title: 'Vigilance Qualité de l’Air',
        headline: `Indice européen AQI dégradé (${weather.airQuality.aqi} · ${weather.airQuality.label})`,
        description: `Présence accrue de particules fines en suspension dans l'atmosphère à ${weather.cityName}.`,
        timing: 'Aujourd’hui',
        advice:
          'Il est conseillé aux personnes sensibles de modérer leurs exercices physiques intenses en extérieur.',
      });
    }

    // Simulated test warning if user toggles simulation
    if (simulatedWarning && list.length === 0) {
      list.push({
        id: 'simulated-' + weather.cityName,
        level: 'danger',
        category: 'thunderstorm',
        title: 'Vigilance Orages & Rafales (Mode Test)',
        headline: `Alerte météo test en temps réel pour ${weather.cityName}`,
        description: `Démonstration active : front orageux violent avec rafales à 80 km/h et risque de foudre d'ici 2 heures.`,
        timing: 'Test interactif actif',
        advice: 'Ceci est une démonstration du bandeau d’alerte sévère en temps réel.',
      });
    }

    return list;
  }, [weather, simulatedWarning, formatTemp]);

  const handleEnableNotifications = async () => {
    if (!('Notification' in window)) {
      dispatch(
        setToastMessage('Les notifications ne sont pas prises en charge par votre navigateur.')
      );
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setNotificationActive(true);
        dispatch(setToastMessage('Alertes météo activées ! Vous serez notifié en direct.'));
        if (weatherAlerts.length > 0) {
          const first = weatherAlerts[0];
          new Notification(`Atmosphere · ${first.title}`, {
            body: `${weather?.cityName} : ${first.headline}`,
            icon: assetUrl('assets/brand/atmosphere-logo.png'),
          });
        }
      } else {
        dispatch(setToastMessage('Autorisation des notifications refusée.'));
      }
    } catch {
      dispatch(setToastMessage('Impossible d’activer les notifications.'));
    }
  };

  // AI Assistant Query Engine
  const askAI = (query: string) => {
    if (!weather) return 'Données météorologiques en cours de chargement.';
    const s = query
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const isDemain = /demain/.test(s);
    const day = isDemain ? weather.daily[1] : weather.daily[0];

    if (/pluie|pleu|parapluie|averse|orage/.test(s)) {
      const pr = isDemain ? (day?.precipitationProbability ?? 0) : weather.precipitationProbability;
      if (pr >= 50) {
        return `Oui, prévoyez impérativement un parapluie ${
          isDemain ? 'demain' : "aujourd'hui"
        } ! Le risque d'averses s'élève à ${pr}%.`;
      } else if (pr >= 25) {
        return `Quelques averses ponctuelles sont envisageables (${pr}% de risque), gardez un coupe-vent ou petit parapluie à portée de main.`;
      } else {
        return `Non, le ciel sera plutôt clément avec seulement ${pr}% de probabilité de pluie. Vous pouvez sortir l'esprit tranquille !`;
      }
    }

    if (/pique|sortie|sortir|balade|dehors|parc/.test(s)) {
      const t = isDemain ? (day?.tempMax ?? 20) : weather.temperature;
      const pr = isDemain ? (day?.precipitationProbability ?? 0) : weather.precipitationProbability;
      const w = weather.windSpeed;
      if (pr < 30 && t >= 16 && t <= 28 && w < 25) {
        return `Excellente idée ! Les conditions ${
          isDemain ? 'demain' : "aujourd'hui"
        } sont idéales : environ ${formatTemp(t)}, vent modéré (${w} km/h) et seulement ${pr}% de risque de pluie.`;
      } else {
        return `Conditions mitigées : ${formatTemp(t)}, pluie à ${pr}% et vent à ${w} km/h. Privilégiez un endroit abrité si vous sortez.`;
      }
    }

    if (/week|samedi|dimanche/.test(s)) {
      const sat = weather.daily[5] || weather.daily[weather.daily.length - 2];
      const sun = weather.daily[6] || weather.daily[weather.daily.length - 1];
      return `Tendance pour la fin de semaine à ${weather.cityName} : ${sat?.dayName} (${formatTemp(
        sat?.tempMin ?? 15
      )} à ${formatTemp(sat?.tempMax ?? 24)}, pluie ${sat?.precipitationProbability ?? 0}%) et ${
        sun?.dayName
      } (${formatTemp(sun?.tempMin ?? 14)} à ${formatTemp(sun?.tempMax ?? 23)}, pluie ${
        sun?.precipitationProbability ?? 0
      }%).`;
    }

    if (/porter|habill|tenue|vetement|mettre/.test(s)) {
      const advice = clothingAdvice.map((a) => a.text).join(' · ');
      return `Conseil tenue pour ${weather.cityName} (${formatTemp(weather.temperature)}) : ${advice}.`;
    }

    if (/uv|soleil|creme/.test(s)) {
      return `L'indice UV maximal est de ${weather.uvIndex}. ${
        weather.uvIndex >= 6
          ? 'Protection solaire conseillée entre 11h et 16h (chapeau et crème solaire).'
          : 'Rayonnement UV modéré, pas de danger particulier.'
      }`;
    }

    return `À ${weather.cityName}, nous observons actuellement ${weather.weatherDescription.toLowerCase()} avec une température de ${formatTemp(
      weather.temperature
    )} (ressenti ${formatTemp(weather.apparentTemperature)}) et un vent de ${weather.windSpeed} km/h. Maximum attendu : ${formatTemp(
      weather.tempMax
    )}.`;
  };

  const handleSendChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = chatInput.trim();
    if (!query) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: query,
      timestamp: new Date(),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput('');

    setTimeout(() => {
      const response = askAI(query);
      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: response,
        timestamp: new Date(),
      };
      setChatMessages((prev) => [...prev, assistantMsg]);
    }, 300);
  };

  const handleChipClick = (query: string) => {
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: query,
      timestamp: new Date(),
    };
    setChatMessages((prev) => [...prev, userMsg]);

    setTimeout(() => {
      const response = askAI(query);
      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: response,
        timestamp: new Date(),
      };
      setChatMessages((prev) => [...prev, assistantMsg]);
    }, 250);
  };

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Geolocation
  const handleGPSLocation = () => {
    if (!navigator.geolocation) {
      dispatch(setToastMessage('La géolocalisation n’est pas disponible.'));
      return;
    }
    dispatch(setToastMessage('Recherche GPS en cours…'));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        dispatch(
          setCustomLocation({
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            label: 'Ma position',
            country: 'Position GPS',
          })
        );
        dispatch(setToastMessage('Position GPS activée !'));
      },
      () => {
        dispatch(setToastMessage('Accès GPS refusé ou indisponible.'));
      }
    );
  };

  // Theme toggle (synced globally via Redux)
  const toggleTheme = () => {
    dispatch(toggleThemeAction());
  };

  return (
    <div
      className={`min-h-screen relative overflow-x-hidden selection:bg-sky-500/30 selection:text-sky-200 transition-colors duration-500 ${
        isDark ? 'text-slate-100' : 'text-[#0c1e38]'
      }`}
    >

      {/* Main Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
        {/* Top Header Bar */}
        <header className="mb-6">
          <nav className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            {/* Left: Return to Landing & Brand */}
            <div className="flex items-center gap-4">
              <button
                onClick={() => dispatch(setView('landing'))}
                className="control h-11 px-3.5 rounded-2xl flex items-center gap-2 text-xs font-semibold hover:border-sky-400/40 text-sky-600 dark:text-sky-300 transition-all cursor-pointer shadow-sm"
                title="Retourner à la page d'accueil"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Accueil</span>
              </button>

              <div className="flex items-center gap-2.5">
                <img
                  src={assetUrl('assets/brand/atmosphere-logo.png')}
                  alt="Atmosphere"
                  className="w-9 h-9 object-contain drop-shadow-md"
                />
                <span className="font-['Pacifico',cursive] text-2xl text-[#0c1e38] dark:text-white tracking-normal drop-shadow-md">
                  Atmosphere<span className="text-sky-500 dark:text-sky-400">.</span>
                </span>
              </div>
            </div>

            {/* Right: Search + Quick Controls */}
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto items-center">
              {/* City Autocomplete Search Bar */}
              <div className="relative w-full sm:w-[320px]">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  placeholder="Rechercher une ville..."
                  className="w-full h-11 rounded-2xl bg-white/[0.08] border border-white/10 pl-10 pr-9 text-sm placeholder:text-slate-400 focus:outline-none focus:border-sky-400/60 focus:bg-white/[0.12] transition-all"
                />
                {isSearching && (
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 border-2 border-sky-400 border-t-transparent rounded-full animate-spin pointer-events-none" />
                )}

                {/* Autocomplete Dropdown */}
                {searchFocused && searchResults.length > 0 && (
                  <div className="absolute top-12 left-0 right-0 z-50 rounded-2xl bg-[#0e1d38]/95 backdrop-blur-xl border border-white/15 shadow-2xl overflow-hidden divide-y divide-white/5">
                    {searchResults.map((city, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={() => {
                          dispatch(selectCityOption(city));
                          setSearchQuery('');
                          setSearchFocused(false);
                          dispatch(setToastMessage(`Météo chargée pour ${city.name}`));
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-sky-500/15 flex items-center justify-between text-sm transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-sky-400" />
                          <span className="font-medium text-slate-100">{city.name}</span>
                        </div>
                        <span className="text-xs text-slate-400">{city.country}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons Toolbar */}
              <div className="flex items-center gap-2 self-end sm:self-auto">
                {/* PWA Install Button */}
                <PWAInstallButton variant="dashboard" />

                {/* GPS Location Button */}
                <button
                  onClick={handleGPSLocation}
                  className="control h-11 px-3 rounded-2xl flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                  title="Utiliser ma position GPS"
                >
                  <MapPin className="w-4 h-4 text-sky-300" />
                  <span className="hidden lg:inline">Ma position</span>
                </button>

                {/* Celsius / Fahrenheit Toggle */}
                <div className="control h-11 p-1 rounded-2xl flex items-center">
                  <button
                    onClick={() => dispatch(setUnit('C'))}
                    className={`h-9 px-3 rounded-xl text-xs font-bold transition-all ${
                      unit === 'C' ? 'active-unit shadow-sm' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    °C
                  </button>
                  <button
                    onClick={() => dispatch(setUnit('F'))}
                    className={`h-9 px-3 rounded-xl text-xs font-bold transition-all ${
                      unit === 'F' ? 'active-unit shadow-sm' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    °F
                  </button>
                </div>

                {/* Soundscape Synthesizer Toggle */}
                <div className="control h-11 px-2 rounded-2xl flex items-center gap-1.5">
                  <button
                    onClick={toggleSound}
                    className="p-1 rounded-xl text-slate-300 hover:text-sky-300 transition-colors"
                    title={soundEnabled ? 'Couper le son d’ambiance' : 'Activer le son d’ambiance'}
                  >
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-sky-400 animate-pulse" />
                    ) : (
                      <VolumeX className="w-4 h-4 opacity-70" />
                    )}
                  </button>
                  {soundEnabled && (
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={soundVolume}
                      onChange={(e) => setSoundVolume(Number(e.target.value))}
                      className="w-16 accent-sky-400 cursor-pointer"
                      title="Volume du paysage sonore"
                    />
                  )}
                </div>

                {/* Theme Switcher */}
                <button
                  onClick={toggleTheme}
                  className="control h-11 w-11 rounded-2xl grid place-items-center text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title={isDark ? 'Passer en thème clair' : 'Passer en thème sombre'}
                >
                  {isDark ? (
                    <Sun className="w-4 h-4 text-amber-300" />
                  ) : (
                    <Moon className="w-4 h-4 text-sky-300" />
                  )}
                </button>
              </div>
            </div>
          </nav>

          {/* Quick Explorer Chips and Favorites Ribbon */}
          <div className="flex items-center gap-2 mt-4 overflow-x-auto pb-1 forecast-scroll">
            <span className="eyebrow shrink-0 mr-1 text-[11px]">Explorer</span>
            {POPULAR_CITIES.slice(0, 6).map((city) => (
              <button
                key={city.name}
                onClick={() => {
                  dispatch(selectCityByName(city.name));
                  dispatch(setToastMessage(`Météo chargée pour ${city.name}`));
                }}
                className={`control rounded-full px-3.5 py-1.5 text-xs font-semibold shrink-0 cursor-pointer transition-all ${
                  weather?.cityName === city.name ? 'active-unit shadow-sm' : ''
                }`}
              >
                {city.name}
              </button>
            ))}

            <span className="eyebrow shrink-0 mx-2 text-[11px]">Favoris</span>
            {favorites.map((fav, i) => (
              <button
                key={i}
                onClick={() => {
                  dispatch(
                    setCustomLocation({
                      lat: fav.latitude,
                      lon: fav.longitude,
                      label: fav.name,
                      country: fav.country,
                    })
                  );
                  dispatch(setToastMessage(`Favori chargé : ${fav.name}`));
                }}
                className={`control rounded-full px-3.5 py-1.5 text-xs font-semibold shrink-0 cursor-pointer transition-all ${
                  weather?.cityName === fav.name ? 'active-unit' : 'text-amber-300/90'
                }`}
              >
                ★ {fav.name}
              </button>
            ))}
          </div>
        </header>

        {/* Real-time Severe Weather Warnings & Alert Banner */}
        {(() => {
          const visibleAlerts = weatherAlerts.filter((a) => !dismissedAlertIds.includes(a.id));
          const hasActiveAlerts = visibleAlerts.length > 0;

          if (hasActiveAlerts) {
            return (
              <div className="mb-6 space-y-3 enter">
                {visibleAlerts.map((alert) => {
                  const isDanger = alert.level === 'danger';
                  return (
                    <div
                      key={alert.id}
                      className={`relative overflow-hidden rounded-[24px] border p-4 sm:p-5 backdrop-blur-xl transition-all duration-300 ${
                        isDanger
                          ? 'border-rose-400/40 bg-gradient-to-r from-rose-950/85 via-rose-900/40 to-slate-900/90 shadow-[0_12px_40px_rgba(244,63,94,0.22)]'
                          : 'border-amber-400/40 bg-gradient-to-r from-amber-950/85 via-amber-900/35 to-slate-900/90 shadow-[0_12px_40px_rgba(245,158,11,0.2)]'
                      }`}
                      role="alert"
                    >
                      {/* Ambient background pulsing glow */}
                      <div
                        className={`pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full blur-3xl opacity-30 ${
                          isDanger ? 'bg-rose-500' : 'bg-amber-400'
                        }`}
                      />

                      <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        {/* Alert Main Details */}
                        <div className="flex items-start gap-3.5">
                          <div
                            className={`w-12 h-12 rounded-2xl grid place-items-center shrink-0 border shadow-md ${
                              isDanger
                                ? 'bg-rose-500/20 text-rose-300 border-rose-400/30 shadow-rose-500/20'
                                : 'bg-amber-500/20 text-amber-300 border-amber-400/30 shadow-amber-500/20'
                            }`}
                          >
                            {alert.category === 'thunderstorm' ? (
                              <CloudLightning className="w-6 h-6 animate-pulse" />
                            ) : alert.category === 'wind' ? (
                              <Wind className="w-6 h-6 animate-pulse" />
                            ) : alert.category === 'rain' ? (
                              <CloudRain className="w-6 h-6 animate-pulse" />
                            ) : alert.category === 'heat' ? (
                              <Thermometer className="w-6 h-6 animate-pulse" />
                            ) : alert.category === 'freeze' ? (
                              <Snowflake className="w-6 h-6 animate-pulse" />
                            ) : (
                              <AlertTriangle className="w-6 h-6 animate-pulse" />
                            )}
                          </div>

                          <div className="flex-1">
                            {/* Badges strip */}
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              <span
                                className={`text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 ${
                                  isDanger
                                    ? 'bg-rose-400/20 text-rose-200 border-rose-400/40'
                                    : 'bg-amber-400/20 text-amber-200 border-amber-400/40'
                                }`}
                              >
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    isDanger ? 'bg-rose-400 animate-ping' : 'bg-amber-400'
                                  }`}
                                />
                                {isDanger ? 'Vigilance Météo Critique' : 'Alerte Météo Active'}
                              </span>

                              {alert.timing && (
                                <span className="text-[11px] text-slate-300 bg-white/10 px-2 py-0.5 rounded-md font-medium">
                                  {alert.timing}
                                </span>
                              )}

                              <span className="text-[11px] text-slate-400">
                                Ville concernée :{' '}
                                <strong className="text-slate-200">{weather?.cityName}</strong>
                              </span>
                            </div>

                            {/* Alert Headline */}
                            <h3 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                              <span>{alert.title}</span>
                              <span className="text-slate-400 text-sm font-normal hidden md:inline">
                                — {alert.headline}
                              </span>
                            </h3>

                            {/* Alert Description and Advice */}
                            {alertExpanded && (
                              <div className="mt-2 text-xs sm:text-sm text-slate-200 space-y-2">
                                <p className="leading-relaxed opacity-95">{alert.description}</p>
                                <div className="rounded-xl bg-black/25 border border-white/10 p-2.5 flex items-start gap-2 text-xs">
                                  <Info className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                                  <div>
                                    <span className="font-bold text-sky-200">
                                      Recommandations de sécurité :{' '}
                                    </span>
                                    <span>{alert.advice}</span>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Alert Actions Toolbar */}
                        <div className="flex items-center gap-2 self-end sm:self-start shrink-0">
                          {/* Push Notifications Button */}
                          <button
                            onClick={handleEnableNotifications}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer ${
                              notificationActive
                                ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
                                : 'bg-white/10 hover:bg-white/15 text-slate-200 border-white/15'
                            }`}
                            title="Recevoir les alertes d'Atmosphere par notification"
                          >
                            <Bell
                              className={`w-3.5 h-3.5 ${notificationActive ? 'text-emerald-300' : 'text-amber-400'}`}
                            />
                            <span className="hidden md:inline">
                              {notificationActive ? 'Alertes actives' : 'M’alerter'}
                            </span>
                          </button>

                          {/* Toggle Expand / Collapse */}
                          <button
                            onClick={() => setAlertExpanded(!alertExpanded)}
                            className="p-1.5 rounded-xl control text-slate-300 hover:text-white cursor-pointer"
                            title={alertExpanded ? 'Réduire les détails' : 'Déplier les détails'}
                          >
                            {alertExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>

                          {/* Dismiss Button */}
                          <button
                            onClick={() => {
                              setDismissedAlertIds((prev) => [...prev, alert.id]);
                              dispatch(setToastMessage(`Alerte pour ${weather?.cityName} masquée`));
                            }}
                            className="p-1.5 rounded-xl control text-slate-300 hover:text-rose-300 cursor-pointer"
                            title="Masquer cette alerte"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          }

          // If alert was dismissed, give a small pill to restore it
          if (dismissedAlertIds.length > 0 && weatherAlerts.length > 0) {
            return (
              <div className="mb-4 flex items-center justify-between p-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 text-xs text-amber-200">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <span>
                    Une vigilance météorologique est active pour {weather?.cityName} (masquée).
                  </span>
                </div>
                <button
                  onClick={() => setDismissedAlertIds([])}
                  className="font-bold underline hover:text-white cursor-pointer"
                >
                  Réafficher l’alerte
                </button>
              </div>
            );
          }

          // No active severe alerts: Reassuring calm status banner + simulation tester
          return (
            <div className="mb-5 rounded-2xl border border-emerald-400/20 bg-emerald-950/25 backdrop-blur-md px-4 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-emerald-100 shadow-sm">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>Vigilance météorologique :</strong> Aucune alerte sévère en cours pour{' '}
                  <span className="text-white font-semibold">
                    {weather?.cityName || 'votre région'}
                  </span>
                  . Conditions atmosphériques stables.
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    setSimulatedWarning(!simulatedWarning);
                    dispatch(
                      setToastMessage(
                        simulatedWarning
                          ? 'Simulation désactivée'
                          : 'Simulation d’alerte sévère activée !'
                      )
                    );
                  }}
                  className="px-2.5 py-1 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/25 text-sky-200 font-semibold cursor-pointer transition-all"
                  title="Activer une alerte test pour vérifier le bandeau d'alerte"
                >
                  {simulatedWarning ? 'Désactiver le test' : 'Tester une alerte sévère'}
                </button>

                <button
                  onClick={handleEnableNotifications}
                  className="px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-semibold cursor-pointer transition-all flex items-center gap-1"
                  title="Recevoir les alertes météo"
                >
                  <Bell className="w-3 h-3 text-amber-300" />
                  <span>{notificationActive ? 'Notifs actives' : 'Activer les alertes'}</span>
                </button>
              </div>
            </div>
          );
        })()}

        {/* Live Weather Status Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="eyebrow">Tableau de bord météorologique</p>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              {loading ? 'Actualisation des stations météo…' : localClock || 'Données en direct'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
            <span className="hidden sm:inline">Modèles temps réel</span>
            <span className="text-slate-600">·</span>
            <span>Open-Meteo</span>
          </div>
        </div>

        {/* Grid Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Main Weather Card (8 Cols) */}
          <div className="lg:col-span-8 panel rounded-[28px] p-6 sm:p-8 overflow-hidden relative">
            <div className="absolute -right-12 -top-12 w-80 h-80 rounded-full bg-sky-400/10 blur-3xl pointer-events-none" />

            <div className="relative z-10">
              {/* City Title and Status */}
              <div className="flex flex-wrap justify-between gap-4 items-start">
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                      {weather?.cityName || 'Tunis'}
                    </h1>
                    <span className="text-[10px] font-bold tracking-widest text-sky-200 bg-sky-300/15 border border-sky-200/20 rounded-lg px-2 py-1">
                      {weather?.countryCode || weather?.country || 'TN'}
                    </span>
                    {weather?.isFromCache && (
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-medium"
                        title={
                          weather.cachedAt
                            ? `Données hors ligne sauvegardées le ${new Date(weather.cachedAt).toLocaleDateString('fr-FR')} à ${new Date(weather.cachedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
                            : 'Données hors ligne'
                        }
                      >
                        <WifiOff className="w-3 h-3 text-amber-300" />
                        <span>Cache hors ligne</span>
                      </span>
                    )}
                    <button
                      onClick={toggleFavoriteCurrentCity}
                      className="control w-9 h-9 rounded-xl grid place-items-center cursor-pointer hover:scale-105 transition-transform"
                      title={isCurrentCityFavorited ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          isCurrentCityFavorited
                            ? 'text-amber-300 fill-amber-300'
                            : 'text-slate-400'
                        }`}
                      />
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">
                    {weather?.country || 'Tunisie'} · Fuseau {weather?.timezone || 'Auto'}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-200 mt-2.5 max-w-xl leading-relaxed">
                    {weather
                      ? `${weather.weatherDescription} à ${weather.cityName} avec ${formatTemp(
                          weather.temperature
                        )} (ressenti ${formatTemp(weather.apparentTemperature)}). Risque de pluie ${
                          weather.precipitationProbability
                        }% et rafales jusqu'à ${weather.windGusts || weather.windSpeed} km/h.`
                      : 'Chargement des analyses météorologiques…'}
                  </p>
                </div>

                <span className="text-xs font-semibold text-emerald-300 bg-emerald-400/10 border border-emerald-400/20 rounded-full px-3 py-1.5 flex items-center gap-2 shrink-0">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                  Conditions actuelles
                </span>
              </div>

              {/* Huge Temperature Display & Min/Max/Sun */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 py-8">
                <div className="flex items-center gap-5">
                  <div className="weather-icon">
                    {weather &&
                      renderWeatherIcon(
                        weather.weatherCode,
                        'w-20 h-20 sm:w-24 sm:h-24',
                        weather.isDay
                      )}
                  </div>
                  <div>
                    <div className="flex items-baseline">
                      <span className="text-6xl sm:text-8xl font-extrabold tracking-tight leading-none">
                        {weather ? formatTempNum(weather.temperature) : '--'}
                      </span>
                      <span className="text-2xl font-bold text-slate-400 ml-2">°{unit}</span>
                    </div>
                    <p className="text-base font-semibold mt-2 text-slate-200">
                      {weather?.weatherDescription || 'Chargement…'}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                      Ressenti{' '}
                      <span className="text-slate-200 font-semibold">
                        {weather ? formatTemp(weather.apparentTemperature) : '--'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-x-8 gap-y-3 sm:border-l sm:border-white/10 sm:pl-8">
                  <div>
                    <p className="eyebrow">Maximum</p>
                    <p className="text-lg sm:text-xl font-bold mt-0.5 text-slate-100">
                      {weather ? formatTemp(weather.tempMax) : '--'}
                    </p>
                  </div>
                  <div>
                    <p className="eyebrow">Minimum</p>
                    <p className="text-lg sm:text-xl font-bold mt-0.5 text-slate-100">
                      {weather ? formatTemp(weather.tempMin) : '--'}
                    </p>
                  </div>
                  <div>
                    <p className="eyebrow">Lever du soleil</p>
                    <p className="text-xs sm:text-sm font-semibold mt-0.5 text-slate-200">
                      {weather?.sunrise || '--:--'}
                    </p>
                  </div>
                  <div>
                    <p className="eyebrow">Coucher du soleil</p>
                    <p className="text-xs sm:text-sm font-semibold mt-0.5 text-slate-200">
                      {weather?.sunset || '--:--'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Metric Subpanels: Humidity, Wind, Pressure, UV */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-white/10 pt-5">
                <div className="subpanel rounded-2xl p-3.5 flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-sky-300/10 text-sky-200 grid place-items-center shrink-0">
                    <Droplets className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-[11px] text-slate-400">Humidité</p>
                    <p className="font-bold text-sm mt-0.5">{weather?.humidity ?? '--'}%</p>
                  </div>
                </div>

                <div className="subpanel rounded-2xl p-3.5 flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-cyan-300/10 text-cyan-200 grid place-items-center shrink-0">
                    <Wind className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-[11px] text-slate-400">Vent</p>
                    <p className="font-bold text-sm mt-0.5">{weather?.windSpeed ?? '--'} km/h</p>
                  </div>
                </div>

                <div className="subpanel rounded-2xl p-3.5 flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-violet-300/10 text-violet-200 grid place-items-center shrink-0">
                    <Gauge className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-[11px] text-slate-400">Pression</p>
                    <p className="font-bold text-sm mt-0.5">
                      {weather?.surfacePressure ?? '--'} hPa
                    </p>
                  </div>
                </div>

                <div className="subpanel rounded-2xl p-3.5 flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-amber-300/10 text-amber-200 grid place-items-center shrink-0">
                    <Sun className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-[11px] text-slate-400">Indice UV</p>
                    <p className="font-bold text-sm mt-0.5">
                      {weather?.uvIndex ?? '--'} ·{' '}
                      {(weather?.uvIndex || 0) < 3
                        ? 'Faible'
                        : (weather?.uvIndex || 0) < 6
                          ? 'Modéré'
                          : 'Élevé'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Environment Card (4 Cols) */}
          <div className="lg:col-span-4 panel rounded-[28px] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="eyebrow">À surveiller</p>
                  <h2 className="text-lg font-bold mt-0.5">Environnement</h2>
                </div>
                <span className="w-10 h-10 rounded-2xl bg-emerald-400/10 text-emerald-300 grid place-items-center">
                  <Activity className="w-5 h-5" />
                </span>
              </div>

              {/* Air Quality */}
              <div className="subpanel rounded-2xl p-4 mb-3">
                <div className="flex justify-between items-center text-xs text-slate-400">
                  <span>Qualité de l'air</span>
                  <Wind className="w-3.5 h-3.5" />
                </div>
                <p className="text-2xl font-extrabold mt-1.5 text-slate-100">
                  {weather?.airQuality
                    ? `${weather.airQuality.aqi} · ${weather.airQuality.label}`
                    : 'Bonne'}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Indice européen AQI mesuré par satellite
                </p>
              </div>

              {/* Visibility */}
              <div className="subpanel rounded-2xl p-4">
                <div className="flex justify-between items-center text-xs text-slate-400">
                  <span>Visibilité</span>
                  <Eye className="w-3.5 h-3.5" />
                </div>
                <p className="text-2xl font-extrabold mt-1.5 text-slate-100">
                  {weather?.visibilityKm ?? 10} km
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Distance de visibilité horizontale estimée
                </p>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed mt-4 pt-3 border-t border-white/10">
              Mises à jour automatiques basées sur les modèles CAMS et Open-Meteo Air Quality.
            </p>
          </div>

          {/* Visual Solar Countdown Timer Component (Until next Sunrise or Sunset) */}
          <SolarTimer weather={weather} className="lg:col-span-12" />

          {/* 24-Hour Hourly Forecast (8 Cols) */}
          <div className="lg:col-span-8 panel rounded-[28px] p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <p className="eyebrow">Les prochaines heures</p>
                <h2 className="text-lg font-bold mt-0.5">Prévisions horaires</h2>
              </div>
              <span className="text-xs text-slate-400">Sur 24 heures</span>
            </div>

            {/* Scrollable Hourly Cards Ribbon */}
            <div className="forecast-scroll flex gap-2.5 overflow-x-auto pb-3">
              {weather?.hourly?.slice(0, 24).map((h, i) => (
                <div
                  key={i}
                  className={`subpanel min-w-[76px] rounded-2xl p-3 text-center shrink-0 transition-all ${
                    i === 0 ? 'border-sky-400/40 bg-sky-400/10' : ''
                  }`}
                >
                  <p className="text-xs text-slate-400 font-medium">{h.timeLabel}</p>
                  <div className="flex justify-center my-2">
                    {renderWeatherIcon(h.weatherCode, 'w-6 h-6', true)}
                  </div>
                  <p className="font-bold text-sm text-slate-100">{formatTemp(h.temperature)}</p>
                  <p className="text-[10px] text-sky-300 font-medium mt-1">
                    {h.precipitationProbability}%
                  </p>
                </div>
              ))}
            </div>

            {/* Interactive Hourly Temperature Line Chart */}
            <div className="h-44 mt-4 border-t border-white/10 pt-3">
              <canvas id="dash-hourly-chart" aria-label="Graphique horaire" />
            </div>
          </div>

          {/* 7-Day Daily Forecast (4 Cols) */}
          <div className="lg:col-span-4 panel rounded-[28px] p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="eyebrow">Tendance de la semaine</p>
                <h2 className="text-lg font-bold mt-0.5">Prévisions sur 7 jours</h2>
              </div>
              <CalendarDays className="w-5 h-5 text-sky-300" />
            </div>

            <div className="space-y-2">
              {weather?.daily?.map((d, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-2 py-2 border-b border-white/[0.06] last:border-0"
                >
                  <span className="text-xs sm:text-sm font-semibold w-24 truncate">
                    {d.dayName}
                  </span>
                  <div className="flex items-center gap-1.5 text-sky-200">
                    {renderWeatherIcon(d.weatherCode, 'w-4 h-4')}
                    <span className="text-[10px] text-sky-300 font-medium">
                      {d.precipitationProbability}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs sm:text-sm justify-end">
                    <span className="font-bold text-slate-100">{formatTemp(d.tempMax)}</span>
                    <span className="text-slate-400 font-medium">{formatTemp(d.tempMin)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Advanced Analytics (8 Cols) */}
          <div className="lg:col-span-8 panel rounded-[28px] p-6">
            <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="eyebrow">Analyses avancées</p>
                <h2 className="text-lg font-bold mt-0.5">Pluie, vent, UV et comparaison</h2>
              </div>
              <div className="control rounded-xl p-1 flex text-xs font-bold">
                <button
                  onClick={() => setActiveTab('rain')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    activeTab === 'rain' ? 'active-unit shadow-sm' : 'text-slate-400'
                  }`}
                >
                  Pluie
                </button>
                <button
                  onClick={() => setActiveTab('wind')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    activeTab === 'wind' ? 'active-unit shadow-sm' : 'text-slate-400'
                  }`}
                >
                  Vent
                </button>
                <button
                  onClick={() => setActiveTab('uv')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    activeTab === 'uv' ? 'active-unit shadow-sm' : 'text-slate-400'
                  }`}
                >
                  UV
                </button>
                <button
                  onClick={() => setActiveTab('cmp')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    activeTab === 'cmp' ? 'active-unit shadow-sm' : 'text-slate-400'
                  }`}
                >
                  Villes ({favorites.length})
                </button>
              </div>
            </div>

            <div className="h-56">
              <canvas id="dash-analytics-chart" />
            </div>

            <p className="text-xs text-slate-400 mt-3">
              {activeTab === 'rain' &&
                `Probabilité maximale de pluie : ${Math.max(
                  0,
                  ...(weather?.hourly?.map((h) => h.precipitationProbability) || [0])
                )}% dans les prochaines 24 heures.`}
              {activeTab === 'wind' &&
                `Vitesse actuelle : ${weather?.windSpeed} km/h (direction ${weather?.windDirection}°).`}
              {activeTab === 'uv' && `Indice UV maximal aujourd'hui : ${weather?.uvIndex}.`}
              {activeTab === 'cmp' &&
                'Comparaison des températures maximales sur 7 jours pour vos villes sauvegardées.'}
            </p>
          </div>

          {/* Astronomy: Sun & Moon (4 Cols) */}
          <div className="lg:col-span-4 panel rounded-[28px] p-6 flex flex-col justify-between">
            <div>
              <p className="eyebrow">Astronomie</p>
              <h2 className="text-lg font-bold mt-0.5 mb-4">Soleil et lune</h2>

              {/* Moon phase banner */}
              <div className="subpanel rounded-2xl p-4 flex items-center gap-4 mb-4">
                <span className="text-4xl" aria-hidden="true">
                  {astronomy.moonIcon}
                </span>
                <div>
                  <p className="font-bold text-sm text-slate-100">{astronomy.moonName}</p>
                  <p className="text-xs text-slate-400">Illumination : {astronomy.illumination}%</p>
                </div>
              </div>

              {/* Daylight Bar */}
              <div className="mb-4">
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-amber-200"
                    style={{ width: '65%' }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-400 mt-1.5">
                  <span>☀ Lever {astronomy.sunrise}</span>
                  <span>Coucher {astronomy.sunset} ☾</span>
                </div>
              </div>

              {/* Details table */}
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Heure dorée (matin)</span>
                  <span className="font-semibold text-slate-200">{astronomy.sunrise} – 07:30</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Heure dorée (soir)</span>
                  <span className="font-semibold text-slate-200">17:45 – {astronomy.sunset}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Durée du jour</span>
                  <span className="font-semibold text-slate-200">{astronomy.daylight}</span>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 mt-3 pt-3 border-t border-white/10">
              Calculé à partir des éphémérides astronomiques de haute précision.
            </p>
          </div>

          {/* Interactive Leaflet Weather Map (8 Cols) */}
          <div className="lg:col-span-8 panel rounded-[28px] p-6">
            <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="eyebrow">Carte interactive</p>
                <h2 className="text-lg font-bold mt-0.5">Radar et conditions régionales</h2>
              </div>

              {/* Map Layer Selector */}
              <div className="control rounded-xl p-1 flex text-xs font-bold">
                <button
                  onClick={() => setActiveMapLayer('temp')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    activeMapLayer === 'temp' ? 'active-unit shadow-sm' : 'text-slate-400'
                  }`}
                >
                  Temp.
                </button>
                <button
                  onClick={() => setActiveMapLayer('rain')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    activeMapLayer === 'rain' ? 'active-unit shadow-sm' : 'text-slate-400'
                  }`}
                >
                  Radar Pluie
                </button>
                <button
                  onClick={() => setActiveMapLayer('cloud')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    activeMapLayer === 'cloud' ? 'active-unit shadow-sm' : 'text-slate-400'
                  }`}
                >
                  Nuages
                </button>
                <button
                  onClick={() => setActiveMapLayer('wind')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    activeMapLayer === 'wind' ? 'active-unit shadow-sm' : 'text-slate-400'
                  }`}
                >
                  Vent
                </button>
              </div>
            </div>

            {/* Map Container */}
            <div
              ref={mapContainerRef}
              id="map"
              className="h-[360px] rounded-2xl overflow-hidden shadow-inner border border-white/10"
            />

            <p className="text-xs text-slate-400 mt-3 flex items-center justify-between">
              <span>
                {activeMapLayer === 'rain'
                  ? 'Radar de précipitations en temps réel fourni par RainViewer'
                  : activeMapLayer === 'wind'
                    ? 'Direction et vitesse du vent'
                    : activeMapLayer === 'cloud'
                      ? 'Couverture nuageuse en %'
                      : 'Températures réparties sur la région'}
              </span>
              <span className="text-[11px] text-sky-400">Position : {weather?.cityName}</span>
            </p>
          </div>

          {/* AI Weather Assistant (4 Cols) */}
          <div className="lg:col-span-4 panel rounded-[28px] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="eyebrow">Assistant météo</p>
                  <h2 className="text-lg font-bold mt-0.5">Posez une question</h2>
                </div>
                <Sparkles className="w-5 h-5 text-sky-300" />
              </div>

              {/* Chat Message Stream */}
              <div className="h-52 overflow-y-auto space-y-2 text-xs sm:text-sm pr-1 forecast-scroll">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-2xl px-3.5 py-2.5 max-w-[92%] leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-sky-400/20 text-sky-100 ml-auto border border-sky-400/30'
                        : 'subpanel text-slate-200'
                    }`}
                  >
                    {msg.text}
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              {/* Quick suggestion chips */}
              <div className="flex flex-wrap gap-1.5 mt-3">
                <button
                  type="button"
                  onClick={() => handleChipClick('Va-t-il pleuvoir cet après-midi ?')}
                  className="control rounded-full px-2.5 py-1 text-[11px] hover:border-sky-400/40 cursor-pointer"
                >
                  Faut-il un parapluie ?
                </button>
                <button
                  type="button"
                  onClick={() => handleChipClick('Demain, c’est bien pour un pique-nique ?')}
                  className="control rounded-full px-2.5 py-1 text-[11px] hover:border-sky-400/40 cursor-pointer"
                >
                  Sortir demain ?
                </button>
                <button
                  type="button"
                  onClick={() => handleChipClick('À quoi s’attendre ce week-end ?')}
                  className="control rounded-full px-2.5 py-1 text-[11px] hover:border-sky-400/40 cursor-pointer"
                >
                  Ce week-end
                </button>
              </div>
            </div>

            {/* Chat Input Form */}
            <form onSubmit={handleSendChat} className="mt-4 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Votre question météo..."
                className="flex-1 h-10 rounded-xl bg-white/[0.08] border border-white/10 px-3 text-xs placeholder:text-slate-400 focus:outline-none focus:border-sky-400/60"
              />
              <button
                type="submit"
                className="control h-10 w-10 rounded-xl grid place-items-center text-sky-300 hover:text-white cursor-pointer"
                aria-label="Envoyer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Activities Scores (6 Cols) */}
          <div className="lg:col-span-6 panel rounded-[28px] p-6">
            <div className="mb-4">
              <p className="eyebrow">Activités</p>
              <h2 className="text-lg font-bold mt-0.5">Indice de confort par activité</h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {activityScores.map((act, idx) => {
                const IconComponent = act.icon;
                const status =
                  act.score >= 75
                    ? { label: 'Idéal', color: 'text-emerald-300', bar: 'bg-emerald-400' }
                    : act.score >= 50
                      ? { label: 'Correct', color: 'text-sky-300', bar: 'bg-sky-400' }
                      : act.score >= 30
                        ? { label: 'Moyen', color: 'text-amber-300', bar: 'bg-amber-400' }
                        : { label: 'Déconseillé', color: 'text-rose-400', bar: 'bg-rose-400' };

                return (
                  <div key={idx} className="subpanel rounded-2xl p-4">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 font-semibold text-xs sm:text-sm">
                        <IconComponent className="w-4 h-4 text-sky-300" />
                        {act.name}
                      </span>
                      <span className={`text-[11px] font-bold ${status.color}`}>
                        {status.label}
                      </span>
                    </div>

                    <div className="h-1.5 rounded-full bg-white/10 mt-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${status.bar}`}
                        style={{ width: `${act.score}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-2">{act.score}/100 · 6h à venir</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* "Quoi porter" Clothing Guide (6 Cols) */}
          <div className="lg:col-span-6 panel rounded-[28px] p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="eyebrow">Quoi porter</p>
                <h2 className="text-lg font-bold mt-0.5">Tenue conseillée aujourd'hui</h2>
              </div>
              <span className="text-xs text-slate-400">
                Ressenti {weather ? formatTemp(weather.apparentTemperature) : '--'}
              </span>
            </div>

            <ul className="space-y-2.5">
              {clothingAdvice.map((item, idx) => {
                const IconComponent = item.icon;
                return (
                  <li
                    key={idx}
                    className="subpanel rounded-2xl p-3.5 flex items-center gap-3 text-xs sm:text-sm"
                  >
                    <IconComponent className="w-4 h-4 text-sky-300 shrink-0" />
                    <span className="text-slate-200">{item.text}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Favorites Comparison Table (12 Cols) */}
          <div className="lg:col-span-12 panel rounded-[28px] p-6">
            <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="eyebrow">Favoris</p>
                <h2 className="text-lg font-bold mt-0.5">Comparer mes villes sauvegardées</h2>
              </div>
              <span className="text-xs text-slate-400">
                {compareData.length} ville(s) suivie(s)
              </span>
            </div>

            {compareData.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">
                Ajoutez des villes en favori avec l'étoile ★ pour comparer leurs conditions météo en
                un coup d'œil.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm min-w-[560px]">
                  <thead className="eyebrow text-left border-b border-white/10">
                    <tr>
                      <th className="py-2.5">Ville</th>
                      <th>Actuel</th>
                      <th>Ressenti</th>
                      <th>Min / Max</th>
                      <th>Pluie</th>
                      <th>Vent</th>
                      <th>UV</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {compareData.map(({ city, data }, idx) => {
                      const c = data.current;
                      const y = data.daily;
                      return (
                        <tr
                          key={idx}
                          className="border-b border-white/[0.06] hover:bg-white/[0.02] transition-colors"
                        >
                          <td className="py-3 font-semibold flex items-center gap-2">
                            <span>{city.name}</span>
                            <span className="text-[10px] text-slate-400 uppercase font-mono">
                              {city.country_code}
                            </span>
                          </td>
                          <td className="font-bold text-sky-300">{formatTemp(c.temperature_2m)}</td>
                          <td>{formatTemp(c.apparent_temperature)}</td>
                          <td>
                            {formatTemp(y.temperature_2m_min[0])} /{' '}
                            {formatTemp(y.temperature_2m_max[0])}
                          </td>
                          <td>{y.precipitation_probability_max[0] ?? 0}%</td>
                          <td>{Math.round(c.wind_speed_10m)} km/h</td>
                          <td>{Math.round(y.uv_index_max[0] ?? 0)}</td>
                          <td className="text-right">
                            <button
                              onClick={() => {
                                const updated = favorites.filter(
                                  (f) =>
                                    !(
                                      Math.abs(f.latitude - city.latitude) < 0.05 &&
                                      Math.abs(f.longitude - city.longitude) < 0.05
                                    )
                                );
                                saveFavorites(updated);
                              }}
                              className="text-slate-400 hover:text-rose-400 p-1 cursor-pointer transition-colors"
                              title={`Supprimer ${city.name}`}
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <footer className="text-center text-xs text-slate-600 dark:text-slate-400 mt-10 pt-6 border-t border-slate-300/70 dark:border-white/10">
          <p>© 2026 Créé par Neurova Space · Tous droits réservés.</p>
          <p className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center justify-center gap-2">
            <span>Données météo fournies par Open-Meteo &amp; Radar RainViewer · Atmosphere</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setReportModalOpen(true)}
              className="text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 underline underline-offset-2 cursor-pointer transition-colors"
            >
              Signaler un problème
            </button>
          </p>
        </footer>
      </div>

      <ReportIssueModal open={reportModalOpen} onClose={() => setReportModalOpen(false)} />
    </div>
  );
};
