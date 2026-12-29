import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import {
  WeatherData,
  CityOption,
  POPULAR_CITIES,
  fetchWeather,
  getWeatherFromCache,
} from '../../utils/weatherApi';

export interface WeatherCoords {
  lat: number;
  lon: number;
  cityName: string;
  country: string;
}

interface WeatherState {
  data: WeatherData | null;
  selectedCityName: string;
  coords: WeatherCoords;
  loading: boolean;
  error: string | null;
}

const initialCity = POPULAR_CITIES[0]; // Tunis
const cachedInitialWeather = getWeatherFromCache(initialCity.latitude, initialCity.longitude);

const initialState: WeatherState = {
  data: cachedInitialWeather,
  selectedCityName: initialCity.name,
  coords: {
    lat: initialCity.latitude,
    lon: initialCity.longitude,
    cityName: initialCity.name,
    country: initialCity.country,
  },
  loading: false,
  error: null,
};

export const fetchWeatherThunk = createAsyncThunk(
  'weather/fetchWeather',
  async (coords: WeatherCoords, { rejectWithValue }) => {
    try {
      const data = await fetchWeather(coords.lat, coords.lon, coords.cityName, coords.country);
      return data;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Échec du chargement des données météo.';
      return rejectWithValue(message);
    }
  }
);

export const weatherSlice = createSlice({
  name: 'weather',
  initialState,
  reducers: {
    selectCityByName: (state, action: PayloadAction<string>) => {
      const found = POPULAR_CITIES.find(
        (c) => c.name.toLowerCase() === action.payload.toLowerCase()
      );
      if (found) {
        state.selectedCityName = found.name;
        state.coords = {
          lat: found.latitude,
          lon: found.longitude,
          cityName: found.name,
          country: found.country,
        };
      }
    },
    selectCityOption: (state, action: PayloadAction<CityOption>) => {
      const city = action.payload;
      state.selectedCityName = city.name;
      state.coords = {
        lat: city.latitude,
        lon: city.longitude,
        cityName: city.name,
        country: city.country,
      };
    },
    setCustomLocation: (
      state,
      action: PayloadAction<{ lat: number; lon: number; label: string; country: string }>
    ) => {
      state.selectedCityName = action.payload.label;
      state.coords = {
        lat: action.payload.lat,
        lon: action.payload.lon,
        cityName: action.payload.label,
        country: action.payload.country,
      };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWeatherThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchWeatherThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchWeatherThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Erreur lors du chargement météo';
      });
  },
});

export const { selectCityByName, selectCityOption, setCustomLocation } = weatherSlice.actions;
export default weatherSlice.reducer;
