import { Skia, matchFont } from '@shopify/react-native-skia';
import { Dimensions, Platform } from 'react-native';

import {
  ContributionData,
  GithubProfileSnapshot,
  GithubUser,
} from '../../features/github/types';
import {
  buildYearGrid,
  getYearProgress,
} from '../../features/github/utils/yearGrid';
import { WallpaperTheme } from '../../features/wallpaper/data/themes';

export type WallpaperRenderPayload = {
  user: GithubUser;
  snapshot: GithubProfileSnapshot;
  contributions: ContributionData;
  theme: WallpaperTheme;
  gridColumns?: number;
  selectedYear?: number;
};

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const WIDTH = 1080;
const HEIGHT = Math.round(1080 * (screenHeight / screenWidth));

export function renderWallpaperToBase64(
  payload: WallpaperRenderPayload,
): string | null {
  const surface = Skia.Surface.Make(WIDTH, HEIGHT);
  if (!surface) {
    throw new Error('Could not create Skia surface');
  }

  const canvas = surface.getCanvas();
  const backgroundPaint = Skia.Paint();
  backgroundPaint.setColor(Skia.Color(payload.theme.backgroundColor));
  canvas.drawRect(Skia.XYWHRect(0, 0, WIDTH, HEIGHT), backgroundPaint);

  const textPaint = (
    color: string,
    size: number,
    weight: 'normal' | 'bold' | '900' = 'normal',
  ) => {
    const paint = Skia.Paint();
    paint.setColor(Skia.Color(color));
    paint.setAntiAlias(true);
    const font = matchFont({
      fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
      fontSize: size,
      fontWeight: weight,
    });

    return { paint, font };
  };

  const year = payload.selectedYear ?? new Date().getFullYear();
  const columns = Math.max(
    14,
    Math.min(32, Math.round(payload.gridColumns ?? 20)),
  );
  const yearDays = buildYearGrid(payload.contributions.days, year);
  const progress = getYearProgress(year);
  const padding = 72;
  const availableWidth = WIDTH - padding * 2;
  const gap = columns >= 28 ? 8 : 12;
  const rows = Math.ceil(yearDays.length / columns);
  const gridTopBoundary = Math.round(HEIGHT * 0.24);
  const gridBottomBoundary = Math.round(HEIGHT * 0.7);
  const availableGridHeight = gridBottomBoundary - gridTopBoundary;
  const widthCellSize =
    (availableWidth - gap * (columns - 1)) / columns;
  const heightCellSize =
    (availableGridHeight - gap * (rows - 1)) / rows;
  const cellSize = Math.max(8, Math.min(38, widthCellSize, heightCellSize));
  const gridWidth = columns * cellSize + (columns - 1) * gap;
  const gridHeight = rows * cellSize + (rows - 1) * gap;
  const gridX = (WIDTH - gridWidth) / 2;
  const gridY =
    gridTopBoundary + Math.max(0, (availableGridHeight - gridHeight) / 2);

  const { paint: kickerPaint, font: kickerFont } = textPaint(
    payload.theme.accentColor,
    30,
    '900',
  );
  const { paint: titlePaint, font: titleFont } = textPaint(
    '#F4FFF8',
    70,
    '900',
  );
  const kicker = `${year} GITHUB ACTIVITY`;
  const title = `@${payload.user.login}`;
  canvas.drawText(
    kicker,
    (WIDTH - kickerFont.measureText(kicker).width) / 2,
    gridY - 150,
    kickerPaint,
    kickerFont,
  );
  canvas.drawText(
    title,
    (WIDTH - titleFont.measureText(title).width) / 2,
    gridY - 72,
    titlePaint,
    titleFont,
  );

  yearDays.forEach((day, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = gridX + column * (cellSize + gap);
    const y = gridY + row * (cellSize + gap);
    const level = day.contribution?.level ?? 0;
    const colors = [
      day.isFuture ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.16)',
      `${payload.theme.accentColor}52`,
      `${payload.theme.accentColor}8A`,
      `${payload.theme.accentColor}C2`,
      payload.theme.accentColor,
    ];

    if (day.isToday) {
      const borderPaint = Skia.Paint();
      borderPaint.setAntiAlias(true);
      borderPaint.setColor(Skia.Color('#F87171'));
      canvas.drawRect(
        Skia.XYWHRect(x, y, cellSize, cellSize),
        borderPaint,
      );
    }

    const cellPaint = Skia.Paint();
    cellPaint.setAntiAlias(true);
    cellPaint.setColor(Skia.Color(colors[level]));
    const inset = day.isToday ? Math.max(3, cellSize * 0.12) : 0;
    canvas.drawRect(
      Skia.XYWHRect(
        x + inset,
        y + inset,
        cellSize - inset * 2,
        cellSize - inset * 2,
      ),
      cellPaint,
    );
  });

  const progressY = Math.min(
    gridBottomBoundary + 70,
    HEIGHT - 300,
  );
  const progressStrong =
    progress.daysLeft === 0
      ? 'Year complete'
      : `${progress.daysLeft} days left`;
  const progressMuted = ` · Day ${progress.currentDay} of ${progress.totalDays}`;
  const { paint: progressPaint, font: progressFont } = textPaint(
    payload.theme.accentColor,
    30,
    '900',
  );
  const { paint: progressMutedPaint, font: progressMutedFont } = textPaint(
    '#6D8175',
    30,
    'bold',
  );
  const progressWidth =
    progressFont.measureText(progressStrong).width +
    progressMutedFont.measureText(progressMuted).width;
  const progressX = (WIDTH - progressWidth) / 2;
  canvas.drawText(
    progressStrong,
    progressX,
    progressY,
    progressPaint,
    progressFont,
  );
  canvas.drawText(
    progressMuted,
    progressX + progressFont.measureText(progressStrong).width,
    progressY,
    progressMutedPaint,
    progressMutedFont,
  );

  const selectedYearContributions = yearDays.reduce(
    (total, day) => total + (day.contribution?.count ?? 0),
    0,
  );
  const statsY = Math.min(progressY + 115, HEIGHT - 150);
  const stats = [
    {
      label: 'CONTRIBUTIONS',
      value: String(selectedYearContributions),
    },
    {
      label: 'CURRENT STREAK',
      value: `${payload.contributions.currentStreak}d`,
    },
    {
      label: 'LONGEST STREAK',
      value: `${payload.contributions.longestStreak}d`,
    },
  ];

  stats.forEach((stat, index) => {
    const centerX = WIDTH * ((index + 0.5) / stats.length);
    const { paint: valuePaint, font: valueFont } = textPaint(
      '#F4FFF8',
      48,
      '900',
    );
    const { paint: labelPaint, font: labelFont } = textPaint(
      '#6D8175',
      22,
      'bold',
    );
    canvas.drawText(
      stat.value,
      centerX - valueFont.measureText(stat.value).width / 2,
      statsY,
      valuePaint,
      valueFont,
    );
    canvas.drawText(
      stat.label,
      centerX - labelFont.measureText(stat.label).width / 2,
      statsY + 42,
      labelPaint,
      labelFont,
    );
  });

  return surface.makeImageSnapshot().encodeToBase64();
}
