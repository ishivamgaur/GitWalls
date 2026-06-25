import { StyleSheet, View } from 'react-native';

type HeatmapDay = {
  count: number;
  date: string;
};

type HeatmapPreviewProps = {
  days: HeatmapDay[];
  accentColor: string;
};

export function HeatmapPreview({ days, accentColor }: HeatmapPreviewProps) {
  return (
    <View style={styles.grid}>
      {days.map(day => {
        const opacity = day.count === 0 ? 0.14 : Math.min(0.34 + day.count * 0.2, 1);

        return (
          <View
            key={day.date}
            style={[
              styles.cell,
              {
                backgroundColor: accentColor,
                opacity,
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
