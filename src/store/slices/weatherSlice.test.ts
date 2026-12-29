import { describe, it, expect } from 'vitest';
import weatherReducer, {
  selectCityByName,
  selectCityOption,
  setCustomLocation,
  fetchWeatherThunk,
} from './weatherSlice';

describe('Weather Redux Slice', () => {
  it('should have initial state with default city Tunis', () => {
    const state = weatherReducer(undefined, { type: 'unknown' });
    expect(state.selectedCityName).toBe('Tunis');
    expect(state.coords.cityName).toBe('Tunis');
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('should update coordinates when selectCityByName is dispatched with known city', () => {
    const state = weatherReducer(undefined, selectCityByName('Paris'));
    expect(state.selectedCityName).toBe('Paris');
    expect(state.coords.cityName).toBe('Paris');
    expect(state.coords.lat).toBeCloseTo(48.8566, 2);
  });

  it('should update state when selectCityOption is dispatched', () => {
    const customCity = {
      name: 'Geneva',
      country: 'Suisse',
      latitude: 46.2044,
      longitude: 6.1432,
    };
    const state = weatherReducer(undefined, selectCityOption(customCity));
    expect(state.selectedCityName).toBe('Geneva');
    expect(state.coords.lat).toBe(46.2044);
    expect(state.coords.lon).toBe(6.1432);
  });

  it('should update coordinates when setCustomLocation is dispatched', () => {
    const gpsLocation = {
      lat: 35.8256,
      lon: 10.6084,
      label: 'Sousse',
      country: 'Tunisie',
    };
    const state = weatherReducer(undefined, setCustomLocation(gpsLocation));
    expect(state.selectedCityName).toBe('Sousse');
    expect(state.coords.lat).toBe(35.8256);
    expect(state.coords.country).toBe('Tunisie');
  });

  it('should handle fetchWeatherThunk pending and fulfilled extraReducers', () => {
    let state = weatherReducer(undefined, { type: fetchWeatherThunk.pending.type });
    expect(state.loading).toBe(true);
    expect(state.error).toBeNull();

    const mockPayload: any = {
      cityName: 'Paris',
      temperature: 18,
    };

    state = weatherReducer(state, {
      type: fetchWeatherThunk.fulfilled.type,
      payload: mockPayload,
    });
    expect(state.loading).toBe(false);
    expect(state.data?.cityName).toBe('Paris');
  });

  it('should handle fetchWeatherThunk rejected state', () => {
    const state = weatherReducer(undefined, {
      type: fetchWeatherThunk.rejected.type,
      payload: 'Erreur réseau',
    });
    expect(state.loading).toBe(false);
    expect(state.error).toBe('Erreur réseau');
  });
});
