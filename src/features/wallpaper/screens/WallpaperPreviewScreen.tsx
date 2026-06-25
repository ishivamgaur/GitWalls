import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Slider from '@react-native-community/slider';
import { Check, Download, Smartphone } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppDispatch, useAppSelector } from '../../../app/store';
import { RootStackParamList } from '../../../navigation/types';
import { colors, spacing, typography } from '../../../shared/theme/tokens';
import { AppButton } from '../../../shared/ui/AppButton';
import { Screen } from '../../../shared/ui/Screen';
import {
  useGetUserQuery,
  useGetUserRepositoriesQuery,
  useGetContributionsQuery,
} from '../../github/api/githubApi';
import {
  buildProfileSnapshot,
  buildSyntheticHeatmap,
} from '../../github/utils/profileStats';
import { PhoneWallpaperPreview } from '../components/PhoneWallpaperPreview';
import { wallpaperThemes } from '../data/themes';
import { setSelectedTheme } from '../state/wallpaperSlice';
import {
  renderWallpaperToBase64,
} from '../../../services/wallpaper/wallpaperRenderer';
import {
  setWallpaper,
  saveWallpaperFile,
} from '../../../services/wallpaper/nativeWallpaper';

type Props = NativeStackScreenProps<RootStackParamList, 'WallpaperPreview'>;

