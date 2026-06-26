import { useCallback, useState } from 'react';
import { StatusBar } from 'react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';

import { AppNavigator } from '../navigation/AppNavigator';
import { AnimatedSplashScreen } from '../shared/brand/AnimatedSplashScreen';
import { store } from './store';
import { colors } from '../shared/theme/tokens';

export function RootApp() {
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <StatusBar
          barStyle="light-content"
          backgroundColor={colors.background}
        />
        {showSplash ? (
          <AnimatedSplashScreen onFinish={handleSplashFinish} />
        ) : (
          <NavigationContainer>
            <AppNavigator />
          </NavigationContainer>
        )}
      </SafeAreaProvider>
    </Provider>
  );
}
