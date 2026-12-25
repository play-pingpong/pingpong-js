// Checks the text people paste and read: cURL commands, JSON and compared responses.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

let vite, curl, draft, json, compare;
before(async () => {
  vite = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom' });
  curl = await vite.ssrLoadModule('/utils/curl.ts');
  compare = await vite.ssrLoadModule('/utils/compare.ts');
  json = await vite.ssrLoadModule('/utils/json.ts');
  draft = await vite.ssrLoadModule('/utils/draft.ts');
});
after(() => vite.close());

const read = (text) => {
  const result = curl.fromCurl(text);
  return result && { method: result.method, url: result.url, headers: result.headers.map(({ name, value }) => `${name}: ${value}`), bodyType: result.bodyType, body: result.body, auth: result.auth };
};

test('commands are read like curl reads them', () => {
  const none = { type: 'none' };
  const cases = [
    ['curl https://a.test/x', { method: 'GET', url: 'https://a.test/x', headers: [], bodyType: 'none', body: '', auth: none }],
    ['curl -sSL -XPUT "https://a.test/x?a=1&b=2" -H "X-A: b: c"', { method: 'PUT', url: 'https://a.test/x?a=1&b=2', headers: ['X-A: b: c'], bodyType: 'none', body: '', auth: none }],
    [`curl 'https://a.test' \\\n  -H 'content-type: application/json' \\\n  --data-raw '{"a": "it'\\''s"}' --compressed`, { method: 'POST', url: 'https://a.test', headers: ['content-type: application/json'], bodyType: 'json', body: '{"a": "it\'s"}', auth: none }],
    [String.raw`curl 'https://a.test' --data-raw $'{"a":"x\u0021\'"}' -H 'Content-Type: application/json'`, { method: 'POST', url: 'https://a.test', headers: ['Content-Type: application/json'], bodyType: 'json', body: `{"a":"x!'"}`, auth: none }],
    ['curl a.test -d a=1 --data b=2 -u me:p:w', { method: 'POST', url: 'http://a.test', headers: ['Content-Type: application/x-www-form-urlencoded'], bodyType: 'form', body: 'a=1&b=2', auth: { type: 'basic', username: 'me', password: 'p:w' } }],
    ['curl -G https://a.test/s --data-urlencode "q=a b" -o out.json', { method: 'GET', url: 'https://a.test/s?q=a%20b', headers: [], bodyType: 'none', body: '', auth: none }],
    ['curl -I https://a.test --json "{}" -X POST', { method: 'POST', url: 'https://a.test', headers: ['Content-Type: application/json', 'Accept: application/json'], bodyType: 'json', body: '{}', auth: none }],
    ['https://a.test/curl', null],
    ['curl --version', null],
  ];
  for (const [text, expected] of cases) assert.deepEqual(read(text), expected, text);
});

test('a copied command gives the same request back', () => {
  const request = { method: 'PATCH', url: '{{base}}/x?q=it\'s', headers: { 'Content-Type': 'application/json', 'X-Quote': `a "b" 'c' $d \\e` }, auth: { type: 'basic', username: 'u', password: 'p' }, body: '{\n  "a": "\'\\n"\n}' };
  const { disabledParams, disabledHeaders, disabledForm, assertions, actions, multipart, graphql, requestSettings, ...back } = draft.toRequest(draft.toDraft(curl.fromCurl(curl.toCurl(request)) && { ...draft.toRequest({ ...draft.newDraft(), ...curl.fromCurl(curl.toCurl(request)) }) }));
  assert.deepEqual(back, request);
  assert.match(curl.toCurl({ ...request, method: 'GET', auth: { type: 'apikey', key: 'k', value: 'v 1', placement: 'query' } }), /^curl '\{\{base\}\}\/x\?q=it'\\''s&k=v%201'/);
});

test('formatted JSON keeps every value as it was written', () => {
  const value = { a: [], b: {}, c: [1, { d: 'x, {y}: "z"' }, null], 'e\\': true };
  assert.equal(json.formatJson(JSON.stringify(value)), JSON.stringify(value, null, 2));
  assert.equal(json.formatJson(JSON.stringify(value, null, 7)), JSON.stringify(value, null, 2));
  assert.equal(json.formatJson('{"id":12345678901234567890,"n":1.0,"u":"\\u00e9","v":{{count}},"w":"{{x}}"}'), '{\n  "id": 12345678901234567890,\n  "n": 1.0,\n  "u": "\\u00e9",\n  "v": {{count}},\n  "w": "{{x}}"\n}');
  assert.equal(json.formatJson('"text"'), '"text"');
  for (const text of ['{a: 1}', '', '{"a":1', '<p>']) assert.throws(() => json.formatJson(text), undefined, text);
});

test('compared lines are lined up, and unchanged stretches can be hidden', () => {
  const show = (rows) => rows.map((row) => (row.kind === 'hidden' ? `~${row.count}` : row.kind === 'same' ? `=${row.before.text}` : `-${row.before?.text ?? ''}+${row.after?.text ?? ''}`)).join(' ');
  const compared = (a, b) => show(compare.compareLines([...a], [...b]));
  assert.equal(compared('abc', 'abc'), '=a =b =c');
  assert.equal(compared('abcd', 'axcd'), '=a -b+x =c =d');
  assert.equal(compared('abcd', 'acde'), '=a -b+ =c =d -+e');
  assert.equal(compared('', 'ab'), '-+a -+b');
  assert.equal(compared('aabaa', 'aaa'), '=a =a -b+ -a+ =a');
  const rows = compare.compareLines([...'abcdefghij'], [...'abcdeXghij']);
  assert.deepEqual(rows[5], { kind: 'changed', before: { number: 6, text: 'f' }, after: { number: 6, text: 'X' } });
  assert.equal(show(compare.hideUnchanged(rows)), '~3 =d =e -f+X =g =h ~2');
  // Every line of both texts is there once, in order, also when they are too long to line up
  for (const [a, b] of [[[...'kitten'], [...'sitting']], [Array.from({ length: 2100 }, (_, i) => `a${i}`), Array.from({ length: 2100 }, (_, i) => `b${i}`)]]) {
    const all = compare.compareLines(a, b);
    assert.deepEqual(all.flatMap((row) => row.before?.text ?? []), a);
    assert.deepEqual(all.flatMap((row) => row.after?.text ?? []), b);
  }
});
