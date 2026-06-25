import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  CalendarDays,
  Flame,
  GitFork,
  Package,
  Star,
  UserRound,
  WandSparkles,
  Users,
} from 'lucide-react-native';
import { ReactNode, useEffect } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { RootStackParamList } from '../../../navigation/types';
import { colors, radii, spacing, typography } from '../../../shared/theme/tokens';
import { AppButton } from '../../../shared/ui/AppButton';
import { Screen } from '../../../shared/ui/Screen';
import { StatCard } from '../../../shared/ui/StatCard';
import { clearSavedUsername, saveUsername } from '../../../services/persistence/usernameStorage';
import {
  useGetUserQuery,
  useGetUserRepositoriesQuery,
  useGetContributionsQuery,
} from '../../github/api/githubApi';
import { buildProfileSnapshot } from '../../github/utils/profileStats';
import { HeatmapPreview } from '../../wallpaper/components/HeatmapPreview';

type Props = NativeStackScreenProps<RootStackParamList, 'Dashboard'>;

export function DashboardScreen({ navigation, route }: Props) {
  const { username } = route.params;
  const userQuery = useGetUserQuery(username);
  const repositoriesQuery = useGetUserRepositoriesQuery(username);
  const contributionsQuery = useGetContributionsQuery(username);
  const repositories = repositoriesQuery.data ?? [];
  const snapshot = buildProfileSnapshot(repositories, username);
  const contributions = contributionsQuery.data;
  const isLoading = userQuery.isFetching || repositoriesQuery.isFetching;

  // Persist the username so next launch skips onboarding.
  useEffect(() => {
    if (userQuery.data) {
      saveUsername(username);
    }
  }, [username, userQuery.data]);

  if (isLoading && !userQuery.data) {
    return (
      <Screen scroll={false}>
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.loadingText}>Syncing GitHub profile...</Text>
        </View>
      </Screen>
    );
  }

  if (!userQuery.data) {
    return (
      <Screen>
        <View style={styles.emptyState}>
          <Text style={styles.title}>Profile unavailable</Text>
          <Text style={styles.description}>
            GitHub did not return profile data. Try another username or check your
            connection.
          </Text>
          <AppButton
            label="Try again"
            onPress={() => navigation.replace('ConnectGithub')}
          />
        </View>
      </Screen>
    );
  }

  const user = userQuery.data;
  const streakDisplay = contributions
    ? String(contributions.currentStreak)
    : '—';
  const totalDisplay = contributions
    ? String(contributions.totalContributions)
    : '—';

  return (
    <Screen>
      <View style={styles.profileHeader}>
        <Image source={{ uri: user.avatar_url }} style={styles.avatar} />
        <View style={styles.profileCopy}>
          <Text style={styles.kicker}>@{user.login}</Text>
          <Text style={styles.title}>{user.name ?? user.login}</Text>
          <Text style={styles.description} numberOfLines={3}>
            {user.bio ?? 'GitHub profile connected and ready for wallpaper design.'}
          </Text>
        </View>
      </View>
      
      <AppButton
        label="Switch GitHub User"
        onPress={() => {
          clearSavedUsername();
          navigation.replace('ConnectGithub');
        }}
        variant="secondary"
        style={{ marginBottom: spacing.md }}
      />

      <View style={styles.statsGrid}>
        <View style={styles.statsRow}>
          <StatCard
            icon={<Package color={colors.accent} size={18} />}
            label="Repositories"
            value={String(user.public_repos + (user.total_private_repos || 0))}
          />
          <StatCard
            icon={<Star color={colors.amber} size={18} />}
            label="Stars"
            tone="amber"
            value={String(snapshot.totalStars)}
          />
        </View>
        <View style={styles.statsRow}>
          <StatCard
            icon={<Users color={colors.blue} size={18} />}
            label="Collaborations"
            tone="blue"
            value={String(snapshot.totalCollaboratedProjects)}
          />
          <StatCard
            icon={<Flame color={colors.accent} size={18} />}
            label="Current Streak"
            value={`${streakDisplay} days`}
          />
        </View>
        <View style={styles.statsRow}>
          <StatCard
            icon={<CalendarDays color={colors.blue} size={18} />}
            label="Contributions"
            tone="blue"
            value={totalDisplay}
          />
          <StatCard
            icon={<Flame color={colors.amber} size={18} />}
            label="Longest Streak"
            tone="amber"
            value={
              contributions
                ? `${contributions.longestStreak} days`
                : '—'
            }
          />
        </View>
      </View>

      <View style={styles.panel}>
        <View style={styles.panelHeading}>
          <View>
            <Text style={styles.panelTitle}>Contribution Heatmap</Text>
            <Text style={styles.panelCaption}>Your latest 52 weeks on GitHub</Text>
          </View>
          {contributionsQuery.isFetching ? (
            <ActivityIndicator color={colors.accent} size="small" />
          ) : null}
        </View>
        {contributions ? (
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={true}
            contentContainerStyle={styles.heatmapWrap}
          >
            <HeatmapPreview
              accentColor={colors.accent}
              days={contributions.days}
              gridColumns={52}
              width={800}
            />
          </ScrollView>
        ) : contributionsQuery.isError ? (
          <Text style={styles.description}>
            Contribution activity could not be loaded. Try again shortly.
          </Text>
        ) : (
          <Text style={styles.description}>Loading contribution activity...</Text>
        )}
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Repository Signal</Text>
        <InfoLine
          icon={<GitFork color={colors.accent} size={17} />}
          label="Most starred"
          value={snapshot.mostStarredRepository?.name ?? 'No repositories yet'}
        />
        <InfoLine
          icon={<Package color={colors.blue} size={17} />}
          label="Recently updated"
          value={snapshot.recentlyUpdatedRepository?.name ?? 'No recent activity'}
        />
        <InfoLine
          icon={<WandSparkles color={colors.amber} size={17} />}
          label="Primary language"
          value={snapshot.primaryLanguage}
        />
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Language Mix</Text>
        {snapshot.languageUsage.length > 0 ? (
          snapshot.languageUsage.map(language => (
            <View key={language.language} style={styles.languageRow}>
              <Text style={styles.languageName}>{language.language}</Text>
              <View style={styles.languageTrack}>
                <View
                  style={[
                    styles.languageFill,
                    { width: `${Math.max(language.percentage, 8)}%` },
                  ]}
                />
              </View>
              <Text style={styles.languagePercent}>{language.percentage}%</Text>
            </View>
          ))
        ) : (
          <Text style={styles.description}>
            Language analytics will appear once repositories include language data.
          </Text>
        )}
      </View>

      <AppButton
        icon={<WandSparkles color={colors.background} size={18} />}
        label="Preview Wallpaper"
        onPress={() => navigation.navigate('WallpaperPreview', { username })}
      />
    </Screen>
  );
}

