import { describe, it, expect } from 'vitest';
import soundReducer, { setActiveSound, setVolume } from './soundSlice';

describe('Sound Redux Slice', () => {
  it('should initialize with null activeSound and 0.6 volume', () => {
    const state = soundReducer(undefined, { type: 'unknown' });
    expect(state.activeSound).toBeNull();
    expect(state.volume).toBe(0.6);
  });

  it('should set active sound to rain, wind, or null', () => {
    let state = soundReducer(undefined, setActiveSound('rain'));
    expect(state.activeSound).toBe('rain');

    state = soundReducer(state, setActiveSound('thunder'));
    expect(state.activeSound).toBe('thunder');

    state = soundReducer(state, setActiveSound(null));
    expect(state.activeSound).toBeNull();
  });

  it('should set volume and clamp between 0 and 1', () => {
    let state = soundReducer(undefined, setVolume(0.8));
    expect(state.volume).toBe(0.8);

    // Negative volume clamped to 0
    state = soundReducer(state, setVolume(-0.5));
    expect(state.volume).toBe(0);

    // Excess volume clamped to 1
    state = soundReducer(state, setVolume(1.8));
    expect(state.volume).toBe(1);
  });
});
