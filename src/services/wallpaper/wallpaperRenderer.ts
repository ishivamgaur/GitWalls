import { Skia, AlphaType, ColorType, matchFont } from '@shopify/react-native-skia';
import { Dimensions, Platform } from 'react-native';

import { ContributionData } from '../../features/github/types';
import { GithubProfileSnapshot, GithubUser } from '../../features/github/types';
import { WallpaperTheme } from '../../features/wallpaper/data/themes';

/**
 * All data needed to render a complete wallpaper frame.
 */
export type WallpaperRenderPayload = {
  user: GithubUser;
  snapshot: GithubProfileSnapshot;
  contributions: ContributionData;
  theme: WallpaperTheme;
  gridColumns?: number;
};

// Standard mobile wallpaper width is 1080.
// We dynamically calculate height to match the device's exact aspect ratio
// so Android doesn't crop or zoom the wallpaper.
const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const WIDTH = 1080;
const HEIGHT = Math.round(1080 * (screenHeight / screenWidth));

/**
 * Renders a GitWall wallpaper to a base64-encoded PNG string
 * using Skia's offscreen surface API.
 *
 * Layout (top → bottom):
 *   1. Username + name
 *   2. Big streak number with flame icon
 *   3. Contribution heatmap (52 × 7 grid)
 *   4. Stats row (Repos · Stars · Followers)
 *   5. Language bar
 *   6. Footer branding
 */