export function WallpaperPreviewScreen({ route }: Props) {
  const { username } = route.params;
  const dispatch = useAppDispatch();
  const selectedThemeId = useAppSelector(
    state => state.wallpaper.selectedThemeId,
  );
  const selectedTheme =
    wallpaperThemes.find(theme => theme.id === selectedThemeId) ?? wallpaperThemes[0];
  const userQuery = useGetUserQuery(username);
  const repositoriesQuery = useGetUserRepositoriesQuery(username);
  const contributionsQuery = useGetContributionsQuery(username);
  const repositories = repositoriesQuery.data ?? [];
  const snapshot = buildProfileSnapshot(repositories);
  const contributions = contributionsQuery.data;
  const heatmapDays = contributions
    ? contributions.days
    : buildSyntheticHeatmap(repositories).map(day => ({
        ...day,
        level: day.count > 0 ? (1 as const) : (0 as const),
      }));
  const availableYears = Array.from(
    new Set(
      heatmapDays
        .map(day => Number(day.date.slice(0, 4)))
        .filter(year => Number.isInteger(year)),
    ),
  ).sort((a, b) => b - a);
  const defaultYear = availableYears[0] ?? new Date().getFullYear();

  const [isGenerating, setIsGenerating] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [gridColumns, setGridColumns] = useState(20);
  const [selectedYear, setSelectedYear] = useState(defaultYear);
  const selectedHeatmapDays = heatmapDays.filter(day =>
    day.date.startsWith(`${selectedYear}-`),
  );

  if (!userQuery.data) {
    return (
      <Screen>
        <Text style={styles.title}>Preparing wallpaper...</Text>
      </Screen>
    );
  }

  const user = userQuery.data;

  async function handleGeneratePng() {
    if (!contributions || !user) {
      Alert.alert(
        'Still loading',
        'Contribution data is still being fetched. Please wait a moment.',
      );
      return;
    }

    setIsGenerating(true);
    try {
      const base64 = renderWallpaperToBase64({
        user,
        snapshot,
        contributions,
        theme: selectedTheme,
        gridColumns,
        selectedYear,
      });

      if (!base64) {
        Alert.alert('Render failed', 'Could not generate the wallpaper image.');
        return;
      }

      const filePath = await saveWallpaperFile(base64);
      Alert.alert(
        'Wallpaper saved! ✅',
        `PNG exported to:\n${filePath}`,
      );
    } catch (error) {
      Alert.alert('Export error', String(error));
    } finally {
      setIsGenerating(false);
    }
  }

  async function applyWallpaperTo(base64: string, destination: 'home' | 'lock' | 'both') {
    setIsApplying(true);
    try {
      await setWallpaper(base64, destination);
      const destName = destination === 'home' ? 'home screen' : destination === 'lock' ? 'lock screen' : 'home and lock screens';
      Alert.alert(
        'Wallpaper applied! 🎉',
        `Your GitWall is now set as your ${destName}.`,
      );
    } catch (error) {
      Alert.alert('Apply error', String(error));
    } finally {
      setIsApplying(false);
    }
  }

  async function handleApplyWallpaper() {
    if (!contributions || !user) {
      Alert.alert(
        'Still loading',
        'Contribution data is still being fetched. Please wait a moment.',
      );
      return;
    }

    const base64 = renderWallpaperToBase64({
      user,
      snapshot,
      contributions,
      theme: selectedTheme,
      gridColumns,
    });

    if (!base64) {
      Alert.alert('Render failed', 'Could not generate the wallpaper image.');
      return;
    }

    Alert.alert(
      'Apply Wallpaper',
      'Where would you like to apply the wallpaper?',
      [
        { text: 'Home Screen', onPress: () => applyWallpaperTo(base64, 'home') },
        { text: 'Lock Screen', onPress: () => applyWallpaperTo(base64, 'lock') },
        { text: 'Both', onPress: () => applyWallpaperTo(base64, 'both') },
      ],
      { cancelable: true }
    );
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.kicker}>Theme preview</Text>
        <Text style={styles.title}>Choose the look for your GitWall.</Text>
      </View>

      <PhoneWallpaperPreview
        accentColor={selectedTheme.accentColor}
        backgroundColor={selectedTheme.backgroundColor}
        heatmapDays={selectedHeatmapDays}
        snapshot={snapshot}
        contributions={contributions ?? undefined}
        user={userQuery.data}
        gridColumns={gridColumns}
        selectedYear={selectedYear}
      />

      <View style={styles.themeList}>
        {wallpaperThemes.map(theme => {
          const isSelected = theme.id === selectedThemeId;

          return (
            <Pressable
              accessibilityRole="button"
              key={theme.id}
              onPress={() => dispatch(setSelectedTheme(theme.id))}
              style={[styles.themeItem, isSelected ? styles.themeItemActive : null]}
            >
              <View
                style={[
                  styles.swatch,
                  {
                    backgroundColor: theme.backgroundColor,
                    borderColor: theme.accentColor,
                  },
                ]}
              />
              <View style={styles.themeCopy}>
                <Text style={styles.themeName}>{theme.name}</Text>
                <Text style={styles.themeDescription}>{theme.description}</Text>
              </View>
              {isSelected ? <Check color={colors.accent} size={18} /> : null}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.gridSelector}>
        <View style={styles.gridSelectorHeader}>
          <Text style={styles.kicker}>Column Density</Text>
          <Text style={styles.gridValue}>{gridColumns} columns</Text>
        </View>
        <Slider
          style={styles.slider}
          minimumValue={14}
          maximumValue={32}
          step={1}
          value={gridColumns}
          onValueChange={setGridColumns}
          minimumTrackTintColor={colors.accent}
          maximumTrackTintColor={colors.border}
          thumbTintColor={colors.accent}
        />
      </View>
      <View style={styles.yearSelector}>
        <Text style={styles.kicker}>Year</Text>
        <View style={styles.yearOptions}>
          {availableYears.map(year => {
            const isSelected = selectedYear === year;

            return (
              <Pressable
                accessibilityRole="button"
                key={year}
                onPress={() => setSelectedYear(year)}
                style={[
                  styles.yearOption,
                  isSelected ? styles.yearOptionActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.yearOptionText,
                    isSelected ? styles.yearOptionTextActive : null,
                  ]}
                >
                  {year}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={styles.actions}>
        <AppButton
          icon={<Download color={colors.background} size={18} />}
          label="Generate PNG"
          loading={isGenerating}
          onPress={handleGeneratePng}
        />
        <AppButton
          icon={<Smartphone color={colors.textPrimary} size={18} />}
          label="Apply Wallpaper"
          loading={isApplying}
          onPress={handleApplyWallpaper}
          variant="secondary"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: spacing.md,
  },
  gridSelector: {
    gap: 0,
    marginTop: spacing.xs,
  },
  header: {
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  gridSelectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  gridValue: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  kicker: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  slider: {
    height: 40,
    width: '100%',
  },
  swatch: {
    borderRadius: 8,
    borderWidth: 2,
    height: 42,
    width: 42,
  },
  themeCopy: {
    flex: 1,
    gap: 3,
  },
  themeDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  themeItem: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
  },
  themeItemActive: {
    borderColor: colors.accent,
  },
  themeList: {
    gap: spacing.md,
  },
  themeName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '900',
  },
  yearOption: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 72,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  yearOptionActive: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.accent,
  },
  yearOptionText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '800',
  },
  yearOptionTextActive: {
    color: colors.accent,
  },
  yearOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  yearSelector: {
    gap: spacing.sm,
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.heading,
    fontWeight: '900',
    lineHeight: 28,
  },
});
