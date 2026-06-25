import { createMMKV } from 'react-native-mmkv';

const storage = createMMKV({ id: 'gitwall-storage' });

const KEYS = {
  savedUsername: 'gitwall.savedUsername',
} as const;

/**
 * Saves the connected GitHub username so the app can skip
 * onboarding on the next launch.
 */
export function saveUsername(username: string): void {
  storage.set(KEYS.savedUsername, username);
}

/**
 * Returns the previously saved username, or `null` if the user
 * has never connected a GitHub profile.
 */
export function getSavedUsername(): string | null {
  return storage.getString(KEYS.savedUsername) ?? null;
}

/**
 * Clears the saved username — used when the user wants to
 * switch accounts or disconnect.
 */
export function clearSavedUsername(): void {
  storage.remove(KEYS.savedUsername);
}
