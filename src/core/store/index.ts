import AsyncStorage from '@react-native-async-storage/async-storage';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
import {
  createMigrate, FLUSH, PAUSE, PERSIST, PersistedState, persistReducer, persistStore, PURGE, REGISTER, REHYDRATE,
} from 'redux-persist';
import auth from './slices/authSlice';
import cart from './slices/cartSlice';
import orders from './slices/ordersSlice';
import partners from './slices/partnersSlice';
import remote from './slices/remoteSlice';
import settings from './slices/settingsSlice';

const rootReducer = combineReducers({ auth, cart, orders, partners, settings, remote });

/**
 * v2: every number now comes from the server (GST, counts, totals). Drop the old cached settings / numbers so
 * nothing computed on the phone by v1 is shown; they reload on the next sync. Login, cart and orders are kept.
 */
const migrations = {
  2: (state: PersistedState) => {
    const next = { ...(state as Record<string, unknown>) };
    delete next.settings;
    delete next.remote;
    return next as PersistedState;
  },
};

const persistConfig = {
  // new key: the old demo session / sample data is dropped and users log in against the backend once
  key: 'annigo-live',
  version: 2,
  migrate: createMigrate(migrations, { debug: false }),
  storage: AsyncStorage,
  // auth = stay logged in. orders/partners/remote are a cache of the last server response so screens
  // open instantly (no blank flicker) and work offline; they are refreshed from the API on every start.
  whitelist: ['auth', 'cart', 'orders', 'partners', 'settings', 'remote'],
  throttle: 500,
  // 0 = wait for the saved state however long storage takes. The default (5 s) gives up on slow
  // phones and starts empty, which logs the user out.
  timeout: 0,
};

export const store = configureStore({
  reducer: persistReducer(persistConfig, rootReducer),
  middleware: getDefault =>
    getDefault({
      serializableCheck: { ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER] },
      immutableCheck: false, // large demo lists: keep dev mode snappy
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = typeof store.dispatch;
export type AppThunk<R = void> = (dispatch: AppDispatch, getState: () => RootState) => R;

export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
