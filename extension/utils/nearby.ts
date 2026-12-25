/** Servers on this computer or in its network, which browsers protect from web pages, and the permission for them */
export function nearbyOf(origin: string): { place: string; permission: string } | null {
  let host: string;
  try {
    host = new URL(origin).hostname;
  } catch {
    return null;
  }
  if (/^(?:(?:.+\.)?localhost|127\.[\d.]+|\[::1\])$/.test(host)) return { place: 'this computer', permission: 'loopback-network' };
  if (/^(?:10|192\.168|169\.254|172\.(?:1[6-9]|2\d|3[01]))\.[\d.]+$|\.local$|^\[f[cde]/.test(host)) return { place: 'your network', permission: 'local-network' };
  return null;
}
