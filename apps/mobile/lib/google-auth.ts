import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { googleWebClientId, signInWithGoogleIdToken } from "./firebase";

WebBrowser.maybeCompleteAuthSession();

export function useGoogleAuthRequest() {
  const clientId = googleWebClientId();
  return Google.useIdTokenAuthRequest(
    clientId
      ? {
          clientId,
          iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim(),
          androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim(),
        }
      : { clientId: "missing.apps.googleusercontent.com" },
  );
}

export async function finishGoogleSignIn(idToken: string) {
  return signInWithGoogleIdToken(idToken);
}

export function isGoogleSignInConfigured() {
  return Boolean(googleWebClientId());
}
