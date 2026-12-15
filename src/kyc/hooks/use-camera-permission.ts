import { useCameraPermissions } from 'expo-camera';
import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';

/**
 * Camera permission state with a refresh whenever the app comes back to the
 * foreground. This keeps the "Open settings" flow up to date: when the user
 * returns from system settings, the hook re-checks the permission.
 */
export function useCameraPermission() {
  const [permission, requestPermission, getPermission] = useCameraPermissions();

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void getPermission();
      }
    });
    return () => subscription.remove();
  }, [getPermission]);

  const request = useCallback(() => {
    void requestPermission();
  }, [requestPermission]);

  return { permission, request };
}
