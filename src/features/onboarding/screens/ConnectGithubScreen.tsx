import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Code2, Sparkles } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { RootStackParamList } from '../../../navigation/types';
import { AppButton } from '../../../shared/ui/AppButton';
import { Screen } from '../../../shared/ui/Screen';
import { TextField } from '../../../shared/ui/TextField';
import { colors, spacing, typography } from '../../../shared/theme/tokens';
import { useGetUserQuery } from '../../github/api/githubApi';
import { getSavedUsername } from '../../../services/persistence/usernameStorage';

type Props = NativeStackScreenProps<RootStackParamList, 'ConnectGithub'>;

const usernamePattern = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i;

export function ConnectGithubScreen({ navigation }: Props) {
  const [username, setUsername] = useState('');
  const normalizedUsername = username.trim();
  const isUsernameValid =
    normalizedUsername.length > 0 && usernamePattern.test(normalizedUsername);
  const [submittedUsername, setSubmittedUsername] = useState<string | null>(null);

  const userQuery = useGetUserQuery(submittedUsername ?? '', {
    skip: !submittedUsername,
  });

  const error =
    normalizedUsername.length > 0 && !isUsernameValid
      ? 'Use a valid GitHub username.'
      : userQuery.isError
        ? 'Could not find that GitHub profile.'
        : undefined;

  // Auto-navigate if a username was saved from a previous session.
  useEffect(() => {
    const saved = getSavedUsername();
    if (saved) {
      navigation.replace('Dashboard', { username: saved });
    }
  }, [navigation]);

  useEffect(() => {
    if (userQuery.isSuccess && submittedUsername) {
      navigation.replace('Dashboard', { username: submittedUsername });
    }
  }, [navigation, submittedUsername, userQuery.isSuccess]);

  function handleContinue() {
    if (!isUsernameValid) {
      return;
    }

    setSubmittedUsername(normalizedUsername);
  }

  return (
    <Screen>
      <View style={styles.hero}>
        <View style={styles.logo}>
          <Code2 color={colors.accent} size={34} strokeWidth={2.4} />
        </View>
        <Text style={styles.kicker}>Developer wallpaper engine</Text>
        <Text style={styles.title}>Turn GitHub progress into your lock screen.</Text>
        <Text style={styles.description}>
          Enter a public username to generate a live profile snapshot, then choose
          a wallpaper theme built for glanceable coding progress.
        </Text>
      </View>

      <View style={styles.panel}>
        <TextField
          error={error}
          label="GitHub username"
          onChangeText={value => {
            setUsername(value);
            setSubmittedUsername(null);
          }}
          onSubmitEditing={handleContinue}
          placeholder="shivamgaur"
          returnKeyType="go"
          value={username}
        />
        <AppButton
          disabled={!isUsernameValid}
          icon={<Sparkles color={colors.background} size={18} strokeWidth={2.6} />}
          label="Build GitWall"
          loading={userQuery.isFetching}
          onPress={handleContinue}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: spacing.lg,
    paddingTop: spacing.xl,
  },
  logo: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    height: 64,
    justifyContent: 'center',
    width: 64,
  },
  kicker: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.title,
    fontWeight: '900',
    lineHeight: 36,
  },
  description: {
    color: colors.textSecondary,
    fontSize: typography.body,
    lineHeight: 23,
  },
  panel: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.lg,
    marginTop: spacing.lg,
    padding: spacing.lg,
  },
});
