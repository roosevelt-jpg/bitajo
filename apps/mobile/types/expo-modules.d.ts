/** Ambient typings so `tsc` works before `npx expo install` on a fresh machine. */

declare module "expo-secure-store" {
  export function getItemAsync(key: string): Promise<string | null>;
  export function setItemAsync(key: string, value: string): Promise<void>;
  export function deleteItemAsync(key: string): Promise<void>;
}

declare module "expo-local-authentication" {
  export enum AuthenticationType {
    FINGERPRINT = 1,
    FACIAL_RECOGNITION = 2,
    IRIS = 3,
  }
  export enum SecurityLevel {
    NONE = 0,
    SECRET = 1,
    BIOMETRIC_WEAK = 2,
    BIOMETRIC_STRONG = 3,
  }
  export function hasHardwareAsync(): Promise<boolean>;
  export function isEnrolledAsync(): Promise<boolean>;
  export function supportedAuthenticationTypesAsync(): Promise<AuthenticationType[]>;
  export function getEnrolledLevelAsync(): Promise<SecurityLevel>;
  export function authenticateAsync(options?: {
    promptMessage?: string;
    cancelLabel?: string;
    disableDeviceFallback?: boolean;
  }): Promise<{ success: boolean; error?: string }>;
}

declare module "expo-notifications" {
  export type NotificationPermissionsStatus = {
    status: "granted" | "denied" | "undetermined";
    granted: boolean;
    canAskAgain: boolean;
  };
  export type ExpoPushToken = { data: string };
  export function getPermissionsAsync(): Promise<NotificationPermissionsStatus>;
  export function requestPermissionsAsync(): Promise<NotificationPermissionsStatus>;
  export function getExpoPushTokenAsync(options?: {
    projectId?: string;
  }): Promise<ExpoPushToken>;
  export function setNotificationHandler(handler: {
    handleNotification: () => Promise<{
      shouldShowAlert: boolean;
      shouldPlaySound: boolean;
      shouldSetBadge: boolean;
    }>;
  }): void;
  export function addNotificationReceivedListener(
    listener: (notification: unknown) => void,
  ): { remove: () => void };
  export function addNotificationResponseReceivedListener(
    listener: (response: unknown) => void,
  ): { remove: () => void };
}

declare module "expo-device" {
  export const isDevice: boolean;
  export const modelName: string | null;
  export const osName: string | null;
}

declare module "expo-constants" {
  const Constants: {
    expoConfig?: {
      version?: string;
      extra?: { eas?: { projectId?: string } };
    };
    easConfig?: { projectId?: string };
  };
  export default Constants;
}

declare module "@expo-google-fonts/inter" {
  export function useFonts(map: Record<string, unknown>): [boolean, Error | null];
  export const Inter_400Regular: number;
  export const Inter_500Medium: number;
  export const Inter_600SemiBold: number;
  export const Inter_700Bold: number;
}

declare module "@expo-google-fonts/manrope" {
  export const Manrope_600SemiBold: number;
  export const Manrope_700Bold: number;
  export const Manrope_800ExtraBold: number;
}

declare module "react-native-svg" {
  import type { ComponentType, ReactNode } from "react";
  import type { StyleProp, ViewStyle } from "react-native";
  type SvgProps = {
    width?: number | string;
    height?: number | string;
    viewBox?: string;
    style?: StyleProp<ViewStyle>;
    children?: ReactNode;
  };
  const Svg: ComponentType<SvgProps>;
  export default Svg;
  export const Path: ComponentType<Record<string, unknown>>;
  export const Rect: ComponentType<Record<string, unknown>>;
  export const Circle: ComponentType<Record<string, unknown>>;
}
