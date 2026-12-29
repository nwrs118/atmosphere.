import { describe, it, expect } from 'vitest';
import uiReducer, {
  setView,
  setUnit,
  openAuthModal,
  closeAuthModal,
  setToastMessage,
} from './uiSlice';

describe('UI Redux Slice', () => {
  const initialState = {
    view: 'landing' as const,
    unit: 'C' as const,
    theme: 'dark' as const,
    authModalOpen: false,
    authModalMode: 'login' as const,
    toastMessage: null,
  };

  it('should return initial state when passed undefined', () => {
    const state = uiReducer(undefined, { type: 'unknown' });
    expect(state.unit).toBe('C');
    expect(state.authModalOpen).toBe(false);
  });

  it('should handle setView to switch to "app" and "landing"', () => {
    let state = uiReducer(initialState, setView('app'));
    expect(state.view).toBe('app');

    state = uiReducer(state, setView('landing'));
    expect(state.view).toBe('landing');
  });

  it('should handle setUnit to switch between "C" and "F"', () => {
    let state = uiReducer(initialState, setUnit('F'));
    expect(state.unit).toBe('F');

    state = uiReducer(state, setUnit('C'));
    expect(state.unit).toBe('C');
  });

  it('should handle openAuthModal with custom mode and closeAuthModal', () => {
    let state = uiReducer(initialState, openAuthModal('signup'));
    expect(state.authModalOpen).toBe(true);
    expect(state.authModalMode).toBe('signup');

    state = uiReducer(state, closeAuthModal());
    expect(state.authModalOpen).toBe(false);
  });

  it('should handle setToastMessage', () => {
    let state = uiReducer(initialState, setToastMessage('Météo mise à jour'));
    expect(state.toastMessage).toBe('Météo mise à jour');

    state = uiReducer(state, setToastMessage(null));
    expect(state.toastMessage).toBeNull();
  });
});
