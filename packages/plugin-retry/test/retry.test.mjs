import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HttpClient } from '@pingpong-js/fetch';
import { CircuitOpenError, RateLimitError, createCircuitBreaker, withAdvancedRetry, withFallback, withHedge, withRateLimit, withTimeoutPlugin } from '../dist/index.js';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const URL = 'https://a.test/';
const down = () => { throw new TypeError('fetch failed', { cause: new Error('connect ECONNREFUSED') }); };

/** A client with middleware and a server. `reply` gets how many requests there were, and gives a status or a response. */
function setup(reply, ...middleware) {
  const sent = [];
  const http = new HttpClient({
    fetch: async (url, init) => {
      sent.push(Date.now());
      const answer = await reply(sent.length, init);
      return typeof answer === 'number' ? new Response('{}', { status: answer }) : answer;
    },
  });
  middleware.forEach((item) => http.use(item));
  return { http, sent };
}

test('it retries errors and servers that are down, but not what can do something twice', async () => {
  const delays = [];
  const retry = withAdvancedRetry({ baseDelay: 2, jitter: 'none', onRetry: (attempt, delay) => { delays.push([attempt, delay]); } });
  const good = setup((count) => (count < 3 ? 503 : 200), retry);
  assert.deepEqual([(await good.http.get(URL)).status, good.sent.length, delays], [200, 3, [[1, 2], [2, 4]]]);
  const gone = setup(down, retry);
  assert.deepEqual([(await gone.http.get(URL, { retries: 5 })).status, gone.sent.length], [0, 4], 'the retries of the client do not come on top');
  const post = setup(() => 503, retry);
  await post.http.post(URL, {});
  const wrong = setup(() => 404, retry);
  await wrong.http.get(URL);
  const own = setup(() => 404, withAdvancedRetry({ baseDelay: 1, maxRetries: 1, retryCondition: ({ status }) => status === 404 }));
  await own.http.get(URL);
  assert.deepEqual([post.sent.length, wrong.sent.length, own.sent.length], [1, 1, 2]);
});

test('pauses grow as asked, and do as the server says', async () => {
  const pauses = async (options, headers) => {
    const delays = [];
    const { http } = setup(() => new Response('', { status: 503, headers }), withAdvancedRetry({ maxRetries: 5, baseDelay: 1, jitter: 'none', onRetry: (_, delay) => { delays.push(delay); }, ...options }));
    await http.get(URL);
    return delays;
  };
  assert.deepEqual(await pauses({ backoff: 'linear' }), [1, 2, 3, 4, 5]);
  assert.deepEqual(await pauses({ backoff: 'fibonacci' }), [1, 1, 2, 3, 5]);
  assert.deepEqual(await pauses({ backoff: 'constant' }), [1, 1, 1, 1, 1]);
  assert.deepEqual(await pauses({ maxDelay: 3 }), [1, 2, 3, 3, 3]);
  assert.ok((await pauses({ backoff: 'decorrelated', maxDelay: 5 })).every((delay) => delay >= 1 && delay <= 5));
  assert.ok((await pauses({ jitter: 'equal', backoff: 'constant', baseDelay: 4 })).every((delay) => delay >= 2 && delay <= 4));
  assert.deepEqual(await pauses({}, { 'retry-after': '0' }), [0, 0, 0, 0, 0]);
  assert.deepEqual(await pauses({}, { 'retry-after': '3600' }), [], 'nobody wants to wait an hour');
  assert.deepEqual(await pauses({ respectRetryAfter: false, maxRetries: 1 }, { 'retry-after': '3600' }), [1]);
});

test('a cancel ends the pause', async () => {
  const { http, sent } = setup(() => 503, withAdvancedRetry({ baseDelay: 60_000, jitter: 'none', maxDelay: 60_000 }));
  const controller = new AbortController();
  setTimeout(() => controller.abort(), 20);
  assert.deepEqual([(await http.get(URL, { signal: controller.signal })).statusText, sent.length], ['Cancelled', 1]);
});

