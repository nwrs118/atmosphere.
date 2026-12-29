import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface UserProfile {
  id?: string;
  name: string;
  email: string;
  photoURL?: string;
  provider?: string;
  createdAt?: string;
  lastLoginAt?: string;
}

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
}

const getInitialUser = (): UserProfile | null => {
  try {
    const saved = localStorage.getItem('atm-user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

const initialUser = getInitialUser();

const initialState: AuthState = {
  user: initialUser,
  isAuthenticated: !!initialUser,
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<UserProfile>) => {
      state.user = action.payload;
      state.isAuthenticated = true;
      try {
        localStorage.setItem('atm-user', JSON.stringify(action.payload));
      } catch {
        // ignore
      }
    },
    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      try {
        localStorage.removeItem('atm-user');
      } catch {
        // ignore
      }
    },
  },
});

export const { setUser, logout } = authSlice.actions;
export default authSlice.reducer;