export function renderWallpaperToBase64(
  payload: WallpaperRenderPayload,
): string | null {
  const surface = Skia.Surface.Make(WIDTH, HEIGHT);
  if (!surface) {
    return null;
  }

  const canvas = surface.getCanvas();
  const { user, snapshot, contributions, theme } = payload;

  // --- Background ---
  const bgPaint = Skia.Paint();
  bgPaint.setColor(Skia.Color(theme.backgroundColor));
  canvas.drawRect(Skia.XYWHRect(0, 0, WIDTH, HEIGHT), bgPaint);

  const accent = Skia.Color(theme.accentColor);
  const white = Skia.Color('#F4FFF8');
  const muted = Skia.Color('#6D8175');
  const dimWhite = Skia.Color('#A8B8AE');

  // Reusable paint helpers.
  function textPaint(color: Float32Array, size: number, bold = false) {
    const paint = Skia.Paint();
    paint.setColor(color);
    const font = matchFont({
      fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
      fontSize: size,
      fontWeight: bold ? 'bold' : 'normal',
    });
    return { paint, font };
  }

  const padding = 80;
  
  // --- Heatmap dimensions ---
  // Default to Yearly if not specified.
  const cols = payload.gridColumns ?? 52;
  const rows = 7;
  // Use a smaller gap for 52 weeks so it fits better, larger gap for chunky grids.
  const cellGap = cols >= 52 ? 4 : 6;
  
  const maxHeatmapWidth = WIDTH - padding * 2;
  // Calculate raw cell size to span full width
  let cellSize = (maxHeatmapWidth - (cols - 1) * cellGap) / cols;
  
  // Cap the cell size so Monthly (5 weeks) doesn't create absurdly giant squares
  if (cellSize > 50) {
    cellSize = 50;
  }

  const actualHeatmapWidth = cols * cellSize + (cols - 1) * cellGap;
  const heatmapHeight = rows * cellSize + (rows - 1) * cellGap;
  const heatmapX = padding + (maxHeatmapWidth - actualHeatmapWidth) / 2;

  // Calculate exact vertical centering based on dynamic content height.
  // The layout has ~872px of fixed vertical space outside the heatmap + 36px per language item.
  const contentHeight = 872 + heatmapHeight + (snapshot.languageUsage.length * 36);
  let y = Math.round((HEIGHT - contentHeight) / 2);

  // --- Username ---
  {
    const { paint, font } = textPaint(accent, 36);
    canvas.drawText(`@${user.login}`, padding, y, paint, font);
    y += 60;
  }

  // --- Display name ---
  {
    const { paint, font } = textPaint(white, 64);
    canvas.drawText(user.name ?? user.login, padding, y, paint, font);
    y += 100;
  }

  // --- Streak section ---
  {
    // "Current Streak" label
    const { paint: labelPaint, font: labelFont } = textPaint(dimWhite, 30);
    canvas.drawText('Current Streak', padding, y, labelPaint, labelFont);
    y += 20;

    // Big streak number
    const { paint: streakPaint, font: streakFont } = textPaint(accent, 160);
    const streakText = String(contributions.currentStreak);
    canvas.drawText(streakText, padding, y + 140, streakPaint, streakFont);

    // "days" label next to the number
    const streakWidth = streakFont.measureText(streakText).width;
    const { paint: daysPaint, font: daysFont } = textPaint(dimWhite, 40);
    canvas.drawText('days', padding + streakWidth + 20, y + 140, daysPaint, daysFont);
    y += 200;
  }

  // --- Contribution heatmap ---
  {
    const heatmapY = y;

    // Take the last N days for the grid (e.g. 18 * 7 = 126 days).
    const gridDays = contributions.days.slice(-cols * rows);

    for (let i = 0; i < gridDays.length; i++) {
      const col = Math.floor(i / rows);
      const row = i % rows;
      const day = gridDays[i];

      const cellPaint = Skia.Paint();
      cellPaint.setColor(accent);

      // Map contribution level to opacity.
      const opacity = day.level === 0 ? 0.1 : 0.2 + day.level * 0.2;
      cellPaint.setAlphaf(opacity);

      const cx = heatmapX + col * (cellSize + cellGap);
      const cy = heatmapY + row * (cellSize + cellGap);

      canvas.drawRRect(
        Skia.RRectXY(Skia.XYWHRect(cx, cy, cellSize, cellSize), 4, 4),
        cellPaint,
      );
    }

    y += heatmapHeight + 60;
  }

  // --- Stats row ---
  {
    const statsData = [
      { label: 'Repos', value: String(user.public_repos) },
      { label: 'Stars', value: String(snapshot.totalStars) },
      { label: 'Followers', value: String(user.followers) },
      { label: 'Today', value: String(contributions.todayCount) },
    ];

    const cardWidth = (WIDTH - padding * 2 - 30) / statsData.length;
    const cardHeight = 100;
    const cardY = y;

    statsData.forEach((stat, index) => {
      const cardX = padding + index * (cardWidth + 10);

      // Card background
      const cardPaint = Skia.Paint();
      cardPaint.setColor(Skia.Color('rgba(255,255,255,0.06)'));
      canvas.drawRRect(
        Skia.RRectXY(
          Skia.XYWHRect(cardX, cardY, cardWidth, cardHeight),
          12,
          12,
        ),
        cardPaint,
      );

      // Value
      const { paint: valPaint, font: valFont } = textPaint(white, 36);
      canvas.drawText(stat.value, cardX + 16, cardY + 42, valPaint, valFont);

      // Label
      const { paint: lblPaint, font: lblFont } = textPaint(muted, 22);
      canvas.drawText(stat.label, cardX + 16, cardY + 76, lblPaint, lblFont);
    });

    y += cardHeight + 60;
  }

  // --- Language bar ---
  {
    const { paint: titlePaint, font: titleFont } = textPaint(white, 32);
    canvas.drawText('Languages', padding, y, titlePaint, titleFont);
    y += 40;

    const barWidth = WIDTH - padding * 2;
    const barHeight = 16;

    // Track background
    const trackPaint = Skia.Paint();
    trackPaint.setColor(Skia.Color('rgba(255,255,255,0.06)'));
    canvas.drawRRect(
      Skia.RRectXY(Skia.XYWHRect(padding, y, barWidth, barHeight), 8, 8),
      trackPaint,
    );

    // Language segments
    let segmentX = padding;
    const langColors = ['#2EE787', '#65A7FF', '#F3C969', '#F87171'];
    snapshot.languageUsage.forEach((lang, index) => {
      const segWidth = (lang.percentage / 100) * barWidth;
      const segPaint = Skia.Paint();
      segPaint.setColor(Skia.Color(langColors[index % langColors.length]));
      canvas.drawRRect(
        Skia.RRectXY(
          Skia.XYWHRect(segmentX, y, Math.max(segWidth, 4), barHeight),
          8,
          8,
        ),
        segPaint,
      );
      segmentX += segWidth;
    });

    y += barHeight + 24;

    // Language labels
    snapshot.languageUsage.forEach((lang, index) => {
      const dotPaint = Skia.Paint();
      dotPaint.setColor(Skia.Color(langColors[index % langColors.length]));
      canvas.drawCircle(padding + 6, y + 6, 6, dotPaint);

      const { paint: namePaint, font: nameFont } = textPaint(dimWhite, 24);
      canvas.drawText(
        `${lang.language}  ${lang.percentage}%`,
        padding + 22,
        y + 14,
        namePaint,
        nameFont,
      );
      y += 36;
    });

    y += 20;
  }

  // --- Longest streak + Primary language footer ---
  {
    const { paint: lblPaint, font: lblFont } = textPaint(muted, 24);
    canvas.drawText('Longest streak', padding, y, lblPaint, lblFont);
    y += 36;

    const { paint: valPaint, font: valFont } = textPaint(accent, 36);
    canvas.drawText(
      `${contributions.longestStreak} days`,
      padding,
      y,
      valPaint,
      valFont,
    );
    y += 50;

    canvas.drawText('Primary language', padding, y, lblPaint, lblFont);
    y += 36;
    canvas.drawText(snapshot.primaryLanguage, padding, y, valPaint, valFont);
  }

  // --- Footer branding ---
  {
    const { paint: brandPaint, font: brandFont } = textPaint(muted, 22);
    canvas.drawText('GitWall', WIDTH / 2 - 40, HEIGHT - 150, brandPaint, brandFont);
  }

  // --- Export ---
  const image = surface.makeImageSnapshot();
  const data = image.encodeToBase64();

  return data;
}
