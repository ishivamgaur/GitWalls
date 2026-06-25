import { configureStore } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';

import { githubApi } from '../features/github/api/githubApi';
import goalsReducer from '../features/goals/state/goalsSlice';
import wallpaperReducer from '../features/wallpaper/state/wallpaperSlice';

import { createMMKV } from 'react-native-mmkv';

const storage = createMMKV();

const PERSIST_KEY = 'wallpaper_state';
const savedState = storage.getString(PERSIST_KEY);
let preloadedWallpaperState;
if (savedState) {
  try {
    preloadedWallpaperState = JSON.parse(savedState);
  } catch (e) {
    console.error('Failed to parse persisted state', e);
  }
}

import { combineReducers } from '@reduxjs/toolkit';

const rootReducer = combineReducers({
  goals: goalsReducer,
  wallpaper: wallpaperReducer,
  [githubApi.reducerPath]: githubApi.reducer,
});

export const store = configureStore({
  reducer: rootReducer,
  preloadedState: (preloadedWallpaperState ? { wallpaper: preloadedWallpaperState } : undefined) as any,
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: false,
    }).concat(githubApi.middleware),
});

// Persist the wallpaper slice whenever it changes
store.subscribe(() => {
  const state = store.getState();
  storage.set(PERSIST_KEY, JSON.stringify(state.wallpaper));
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