function InfoLine({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoLine}>
      <View style={styles.infoIcon}>{icon}</View>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    borderRadius: 8,
    height: 78,
    width: 78,
  },
  description: {
    color: colors.textSecondary,
    fontSize: typography.body,
    lineHeight: 22,
  },
  emptyState: {
    gap: spacing.lg,
    justifyContent: 'center',
  },
  infoIcon: {
    alignItems: 'center',
    width: 24,
  },
  infoLabel: {
    color: colors.textSecondary,
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  infoLine: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  infoValue: {
    color: colors.textPrimary,
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'right',
  },
  heatmapWrap: {
    alignItems: 'center',
    overflow: 'hidden',
    paddingVertical: spacing.sm,
  },
  kicker: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '900',
  },
  languageFill: {
    backgroundColor: colors.accent,
    borderRadius: radii.sm,
    height: 8,
  },
  languageName: {
    color: colors.textPrimary,
    flex: 0.8,
    fontSize: 13,
    fontWeight: '800',
  },
  languagePercent: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'right',
    width: 42,
  },
  languageRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  languageTrack: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.sm,
    flex: 1,
    height: 8,
    overflow: 'hidden',
  },
  loading: {
    alignItems: 'center',
    flex: 1,
    gap: spacing.md,
    justifyContent: 'center',
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: typography.body,
    fontWeight: '700',
  },
  panel: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
    padding: spacing.lg,
  },
  panelCaption: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 3,
  },
  panelHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  panelTitle: {
    color: colors.textPrimary,
    fontSize: typography.subheading,
    fontWeight: '900',
  },
  profileCopy: {
    flex: 1,
    gap: spacing.sm,
  },
  profileHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.lg,
  },
  statsGrid: {
    gap: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.heading,
    fontWeight: '900',
  },
});
