import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '../theme/tokens';

type StatCardProps = {
  label: string;
  value: string;
  icon?: ReactNode;
  tone?: 'green' | 'blue' | 'amber';
};

export function StatCard({ label, value, icon, tone = 'green' }: StatCardProps) {
  const toneColor =
    tone === 'blue' ? colors.blue : tone === 'amber' ? colors.amber : colors.accent;

  return (
    <View style={styles.card}>
      <View style={[styles.iconWrap, { backgroundColor: `${toneColor}1A` }]}>
        {icon}
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    flex: 1,
    gap: spacing.sm,
    minHeight: 128,
    padding: spacing.lg,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: radii.sm,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  value: {
    color: colors.textPrimary,
    fontSize: 26,
    fontWeight: '900',
  },
});
