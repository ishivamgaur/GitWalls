import { Skia, matchFont } from '@shopify/react-native-skia';
import { Dimensions, Platform } from 'react-native';

import {
  ContributionData,
  GithubProfileSnapshot,
  GithubUser,
} from '../../features/github/types';
import {
  buildYearGrid,
  getContributionTotalForYear,
  getYearProgress,
} from '../../features/github/utils/yearGrid';
import { WallpaperTheme } from '../../features/wallpaper/data/themes';
import { WallpaperCustomization } from '../../features/wallpaper/screens/WallpaperPreviewScreen';

export type WallpaperRenderPayload = {
  user: GithubUser;
  snapshot: GithubProfileSnapshot;
  contributions: ContributionData;
  theme: WallpaperTheme;
  gridColumns?: number;
  selectedYear?: number;
  customization?: WallpaperCustomization;
};

const { width: screenWidth, height: screenHeight } = Dimensions.get('screen');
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

  const custom: WallpaperCustomization = payload.customization ?? {
    showUsername: true,
    showStats: true,
    showProgress: true,
    showGrid: true,
    gridPositionY: 0.5,
    cellBorderRadius: 0.25,
    textScale: 1,
    paddingX: 36,
  };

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
    4,
    Math.min(32, Math.round(payload.gridColumns ?? 20)),
  );
  const yearDays = buildYearGrid(payload.contributions.days, year);
  const progress = getYearProgress(year);
  const padding = custom.paddingX ?? 36;
  const availableWidth = WIDTH - padding * 2;
  // Dynamic gap: fewer columns = bigger gap for balance
  const gap = columns <= 8 ? 16 : columns <= 16 ? 12 : columns <= 24 ? 10 : 8;
  const rows = Math.ceil(yearDays.length / columns);

  // Use gridPositionY to calculate placement
  const posY = custom.gridPositionY;

  // Cell size ALWAYS fills the full available width — fewer columns = bigger cells
  const cellSize = Math.max(8, (availableWidth - gap * (columns - 1)) / columns);
  const gridWidth = columns * cellSize + (columns - 1) * gap;
  const gridHeight = custom.showGrid ? (rows * cellSize + (rows - 1) * gap) : 0;
  const gridX = (WIDTH - gridWidth) / 2;

  // --- Calculate Total Content Height ---
  // The phone preview uses flex gap: spacing.lg (16px).
  // 16px * 4.32 scale = ~69px gap between elements.
  const elementGap = 69;

  let totalContentHeight = 0;
  
  if (custom.showUsername) {
    totalContentHeight += 105; // 35 (kicker) + 70 (title)
  }
  
  if (custom.showGrid) {
    if (totalContentHeight > 0) totalContentHeight += elementGap;
    totalContentHeight += gridHeight;
  }

  if (custom.showProgress) {
    if (totalContentHeight > 0) totalContentHeight += elementGap;
    totalContentHeight += 50; // height of text line
  }

  if (custom.showStats) {
    if (totalContentHeight > 0) totalContentHeight += elementGap;
    totalContentHeight += 102; // height of stat values + labels
  }

  // --- Vertical Centering ---
  // To match the 40px top/bottom padding of the preview (40 * 4.32 = 173)
  const PADDING_Y = 173;
  const availableVerticalSpace = HEIGHT - (PADDING_Y * 2);
  const verticalSpace = Math.max(0, availableVerticalSpace - totalContentHeight);
  let currentY = PADDING_Y + (verticalSpace * posY);

  // --- Draw Username (if enabled) ---
  if (custom.showUsername) {
    const { paint: kickerPaint, font: kickerFont } = textPaint(
      payload.theme.accentColor,
      35 * (custom.textScale ?? 1),
      '900',
    );
    const { paint: titlePaint, font: titleFont } = textPaint(
      '#F4FFF8',
      70 * (custom.textScale ?? 1),
      '900',
    );
    const kicker = `${year} GITHUB ACTIVITY`;
    const title = `@${payload.user.login}`;
    
    currentY += 35; // move down by kicker font size for baseline
    canvas.drawText(
      kicker,
      (WIDTH - kickerFont.measureText(kicker).width) / 2,
      currentY,
      kickerPaint,
      kickerFont,
    );
    
    currentY += 70; // move down by title font size
    canvas.drawText(
      title,
      (WIDTH - titleFont.measureText(title).width) / 2,
      currentY,
      titlePaint,
      titleFont,
    );
  }

  // --- Draw Grid (if enabled) ---
  if (custom.showGrid) {
    if (custom.showUsername) currentY += elementGap;
    
    const gridY = currentY;
    const borderRadiusFraction = custom.cellBorderRadius;

    yearDays.forEach((day, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const x = gridX + column * (cellSize + gap);
      const y = gridY + row * (cellSize + gap);
      const level = day.contribution?.level ?? 0;
      const cellColors = [
        day.isFuture ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.16)',
        `${payload.theme.accentColor}52`,
        `${payload.theme.accentColor}8A`,
        `${payload.theme.accentColor}C2`,
        payload.theme.accentColor,
      ];
      const cellRadius = cellSize * borderRadiusFraction;
      const rrect = Skia.RRectXY(
        Skia.XYWHRect(x, y, cellSize, cellSize),
        cellRadius,
        cellRadius,
      );

      if (day.isToday) {
        const borderPaint = Skia.Paint();
        borderPaint.setAntiAlias(true);
        borderPaint.setColor(Skia.Color('#F87171'));
        canvas.drawRRect(rrect, borderPaint);
      }

      const cellPaint = Skia.Paint();
      cellPaint.setAntiAlias(true);
      cellPaint.setColor(Skia.Color(cellColors[level]));
      const inset = day.isToday ? Math.max(3, cellSize * 0.12) : 0;
      const innerRRect = Skia.RRectXY(
        Skia.XYWHRect(
          x + inset,
          y + inset,
          cellSize - inset * 2,
          cellSize - inset * 2,
        ),
        Math.max(0, cellRadius - inset),
        Math.max(0, cellRadius - inset),
      );
      canvas.drawRRect(innerRRect, cellPaint);
    });
    
    currentY += gridHeight;
  }

  // --- Draw Progress Text (if enabled) ---
  if (custom.showProgress) {
    if (custom.showUsername || custom.showGrid) currentY += elementGap;

    const progressStrong =
      progress.daysLeft === 0
        ? String(progress.totalDays)
        : String(progress.daysLeft);
    const progressLabel = progress.daysLeft === 0 ? ' year complete' : ' days left';
    const progressMuted = ` · Day ${progress.currentDay} of ${progress.totalDays}`;

    const { paint: strongPaint, font: strongFont } = textPaint(
      payload.theme.accentColor,
      40 * (custom.textScale ?? 1),
      '900',
    );
    const { paint: labelPaint, font: labelFont } = textPaint(
      payload.theme.accentColor,
      40 * (custom.textScale ?? 1),
      'bold',
    );
    const { paint: mutedPaint, font: mutedFont } = textPaint(
      '#8B9D92',
      40 * (custom.textScale ?? 1),
      'normal',
    );

    const w1 = strongFont.measureText(progressStrong).width;
    const w2 = labelFont.measureText(progressLabel).width;
    const w3 = mutedFont.measureText(progressMuted).width;
    const totalW = w1 + w2 + w3;

    let startX = (WIDTH - totalW) / 2;
    currentY += 40; // text ascent

    canvas.drawText(progressStrong, startX, currentY, strongPaint, strongFont);
    startX += w1;
    canvas.drawText(progressLabel, startX, currentY, labelPaint, labelFont);
    startX += w2;
    canvas.drawText(progressMuted, startX, currentY, mutedPaint, mutedFont);

    currentY += 10;
  }

  // --- Draw Stats (if enabled) ---
  if (custom.showStats) {
    if (custom.showUsername || custom.showGrid || custom.showProgress) currentY += elementGap;
    
    currentY += 60; // move down by font size to draw baseline
    const statsY = currentY;
    
    const selectedYearContributions = getContributionTotalForYear(
      payload.contributions,
      year,
    );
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
        60 * (custom.textScale ?? 1),
        '900',
      );
      const { paint: labelPaint, font: labelFont } = textPaint(
        '#6D8175',
        30 * (custom.textScale ?? 1),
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
  }

  return surface.makeImageSnapshot().encodeToBase64();
}
