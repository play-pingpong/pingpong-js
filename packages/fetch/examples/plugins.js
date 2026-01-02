import pingpong, { 
  withAuth, 
  withRequestId, 
  withRequestLogging,
  withResponseLogging,
  withRetryLogging,
  withErrorReporting,
  withTimeout,
  withSlowRequestWarning,
} from '@pingpong-js/fetch';

/**
 * Example: Using Built-in Plugins
 * Shows how to use the ready-to-use plugin functions
 */

async function main() {
  console.log('🏓 pingpong-fetch - Built-in Plugins Example\n');

  // ═══════════════════════════════════════════════════════════════
  // Setup: Configure plugins
  // ═══════════════════════════════════════════════════════════════

  // 1. Authentication - Add Bearer token to all requests
  pingpong.onRequest(withAuth(() => {
    // In a real app, get this from localStorage, cookie, or store
    return 'my-secret-token-12345';
  }));

  // 2. Request ID - Add unique ID for tracing
  pingpong.onRequest(withRequestId('X-Request-ID'));

  // 3. Default timeout - 10 seconds for all requests
  pingpong.onRequest(withTimeout(10000));

  // 4. Request logging
  pingpong.onRequest(withRequestLogging({ 
    prefix: '🚀',
    headers: false // set to true to see headers
  }));

  // 5. Response logging
  pingpong.onResponse(withResponseLogging({ 
    prefix: '📥',
    body: false // set to true to see response body
  }));

  // 6. Slow request warning (warn if > 2 seconds)
  pingpong.onResponse(withSlowRequestWarning(2000, (res) => {
    console.log(`⚠️  Slow request detected: ${res.time}ms`);
  }));

  // 7. Retry logging
  pingpong.onRetry(withRetryLogging({ prefix: '🔄' }));

  // 8. Error reporting (in real app, send to Sentry, etc.)
  pingpong.onError(withErrorReporting((error, req) => {
    console.log(`🚨 Error reported: ${error.message} for ${req.url}`);
    // Sentry.captureException(error, { extra: { url: req.url } });
  }));

  // ═══════════════════════════════════════════════════════════════
  // Make requests - plugins are automatically applied
  // ═══════════════════════════════════════════════════════════════

  console.log('═'.repeat(60));
  console.log('Making requests with plugins...\n');

  try {
    // GET request
    const user = await pingpong.get('https://jsonplaceholder.typicode.com/users/1');
    console.log(`\n✅ User: ${user.data.name} (${user.data.email})\n`);

    // POST request
    const newPost = await pingpong.post('https://jsonplaceholder.typicode.com/posts', {
      title: 'Hello from pingpong',
      body: 'This post was created using pingpong-fetch!',
      userId: 1,
    });
    console.log(`\n✅ Created post ID: ${newPost.data.id}\n`);

  } catch (error) {
    console.error('Request failed:', error.message);
  }

  // ═══════════════════════════════════════════════════════════════
  // Cleanup
  // ═══════════════════════════════════════════════════════════════
  
  console.log('═'.repeat(60));
  console.log(`\nTotal listeners: request=${pingpong.listenerCount('request')}, response=${pingpong.listenerCount('response')}`);
  
  // Clear all listeners
  pingpong.off();
  console.log('Cleared all listeners');
  
  console.log('\n✅ Done!');
}

main().catch(console.error);
