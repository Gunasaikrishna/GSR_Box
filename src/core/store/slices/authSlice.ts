import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Address, AuthUser } from '../../types';

export interface AuthState {
  user: AuthUser | null;
  token: string | null;
  /** long-lived (365 days) - used to silently renew `token` */
  refreshToken: string | null;
  selectedAddressId: string | null;
}

const initialState: AuthState = { user: null, token: null, refreshToken: null, selectedAddressId: null };

/**
 * Persisted with redux-persist (AsyncStorage). The session survives app restarts and
 * is wiped only on logout or uninstall (android:allowBackup="false").
 */
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginSuccess(state, a: PayloadAction<{ user: AuthUser; token: string; refreshToken?: string }>) {
      state.user = a.payload.user;
      state.token = a.payload.token;
      state.refreshToken = a.payload.refreshToken ?? null;
      const addrs = a.payload.user.addresses ?? [];
      state.selectedAddressId = addrs[0]?.id ?? null;
    },
    setTokens(state, a: PayloadAction<{ token: string; refreshToken: string }>) {
      state.token = a.payload.token;
      state.refreshToken = a.payload.refreshToken;
    },
    updateProfile(state, a: PayloadAction<Partial<AuthUser>>) {
      if (state.user) state.user = { ...state.user, ...a.payload };
    },
    setAddresses(state, a: PayloadAction<Address[]>) {
      if (!state.user) return;
      state.user.addresses = a.payload;
      if (!a.payload.some(x => x.id === state.selectedAddressId)) state.selectedAddressId = a.payload[0]?.id ?? null;
    },
    addAddress(state, a: PayloadAction<Address>) {
      if (!state.user) return;
      state.user.addresses = [...(state.user.addresses ?? []).filter(x => x.id !== a.payload.id), a.payload];
      state.selectedAddressId = a.payload.id;
    },
    selectAddress(state, a: PayloadAction<string>) {
      state.selectedAddressId = a.payload;
    },
    logout() {
      return initialState;
    },
  },
});

export const { loginSuccess, setTokens, updateProfile, setAddresses, addAddress, selectAddress, logout } =
  authSlice.actions;
export default authSlice.reducer;
