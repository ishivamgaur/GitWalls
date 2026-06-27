import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Slider from '@react-native-community/slider';
import { Check, Download, Smartphone } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View, Vibration } from 'react-native';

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
import { 
  setAutoUpdateEnabled,
  setAutoUpdateTarget,
  setSelectedTheme, 
  updateCustomization, 
  setGridColumns,
  setCustomAccentColor,
  setCustomBgColor
} from '../state/wallpaperSlice';
import {
  renderWallpaperToBase64,
} from '../../../services/wallpaper/wallpaperRenderer';
import {
  setWallpaper,
  saveWallpaperFile,
} from '../../../services/wallpaper/nativeWallpaper';
import {
  AutoWallpaperConfig,
  cancelAutoWallpaperUpdates,
  saveAutoWallpaperConfig,
  scheduleAutoWallpaperUpdates,
} from '../../../services/wallpaper/autoWallpaper';
import { getAccessToken } from '../../../services/persistence/authStorage';

export type WallpaperCustomization = {
  showUsername: boolean;
  showStats: boolean;
  showProgress: boolean;
  showGrid: boolean;
  gridPositionY: number;   // 0 = top, 0.5 = center, 1 = bottom
  cellBorderRadius: number; // 0 = square, 0.5 = fully round
  textScale: number;        // 0.5 = tiny, 1 = normal, 2 = huge
  paddingX: number;         // Horizontal padding
};

type Props = NativeStackScreenProps<RootStackParamList, 'WallpaperPreview'>;

