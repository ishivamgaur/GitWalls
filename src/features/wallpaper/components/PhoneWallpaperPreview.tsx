import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '../../../shared/theme/tokens';
import {
  ContributionData,
  ContributionDay,
  GithubProfileSnapshot,
  GithubUser,
} from '../../github/types';
import {
  getContributionTotalForYear,
  getYearProgress,
} from '../../github/utils/yearGrid';
import { HeatmapPreview } from './HeatmapPreview';
import { WallpaperCustomization } from '../screens/WallpaperPreviewScreen';

type PhoneWallpaperPreviewProps = {
  user: GithubUser;
  snapshot: GithubProfileSnapshot;
  contributions?: ContributionData;
  heatmapDays: ContributionDay[];
  accentColor: string;
  backgroundColor: string;
  gridColumns: number;
  selectedYear: number;
  customization: WallpaperCustomization;
};

export function PhoneWallpaperPreview({
  accentColor,
  backgroundColor,
  contributions,
  gridColumns,
  heatmapDays,
  selectedYear,
  user,
  customization,
}: PhoneWallpaperPreviewProps) {
  const progress = getYearProgress(selectedYear);
  const selectedYearContributions = contributions
    ? getContributionTotalForYear(contributions, selectedYear)
    : 0;

  const phonePaddingX = customization.paddingX * (250 / 1080);

  return (
    <View style={styles.shell}>
      <View style={[styles.phone, { backgroundColor, paddingHorizontal: phonePaddingX }]}>
        <View style={styles.statusBar} />

        {/* Dynamic spacer for fluid percentage positioning */}
        <View style={{ flex: customization.gridPositionY, minHeight: 0 }} />

        {/* All content in a single group that moves with position */}
        <View style={styles.contentGroup}>
          {customization.showUsername && (
            <View style={styles.identity}>
              <Text style={[styles.eyebrow, { color: accentColor, fontSize: 8 * customization.textScale }]}>
                GITHUB ACTIVITY
              </Text>
              <Text style={[styles.username, { fontSize: 16 * customization.textScale }]}>@{user.login}</Text>
            </View>
          )}

          {customization.showGrid && (
            <HeatmapPreview
              accentColor={accentColor}
              days={heatmapDays}
              gridColumns={gridColumns}
              selectedYear={selectedYear}
              cellBorderRadius={customization.cellBorderRadius}
              width={250 - (customization.paddingX * (250 / 1080)) * 2}
            />
          )}

          {customization.showProgress && (
            <Text style={{ fontSize: 12 * customization.textScale, textAlign: 'center' }}>
              <Text style={{ color: accentColor, fontWeight: '900' }}>
                {progress.daysLeft === 0 ? progress.totalDays : progress.daysLeft}
              </Text>
              <Text style={{ color: accentColor, fontWeight: '700' }}>
                {progress.daysLeft === 0 ? ' year complete' : ' days left'}
              </Text>
              <Text style={{ color: colors.textMuted, fontWeight: '600' }}>
                {' · Day '}{progress.currentDay} of {progress.totalDays}
              </Text>
            </Text>
          )}

          {customization.showStats && (
            <View style={styles.stats}>
              <PreviewStat
                label="Contributions"
                value={contributions ? String(selectedYearContributions) : '—'}
                scale={customization.textScale}
              />
              <PreviewStat
                label="Current streak"
                value={contributions ? `${contributions.currentStreak}d` : '—'}
                scale={customization.textScale}
              />
              <PreviewStat
                label="Longest streak"
                value={contributions ? `${contributions.longestStreak}d` : '—'}
                scale={customization.textScale}
              />
            </View>
          )}
        </View>

        {/* Bottom spacer for fluid positioning */}
        <View style={{ flex: 1 - customization.gridPositionY, minHeight: 0 }} />
      </View>
    </View>
  );
}

function PreviewStat({ label, value, scale }: { label: string; value: string; scale: number }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { fontSize: 14 * scale }]}>{value}</Text>
      <Text style={[styles.statLabel, { fontSize: 7 * scale }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contentGroup: {
    alignItems: 'center',
    gap: spacing.lg,
    width: '100%',
  },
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
    overflow: 'hidden',
    paddingTop: 40,
    paddingBottom: 40,
    width: 250,
  },
  progress: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 24,
    flexDirection: 'row',
    gap: spacing.lg,
    justifyContent: 'flex-start',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    width: '100%',
  },
  progressCopy: {
    flex: 1,
    gap: 4,
  },
  progressFill: {
    borderRadius: 999,
    height: '100%',
  },
  progressNumber: {
    fontSize: 28,
    fontWeight: '900',
    minWidth: 52,
    textAlign: 'center',
  },
  progressMuted: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '700',
  },
  progressStrong: {
    color: colors.textPrimary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  progressTrack: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 999,
    height: 5,
    marginTop: spacing.xs,
    overflow: 'hidden',
    width: '100%',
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
