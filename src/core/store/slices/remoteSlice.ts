import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AdminAnalytics, AppConfig, CustomerStats, HomeContent, RiderStats, VendorStats } from '../../types';
import { logout } from './authSlice';

export interface Settlement {
  id: string;
  at: number;
  amount: number;
  utr?: string;
  status: string;
  orders: number;
}

/**
 * Numbers and content computed by the server. Screens show these as they are: no totals, counts or prices are
 * worked out on the phone. Cached (redux-persist) so screens open instantly, refreshed on every sync.
 */
export interface RemoteState {
  /** GET /app-config: categories, GST %, COD, company UPI (kept after logout: it is public) */
  config: AppConfig | null;
  /** customer app */
  home: HomeContent | null;
  customerStats: CustomerStats | null;
  /** partner app */
  analytics: AdminAnalytics | null;
  vendor: { pendingSettlement: number; settlements: Settlement[] } | null;
  vendorStats: VendorStats | null;
  riderStats: RiderStats | null;
  /** last successful sync per role (ms) - screens show "Updated just now" / offline hints */
  lastSyncAt: number | null;
  online: boolean;
}

const initialState: RemoteState = {
  config: null, home: null, customerStats: null, analytics: null, vendor: null, vendorStats: null, riderStats: null,
  lastSyncAt: null, online: true,
};

const remoteSlice = createSlice({
  name: 'remote',
  initialState,
  reducers: {
    setConfig(state, a: PayloadAction<AppConfig>) {
      state.config = a.payload;
    },
    setHome(state, a: PayloadAction<HomeContent>) {
      state.home = a.payload;
    },
    setCustomerStats(state, a: PayloadAction<CustomerStats>) {
      state.customerStats = a.payload;
    },
    setAnalytics(state, a: PayloadAction<AdminAnalytics>) {
      state.analytics = a.payload;
    },
    setVendorMoney(state, a: PayloadAction<RemoteState['vendor']>) {
      state.vendor = a.payload;
    },
    setVendorStats(state, a: PayloadAction<VendorStats>) {
      state.vendorStats = a.payload;
    },
    setRiderStats(state, a: PayloadAction<RiderStats>) {
      state.riderStats = a.payload;
    },
    syncOk(state) {
      state.lastSyncAt = Date.now();
      state.online = true;
    },
    syncFailed(state) {
      state.online = false;
    },
  },
  extraReducers: b => {
    b.addCase(logout, state => ({ ...initialState, config: state.config }));
  },
});

export const {
  setConfig, setHome, setCustomerStats, setAnalytics, setVendorMoney, setVendorStats, setRiderStats, syncOk, syncFailed,
} = remoteSlice.actions;
export default remoteSlice.reducer;
