import 'react-native-gesture-handler/jestSetup';

jest.mock('react-native-mmkv', () => {
  const values = new Map<string, string | number | boolean>();

  return {
    createMMKV: () => ({
      clearAll: () => values.clear(),
      contains: (key: string) => values.has(key),
      remove: (key: string) => values.delete(key),
      getBoolean: (key: string) => values.get(key),
      getNumber: (key: string) => values.get(key),
      getString: (key: string) => values.get(key),
      set: (key: string, value: string | number | boolean) => {
        values.set(key, value);
      },
    }),
  };
});

jest.mock('@shopify/react-native-skia', () => ({
  Skia: {
    Surface: { Make: jest.fn(() => null) },
    Paint: jest.fn(() => ({
      setColor: jest.fn(),
      setAlphaf: jest.fn(),
    })),
    Color: jest.fn(() => new Float32Array([0, 0, 0, 1])),
    Font: jest.fn(() => ({
      measureText: jest.fn(() => ({ width: 0 })),
    })),
    XYWHRect: jest.fn(() => ({})),
    RRectXY: jest.fn(() => ({})),
  },
}));

jest.mock('../src/services/wallpaper/nativeWallpaper', () => ({
  setWallpaper: jest.fn(() => Promise.resolve(true)),
  saveWallpaperFile: jest.fn(() => Promise.resolve('/mock/path.png')),
}));
