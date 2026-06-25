module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['./jest/setup.ts'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native|@react-native-community|@react-navigation|@reduxjs|react-redux|redux|immer|reselect|redux-thunk|lucide-react-native|react-native-gesture-handler|react-native-reanimated|react-native-safe-area-context|react-native-screens|react-native-svg)/)',
  ],
};
