import { NativeModules, Platform } from 'react-native';

import { WallpaperCustomization, WallpaperTarget } from '../../features/wallpaper/state/wallpaperSlice';

export type AutoWallpaperConfig = {
  username: string;
  accessToken: string | null;
  target: WallpaperTarget;
  accentColor: string;
  backgroundColor: string;
  gridColumns: number;
  customization: WallpaperCustomization;
};

interface WallpaperSchedulerInterface {
  cancelAutoUpdate(): Promise<boolean>;
  runAutoUpdateNow(): Promise<boolean>;
  saveAutoUpdateConfig(config: AutoWallpaperConfig): Promise<boolean>;
  scheduleAutoUpdate(
    intervalHours: number,
    config: AutoWallpaperConfig,
  ): Promise<boolean>;
}

const scheduler: WallpaperSchedulerInterface | undefined =
  Platform.OS === 'android' ? NativeModules.WallpaperScheduler : undefined;

function requireScheduler(): WallpaperSchedulerInterface {
  if (!scheduler) {
    throw new Error('Automatic wallpaper updates are only available on Android.');
  }
  return scheduler;
}

export function scheduleAutoWallpaperUpdates(
  config: AutoWallpaperConfig,
  intervalHours: number = 6,
): Promise<boolean> {
  return requireScheduler().scheduleAutoUpdate(intervalHours, config);
}

export function saveAutoWallpaperConfig(
  config: AutoWallpaperConfig,
): Promise<boolean> {
  return requireScheduler().saveAutoUpdateConfig(config);
}

export function runAutoWallpaperUpdateNow(): Promise<boolean> {
  return requireScheduler().runAutoUpdateNow();
}

export function cancelAutoWallpaperUpdates(): Promise<boolean> {
  return requireScheduler().cancelAutoUpdate();
}
