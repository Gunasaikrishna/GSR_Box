import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { PricingSettings } from '../../types';
import { logout } from './authSlice';

export interface SettingsState {
  /** the server's pricing plan (admin app only). null until GET /admin/pricing/global answers. */
  pricing: PricingSettings | null;
}

const initialState: SettingsState = { pricing: null };

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    setPricing(state, a: PayloadAction<PricingSettings>) {
      state.pricing = a.payload;
    },
  },
  extraReducers: b => {
    b.addCase(logout, () => initialState);
  },
});

export const { setPricing } = settingsSlice.actions;
export default settingsSlice.reducer;
