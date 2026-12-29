const MAX_LENGTH = 2048;

/** Returns a clean http(s) URL, or null if the input isn't one we should redirect to. */
export const normalizeUrl = (input: unknown): string | null => {
  if (typeof input !== 'string') return null;

  const value = input.trim();
  if (!value || value.length > MAX_LENGTH) return null;

  // "example.com/page" is what people paste, so assume https when there is no scheme.
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(value) && !/^[^/:]+:\d+/.test(value);

  try {
    const url = new URL(hasScheme ? value : `https://${value}`);
    const isHttp = url.protocol === 'http:' || url.protocol === 'https:';
    return isHttp && url.hostname.includes('.') ? url.href : null;
  } catch {
    return null;
  }
};