test('the circuit opens after failures in a row, also when the server is down', async () => {
  for (const reply of [() => 500, down]) {
    const states = [];
    const breaker = createCircuitBreaker({ failureThreshold: 3, onStateChange: (state) => { states.push(state); } });
    const { http, sent } = setup(reply, breaker.middleware);
    for (let i = 0; i < 3; i++) await http.get(URL);
    await assert.rejects(http.get(URL), CircuitOpenError);
    assert.deepEqual([sent.length, states, breaker.isHealthy(), breaker.getStats().totalFailures], [3, ['open'], false, 3]);
    breaker.reset();
    assert.equal(breaker.isHealthy(), true);
  }
  const breaker = createCircuitBreaker({ failureThreshold: 2, exclude: [/health/g] });
  const { http } = setup((count) => (count % 2 ? 500 : 404), breaker.middleware);
  for (let i = 0; i < 6; i++) await http.get(URL);
  assert.equal(breaker.getState(), 'closed', 'an answer in between shows that the server works');
  breaker.trip();
  await http.get(`${URL}health`);
  await http.get(`${URL}health`);
});

test('a circuit that was open tries one request at a time, and closes again', async () => {
  let status = 500;
  const breaker = createCircuitBreaker({ failureThreshold: 1, successThreshold: 2, timeout: 20 });
  const { http, sent } = setup(async () => { await wait(10); return status; }, breaker.middleware);
  await http.get(URL);
  await wait(25);
  const tries = await Promise.allSettled(Array.from({ length: 5 }, () => http.get(URL)));
  assert.deepEqual([sent.length, tries.filter(({ reason }) => reason instanceof CircuitOpenError).length, breaker.getState()], [2, 4, 'open']);
  status = 200;
  await wait(25);
  await http.get(URL);
  assert.equal(breaker.getState(), 'half-open');
  await http.get(URL);
  assert.equal(breaker.getState(), 'closed');
});

test('the rate limit holds for many requests at once', async () => {
  const limited = [];
  const { http, sent } = setup(() => 200, withRateLimit({ maxRequests: 5, window: 100, onLimited: (_, time) => { limited.push(time); } }));
  await Promise.all(Array.from({ length: 18 }, () => http.get(URL)));
  const most = Math.max(...sent.map((from) => sent.filter((time) => time >= from && time < from + 90).length));
  assert.deepEqual([sent.length, most, limited.length], [18, 5, 13]);
  assert.ok(sent.at(-1) - sent[0] >= 290);
  const strict = setup(() => 200, withRateLimit({ maxRequests: 1, window: 1000, strategy: 'reject' }));
  await strict.http.get(URL);
  await assert.rejects(strict.http.get(URL), (error) => error instanceof RateLimitError && error.retryAfter > 900);
});

test('a fallback fills the data, also behind an open circuit', async () => {
  const breaker = createCircuitBreaker({ failureThreshold: 1 });
  const used = [];
  const { http, sent } = setup(down, withFallback({ fallbackData: { users: [] }, onFallback: (error) => { used.push(error.message); } }), breaker.middleware);
  const [first, second] = [await http.get(URL), await http.get(URL)];
  assert.deepEqual([first.data, first.ok(), second.data, sent.length], [{ users: [] }, false, { users: [] }, 1]);
  assert.match(used.join(), /ECONNREFUSED.*Circuit breaker is open/);
  const own = setup(() => 404, withFallback({ fallbackFn: async (error, request) => `${error.message} ${request.url}` }));
  assert.equal((await own.http.get(URL)).data, `Request failed with status 404 ${URL}`);
  const other = setup(() => 404, withFallback({ fallbackData: 1, triggerStatusCodes: [500] }));
  assert.deepEqual((await other.http.get(URL)).data, {});
});

