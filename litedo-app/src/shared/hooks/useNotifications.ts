import { useEffect, useState } from 'react';
import * as Notifications from 'expo-notifications';

/**
 * Configures how notifications are displayed when the app is in the foreground.
 */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Custom hook that requests notification permissions on mount and configures
 * the notification handler to show alerts when the app is in the foreground.
 *
 * Returns { permissionGranted: boolean }
 */
export function useNotifications(): { permissionGranted: boolean } {
  const [permissionGranted, setPermissionGranted] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function requestPermissions() {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (isMounted) {
        setPermissionGranted(finalStatus === 'granted');
      }
    }

    requestPermissions();

    return () => {
      isMounted = false;
    };
  }, []);

  return { permissionGranted };
}
