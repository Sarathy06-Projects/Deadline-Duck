/**
 * Cross-platform token storage abstraction.
 * Platform-specific implementations live in:
 * - `tokenStorage.web.ts` (HttpOnly cookie session; no JS-accessible storage)
 * - `tokenStorage.android.ts` (Android Keystore via expo-secure-store)
 */
let memoryToken: string | null = null;

export const tokenStorage = {
  async getToken(): Promise<string | null> {
    return memoryToken;
  },
  async setToken(token: string): Promise<void> {
    memoryToken = token;
  },
  async clearToken(): Promise<void> {
    memoryToken = null;
  },
};
