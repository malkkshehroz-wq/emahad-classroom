export function resolveAssetUrl(rawUrl?: string | null): string {
  const url = (rawUrl || '').trim();
  if (!url) return '';
  if (/^(https?:|data:|blob:|mailto:|tel:|#)/i.test(url)) {
    return url;
  }
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  if (url.startsWith('/')) {
    if (normalizedBase !== '/' && url.startsWith(normalizedBase)) {
      return url;
    }
    return `${normalizedBase}${url.slice(1)}`;
  }
  return `${normalizedBase}${url.replace(/^\.\//, '')}`;
}