export function WallpaperPreviewScreen({ route }: Props) {
  const { username } = route.params;
  const dispatch = useAppDispatch();
  const { 
    selectedThemeId,
    autoUpdateEnabled,
    autoUpdateTarget = 'both',
    customization,
    gridColumns,
    customAccentColor,
    customBgColor
  } = useAppSelector(state => state.wallpaper);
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
  const [selectedYear, setSelectedYear] = useState(defaultYear);
  const selectedHeatmapDays = heatmapDays.filter(day =>
    day.date.startsWith(`${selectedYear}-`),
  );

  const activeAccentColor = customAccentColor ?? selectedTheme.accentColor;
  const activeBgColor = customBgColor ?? selectedTheme.backgroundColor;
  const hasScheduledAutoUpdate = useRef(false);

  const autoWallpaperConfig = useMemo<AutoWallpaperConfig | null>(() => {
    if (!userQuery.data) {
      return null;
    }

    return {
      username: userQuery.data.login,
      accessToken: getAccessToken(),
      target: autoUpdateTarget,
      accentColor: activeAccentColor,
      backgroundColor: activeBgColor,
      gridColumns,
      customization,
    };
  }, [
    activeAccentColor,
    activeBgColor,
    autoUpdateTarget,
    customization,
    gridColumns,
    userQuery.data,
  ]);

  useEffect(() => {
    if (!autoUpdateEnabled || !autoWallpaperConfig) {
      return;
    }

    if (!hasScheduledAutoUpdate.current) {
      hasScheduledAutoUpdate.current = true;
      scheduleAutoWallpaperUpdates(autoWallpaperConfig, 6).catch(error => {
        hasScheduledAutoUpdate.current = false;
        console.error('Failed to schedule automatic wallpaper updates', error);
      });
      return;
    }

    saveAutoWallpaperConfig(autoWallpaperConfig).catch(error => {
      console.error('Failed to save automatic wallpaper settings', error);
    });
  }, [autoUpdateEnabled, autoWallpaperConfig]);

  async function handleAutoUpdateToggle(enabled: boolean) {
    dispatch(setAutoUpdateEnabled(enabled));

    try {
      if (enabled) {
        if (!autoWallpaperConfig) {
          throw new Error('GitHub profile data is still loading.');
        }
        hasScheduledAutoUpdate.current = true;
        await scheduleAutoWallpaperUpdates(autoWallpaperConfig, 6);
      } else {
        hasScheduledAutoUpdate.current = false;
        await cancelAutoWallpaperUpdates();
      }
    } catch (error) {
      dispatch(setAutoUpdateEnabled(!enabled));
      Alert.alert('Automatic update error', String(error));
    }
  }

  // Color palette presets
  const accentPalette = [
    '#1DAD97', '#10B981', '#22D3EE', '#3B82F6', '#6366F1',
    '#8B5CF6', '#A855F7', '#EC4899', '#F43F5E', '#EF4444',
    '#F97316', '#EAB308', '#84CC16', '#14B8A6', '#FFFFFF',
  ];
  const bgPalette = [
    '#0A0A0A', '#0F172A', '#111827', '#1E1B2E', '#172024',
    '#1A1A2E', '#0D1B2A', '#1B1F23', '#2D1B3D', '#0B1215',
    '#162016', '#1C1917', '#27272A', '#18181B', '#020617',
  ];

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
        theme: { ...selectedTheme, accentColor: activeAccentColor, backgroundColor: activeBgColor },
        gridColumns,
        selectedYear,
        customization,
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

  function applyWallpaperTo(destination: 'home' | 'lock' | 'both') {
    setIsApplying(true);
    
    // Give the UI a frame to show the loading spinner before we block the thread with Skia
    setTimeout(async () => {
      try {
        const base64 = renderWallpaperToBase64({
          user: user!,
          snapshot,
          contributions: contributions!,
          theme: { ...selectedTheme, accentColor: activeAccentColor, backgroundColor: activeBgColor },
          gridColumns,
          selectedYear,
          customization,
        });
        
        if (!base64) throw new Error('Could not generate the wallpaper image.');

        await setWallpaper(base64, destination);
        const destName = destination === 'home' ? 'home screen' : destination === 'lock' ? 'lock screen' : 'home and lock screens';
        Alert.alert(
          'Wallpaper applied! 🎉',
          `Your GitWalls is now set as your ${destName}.`,
        );
      } catch (error) {
        Alert.alert('Apply error', String(error));
      } finally {
        setIsApplying(false);
      }
    }, 50);
  }

  async function handleApplyWallpaper() {
    if (!contributions || !user) {
      Alert.alert(
        'Still loading',
        'Contribution data is still being fetched. Please wait a moment.',
      );
      return;
    }

    Alert.alert(
      'Apply Wallpaper',
      'Where would you like to apply the wallpaper?',
      [
        { text: 'Home Screen', onPress: () => applyWallpaperTo('home') },
        { text: 'Lock Screen', onPress: () => applyWallpaperTo('lock') },
        { text: 'Both', onPress: () => applyWallpaperTo('both') },
      ],
      { cancelable: true }
    );
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.kicker}>Theme preview</Text>
        <Text style={styles.title}>Customize your GitWalls.</Text>
      </View>

      <PhoneWallpaperPreview
        accentColor={activeAccentColor}
        backgroundColor={activeBgColor}
        heatmapDays={selectedHeatmapDays}
        snapshot={snapshot}
        contributions={contributions ?? undefined}
        user={userQuery.data}
        gridColumns={gridColumns}
        selectedYear={selectedYear}
        customization={customization}
      />

      {/* --- THEME PRESETS (compact swatches) --- */}
      <View style={styles.themeSection}>
        <Text style={styles.kicker}>Theme Presets</Text>
        <View style={styles.themeRow}>
          {wallpaperThemes.map(theme => {
            const isSelected = theme.id === selectedThemeId && !customAccentColor && !customBgColor;

            return (
              <Pressable
                accessibilityRole="button"
                key={theme.id}
                onPress={() => {
                  Vibration.vibrate(10);
                  dispatch(setSelectedTheme(theme.id));
                  dispatch(setCustomAccentColor(null));
                  dispatch(setCustomBgColor(null));
                }}
                style={[styles.swatchBtn, isSelected ? styles.swatchBtnActive : null]}
              >
                <View
                  style={[
                    styles.swatchMini,
                    {
                      backgroundColor: theme.backgroundColor,
                      borderColor: isSelected ? theme.accentColor : colors.border,
                    },
                  ]}
                >
                  {isSelected ? <Check color={theme.accentColor} size={14} /> : null}
                </View>
                <Text style={[styles.swatchLabel, isSelected ? { color: colors.accent } : null]} numberOfLines={1}>
                  {theme.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* --- CUSTOM COLOR PICKERS --- */}
      <View style={styles.customSection}>
        <Text style={styles.kicker}>Heatmap / Accent Color</Text>
        <View style={styles.colorPalette}>
          {accentPalette.map(color => (
            <Pressable
              key={color}
              onPress={() => dispatch(setCustomAccentColor(color))}
              style={[
                styles.colorDot,
                { backgroundColor: color, borderColor: activeAccentColor === color ? '#fff' : 'transparent' },
              ]}
            />
          ))}
        </View>

        <Text style={[styles.kicker, { marginTop: spacing.md }]}>Background Color</Text>
        <View style={styles.colorPalette}>
          {bgPalette.map(color => (
            <Pressable
              key={color}
              onPress={() => dispatch(setCustomBgColor(color))}
              style={[
                styles.colorDot,
                { backgroundColor: color, borderColor: activeBgColor === color ? '#fff' : 'transparent' },
              ]}
            />
          ))}
        </View>
      </View>

      {/* --- COLUMN DENSITY SLIDER --- */}
      <View style={styles.gridSelector}>
        <View style={styles.gridSelectorHeader}>
          <Text style={styles.kicker}>Column Density</Text>
          <Text style={styles.gridValue}>{gridColumns} columns</Text>
        </View>
        <Slider
          style={styles.slider}
          minimumValue={4}
          maximumValue={32}
          step={1}
          value={gridColumns}
          onValueChange={v => {
            Vibration.vibrate(10);
            dispatch(setGridColumns(v));
          }}
          minimumTrackTintColor={activeAccentColor}
          maximumTrackTintColor={colors.border}
          thumbTintColor={activeAccentColor}
        />
      </View>

      {/* --- LAYOUT & SHAPE (right after column density) --- */}
      <View style={styles.customSection}>
        <Text style={styles.kicker}>Layout & Shape</Text>

        <View style={styles.sliderRow}>
          <Text style={styles.toggleLabel}>Vertical Position</Text>
          <Text style={styles.sliderValue}>
            {Math.round(customization.gridPositionY * 100)}%
          </Text>
        </View>
        <Slider
          style={styles.slider}
          minimumValue={0}
          maximumValue={1}
          step={0.01}
          value={customization.gridPositionY}
          onValueChange={v => {
            Vibration.vibrate(10);
            dispatch(updateCustomization({ gridPositionY: v }));
          }}
          minimumTrackTintColor={activeAccentColor}
          maximumTrackTintColor={colors.border}
          thumbTintColor={activeAccentColor}
        />

        <View style={styles.sliderRow}>
          <Text style={styles.toggleLabel}>Cell Shape</Text>
          <Text style={styles.sliderValue}>
            {customization.cellBorderRadius <= 0.1 ? 'Square' : customization.cellBorderRadius >= 0.45 ? 'Circle' : 'Rounded'}
          </Text>
        </View>
        <Slider
          style={styles.slider}
          minimumValue={0}
          maximumValue={0.5}
          step={0.05}
          value={customization.cellBorderRadius}
          onValueChange={v => { dispatch(updateCustomization({ cellBorderRadius: v })); }}
          minimumTrackTintColor={activeAccentColor}
          maximumTrackTintColor={colors.border}
          thumbTintColor={activeAccentColor}
        />

        <View style={styles.sliderRow}>
          <Text style={styles.toggleLabel}>Horizontal Padding</Text>
          <Text style={styles.sliderValue}>
            {customization.paddingX}px
          </Text>
        </View>
        <Slider
          style={styles.slider}
          minimumValue={16}
          maximumValue={160}
          step={4}
          value={customization.paddingX}
          onValueChange={v => { dispatch(updateCustomization({ paddingX: v })); }}
          minimumTrackTintColor={activeAccentColor}
          maximumTrackTintColor={colors.border}
          thumbTintColor={activeAccentColor}
        />

        <View style={styles.sliderRow}>
          <Text style={styles.toggleLabel}>Text Size</Text>
          <Text style={styles.sliderValue}>
            {customization.textScale <= 0.7 ? 'Small' : customization.textScale >= 1.3 ? 'Large' : 'Normal'}
          </Text>
        </View>
        <Slider
          style={styles.slider}
          minimumValue={0.5}
          maximumValue={1.5}
          step={0.1}
          value={customization.textScale}
          onValueChange={v => { dispatch(updateCustomization({ textScale: v })); }}
          minimumTrackTintColor={activeAccentColor}
          maximumTrackTintColor={colors.border}
          thumbTintColor={activeAccentColor}
        />
      </View>

      {/* --- YEAR SELECTOR --- */}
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

      {/* --- SHOW / HIDE TOGGLES --- */}
      <View style={styles.customSection}>
        <Text style={styles.kicker}>Show / Hide Elements</Text>

        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Username (@handle)</Text>
          <Switch
            value={customization.showUsername}
            onValueChange={v => { Vibration.vibrate(10); dispatch(updateCustomization({ showUsername: v })); }}
            trackColor={{ false: colors.border, true: activeAccentColor }}
            thumbColor="#fff"
          />
        </View>

        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Stats (contributions, streaks)</Text>
          <Switch
            value={customization.showStats}
            onValueChange={v => { Vibration.vibrate(10); dispatch(updateCustomization({ showStats: v })); }}
            trackColor={{ false: colors.border, true: activeAccentColor }}
            thumbColor="#fff"
          />
        </View>

        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Progress text (days left)</Text>
          <Switch
            value={customization.showProgress}
            onValueChange={v => { Vibration.vibrate(10); dispatch(updateCustomization({ showProgress: v })); }}
            trackColor={{ false: colors.border, true: activeAccentColor }}
            thumbColor="#fff"
          />
        </View>

        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Contribution Grid</Text>
          <Switch
            value={customization.showGrid}
            onValueChange={v => { Vibration.vibrate(10); dispatch(updateCustomization({ showGrid: v })); }}
            trackColor={{ false: colors.border, true: activeAccentColor }}
            thumbColor="#fff"
          />
        </View>
      </View>

      {/* --- ACTIONS --- */}
      <View style={styles.customSection}>
        <Text style={styles.kicker}>Automatic Updates</Text>
        <View style={styles.toggleRow}>
          <View style={styles.autoUpdateCopy}>
            <Text style={styles.toggleLabel}>Refresh every 6 hours</Text>
            <Text style={styles.helperText}>
              Checks GitHub and replaces the current wallpaper only when it changes.
            </Text>
          </View>
          <Switch
            value={autoUpdateEnabled}
            onValueChange={handleAutoUpdateToggle}
            trackColor={{ false: colors.border, true: activeAccentColor }}
            thumbColor="#fff"
          />
        </View>

        <View style={styles.targetRow}>
          {(['home', 'lock', 'both'] as const).map(target => {
            const isActive = autoUpdateTarget === target;
            const label = target === 'home' ? 'Home' : target === 'lock' ? 'Lock' : 'Both';

            return (
              <Pressable
                key={target}
                onPress={() => dispatch(setAutoUpdateTarget(target))}
                style={[styles.targetOption, isActive ? styles.targetOptionActive : null]}
              >
                <Text style={[styles.targetOptionText, isActive ? styles.targetOptionTextActive : null]}>
                  {label}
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
  autoUpdateCopy: {
    flex: 1,
    gap: 3,
  },
  customSection: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  colorPalette: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  colorDot: {
    borderRadius: 14,
    borderWidth: 2.5,
    height: 28,
    width: 28,
  },
  gridSelector: {
    gap: 0,
    marginTop: spacing.xs,
  },
  gridSelectorHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  gridValue: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  header: {
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  helperText: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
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
  sliderRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sliderValue: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  swatchBtn: {
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  swatchBtnActive: {
    opacity: 1,
  },
  swatchLabel: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '700',
    textAlign: 'center',
  },
  swatchMini: {
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 2,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  targetOption: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    paddingVertical: spacing.sm,
  },
  targetOptionActive: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.accent,
  },
  targetOptionText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  targetOptionTextActive: {
    color: colors.accent,
  },
  targetRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  themeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  themeSection: {
    gap: spacing.sm,
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.heading,
    fontWeight: '900',
    lineHeight: 28,
  },
  toggleLabel: {
    color: colors.textPrimary,
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  toggleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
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
});
