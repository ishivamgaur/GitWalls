import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '../../../shared/theme/tokens';
import {
  ContributionData,
  ContributionDay,
  GithubProfileSnapshot,
  GithubUser,
} from '../../github/types';
import { getYearProgress } from '../../github/utils/yearGrid';
import { HeatmapPreview } from './HeatmapPreview';

type PhoneWallpaperPreviewProps = {
  user: GithubUser;
  snapshot: GithubProfileSnapshot;
  contributions?: ContributionData;
  heatmapDays: ContributionDay[];
  accentColor: string;
  backgroundColor: string;
  gridColumns: number;
  selectedYear: number;
};

export function PhoneWallpaperPreview({
  accentColor,
  backgroundColor,
  contributions,
  gridColumns,
  heatmapDays,
  selectedYear,
  user,
}: PhoneWallpaperPreviewProps) {
  const progress = getYearProgress(selectedYear);
  const selectedYearContributions = heatmapDays.reduce(
    (total, day) => total + day.count,
    0,
  );

  return (
    <View style={styles.shell}>
      <View style={[styles.phone, { backgroundColor }]}>
        <View style={styles.statusBar} />

        <View style={styles.identity}>
          <Text style={[styles.eyebrow, { color: accentColor }]}>
            GITHUB ACTIVITY
          </Text>
          <Text style={styles.username}>@{user.login}</Text>
        </View>

        <HeatmapPreview
          accentColor={accentColor}
          days={heatmapDays}
          gridColumns={gridColumns}
          selectedYear={selectedYear}
        />

        <View style={styles.progress}>
          <Text style={[styles.progressStrong, { color: accentColor }]}>
            {progress.daysLeft === 0
              ? 'Year complete'
              : `${progress.daysLeft} days left`}
          </Text>
          <Text style={styles.progressMuted}>
            {' '}
            · Day {progress.currentDay} of {progress.totalDays}
          </Text>
        </View>

        <View style={styles.stats}>
          <PreviewStat
            label="Contributions"
            value={contributions ? String(selectedYearContributions) : '—'}
          />
          <PreviewStat
            label="Current streak"
            value={contributions ? `${contributions.currentStreak}d` : '—'}
          />
          <PreviewStat
            label="Longest streak"
            value={contributions ? `${contributions.longestStreak}d` : '—'}
          />
        </View>
      </View>
    </View>
  );
}

function PreviewStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  identity: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  phone: {
    alignItems: 'center',
    aspectRatio: 9 / 19.5,
    borderColor: colors.border,
    borderRadius: 28,
    borderWidth: 2,
    gap: spacing.lg,
    justifyContent: 'center',
    overflow: 'hidden',
    padding: spacing.xl,
    width: 250,
  },
  progress: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  progressMuted: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '700',
  },
  progressStrong: {
    fontSize: 9,
    fontWeight: '900',
  },
  shell: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  stat: {
    alignItems: 'center',
    flex: 1,
    gap: 3,
  },
  statLabel: {
    color: colors.textMuted,
    fontSize: 7,
    fontWeight: '700',
    textAlign: 'center',
  },
  stats: {
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    paddingTop: spacing.md,
    width: '100%',
  },
  statusBar: {
    alignSelf: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.sm,
    height: 4,
    position: 'absolute',
    top: 16,
    width: 78,
  },
  statValue: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '900',
  },
  username: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '900',
  },
});
