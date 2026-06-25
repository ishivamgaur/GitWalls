import { NativeModules, Platform } from 'react-native';

type WallpaperTarget = 'home' | 'lock' | 'both';

interface WallpaperModuleInterface {
  setWallpaperFromBase64(base64Data: string, target: string): Promise<boolean>;
  saveWallpaperToFile(base64Data: string, fileName: string): Promise<string>;
}

const NativeWallpaper: WallpaperModuleInterface | undefined =
  Platform.OS === 'android' ? NativeModules.WallpaperModule : undefined;

/**
 * Sets a base64-encoded PNG as the device wallpaper.
 *
 * @param base64 - The PNG image encoded as a base64 string (no data-uri prefix).
 * @param target - Where to apply: 'home', 'lock', or 'both'.
 */
export async function setWallpaper(
  base64: string,
  target: WallpaperTarget = 'both',
): Promise<boolean> {
  if (!NativeWallpaper) {
    throw new Error('WallpaperModule is only available on Android.');
  }

  return NativeWallpaper.setWallpaperFromBase64(base64, target);
}

/**
 * Saves a base64-encoded PNG to the app's internal storage.
 * Returns the absolute file path on disk.
 */
export async function saveWallpaperFile(
  base64: string,
  fileName: string = 'gitwall_current.png',
): Promise<string> {
  if (!NativeWallpaper) {
    throw new Error('WallpaperModule is only available on Android.');
  }

  return NativeWallpaper.saveWallpaperToFile(base64, fileName);
}
