import * as SecureStore from 'expo-secure-store';

const AUTH_TOKEN_KEY = 'deadline_duck_auth_token';

/**
 * Android secure token storage backed by Android Keystore / EncryptedSharedPreferences.
 */
export const tokenStorage = {
  async getToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
    } catch {
      return null;
    }
  },
  async setToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  },
  async clearToken(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
    } catch {
      // Ignore cleanup errors if key does not exist
    }
  },
};
