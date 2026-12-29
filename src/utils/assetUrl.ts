/**
 * Resolves public asset paths safely across root deployments (`/`)
 * and subpath deployments such as GitHub Pages (`/<repo-name>/`).
 */
export function assetUrl(path: string): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${path.replace(/^\/+/, '')}`;
}
