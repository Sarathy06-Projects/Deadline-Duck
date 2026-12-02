const { withAndroidManifest } = require('expo/config-plugins');

/**
 * Enables Android cleartext HTTP traffic only when the configured API base URL
 * explicitly targets a plain `http://` host (e.g. local Wi-Fi LAN or emulator).
 */
module.exports = function withCleartextTraffic(config) {
  return withAndroidManifest(config, (modConfig) => {
    const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ?? '';
    const appEnv = process.env.EXPO_PUBLIC_APP_ENV?.trim().toLowerCase() ?? 'development';
    const shouldAllowCleartext =
      apiBaseUrl.startsWith('http://') || (!apiBaseUrl && appEnv === 'development');

    const application = modConfig.modResults.manifest.application?.[0];
    if (application && shouldAllowCleartext) {
      application.$['android:usesCleartextTraffic'] = 'true';
    }

    return modConfig;
  });
};
