import pingpong from '@pingpong-js/fetch';

// Example: Timeout Configuration
// Description: Set request and client timeouts

async function main() {
  console.log('🏓 pingpong-fetch - Timeout Example\n');

  // Global timeout for all requests using pingpong.create()
  console.log('📝 Client with global timeout (5 seconds)...');
  const client = pingpong.create({
    baseURL: 'https://api.lemock.dev',
    timeout: 5000 // 5 seconds for all requests
  });

  let response = await client.get('/users/1');
  console.log(`Status: ${response.status}`);
  console.log(`Response time: ${response.time}ms`);

  // Per-request timeout override
  console.log('\n📝 Per-request timeout (1 second)...');
  response = await client.get('/users', {
    timeout: 1000 // Override to 1 second for this request
  });
  console.log(`Status: ${response.status}`);

  // Long timeout for slow endpoints
  console.log('\n📝 Long timeout for slow endpoint (30 seconds)...');
  response = await client.get('/users?delay=5000', {
    timeout: 30000 // 30 seconds
  });
  console.log(`Status: ${response.status}`);

  // Test timeout error (very short)
  console.log('\n📝 Testing timeout error (100ms)...');
  const fastClient = pingpong.create({ timeout: 100 });
  try {
    response = await fastClient.get('/users?delay=5000');
    console.log(`Status: ${response.status}`);
  } catch (error) {
    console.log(`Timeout caught: ${error.message}`);
  }

  // No timeout
  console.log('\n📝 Client with no timeout...');
  const noTimeoutClient = pingpong.create({
    // timeout: undefined (no timeout)
  });
  response = await noTimeoutClient.get('/users/1');
  console.log(`Status: ${response.status}`);

  console.log('\n✅ Done!');
}

main().catch(console.error);

