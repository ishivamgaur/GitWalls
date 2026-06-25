import { configureStore } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';

import { githubApi } from '../features/github/api/githubApi';
import goalsReducer from '../features/goals/state/goalsSlice';
import wallpaperReducer from '../features/wallpaper/state/wallpaperSlice';

export const store = configureStore({
  reducer: {
    goals: goalsReducer,
    wallpaper: wallpaperReducer,
    [githubApi.reducerPath]: githubApi.reducer,
  },
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: false,
    }).concat(githubApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
