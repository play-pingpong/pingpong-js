import pingpong from '@pingpong-js/fetch';

/**
 * Example: Event Listeners (Interceptors)
 * Demonstrates all event listener types and multiple listeners per event
 */

async function main() {
  console.log('🏓 pingpong-fetch - Event Listeners Example\n');

  // ═══════════════════════════════════════════════════════════════
  // 1. onRequest - Modify requests before they're sent
  // ═══════════════════════════════════════════════════════════════
  console.log('1️⃣  Setting up onRequest listeners...');

  // Listener 1: Add auth header
  const unsubAuth = pingpong.onRequest(req => {
    console.log('   [Auth] Adding authorization header');
    req.headers = { 
      ...req.headers, 
      'Authorization': 'Bearer my-secret-token' 
    };
    return req;
  });

  // Listener 2: Add request ID
  const unsubRequestId = pingpong.onRequest(req => {
    const requestId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    console.log(`   [RequestID] Adding X-Request-ID: ${requestId}`);
    req.headers = { ...req.headers, 'X-Request-ID': requestId };
    return req;
  });

  // Listener 3: Log request details
  pingpong.onRequest(req => {
    console.log(`   [Logger] → ${req.method} ${req.url}`);
  });

  // ═══════════════════════════════════════════════════════════════
  // 2. onResponse - Process responses after they're received
  // ═══════════════════════════════════════════════════════════════
  console.log('\n2️⃣  Setting up onResponse listeners...');

  // Listener 1: Log response
  pingpong.onResponse(res => {
    console.log(`   [Logger] ← ${res.status} ${res.statusText} (${res.time}ms)`);
    return res;
  });

  // Listener 2: Check for specific status codes
  pingpong.onResponse(res => {
    if (res.status === 401) {
      console.log('   [Auth] ⚠️ Unauthorized! Token may be expired.');
    }
    if (res.status === 429) {
      console.log('   [RateLimit] ⚠️ Rate limited! Slow down.');
    }
    return res;
  });

  // ═══════════════════════════════════════════════════════════════
  // 3. onError - Handle request errors
  // ═══════════════════════════════════════════════════════════════
  console.log('\n3️⃣  Setting up onError listener...');

  pingpong.onError((error, request) => {
    console.log(`   [Error] ❌ Request to ${request.url} failed: ${error.message}`);
  });

  // ═══════════════════════════════════════════════════════════════
  // 4. onAbort - Handle cancelled requests
  // ═══════════════════════════════════════════════════════════════
  console.log('\n4️⃣  Setting up onAbort listener...');

  pingpong.onAbort(request => {
    console.log(`   [Abort] 🚫 Request to ${request.url} was cancelled`);
  });

  // ═══════════════════════════════════════════════════════════════
  // Make some requests
  // ═══════════════════════════════════════════════════════════════
  console.log('\n' + '═'.repeat(60));
  console.log('Making requests...\n');

  // Request 1: Successful GET
  console.log('📡 Request 1: GET user');
  const user = await pingpong.get('https://jsonplaceholder.typicode.com/users/1');
  console.log(`   User: ${user.data.name}\n`);

  // Request 2: Another GET
  console.log('📡 Request 2: GET post');
  const post = await pingpong.get('https://jsonplaceholder.typicode.com/posts/1');
  console.log(`   Post: ${post.data.title.substring(0, 40)}...\n`);

  // ═══════════════════════════════════════════════════════════════
  // Demonstrate listener management
  // ═══════════════════════════════════════════════════════════════
  console.log('═'.repeat(60));
  console.log('Listener Management:\n');

  console.log(`   Total request listeners: ${pingpong.listenerCount('request')}`);
  console.log(`   Total response listeners: ${pingpong.listenerCount('response')}`);

  // Unsubscribe auth listener
  console.log('\n   Unsubscribing auth listener...');
  unsubAuth();
  console.log(`   Request listeners after unsub: ${pingpong.listenerCount('request')}`);

  // Clear all request listeners
  console.log('\n   Clearing all request listeners...');
  pingpong.off('request');
  console.log(`   Request listeners after off(): ${pingpong.listenerCount('request')}`);

  // Clear all listeners
  console.log('\n   Clearing ALL listeners...');
  pingpong.off();
  console.log(`   Request: ${pingpong.listenerCount('request')}, Response: ${pingpong.listenerCount('response')}, Error: ${pingpong.listenerCount('error')}`);

  console.log('\n✅ Done!');
}

main().catch(console.error);
