import { describe, it, expect, beforeEach } from 'vitest';
import {
  cToF,
  getWeatherCondition,
  getAirQualityDescription,
  getCacheKey,
  saveWeatherToCache,
  getWeatherFromCache,
  clearWeatherCache,
  WeatherData,
} from './weatherApi';

describe('Weather API utilities', () => {
  describe('cToF (Celsius to Fahrenheit conversion)', () => {
    it('should correctly convert freezing point 0°C to 32°F', () => {
      expect(cToF(0)).toBe(32);
    });

    it('should correctly convert room temperature 20°C to 68°F', () => {
      expect(cToF(20)).toBe(68);
    });

    it('should correctly convert boiling point 100°C to 212°F', () => {
      expect(cToF(100)).toBe(212);
    });

    it('should correctly convert negative temperatures (-10°C to 14°F, -40°C to -40°F)', () => {
      expect(cToF(-10)).toBe(14);
      expect(cToF(-40)).toBe(-40);
    });
  });

  describe('getWeatherCondition', () => {
    it('should return clear sky condition for code 0', () => {
      const cond = getWeatherCondition(0);
      expect(cond.label).toBe('Ciel dégagé');
      expect(cond.iconType).toBe('sun');
      expect(cond.soundType).toBe('birds');
    });

    it('should return moderate rain condition for code 63', () => {
      const cond = getWeatherCondition(63);
      expect(cond.label).toBe('Pluie modérée');
      expect(cond.iconType).toBe('cloud-rain');
      expect(cond.soundType).toBe('rain');
    });

    it('should return thunderstorm for code 95', () => {
      const cond = getWeatherCondition(95);
      expect(cond.label).toBe('Orage modéré');
      expect(cond.iconType).toBe('cloud-lightning');
      expect(cond.soundType).toBe('thunder');
    });

    it('should provide a graceful fallback for unknown weather codes', () => {
      const cond = getWeatherCondition(9999);
      expect(cond.label).toBe('Conditions variables');
      expect(cond.iconType).toBe('cloud');
    });
  });

  describe('getAirQualityDescription', () => {
    it('should return "Très bonne" for AQI <= 20', () => {
      expect(getAirQualityDescription(15)).toBe('Très bonne');
    });

    it('should return "Bonne" for AQI <= 40', () => {
      expect(getAirQualityDescription(35)).toBe('Bonne');
    });

    it('should return "Moyenne" for AQI <= 60', () => {
      expect(getAirQualityDescription(50)).toBe('Moyenne');
    });

    it('should return "Médiocre" for AQI <= 80', () => {
      expect(getAirQualityDescription(75)).toBe('Médiocre');
    });

    it('should return "Mauvaise" for AQI <= 100', () => {
      expect(getAirQualityDescription(95)).toBe('Mauvaise');
    });

    it('should return "Très mauvaise" for AQI > 100', () => {
      expect(getAirQualityDescription(120)).toBe('Très mauvaise');
    });
  });

  describe('Cache storage and retrieval', () => {
    beforeEach(() => {
      clearWeatherCache();
    });

    it('should generate consistent cache keys for coordinates', () => {
      const key = getCacheKey(36.8065, 10.1815);
      expect(key).toBe('atm-weather-cache-36.81-10.18');
    });

    it('should save and retrieve weather data from cache', () => {
      const mockData: WeatherData = {
        cityName: 'Tunis',
        country: 'Tunisie',
        latitude: 36.81,
        longitude: 10.18,
        timezone: 'Africa/Tunis',
        temperature: 24,
        apparentTemperature: 25,
        tempMax: 28,
        tempMin: 18,
        humidity: 55,
        windSpeed: 12,
        windDirection: 180,
        uvIndex: 5,
        precipitation: 0,
        precipitationProbability: 10,
        surfacePressure: 1015,
        weatherCode: 0,
        weatherDescription: 'Ciel dégagé',
        isDay: true,
        visibilityKm: 10,
        sunrise: '06:30',
        sunset: '18:45',
        daylightDuration: 43200,
        airQuality: { aqi: 25, label: 'Bonne' },
        hourly: [],
        daily: [],
      };

      saveWeatherToCache(36.81, 10.18, mockData);
      const cached = getWeatherFromCache(36.81, 10.18);

      expect(cached).not.toBeNull();
      expect(cached?.cityName).toBe('Tunis');
      expect(cached?.temperature).toBe(24);
      expect(cached?.isFromCache).toBe(true);
    });

    it('should return null when cache key is not present', () => {
      const cached = getWeatherFromCache(0, 0);
      expect(cached).toBeNull();
    });
  });
});
