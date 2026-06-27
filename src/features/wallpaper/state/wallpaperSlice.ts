import { PayloadAction, createSlice } from '@reduxjs/toolkit';

import { WallpaperThemeId } from '../data/themes';

export type WallpaperCustomization = {
  showUsername: boolean;
  showStats: boolean;
  showProgress: boolean;
  showGrid: boolean;
  gridPositionY: number;
  cellBorderRadius: number;
  textScale: number;
  paddingX: number;
};

export type WallpaperTarget = 'home' | 'lock' | 'both';

type WallpaperState = {
  selectedThemeId: WallpaperThemeId;
  autoUpdateEnabled: boolean;
  autoUpdateTarget: WallpaperTarget;
  customization: WallpaperCustomization;
  gridColumns: number;
  customAccentColor: string | null;
  customBgColor: string | null;
};

const initialState: WallpaperState = {
  selectedThemeId: 'amoled',
  autoUpdateEnabled: true,
  autoUpdateTarget: 'both',
  customization: {
    showUsername: true,
    showStats: true,
    showProgress: true,
    showGrid: true,
    gridPositionY: 0.5,
    cellBorderRadius: 0.25,
    textScale: 1,
    paddingX: 36,
  },
  gridColumns: 20,
  customAccentColor: null,
  customBgColor: null,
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
    setAutoUpdateTarget(state, action: PayloadAction<WallpaperTarget>) {
      state.autoUpdateTarget = action.payload;
    },
    updateCustomization(state, action: PayloadAction<Partial<WallpaperCustomization>>) {
      state.customization = { ...state.customization, ...action.payload };
    },
    setGridColumns(state, action: PayloadAction<number>) {
      state.gridColumns = action.payload;
    },
    setCustomAccentColor(state, action: PayloadAction<string | null>) {
      state.customAccentColor = action.payload;
    },
    setCustomBgColor(state, action: PayloadAction<string | null>) {
      state.customBgColor = action.payload;
    },
  },
});

export const { 
  setAutoUpdateEnabled, 
  setAutoUpdateTarget,
  setSelectedTheme,
  updateCustomization,
  setGridColumns,
  setCustomAccentColor,
  setCustomBgColor,
} = wallpaperSlice.actions;

export default wallpaperSlice.reducer;
