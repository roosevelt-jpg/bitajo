export type DeviceTelemetry = {
  deviceFingerprint: string;
  timezone?: string;
  locale?: string;
  areaCode?: string;
  imei?: string;
};

function canvasHash(): string {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 120;
    canvas.height = 32;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "nocanvas";
    ctx.textBaseline = "top";
    ctx.font = "14px Inter";
    ctx.fillStyle = "#2433ff";
    ctx.fillRect(0, 0, 120, 32);
    ctx.fillStyle = "#fff";
    ctx.fillText("sawa-device", 4, 8);
    return canvas.toDataURL().slice(-48);
  } catch {
    return "nocanvas";
  }
}

export function deviceFingerprint(): string {
  if (typeof window === "undefined") return "server";
  const key = "bitajo_device_fp";
  let fp = window.localStorage.getItem(key);
  if (!fp || fp.length < 16) {
    const parts = [
      navigator.userAgent,
      navigator.language,
      String(screen.width),
      String(screen.height),
      String(window.devicePixelRatio),
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      canvasHash(),
      `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
    ];
    fp = `web-${btoa(parts.join("|")).replace(/[^a-zA-Z0-9]/g, "").slice(0, 48)}`;
    window.localStorage.setItem(key, fp);
  }
  return fp;
}

export function collectDeviceTelemetry(areaCode?: string): DeviceTelemetry {
  if (typeof window === "undefined") {
    return { deviceFingerprint: "server" };
  }
  return {
    deviceFingerprint: deviceFingerprint(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    locale: navigator.language,
    areaCode,
  };
}
