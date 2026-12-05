import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export type PushRegistration = {
  token: string | null;
  status: "granted" | "denied" | "undetermined" | "unsupported";
  device: string | null;
};

/** Request permission + Expo push token (hooks into EAS projectId). */
export async function registerForPushNotificationsAsync(): Promise<PushRegistration> {
  if (!Device.isDevice) {
    return { token: null, status: "unsupported", device: Device.modelName };
  }

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== "granted") {
    const asked = await Notifications.requestPermissionsAsync();
    status = asked.status;
  }
  if (status !== "granted") {
    return { token: null, status, device: Device.modelName };
  }

  if (Platform.OS === "android") {
    // Channel creation is handled by expo-notifications plugin defaults on Android 8+.
  }

  const projectId =
    Constants.easConfig?.projectId ??
    Constants.expoConfig?.extra?.eas?.projectId;

  try {
    const token = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );
    return {
      token: token.data,
      status: "granted",
      device: Device.modelName,
    };
  } catch {
    return { token: null, status: "granted", device: Device.modelName };
  }
}

export function attachPushListeners(handlers: {
  onReceive?: (notification: unknown) => void;
  onRespond?: (response: unknown) => void;
}) {
  const received = Notifications.addNotificationReceivedListener((n) => {
    handlers.onReceive?.(n);
  });
  const response = Notifications.addNotificationResponseReceivedListener((r) => {
    handlers.onRespond?.(r);
  });
  return () => {
    received.remove();
    response.remove();
  };
}
