export const LARGE_TEXT_COOKIE = "large-text";

export function showLargeText(on: boolean) {
  document.cookie = `${LARGE_TEXT_COOKIE}=${on ? 1 : 0}; path=/; max-age=31536000; samesite=lax`;
  if (on) document.documentElement.dataset.text = "large";
  else delete document.documentElement.dataset.text;
}
