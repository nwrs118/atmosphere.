/**
 * Weather API utilities integrating Open-Meteo & Air Quality API
 * High precision, zero-API key needed, with multi-tier offline caching and resilient retry logic.
 */

export interface HourlyForecast {
  time: string;
  timeLabel: string;
  temperature: number;
  weatherCode: number;
  precipitationProbability: number;
  precipitation: number;
  windSpeed: number;
  windDirection: number;
  windGusts?: number;
  uvIndex: number;
  visibility: number;
}

export interface DailyForecast {
  date: string;
  dayName: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  precipitationProbability: number;
  sunrise: string;
  sunset: string;
  uvIndexMax: number;
}

export interface WeatherData {
  cityName: string;
  country: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  temperature: number;
  apparentTemperature: number;
  tempMax: number;
  tempMin: number;
  humidity: number;
  windSpeed: number;
  windDirection: number;
  windGusts?: number;
  uvIndex: number;
  precipitation: number;
  precipitationProbability: number;
  surfacePressure: number;
  weatherCode: number;
  weatherDescription: string;
  isDay: boolean;
  visibilityKm: number;
  sunrise: string;
  sunset: string;
  sunriseIso?: string;
  sunsetIso?: string;
  nextSunriseIso?: string;
  nextSunsetIso?: string;
  daylightDuration: number;
  airQuality: {
    aqi: number;
    label: string;
  } | null;
  hourly: HourlyForecast[];
  daily: DailyForecast[];
  isFromCache?: boolean;
  cachedAt?: string;
}

export interface CityOption {
  name: string;
  country: string;
  country_code?: string;
  latitude: number;
  longitude: number;
}

export const POPULAR_CITIES: CityOption[] = [
  { name: 'Tunis', country: 'Tunisie', country_code: 'TN', latitude: 36.8065, longitude: 10.1815 },
  { name: 'Djerba', country: 'Tunisie', country_code: 'TN', latitude: 33.8076, longitude: 10.8451 },
  { name: 'Sfax', country: 'Tunisie', country_code: 'TN', latitude: 34.7406, longitude: 10.7603 },
  { name: 'Paris', country: 'France', country_code: 'FR', latitude: 48.8566, longitude: 2.3522 },
  { name: 'Tokyo', country: 'Japon', country_code: 'JP', latitude: 35.6762, longitude: 139.6503 },
  {
    name: 'Londres',
    country: 'Royaume-Uni',
    country_code: 'GB',
    latitude: 51.5074,
    longitude: -0.1278,
  },
  {
    name: 'Marseille',
    country: 'France',
    country_code: 'FR',
    latitude: 43.2965,
    longitude: 5.3698,
  },
  {
    name: 'Montréal',
    country: 'Canada',
    country_code: 'CA',
    latitude: 45.5017,
    longitude: -73.5673,
  },
];

export const WEATHER_CODES: Record<
  number,
  { label: string; icon: string; sound: 'rain' | 'wind' | 'thunder' | 'crickets' | 'birds' }
