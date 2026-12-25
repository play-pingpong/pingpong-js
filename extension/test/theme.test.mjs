// Every text colour must be readable: at least 4.5:1 against each background it is used on (WCAG AA).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(new URL('../theme.css', import.meta.url), 'utf8');
const block = selector => Object.fromEntries(
  [...css.split(`${selector} {`)[1].split('}')[0].matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map(([, name, hex]) => [name, hex])
);
const light = block(':root');
const themes = { light, dark: { ...light, ...block('.dark') } };

const luminance = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const surfaces = ['background', 'card', 'muted', 'accent'];
const pairs = [
  ...['foreground', 'muted-foreground', 'destructive'].flatMap(text => surfaces.map(on => [text, on])),
  ...['get', 'post', 'put', 'patch', 'delete'].flatMap(method => surfaces.map(on => [`method-${method}`, on])),
  ...['key', 'string', 'number', 'keyword', 'variable'].flatMap(code => ['background', 'card', 'muted'].map(on => [`code-${code}`, on])),
  ['primary-foreground', 'primary'],
  ['secondary-foreground', 'secondary'],
  ['muted-foreground', 'secondary'],
  ['success', 'success-muted'],
  ['warning', 'warning-muted'],
  ['destructive', 'destructive-muted'],
];

for (const [name, theme] of Object.entries(themes)) {
  test(`${name} theme text is readable`, () => {
    const low = pairs.map(([text, on]) => [`${text} on ${on}`, contrast(theme[text], theme[on])]).filter(([, ratio]) => !(ratio >= 4.5));
    assert.deepEqual(low, []);
  });
}
