import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '../theme/tokens';
import { GitWallsLogoMark } from './GitWallsLogo';

type AnimatedSplashScreenProps = {
  onFinish: () => void;
};

export function AnimatedSplashScreen({ onFinish }: AnimatedSplashScreenProps) {
  const logoScale = useRef(new Animated.Value(0.88)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const copyTranslate = useRef(new Animated.Value(10)).current;
  const copyOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          duration: 260,
          easing: Easing.out(Easing.cubic),
          toValue: 1,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          damping: 13,
          mass: 0.8,
          stiffness: 120,
          toValue: 1,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(copyOpacity, {
          duration: 260,
          easing: Easing.out(Easing.cubic),
          toValue: 1,
          useNativeDriver: true,
        }),
        Animated.timing(copyTranslate, {
          duration: 260,
          easing: Easing.out(Easing.cubic),
          toValue: 0,
          useNativeDriver: true,
        }),
        Animated.timing(progress, {
          duration: 760,
          easing: Easing.inOut(Easing.cubic),
          toValue: 1,
          useNativeDriver: false,
        }),
      ]),
      Animated.delay(220),
    ]).start(onFinish);
  }, [copyOpacity, copyTranslate, logoOpacity, logoScale, onFinish, progress]);

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['12%', '100%'],
  });

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.logoWrap,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
      >
        <GitWallsLogoMark size={112} />
      </Animated.View>

      <Animated.View
        style={[
          styles.copy,
          {
            opacity: copyOpacity,
            transform: [{ translateY: copyTranslate }],
          },
        ]}
      >
        <Text style={styles.brand}>GitWalls</Text>
        <Text style={styles.caption}>Build your contribution wallpaper</Text>
      </Animated.View>

      <View style={styles.track}>
        <Animated.View style={[styles.fill, { width: progressWidth }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: {
    color: colors.textPrimary,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 0,
  },
  caption: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  container: {
    alignItems: 'center',
    backgroundColor: colors.background,
    flex: 1,
    gap: spacing.xl,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  copy: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  fill: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    height: '100%',
  },
  logoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: 999,
    height: 5,
    marginTop: spacing.sm,
    overflow: 'hidden',
    width: 168,
  },
});
