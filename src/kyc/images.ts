import { Platform } from 'react-native';

/**
 * Expo Camera returns a data URI on web in current SDKs, but older/web
 * variations can return a bare base64 string. Normalize it so both the preview
 * and the upload path can consume the same value.
 */
export function normalizeCapturedUri(uri: string): string {
  if (Platform.OS === 'web' && !/^(data:|blob:|https?:)/.test(uri)) {
    return `data:image/jpeg;base64,${uri}`;
  }
  return uri;
}
