/** Marketing phone embeds load the real app routes with this query. */
export const APP_SCREEN_PREVIEW = "screens";

export function isAppScreenPreview(): boolean {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("preview") === APP_SCREEN_PREVIEW;
}

export function markAppScreenEmbed(): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.appEmbed = "1";
}
