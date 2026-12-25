export function toBase64(bytes: Uint8Array): string {
  let binary = '';
  // In parts, because a function can't take a whole large response as arguments
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

export const fromBase64 = (text: string) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

/** Reads a body as text. When it isn't valid text its bytes come too, because the text can't be turned back into them. */
export function readBody(bytes: Uint8Array): { body: string; base64?: string } {
  try {
    return { body: new TextDecoder('utf-8', { fatal: true }).decode(bytes) };
  } catch {
    return { body: new TextDecoder().decode(bytes), base64: toBase64(bytes) };
  }
}
