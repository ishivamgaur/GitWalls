import React from 'react';
import { StyleSheet, View } from 'react-native';

import { ContributionDay } from '../../github/types';
import { buildContributionWeeks } from '../../github/utils/contributionGrid';
import { buildYearGrid } from '../../github/utils/yearGrid';
import { colors } from '../../../shared/theme/tokens';

type HeatmapPreviewProps = {
  days: ContributionDay[];
  accentColor: string;
  gridColumns: number;
  maxHeight?: number;
  selectedYear?: number;
  width?: number;
};

export function HeatmapPreview({
  accentColor,
  days,
  gridColumns,
  maxHeight = 250,
  selectedYear,
  width = 200,
}: HeatmapPreviewProps) {
  const columns = Math.max(4, Math.min(52, Math.round(gridColumns)));
  const gap = columns >= 30 ? 2 : 3;
  const totalDays = selectedYear ? buildYearGrid(days, selectedYear).length : 0;
  const rows = selectedYear ? Math.ceil(totalDays / columns) : 7;
  const widthCellSize = (width - gap * (columns - 1)) / columns;
  const heightCellSize = (maxHeight - gap * (rows - 1)) / rows;
  const cellSize = Math.max(2, Math.min(10, widthCellSize, heightCellSize));
  const actualWidth = cellSize * columns + gap * (columns - 1);

  if (selectedYear) {
    const yearDays = buildYearGrid(days, selectedYear);

    return (
      <View style={[styles.yearGrid, { gap, width: actualWidth }]}>
        {yearDays.map(day => {
          const level = day.contribution?.level ?? 0;
          const backgroundColor =
            level > 0
              ? accentColor
              : day.isFuture
                ? 'rgba(255,255,255,0.055)'
                : 'rgba(255,255,255,0.16)';
          const opacity = level > 0 ? [0.16, 0.32, 0.54, 0.76, 1][level] : 1;
          const cellStyle = {
            backgroundColor,
            borderColor: day.isToday ? colors.danger : 'transparent',
            borderRadius: Math.max(1, cellSize * 0.25),
            borderWidth: day.isToday ? Math.max(1, cellSize * 0.18) : 0,
            height: cellSize,
            opacity,
            width: cellSize,
          };

          return <View key={day.date} style={cellStyle} />;
        })}
      </View>
    );
  }

  const contributionWeeks = buildContributionWeeks(days, columns);

  return (
    <View style={[styles.grid, { gap, width: actualWidth }]}>
      {contributionWeeks.map((week, weekIndex) => (
        <View key={weekIndex} style={[styles.week, { gap }]}>
          {Array.from({ length: 7 }, (_value, dayIndex) => {
            const day = week[dayIndex];
            const opacity = day
              ? [0.08, 0.28, 0.5, 0.72, 1][day.level]
              : 0.04;
            const cellStyle = {
              backgroundColor: day?.level ? accentColor : '#FFFFFF',
              borderRadius: Math.max(1, cellSize * 0.25),
              height: cellSize,
              opacity,
              width: cellSize,
            };

            return (
              <View
                key={day?.date ?? `${weekIndex}-${dayIndex}`}
                style={cellStyle}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  week: {
    flexDirection: 'column',
  },
  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
