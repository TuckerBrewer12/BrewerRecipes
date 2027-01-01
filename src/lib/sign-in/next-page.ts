// Only a page on this site, so a sign-in link can't send someone elsewhere.
export function nextPage(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  const site = "http://site.invalid";
  if (!URL.canParse(value, site)) return "/";
  const url = new URL(value, site);
  const page = url.pathname + url.search;
  return url.origin !== site || page.startsWith("//") || url.pathname === "/login" ? "/" : page;
}
