import { DEFAULT_SITE_URL } from "./site.js";

export function withExternalUtmSource(href) {
  if (!/^(https?:)?\/\//i.test(href)) {
    return href;
  }

  const url = new URL(href, DEFAULT_SITE_URL);
  if (
    url.hostname === new URL(DEFAULT_SITE_URL).hostname ||
    url.searchParams.has("utm_source")
  ) {
    return href;
  }

  // Append without re-encoding existing query parameters or the fragment.
  const hashIndex = href.indexOf("#");
  const base = hashIndex === -1 ? href : href.slice(0, hashIndex);
  const hash = hashIndex === -1 ? "" : href.slice(hashIndex);
  const separator = base.includes("?") ? (/[?&]$/.test(base) ? "" : "&") : "?";
  return `${base}${separator}utm_source=utool.top${hash}`;
}