> = {
  0: { label: 'Ciel dégagé', icon: 'sun', sound: 'birds' },
  1: { label: 'Principalement dégagé', icon: 'sun', sound: 'birds' },
  2: { label: 'Partiellement nuageux', icon: 'cloud-sun', sound: 'wind' },
  3: { label: 'Couvert', icon: 'cloud', sound: 'wind' },
  45: { label: 'Brouillard', icon: 'cloud-fog', sound: 'wind' },
  48: { label: 'Brouillard givrant', icon: 'cloud-fog', sound: 'wind' },
  51: { label: 'Bruine légère', icon: 'cloud-drizzle', sound: 'rain' },
  53: { label: 'Bruine modérée', icon: 'cloud-drizzle', sound: 'rain' },
  55: { label: 'Bruine dense', icon: 'cloud-drizzle', sound: 'rain' },
  56: { label: 'Bruine verglaçante', icon: 'cloud-snow', sound: 'rain' },
  57: { label: 'Bruine verglaçante dense', icon: 'cloud-snow', sound: 'rain' },
  61: { label: 'Pluie faible', icon: 'cloud-rain', sound: 'rain' },
  63: { label: 'Pluie modérée', icon: 'cloud-rain', sound: 'rain' },
  65: { label: 'Forte pluie', icon: 'cloud-rain', sound: 'rain' },
  66: { label: 'Pluie verglaçante', icon: 'cloud-snow', sound: 'rain' },
  67: { label: 'Pluie verglaçante forte', icon: 'cloud-snow', sound: 'rain' },
  71: { label: 'Neige faible', icon: 'cloud-snow', sound: 'wind' },
  73: { label: 'Neige modérée', icon: 'cloud-snow', sound: 'wind' },
  75: { label: 'Forte neige', icon: 'cloud-snow', sound: 'wind' },
  77: { label: 'Grains de neige', icon: 'snowflake', sound: 'wind' },
  80: { label: 'Averses faibles', icon: 'cloud-rain', sound: 'rain' },
  81: { label: 'Averses modérées', icon: 'cloud-rain', sound: 'rain' },
  82: { label: 'Fortes averses', icon: 'cloud-rain', sound: 'rain' },
  85: { label: 'Averses de neige', icon: 'cloud-snow', sound: 'wind' },
  86: { label: 'Fortes averses de neige', icon: 'cloud-snow', sound: 'wind' },
  95: { label: 'Orage modéré', icon: 'cloud-lightning', sound: 'thunder' },
  96: { label: 'Orage et grêle', icon: 'cloud-lightning', sound: 'thunder' },
  99: { label: 'Orage et forte grêle', icon: 'cloud-lightning', sound: 'thunder' },
};

export function getWeatherCondition(code: number) {
  const item = WEATHER_CODES[code];
  if (item) {
    return { label: item.label, iconType: item.icon, soundType: item.sound };
  }
  return { label: 'Conditions variables', iconType: 'cloud', soundType: 'wind' as const };
}

export function cToF(c: number): number {
  return Math.round((c * 9) / 5 + 32);
}

export function getAirQualityDescription(aqi: number): string {
  if (aqi <= 20) return 'Très bonne';
  if (aqi <= 40) return 'Bonne';
  if (aqi <= 60) return 'Moyenne';
  if (aqi <= 80) return 'Médiocre';
  if (aqi <= 100) return 'Mauvaise';
  return 'Très mauvaise';
}

/* =========================================================================
   Cache & Offline Storage Utilities
   ========================================================================= */

interface CacheEntry {
  timestamp: number;
  data: WeatherData;
}

const memoryCache = new Map<string, CacheEntry>();

export function getCacheKey(lat: number, lon: number): string {
  return `atm-weather-cache-${lat.toFixed(2)}-${lon.toFixed(2)}`;
}

export function saveWeatherToCache(lat: number, lon: number, data: WeatherData): void {
  const key = getCacheKey(lat, lon);
  const entry: CacheEntry = {
    timestamp: Date.now(),
    data: {
      ...data,
      cachedAt: new Date().toISOString(),
    },
  };

  memoryCache.set(key, entry);

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(entry));
    }
  } catch (e) {
    console.warn('Atmosphere: Unable to save weather to localStorage cache', e);
  }
}

export function getWeatherFromCache(
  lat: number,
  lon: number,
  maxAgeMs = 24 * 60 * 60 * 1000
): WeatherData | null {
  const key = getCacheKey(lat, lon);

  // 1. Check in-memory Map
  const inMemory = memoryCache.get(key);
  if (inMemory) {
    const isFresh = Date.now() - inMemory.timestamp <= maxAgeMs;
    if (isFresh || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      return {
        ...inMemory.data,
        isFromCache: true,
      };
    }
  }

  // 2. Check localStorage
  try {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem(key);
      if (stored) {
        const parsed: CacheEntry = JSON.parse(stored);
        const isFresh = Date.now() - parsed.timestamp <= maxAgeMs;
        if (isFresh || (typeof navigator !== 'undefined' && !navigator.onLine)) {
          memoryCache.set(key, parsed);
          return {
            ...parsed.data,
            isFromCache: true,
          };
        }
      }
    }
  } catch (e) {
    console.warn('Atmosphere: Unable to read weather from localStorage cache', e);
  }

  return null;
}

export function clearWeatherCache(): void {
  memoryCache.clear();
  try {
    if (typeof localStorage !== 'undefined') {
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith('atm-weather-cache-')) {
          localStorage.removeItem(key);
        }
      });
    }
  } catch {
    // ignore
  }
}

