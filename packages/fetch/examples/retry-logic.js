import pingpong from '@pingpong-js/fetch';

// Example: Retry Logic with Exponential Backoff
// Description: Automatic retry on failure with exponential backoff

async function main() {
  console.log('🏓 pingpong-fetch - Retry Logic Example\n');

  // Client with retry configuration using pingpong.create()
  const client = pingpong.create({
    baseURL: 'https://api.lemock.dev',
    timeout: 5000,
    retries: 3, // Retry up to 3 times
    retryDelay: 1000 // Start with 1 second delay
  });

  console.log('📝 Request with automatic retry...');
  console.log('(Retry up to 3 times with exponential backoff)');
  console.log('Delays: 1s → 2s → 4s\n');

  // This will retry on network errors
  const response = await client.get('/users/1');
  console.log(`Status: ${response.status}`);
  console.log(`Response time: ${response.time}ms`);

  // Per-request retry configuration
  console.log('\n📝 Per-request retry configuration...');
  // A POST is only sent again with a condition, so use one only if the server copes with getting it twice
  const response2 = await client.put('/users/1', {
    name: 'Test'
  }, {
    retries: 5, // Override client retry count
    retryDelay: 500 // Override delay
  });

  console.log(`Status: ${response2.status}`);

  // Custom retry condition
  console.log('\n📝 Custom retry condition...');
  const response3 = await client.get('/users', {
    retryCondition: (response) => {
      // Retry only on 429 (Too Many Requests) or 5xx errors
      return response.status === 429 || response.status >= 500;
    }
  });

  console.log(`Status: ${response3.status}`);
  console.log(`Retry condition active for 429 and 5xx errors`);

  console.log('\n✅ Done!');
}

main().catch(console.error);

