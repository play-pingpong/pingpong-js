import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HttpClient } from '@pingpong-js/fetch';
import { z } from 'zod';
import { RequestFailedError, ZodValidationError, createTypedClient, withZod, withZodError, withZodParse, withZodRegistry, withZodRequest } from '../dist/index.js';

const User = z.object({ id: z.number(), name: z.string() });
const Post = z.object({ id: z.number(), title: z.string() });
const answers = { '/users/1': [200, { id: 1, name: 'Ann' }], '/posts/1': [200, { id: 1, title: 'Hello' }], '/users/x': [200, { id: 'x' }], '/404': [404, { error: 'none' }] };

function setup() {
  let sent = 0;
  const http = new HttpClient({
    baseURL: 'https://a.test',
    fetch: async (url) => {
      sent++;
      const path = url.slice(14);
      if (path === '/down') throw new TypeError('fetch failed', { cause: new Error('connect ECONNREFUSED') });
      await new Promise((resolve) => setTimeout(resolve, path === '/users/1' ? 20 : 1));
      const [status, data] = answers[path];
      return new Response(JSON.stringify(data), { status });
    },
  });
  return { http, sent: () => sent };
}

test('answers are checked, and changed when asked', async (t) => {
  const warnings = t.mock.method(console, 'warn', () => {});
  const { http } = setup();
  http.onResponse(withZod(User));
  assert.equal((await http.get('/users/1')).data.name, 'Ann');
  await assert.rejects(http.get('/users/x'), (error) => error instanceof ZodValidationError && error.zodError.issues.length === 2);
  assert.equal((await http.get('/404')).status, 404, 'an error has other data');
  http.off();
  http.onResponse(withZodParse(User.extend({ name: z.string().transform((name) => name.toUpperCase()) }), { strict: false }));
  assert.equal((await http.get('/users/1')).data.name, 'ANN');
  assert.deepEqual([(await http.get('/users/x')).data, warnings.mock.callCount()], [{ id: 'x' }, 1]);
  http.off();
  http.onResponse(withZodError(z.object({ message: z.string() })));
  await assert.rejects(http.get('/404'), /Error response validation failed/);
});

test('each address has its schema, also for parallel requests', async () => {
  const { http } = setup();
  http.onResponse(withZodRegistry([[/\/users\/\w+$/g, User], ['/posts/', Post]], { requireMatch: true }));
  const [user, post] = await Promise.all([http.get('/users/1'), http.get('/posts/1')]);
  assert.deepEqual([user.data.name, post.data.title], ['Ann', 'Hello']);
  for (let i = 0; i < 2; i++) await assert.rejects(http.get('/users/x'), ZodValidationError);
});

test('a typed client gives data, or says what went wrong', async () => {
  const problems = [];
  const users = createTypedClient(setup().http, User, { onError: (_, response) => { problems.push(response.status); } });
  assert.deepEqual(await users.get('/users/1'), { id: 1, name: 'Ann' });
  await assert.rejects(users.get('/404'), (error) => error instanceof RequestFailedError && error.message === 'Request failed with status 404 Not Found' && error.response.data.error === 'none');
  await assert.rejects(users.get('/down'), /Request failed: fetch failed: connect ECONNREFUSED/);
  await assert.rejects(users.get('/users/x'), ZodValidationError);
  assert.deepEqual(problems, [200]);
});

test('a wrong body is not sent', async () => {
  const { http, sent } = setup();
  http.onRequest(withZodRequest(z.object({ name: z.string().min(1) }), { urlPattern: /users/g }));
  for (let i = 0; i < 2; i++) await assert.rejects(http.post('/users/1', { name: '' }), /Request body validation failed: name/);
  assert.equal(sent(), 0);
  await http.post('/users/1', { name: 'Ann' });
  await http.post('/posts/1', {});
  assert.equal(sent(), 2);
});

const replying = (status, body) => new HttpClient({ baseURL: 'https://a.test', fetch: async () => new Response(status === 204 || status === 205 ? null : body, { status }) });

test('a good status with a body that is not JSON fails, unless it has none by design', async (t) => {
  t.mock.method(console, 'warn', () => {});
  for (const listener of [withZod(User), withZodParse(User), withZodRegistry([['/x', User]])]) {
    for (const body of ['<html>sign in</html>', '']) {
      const http = replying(200, body);
      http.onResponse(listener);
      await assert.rejects(http.get('/x'), (error) => error instanceof ZodValidationError && error.message === 'The body is not JSON');
    }
    for (const [status, method] of [[204, 'get'], [205, 'get'], [200, 'head'], [500, 'get']]) {
      const http = replying(status, 'oops');
      http.onResponse(listener);
      assert.equal((await http[method]('/x')).status, status);
    }
  }
  const lax = replying(200, 'oops');
  lax.onResponse(withZod(User, { strict: false }));
  assert.equal((await lax.get('/x')).body, 'oops');
  await assert.rejects(createTypedClient(replying(200, 'oops'), User.nullable()).get('/x'), ZodValidationError);
});

test('the registry looks at the address without parameters', async () => {
  const http = replying(200, '{"id":"x"}');
  http.onResponse(withZodRegistry([[/\/users\/\d+$/, User]]));
  await assert.rejects(http.get('/users/1?lang=en#top'), ZodValidationError);
});
