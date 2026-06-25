import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '../../../shared/theme/tokens';
import { ContributionData, GithubProfileSnapshot, GithubUser } from '../../github/types';
import { HeatmapPreview } from './HeatmapPreview';

type PhoneWallpaperPreviewProps = {
  user: GithubUser;
  snapshot: GithubProfileSnapshot;
  contributions?: ContributionData;
  heatmapDays: Array<{
    count: number;
    date: string;
  }>;
  accentColor: string;
  backgroundColor: string;
  gridColumns: number;
};

export function PhoneWallpaperPreview({
  user,
  snapshot,
  contributions,
  heatmapDays,
  accentColor,
  backgroundColor,
  gridColumns,
}: PhoneWallpaperPreviewProps) {
  const streakDisplay = contributions
    ? String(contributions.currentStreak)
    : '—';

  return (
    <View style={styles.shell}>
      <View style={[styles.phone, { backgroundColor }]}>
        <View style={styles.statusBar} />
        <Text style={[styles.username, { color: accentColor }]}>@{user.login}</Text>
        <Text style={styles.name}>{user.name ?? user.login}</Text>
        <View style={styles.heroStat}>
          <Text style={styles.heroLabel}>Current Streak</Text>
          <Text style={[styles.heroValue, { color: accentColor }]}>
            {streakDisplay}
          </Text>
          <Text style={styles.heroUnit}>days</Text>
        </View>
        <HeatmapPreview days={heatmapDays} accentColor={accentColor} gridColumns={gridColumns} />
        <View style={styles.stats}>
          <WallpaperStat label="Repos" value={String(user.public_repos)} />
          <WallpaperStat label="Stars" value={String(snapshot.totalStars)} />
          <WallpaperStat label="Followers" value={String(user.followers)} />
        </View>
        <View style={styles.footer}>
          <Text style={styles.footerLabel}>Primary language</Text>
          <Text style={[styles.footerValue, { color: accentColor }]}>
            {snapshot.primaryLanguage}
          </Text>
        </View>
      </View>
    </View>
  );
}

function WallpaperStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.wallpaperStat}>
      <Text style={styles.wallpaperStatValue}>{value}</Text>
      <Text style={styles.wallpaperStatLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    marginTop: 'auto',
  },
  footerLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  footerValue: {
    fontSize: 17,
    fontWeight: '900',
    marginTop: 4,
  },
  heroLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
  },
  heroStat: {
    marginVertical: spacing.lg,
  },
  heroUnit: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
  },
  heroValue: {
    fontSize: 42,
    fontWeight: '900',
  },
  name: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '900',
  },
  phone: {
    aspectRatio: 9 / 19.5,
    borderColor: colors.border,
    borderRadius: 28,
    borderWidth: 2,
    gap: spacing.sm,
    overflow: 'hidden',
    padding: spacing.xl,
    width: 250,
  },
  shell: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  statusBar: {
    alignSelf: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.sm,
    height: 4,
    marginBottom: spacing.lg,
    width: 78,
  },
  username: {
    fontSize: 12,
    fontWeight: '900',
  },
  wallpaperStat: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 7,
    flex: 1,
    padding: spacing.sm,
  },
  wallpaperStatLabel: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
    marginTop: 3,
  },
  wallpaperStatValue: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '900',
  },
});
