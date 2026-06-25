import { StyleSheet, View } from 'react-native';

type HeatmapDay = {
  count: number;
  date: string;
};

type HeatmapPreviewProps = {
  days: HeatmapDay[];
  accentColor: string;
  gridColumns: number;
};

export function HeatmapPreview({ days, accentColor, gridColumns }: HeatmapPreviewProps) {
  // The phone container is ~250px wide minus padding (40).
  const availableWidth = 200;
  const gap = gridColumns <= 18 ? 3 : 2;
  let cellSize = (availableWidth - gap * (gridColumns - 1)) / gridColumns;
  
  // Cap the cell size in the preview just like the real renderer
  if (cellSize > 12) {
    cellSize = 12;
  }
  const actualWidth = cellSize * gridColumns + gap * (gridColumns - 1);
  
  // Slice to the correct number of days
  const visibleDays = days.slice(-gridColumns * 7);

  return (
    <View style={[styles.grid, { gap, width: actualWidth }]}>
      {visibleDays.map(day => {
        const opacity = day.count === 0 ? 0.14 : Math.min(0.34 + day.count * 0.2, 1);

        return (
          <View
            key={day.date + Math.random()}
            style={[
              styles.cell,
              {
                backgroundColor: accentColor,
                opacity,
                width: cellSize,
                height: cellSize,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  cell: {
    borderRadius: 2,
    height: 8,
    width: 8,
  },
  grid: {
    alignContent: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    width: 140,
  },
});
