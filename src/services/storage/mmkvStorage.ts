import { createMMKV } from 'react-native-mmkv';

export const appStorage = createMMKV({
  id: 'gitwall.storage',
});

export const storageKeys = {
  lastUsername: 'github.lastUsername',
  selectedTheme: 'wallpaper.selectedTheme',
} as const;