test('timeouts by method', async () => {
  const late = [];
  const { http } = setup((_, { signal }) => new Promise((resolve, reject) => { signal.addEventListener('abort', () => reject(signal.reason)); }), withTimeoutPlugin({ timeout: 20, methodTimeouts: { POST: 60 }, onTimeout: (request, time) => { late.push([request.method, time]); } }));
  await http.get(URL);
  await http.post(URL, {});
  await http.get(URL, { timeout: 10 });
  assert.deepEqual(late, [['GET', 20], ['POST', 60], ['GET', 10]]);
});

test('a slow request is sent again, the first good answer counts, and the others are cancelled', async () => {
  let cancelled = 0;
  const slowFirst = (times) => (count, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => { cancelled++; reject(signal.reason); });
    const [time, status] = times[count - 1];
    setTimeout(() => resolve(status), time);
  });
  const hedge = () => withHedge({ hedgeDelay: 20, maxHedges: 2 });
  const slow = setup(slowFirst([[500, 200], [10, 201]]), hedge());
  const aborts = [];
  slow.http.onAbort(() => { aborts.push(1); });
  assert.deepEqual([(await slow.http.get(URL)).status, slow.sent.length, cancelled, aborts.length], [201, 2, 1, 0]);
  const fast = setup(slowFirst([[1, 200]]), hedge());
  await fast.http.get(URL);
  await wait(30);
  assert.equal(fast.sent.length, 1);
  const bad = setup(slowFirst([[1, 500], [1, 500], [1, 200]]), hedge());
  assert.deepEqual([(await bad.http.get(URL)).status, bad.sent.length], [200, 3], 'a bad answer waits for a better one');
  const gone = setup(down, hedge());
  assert.deepEqual([(await gone.http.get(URL)).status, gone.sent.length], [0, 3]);
  const controller = new AbortController();
  setTimeout(() => controller.abort(), 5);
  assert.equal((await setup(slowFirst([[500, 200]]), hedge()).http.get(URL, { signal: controller.signal })).statusText, 'Cancelled');
});

test('a request that is turned down does not end the ones on their way', async () => {
  const slow = async () => { await wait(40); return 200; };
  for (const limit of [withRateLimit({ maxRequests: 1, strategy: 'reject' }), createCircuitBreaker().middleware]) {
    const { http } = setup(slow, withHedge({ hedgeDelay: 5 }), limit);
    assert.equal((await http.get(URL)).status, 200);
  }
  let isDown = true;
  const breaker = createCircuitBreaker({ failureThreshold: 1, successThreshold: 1, timeout: 20 });
  const { http } = setup(async () => (isDown ? 500 : slow()), withHedge({ hedgeDelay: 5, maxHedges: 1 }), breaker.middleware);
  await http.get(URL).catch(() => {});
  isDown = false;
  await wait(30);
  assert.deepEqual([(await http.get(URL)).status, breaker.getState()], [200, 'closed']);
  const failing = setup(async () => { await wait(20); return 500; }, withHedge({ hedgeDelay: 5, maxHedges: 1 }), withRateLimit({ maxRequests: 1, strategy: 'reject' }));
  assert.equal((await failing.http.get(URL)).status, 500, 'the bad answer is better than the refusal');
});

test('a stream is sent once, and a Retry-After that makes no sense is ignored', async () => {
  const stream = new ReadableStream({ start: (controller) => { controller.close(); } });
  const once = setup(() => 503, withAdvancedRetry({ baseDelay: 1 }));
  await once.http.send({ method: 'PUT', url: URL, body: stream });
  assert.equal(once.sent.length, 1);
  const delays = [];
  const odd = setup(() => new Response('', { status: 503, headers: { 'retry-after': '-1' } }), withAdvancedRetry({ maxRetries: 1, baseDelay: 3, jitter: 'none', onRetry: (_, delay) => { delays.push(delay); } }));
  await odd.http.get(URL);
  assert.deepEqual(delays, [3]);
});
