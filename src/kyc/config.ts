import { Platform } from 'react-native';

/**
 * Base URL of the KYC API.
 *
 * - iOS simulator / web:  http://localhost:8000
 * - Android emulator:     http://10.0.2.2:8000  (host loopback alias)
 * - Physical device:      set EXPO_PUBLIC_API_URL to your computer's LAN IP,
 *                         e.g. EXPO_PUBLIC_API_URL=http://192.168.1.20:8000
 */
const defaultHost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';

export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? `http://${defaultHost}:8000`
).replace(/\/+$/, '');
