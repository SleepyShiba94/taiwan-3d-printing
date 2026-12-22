const externalProtocol = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;

export function href(path: string, base = import.meta.env.BASE_URL): string {
  if (!path || path.startsWith('#') || externalProtocol.test(path)) return path;

  const normalizedBase = `/${base.replace(/^\/+|\/+$/g, '')}/`;
  const normalizedPath = path.replace(/^\/+/, '');

  if (!normalizedPath) return normalizedBase.replace(/\/{2,}/g, '/');
  if (normalizedPath === normalizedBase.slice(1) || normalizedPath.startsWith(normalizedBase.slice(1))) {
    return `/${normalizedPath}`.replace(/\/{2,}/g, '/');
  }

  return `${normalizedBase}${normalizedPath}`.replace(/\/{2,}/g, '/');
}
