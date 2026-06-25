import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { enableScreens } from 'react-native-screens';

import { DashboardScreen } from '../features/dashboard/screens/DashboardScreen';
import { ConnectGithubScreen } from '../features/onboarding/screens/ConnectGithubScreen';
import { WallpaperPreviewScreen } from '../features/wallpaper/screens/WallpaperPreviewScreen';
import { colors } from '../shared/theme/tokens';
import { RootStackParamList } from './types';

if (process.env.NODE_ENV !== 'test') {
  enableScreens();
}

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="ConnectGithub"
      screenOptions={{
        contentStyle: { backgroundColor: colors.background },
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerTintColor: colors.textPrimary,
        headerTitleStyle: {
          fontSize: 16,
          fontWeight: '700',
        },
      }}
    >
      <Stack.Screen
        name="ConnectGithub"
        component={ConnectGithubScreen}
        options={{ title: 'GitWalls' }}
      />
      <Stack.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: 'Profile Snapshot' }}
      />
      <Stack.Screen
        name="WallpaperPreview"
        component={WallpaperPreviewScreen}
        options={{ title: 'Wallpaper Preview' }}
      />
    </Stack.Navigator>
  );
}
