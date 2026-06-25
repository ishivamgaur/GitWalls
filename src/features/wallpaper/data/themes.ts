import { colors } from '../../../shared/theme/tokens';

export type WallpaperThemeId = 'amoled' | 'matrix' | 'glass';

export type WallpaperTheme = {
  id: WallpaperThemeId;
  name: string;
  description: string;
  accentColor: string;
  backgroundColor: string;
};

export const wallpaperThemes: WallpaperTheme[] = [
  {
    id: 'amoled',
    name: 'AMOLED',
    description: 'Pure black, battery-aware, and stat-first.',
    accentColor: colors.accent,
    backgroundColor: colors.black,
  },
  {
    id: 'matrix',
    name: 'Matrix',
    description: 'Terminal-inspired with dense contribution energy.',
    accentColor: '#72FF9B',
    backgroundColor: '#020705',
  },
  {
    id: 'glass',
    name: 'Glass',
    description: 'Soft premium panels over a dark developer canvas.',
    accentColor: colors.blue,
    backgroundColor: '#071018',
  },
];
