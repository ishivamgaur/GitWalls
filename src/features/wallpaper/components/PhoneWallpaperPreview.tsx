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
  const selectedYearContributions = heatmapDays.reduce(
    (total, day) => total + day.count,
    0,
  );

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
            <View style={styles.progress}>
              <Text style={[styles.progressNumber, { color: accentColor, fontSize: 24 * customization.textScale }]}>
                {progress.daysLeft === 0
                  ? progress.totalDays
                  : progress.daysLeft}
              </Text>
              <View style={styles.progressCopy}>
                <Text style={[styles.progressStrong, { fontSize: 10 * customization.textScale }]}>
                  {progress.daysLeft === 0 ? 'Year complete' : 'days left'}
                </Text>
                <Text style={[styles.progressMuted, { fontSize: 8 * customization.textScale }]}>
                  Day {progress.currentDay} of {progress.totalDays}
                </Text>
              </View>
            </View>
          )}

          {customization.showProgress && (
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: accentColor,
                    width: `${Math.min(
                      100,
                      Math.max(0, (progress.currentDay / progress.totalDays) * 100),
                    )}%`,
                  },
                ]}
              />
            </View>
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
    backgroundColor: 'rgba(255,255,255,0.055)',
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    width: '100%',
  },
  progressCopy: {
    flex: 1,
    gap: 2,
  },
  progressFill: {
    borderRadius: 999,
    height: '100%',
  },
  progressNumber: {
    fontSize: 24,
    fontWeight: '900',
    minWidth: 52,
    textAlign: 'center',
  },
  progressMuted: {
    color: colors.textMuted,
    fontSize: 8,
    fontWeight: '700',
  },
  progressStrong: {
    color: colors.textPrimary,
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  progressTrack: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 999,
    height: 5,
    marginTop: -spacing.md,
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
