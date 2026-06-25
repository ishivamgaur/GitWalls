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
  cellBorderRadius?: number; // 0 = square, 0.5 = circle
};

export function HeatmapPreview({
  accentColor,
  days,
  gridColumns,
  maxHeight = 250,
  selectedYear,
  width = 200,
  cellBorderRadius = 0.25,
}: HeatmapPreviewProps) {
  const columns = Math.max(4, Math.min(52, Math.round(gridColumns)));
  const gap = columns <= 8 ? 3 : columns <= 16 ? 2.5 : columns <= 24 ? 2 : 1.5;
  // Cell size ALWAYS fills full width — fewer columns = bigger cells
  const cellSize = Math.max(2, (width - gap * (columns - 1)) / columns);
  const actualWidth = cellSize * columns + gap * (columns - 1);

  if (selectedYear) {
    const yearDays = buildYearGrid(days, selectedYear);

    const rows = [];
    for (let i = 0; i < yearDays.length; i += columns) {
      rows.push(yearDays.slice(i, i + columns));
    }

    return (
      <View style={[styles.yearGrid, { gap, width: actualWidth }]}>
        {rows.map((row, rowIndex) => (
          <View
            key={`row-${rowIndex}`}
            style={[
              styles.yearRow,
              { 
                gap,
                justifyContent: 'flex-start' 
              }
            ]}
          >
            {row.map(day => {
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
                borderRadius: Math.max(1, cellSize * cellBorderRadius),
                borderWidth: day.isToday ? Math.max(1, cellSize * 0.18) : 0,
                height: cellSize,
                opacity,
                width: cellSize,
              };

              return <View key={day.date} style={cellStyle} />;
            })}
          </View>
        ))}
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
              borderRadius: Math.max(1, cellSize * cellBorderRadius),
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
    alignSelf: 'center',
    flexDirection: 'column',
    justifyContent: 'flex-start',
  },
  yearRow: {
    flexDirection: 'row',
    width: '100%',
  }
});
