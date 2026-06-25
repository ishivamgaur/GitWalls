import { PayloadAction, createSlice } from '@reduxjs/toolkit';

import { WallpaperThemeId } from '../data/themes';

type WallpaperState = {
  selectedThemeId: WallpaperThemeId;
  autoUpdateEnabled: boolean;
};

const initialState: WallpaperState = {
  selectedThemeId: 'amoled',
  autoUpdateEnabled: true,
};

const wallpaperSlice = createSlice({
  name: 'wallpaper',
  initialState,
  reducers: {
    setSelectedTheme(state, action: PayloadAction<WallpaperThemeId>) {
      state.selectedThemeId = action.payload;
    },
    setAutoUpdateEnabled(state, action: PayloadAction<boolean>) {
      state.autoUpdateEnabled = action.payload;
    },
  },
});

export const { setAutoUpdateEnabled, setSelectedTheme } = wallpaperSlice.actions;

export default wallpaperSlice.reducer;