/* =========================================================================
   Fetch Weather with Retry & Multi-Tier Fallback
   ========================================================================= */

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    return res;
  } finally {
    clearTimeout(id);
  }
}

export async function fetchWeather(
  lat: number,
  lon: number,
  cityName: string,
  country: string,
  countryCode?: string
): Promise<WeatherData> {
  // If the browser is definitely offline, return cached data immediately
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const cached = getWeatherFromCache(lat, lon, Infinity);
    if (cached) {
      return cached;
    }
    throw new Error('Mode hors ligne actif : aucune donnée en cache disponible pour cette ville.');
  }

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    throw new Error('Coordonnées géographiques invalides.');
  }

  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m',
    hourly:
      'temperature_2m,precipitation_probability,weather_code,uv_index,visibility,precipitation,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,daylight_duration',
    forecast_days: '7',
    timezone: 'auto',
  });

  const weatherUrl = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const airParams = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    current: 'european_aqi',
    timezone: 'auto',
  });
  const airUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?${airParams.toString()}`;

  let weatherRes: Response | null = null;
  let airRes: Response | null = null;

  // Attempt fetch with 1 automatic retry after a brief delay
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      [weatherRes, airRes] = await Promise.all([
        fetchWithTimeout(weatherUrl, 7500),
        fetchWithTimeout(airUrl, 4000).catch(() => null),
      ]);
      if (weatherRes && weatherRes.ok) {
        break;
      }
    } catch (err) {
      lastError = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 600));
      }
    }
  }

  // Network failed or response not ok: try cached data before throwing
  if (!weatherRes || !weatherRes.ok) {
    const cached = getWeatherFromCache(lat, lon, Infinity);
    if (cached) {
      return cached;
    }
    throw new Error(
      lastError instanceof Error
        ? `Échec réseau (${lastError.message}) et aucune donnée en cache.`
        : 'Impossible de charger les données météorologiques. Vérifiez votre connexion.'
    );
  }

  const data = await weatherRes.json();
  const current = data.current;
  const hourly = data.hourly;
  const daily = data.daily;
  const timezone = data.timezone || 'UTC';

  let airQuality = null;
  if (airRes && airRes.ok) {
    try {
      const airData = await airRes.json();
      if (airData.current?.european_aqi != null) {
        const aqiVal = Math.round(airData.current.european_aqi);
        airQuality = {
          aqi: aqiVal,
          label: getAirQualityDescription(aqiVal),
        };
      }
    } catch {
      // air quality is optional
    }
  }

  const condition = getWeatherCondition(current.weather_code);

  // Format 24 Hours
  const startIndex = Math.max(
    0,
    hourly.time.findIndex((t: string) => t >= current.time)
  );
  const formattedHourly: HourlyForecast[] = [];
  const hoursCount = Math.min(24, hourly.time.length - startIndex);

  for (let i = 0; i < hoursCount; i++) {
    const idx = startIndex + i;
    const timeStr = hourly.time[idx];
    const d = new Date(timeStr);
    const hourLabel = i === 0 ? 'Maint.' : `${d.getHours()}h`;

    formattedHourly.push({
      time: timeStr,
      timeLabel: hourLabel,
      temperature: Math.round(hourly.temperature_2m[idx] ?? current.temperature_2m),
      weatherCode: hourly.weather_code[idx] ?? current.weather_code,
      precipitationProbability: hourly.precipitation_probability
        ? (hourly.precipitation_probability[idx] ?? 0)
        : 0,
      precipitation: hourly.precipitation
        ? Math.round((hourly.precipitation[idx] ?? 0) * 10) / 10
        : 0,
      windSpeed: Math.round(hourly.wind_speed_10m?.[idx] ?? current.wind_speed_10m),
      windDirection: Math.round(hourly.wind_direction_10m?.[idx] ?? current.wind_direction_10m),
      windGusts: Math.round(
        hourly.wind_gusts_10m?.[idx] ??
          (hourly.wind_speed_10m?.[idx] ?? current.wind_speed_10m) * 1.3
      ),
      uvIndex: Math.round((hourly.uv_index?.[idx] ?? 0) * 10) / 10,
      visibility: Math.round(((hourly.visibility?.[idx] ?? 10000) / 1000) * 10) / 10,
    });
  }

  // Format 7 Days
  const daysOfWeek = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  const formattedDaily: DailyForecast[] = [];
  const daysCount = Math.min(7, daily.time.length);

  for (let i = 0; i < daysCount; i++) {
    const d = new Date(`${daily.time[i]}T12:00:00`);
    const dayName = i === 0 ? "Aujourd'hui" : i === 1 ? 'Demain' : daysOfWeek[d.getDay()];

    formattedDaily.push({
      date: daily.time[i],
      dayName,
      weatherCode: daily.weather_code[i],
      tempMax: Math.round(daily.temperature_2m_max[i]),
      tempMin: Math.round(daily.temperature_2m_min[i]),
      precipitationProbability: daily.precipitation_probability_max
        ? (daily.precipitation_probability_max[i] ?? 0)
        : 0,
      sunrise: daily.sunrise?.[i]
        ? new Date(daily.sunrise[i]).toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
          })
        : '--:--',
      sunset: daily.sunset?.[i]
        ? new Date(daily.sunset[i]).toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
          })
        : '--:--',
      uvIndexMax: Math.round((daily.uv_index_max?.[i] ?? 3) * 10) / 10,
    });
  }

  const currentHourIdx = Math.max(0, startIndex);
  const visibilityMeters = hourly.visibility?.[currentHourIdx] ?? 10000;

  const result: WeatherData = {
    cityName,
    country,
    countryCode,
    latitude: lat,
    longitude: lon,
    timezone,
    temperature: Math.round(current.temperature_2m),
    apparentTemperature: Math.round(current.apparent_temperature),
    tempMax: Math.round(daily.temperature_2m_max[0] ?? current.temperature_2m),
    tempMin: Math.round(daily.temperature_2m_min[0] ?? current.temperature_2m),
    humidity: current.relative_humidity_2m,
    windSpeed: Math.round(current.wind_speed_10m),
    windDirection: current.wind_direction_10m,
    windGusts: Math.round(hourly.wind_gusts_10m?.[currentHourIdx] ?? current.wind_speed_10m * 1.3),
    uvIndex: Math.round((daily.uv_index_max?.[0] ?? 3) * 10) / 10,
    precipitation: current.precipitation ?? 0,
    precipitationProbability: hourly.precipitation_probability?.[currentHourIdx] ?? 0,
    surfacePressure: Math.round(current.surface_pressure),
    weatherCode: current.weather_code,
    weatherDescription: condition.label,
    isDay: Boolean(current.is_day),
    visibilityKm: Math.round((visibilityMeters / 1000) * 10) / 10,
    sunrise: daily.sunrise?.[0]
      ? new Date(daily.sunrise[0]).toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '06:30',
    sunset: daily.sunset?.[0]
      ? new Date(daily.sunset[0]).toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '18:45',
    sunriseIso: daily.sunrise?.[0] || undefined,
    sunsetIso: daily.sunset?.[0] || undefined,
    nextSunriseIso: daily.sunrise?.[1] || undefined,
    nextSunsetIso: daily.sunset?.[1] || undefined,
    daylightDuration: daily.daylight_duration?.[0] ?? 43200,
    airQuality,
    hourly: formattedHourly,
    daily: formattedDaily,
    isFromCache: false,
    cachedAt: new Date().toISOString(),
  };

  // Save successful response into cache
  saveWeatherToCache(lat, lon, result);

  return result;
}

export async function searchCities(query: string): Promise<CityOption[]> {
  if (!query || query.trim().length < 2) return [];
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      query.trim()
    )}&count=6&language=fr&format=json`;
    const res = await fetchWithTimeout(url, 4000);
    if (!res.ok) return [];
    const data = await res.json();
    if (!data.results) return [];
    return data.results.map(
      (item: {
        name: string;
        country: string;
        admin1?: string;
        country_code?: string;
        latitude: number;
        longitude: number;
      }) => ({
        name: item.admin1 ? `${item.name} (${item.admin1})` : item.name,
        country: item.country || '',
        country_code: item.country_code || '',
        latitude: item.latitude,
        longitude: item.longitude,
      })
    );
  } catch {
    return [];
  }
}
