import pingpong from '@pingpong-js/fetch';

// Example: HTTP Proxy Support (Node.js only)
// Description: Route requests through HTTP proxy

async function main() {
  console.log('🏓 pingpong-fetch - Proxy Support Example\n');
  console.log('Note: Proxy support is Node.js only\n');

  // Client with global proxy using pingpong.create()
  const client = pingpong.create({
    timeout: 5000,
    proxy: 'http://localhost:8888' // Global proxy for all requests
  });

  console.log('📝 Request through global proxy...');
  try {
    let response = await client.get('https://api.mockly.codes/users/1');
    console.log(`Status: ${response.status}`);
  } catch (error) {
    console.log('(Proxy not available - expected if proxy not running)');
  }

  // Per-request proxy override
  console.log('\n📝 Request through per-request proxy...');
  try {
    let response = await pingpong.get('https://api.mockly.codes/users', {
      proxy: 'http://proxy.example.com:3128'
    });
    console.log(`Status: ${response.status}`);
  } catch (error) {
    console.log('(Proxy not available - expected if proxy not running)');
  }

  // Authenticated proxy
  console.log('\n📝 Request through authenticated proxy...');
  try {
    let response = await pingpong.get('https://api.mockly.codes/users/1', {
      proxy: 'http://username:password@proxy.example.com:8080'
    });
    console.log(`Status: ${response.status}`);
  } catch (error) {
    console.log('(Authenticated proxy - expected if proxy not available)');
  }

  // Test proxy configurations
  console.log('\n📝 Common proxy configurations:');
  console.log('  • http://localhost:8888 - Local proxy');
  console.log('  • http://proxy.example.com:3128 - Corporate proxy');
  console.log('  • http://user:pass@proxy.com:8080 - Authenticated proxy');
  console.log('  • socks5://localhost:1080 - SOCKS proxy (if supported)');

  console.log('\n✅ Done!');
}

main().catch(console.error);

