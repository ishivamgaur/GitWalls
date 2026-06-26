import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Sparkles } from 'lucide-react-native';
import { useEffect, useState, useRef } from 'react';
import { StyleSheet, Text, View, Linking, Alert, ActivityIndicator } from 'react-native';

import { RootStackParamList } from '../../../navigation/types';
import { GitWallsLogoMark } from '../../../shared/brand/GitWallsLogo';
import { AppButton } from '../../../shared/ui/AppButton';
import { Screen } from '../../../shared/ui/Screen';
import { TextField } from '../../../shared/ui/TextField';
import { colors, spacing, typography } from '../../../shared/theme/tokens';
import { useGetUserQuery, githubApi } from '../../github/api/githubApi';
import { useDispatch } from 'react-redux';
import { getSavedUsername, saveUsername } from '../../../services/persistence/usernameStorage';
import { saveAccessToken } from '../../../services/persistence/authStorage';
import { requestDeviceCode, pollForAccessToken, DeviceCodeResponse } from '../../auth/api/deviceFlow';

type Props = NativeStackScreenProps<RootStackParamList, 'ConnectGithub'>;

const usernamePattern = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i;

export function ConnectGithubScreen({ navigation }: Props) {
  const dispatch = useDispatch();
  const [username, setUsername] = useState('');
  const normalizedUsername = username.trim();
  const isUsernameValid =
    normalizedUsername.length > 0 && usernamePattern.test(normalizedUsername);
  const [submittedUsername, setSubmittedUsername] = useState<string | null>(null);
  
  // Device Flow State
  const [deviceFlow, setDeviceFlow] = useState<DeviceCodeResponse | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const userQuery = useGetUserQuery(submittedUsername ?? '', {
    skip: !submittedUsername,
  });

  const error =
    normalizedUsername.length > 0 && !isUsernameValid
      ? 'Use a valid GitHub username.'
      : userQuery.isError
        ? 'Could not find that GitHub profile.'
        : undefined;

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

  // Clean up polling on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, []);

  function handleContinue() {
    if (!isUsernameValid) return;
    setSubmittedUsername(normalizedUsername);
  }

  async function handleGithubLogin() {
    try {
      setIsPolling(true);
      const data = await requestDeviceCode();
      setDeviceFlow(data);
      
      // Automatically open the browser to GitHub
      Linking.openURL(data.verification_uri);

      // Start polling for the token
      pollIntervalRef.current = setInterval(async () => {
        try {
          const tokenData = await pollForAccessToken(data.device_code);
          
          if (tokenData.access_token) {
            // Success! 
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
            saveAccessToken(tokenData.access_token);
            setIsPolling(false);
            setDeviceFlow(null);

            // Clear any cached public data from before login
            fetch('https://api.github.com/user', {
              headers: {
                Authorization: `Bearer ${tokenData.access_token}`,
                Accept: 'application/vnd.github+json',
                'X-GitHub-Api-Version': '2022-11-28',
              }
            })
            .then(res => res.json())
            .then(user => {
              if (user.login) {
                // We got the username automatically!
                saveUsername(user.login);
                // Clear the cache to ensure we fetch fresh Private data!
                dispatch(githubApi.util.resetApiState());
                // Skip the text input and jump straight to dashboard!
                navigation.replace('Dashboard', { username: user.login });
              } else {
                Alert.alert("Success!", "Logged in. Please enter your username.");
              }
            })
            .catch(() => {
              Alert.alert("Success!", "Logged in. Please enter your username.");
            });
          } else if (tokenData.error && tokenData.error !== 'authorization_pending') {
            // Some other error occurred (expired, denied, etc)
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
            setIsPolling(false);
            setDeviceFlow(null);
            Alert.alert("Login Failed", tokenData.error_description || tokenData.error);
          }
        } catch (err) {
          console.error("Polling error", err);
        }
      }, (data.interval + 1) * 1000);
      
    } catch (err) {
      setIsPolling(false);
      Alert.alert("Error", "Could not start GitHub login.");
    }
  }

  return (
    <Screen>
      <View style={styles.hero}>
        <View style={styles.logo}>
          <GitWallsLogoMark size={64} />
        </View>
        <Text style={styles.brand}>GitWalls</Text>
        <Text style={styles.kicker}>Developer wallpaper engine</Text>
        <Text style={styles.title}>Turn GitHub progress into your lock screen.</Text>
        <Text style={styles.description}>
          Log in with GitHub to unlock private stats, or enter a public username for a quick preview.
        </Text>
      </View>

      {deviceFlow ? (
        <View style={styles.panel}>
          <Text style={{ color: colors.textPrimary, fontSize: 16, textAlign: 'center', fontWeight: 'bold' }}>
            Approve Login in your Browser
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 14, textAlign: 'center' }}>
            Enter this code into GitHub:
          </Text>
          <Text style={{ color: colors.accent, fontSize: 32, textAlign: 'center', fontWeight: '900', letterSpacing: 2, marginVertical: spacing.md }}>
            {deviceFlow.user_code}
          </Text>
          <ActivityIndicator color={colors.accent} style={{ marginBottom: spacing.md }} />
          <AppButton
            label="Open GitHub Again"
            onPress={() => Linking.openURL(deviceFlow.verification_uri)}
            variant="secondary"
          />
          <AppButton
            label="Cancel"
            onPress={() => {
              if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
              setDeviceFlow(null);
              setIsPolling(false);
            }}
            variant="secondary"
          />
        </View>
      ) : (
        <View style={styles.panel}>
          <AppButton
            label="Login with GitHub (Full Access)"
            loading={isPolling}
            onPress={handleGithubLogin}
            variant="primary"
          />
          
          <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: spacing.md }}>
            <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />
            <Text style={{ color: colors.textSecondary, paddingHorizontal: spacing.md }}>OR</Text>
            <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />
          </View>

          <TextField
            error={error}
            label="Public GitHub username"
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
            label="Preview Public Profile"
            loading={userQuery.isFetching}
            onPress={handleContinue}
            variant="secondary"
          />
        </View>
      )}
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
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    height: 64,
    justifyContent: 'center',
    width: 64,
  },
  brand: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0,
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
