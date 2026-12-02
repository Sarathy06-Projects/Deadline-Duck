/**
 * Web session authentication uses HttpOnly, Secure, SameSite cookies managed by the API.
 * Storing bearer tokens in localStorage/sessionStorage is intentionally disabled on web
 * to prevent XSS token exfiltration.
 */
export const tokenStorage = {
  async getToken(): Promise<string | null> {
    return null;
  },
  async setToken(_token: string): Promise<void> {
    // No-op: cookie is managed by Set-Cookie response header
  },
  async clearToken(): Promise<void> {
    // No-op: cookie is cleared by POST /api/auth/logout
  },
};
