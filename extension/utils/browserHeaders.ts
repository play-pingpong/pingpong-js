/** The headers among these that this browser won't send as they are, but leaves out or replaces with its own */
export const notSentByBrowser = (names: string[]): string[] =>
  names.filter((name) => {
    try {
      return !new Request('https://a.test', { headers: { [name]: 'x' } }).headers.has(name);
    } catch {
      // Not a valid name, which sending it reports
      return false;
    }
  });
