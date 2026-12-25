/** Routes remote artwork through our own cached proxy; absolute paths pass through untouched. */
export const proxied = (url: string): string => {
  if (!url) return '';
  if (url.startsWith('/')) return url;
  return `/api/image?u=${encodeURIComponent(url)}`;
};
