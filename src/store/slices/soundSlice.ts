import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type SoundType = 'rain' | 'wind' | 'thunder' | 'crickets' | 'birds';

interface SoundState {
  activeSound: SoundType | null;
  volume: number;
}

const initialState: SoundState = {
  activeSound: null,
  volume: 0.6,
};

export const soundSlice = createSlice({
  name: 'sound',
  initialState,
  reducers: {
    setActiveSound: (state, action: PayloadAction<SoundType | null>) => {
      state.activeSound = action.payload;
    },
    setVolume: (state, action: PayloadAction<number>) => {
      state.volume = Math.max(0, Math.min(1, action.payload));
    },
  },
});

export const { setActiveSound, setVolume } = soundSlice.actions;
export default soundSlice.reducer;
