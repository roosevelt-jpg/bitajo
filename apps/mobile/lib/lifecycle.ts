import { AppState, type AppStateStatus, type NativeEventSubscription } from "react-native";
import NetInfo, { type NetInfoSubscription } from "@react-native-community/netinfo";
import { router } from "expo-router";
import { getAppConfig, hydrateCachedContent, syncMobileContent } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { hydratePrefs } from "@/lib/prefs";
import { hydrateTheme } from "@/lib/theme-mode";

const AUTO_LOCK_MS = 2 * 60 * 1000;

let backgroundAt: number | null = null;
let appSub: NativeEventSubscription | null = null;
let netSub: NetInfoSubscription | null = null;
let offlineShown = false;

function maybeLock() {
  if (!getUserId()) return;
  if (backgroundAt == null) return;
  if (Date.now() - backgroundAt < AUTO_LOCK_MS) return;
  backgroundAt = null;
  router.replace("/pin-unlock");
}

function onAppState(next: AppStateStatus) {
  if (next === "background" || next === "inactive") {
    backgroundAt = Date.now();
    return;
  }
  if (next === "active") {
    maybeLock();
    void (async () => {
      await syncMobileContent();
      if (getAppConfig().maintenanceMode) {
        router.replace("/maintenance");
      }
    })();
  }
}

function onNet(isConnected: boolean | null) {
  if (isConnected === false) {
    if (!offlineShown) {
      offlineShown = true;
      router.push("/offline");
    }
    return;
  }
  if (isConnected) {
    offlineShown = false;
  }
}

/** Boot: hydrate CMS cache, then listen for foreground sync, auto-lock, offline. */
export function attachAppLifecycle(): () => void {
  void hydrateTheme();
  void hydratePrefs();
  void hydrateCachedContent();
  void syncMobileContent().then(() => {
    if (getAppConfig().maintenanceMode) router.replace("/maintenance");
  });

  appSub?.remove();
  appSub = AppState.addEventListener("change", onAppState);

  netSub?.();
  netSub = NetInfo.addEventListener((state) => {
    onNet(state.isConnected);
  });

  return () => {
    appSub?.remove();
    appSub = null;
    netSub?.();
    netSub = null;
  };
}
