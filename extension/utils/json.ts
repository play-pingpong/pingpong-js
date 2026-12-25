const TOKENS = /"(?:\\.|[^"\\])*"|\{\{[\w.-]+\}\}|[{[]\s*[}\]]|[{}[\],:]|\s+|[^\s{}[\],:"]+/g;

/**
 * Puts each value of a JSON text on its own line. Only the space between values changes, so long numbers and
 * {{variables}} stay exactly as they are. Throws when the text isn't JSON.
 */
export function formatJson(text: string): string {
  JSON.parse(text.replace(/("(?:\\.|[^"\\])*")|\{\{[\w.-]+\}\}/g, (match, quoted) => quoted ?? '0'));
  let depth = 0;
  const line = () => `\n${'  '.repeat(depth)}`;
  return text.replace(TOKENS, (token) => {
    if (/^\s/.test(token)) return '';
    if (/^[{[]\s*[}\]]$/.test(token)) return token[0] + token[token.length - 1];
    if (token === '{' || token === '[') return (depth++, token + line());
    if (token === '}' || token === ']') return (depth--, line() + token);
    if (token === ',') return token + line();
    return token === ':' ? ': ' : token;
  });
}
