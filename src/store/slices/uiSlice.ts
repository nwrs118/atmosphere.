import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type AuthMode = 'login' | 'signup' | 'forgot';
export type AppView = 'landing' | 'app';
export type TempUnit = 'C' | 'F';
export type ThemeMode = 'dark' | 'light';

interface UIState {
  view: AppView;
  unit: TempUnit;
  theme: ThemeMode;
  authModalOpen: boolean;
  authModalMode: AuthMode;
  toastMessage: string | null;
}

// Read initial view from hash if present (#app)
const getInitialView = (): AppView => {
  if (typeof window !== 'undefined' && window.location.hash === '#app') {
    return 'app';
  }
  return 'landing';
};

const getInitialTheme = (): ThemeMode => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('atm-theme');
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  }
  return 'dark';
};

const applyThemeToDOM = (theme: ThemeMode) => {
  if (typeof document !== 'undefined') {
    if (theme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
    try {
      localStorage.setItem('atm-theme', theme);
    } catch {
      // ignore
    }
  }
};

const initialTheme = getInitialTheme();
if (typeof document !== 'undefined') {
  applyThemeToDOM(initialTheme);
}

const initialState: UIState = {
  view: getInitialView(),
  unit: 'C',
  theme: initialTheme,
  authModalOpen: false,
  authModalMode: 'login',
  toastMessage: null,
};

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setView: (state, action: PayloadAction<AppView>) => {
      state.view = action.payload;
      if (typeof window !== 'undefined') {
        window.location.hash = action.payload === 'app' ? '#app' : '';
      }
    },
    setUnit: (state, action: PayloadAction<TempUnit>) => {
      state.unit = action.payload;
    },
    setTheme: (state, action: PayloadAction<ThemeMode>) => {
      state.theme = action.payload;
      applyThemeToDOM(action.payload);
    },
    toggleTheme: (state) => {
      const nextTheme: ThemeMode = state.theme === 'dark' ? 'light' : 'dark';
      state.theme = nextTheme;
      applyThemeToDOM(nextTheme);
    },
    openAuthModal: (state, action: PayloadAction<AuthMode | undefined>) => {
      state.authModalMode = action.payload || 'login';
      state.authModalOpen = true;
    },
    closeAuthModal: (state) => {
      state.authModalOpen = false;
    },
    setToastMessage: (state, action: PayloadAction<string | null>) => {
      state.toastMessage = action.payload;
    },
  },
});

export const {
  setView,
  setUnit,
  setTheme,
  toggleTheme,
  openAuthModal,
  closeAuthModal,
  setToastMessage,
} = uiSlice.actions;
export default uiSlice.reducer;
