import pingpong from '@pingpong-js/fetch';

// Example: Environment Detection
// Description: Automatic detection of Node.js vs Browser

async function main() {
  console.log('🏓 pingpong-fetch - Environment Detection Example\n');

  // Create client with custom config - automatically detects environment
  const client = pingpong.create({
    timeout: 5000,
    baseURL: 'https://api.mockly.codes'
  });

  console.log('📝 Environment Detection:');
  
  // Detect environment
  const isNode = typeof process !== 'undefined' && process.versions && process.versions.node;
  const isBrowser = typeof window !== 'undefined';

  if (isNode) {
    console.log('✓ Running in Node.js');
    console.log('  Uses: undici (high-performance HTTP client)');
    console.log('  Features:');
    console.log('    • Proxy support');
    console.log('    • High throughput');
    console.log('    • Connection pooling');
  } else if (isBrowser) {
    console.log('✓ Running in Browser');
    console.log('  Uses: native fetch() API');
    console.log('  Features:');
    console.log('    • CORS handling');
    console.log('    • Automatic redirects');
    console.log('    • Request/Response caching');
  } else {
    console.log('✓ Universal runtime');
  }

  // Make request - library handles it automatically
  console.log('\n📝 Making request (automatic implementation)...');
  const response = await client.get('/users/1');
  console.log(`Status: ${response.status}`);
  console.log(`Response Time: ${response.time}ms`);

  console.log('\n✅ Same API works in both environments!');
}

main().catch(console.error);

