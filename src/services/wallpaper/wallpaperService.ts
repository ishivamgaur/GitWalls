export type GeneratedWallpaper = {
  fileUri: string;
  height: number;
  width: number;
};

export async function generateWallpaperPng(): Promise<GeneratedWallpaper> {
  throw new Error('Wallpaper PNG generation is not implemented yet.');
}

export async function applyWallpaper(_wallpaper: GeneratedWallpaper) {
  throw new Error('Android WallpaperManager native module is not implemented yet.');
}
