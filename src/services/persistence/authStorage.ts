import { createMMKV } from 'react-native-mmkv';

const storage = createMMKV({ id: 'gitwall-auth' });

const KEYS = {
  accessToken: 'gitwall.accessToken',
} as const;

export function saveAccessToken(token: string): void {
  storage.set(KEYS.accessToken, token);
}

export function getAccessToken(): string | null {
  return storage.getString(KEYS.accessToken) ?? null;
}

export function clearAccessToken(): void {
  storage.remove(KEYS.accessToken);
}
