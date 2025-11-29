import { HttpClient } from '@pingpong/fetch';

// Example: Cancel Requests with AbortSignal
// Description: Use AbortController to cancel pending requests

async function main() {
  console.log('🏓 @pingpong/fetch - AbortSignal Example\n');

  const client = new HttpClient({
    baseURL: 'https://api.mockly.codes',
    timeout: 5000
  });

  // Create abort controller
  const controller = new AbortController();

  console.log('📝 Normal request...');
  let response = await client.get('/users/1', {
    signal: controller.signal
  });
  console.log(`Status: ${response.status}`);

  // Cancel request after delay
  console.log('\n📝 Testing cancellation...');
  const cancelController = new AbortController();

  // Simulate cancelling after 100ms
  setTimeout(() => {
    console.log('⏸️  Cancelling request...');
    cancelController.abort();
  }, 100);

  try {
    response = await client.get('/users', {
      signal: cancelController.signal,
      timeout: 10000 // Longer timeout to let abort trigger first
    });
    console.log(`Status: ${response.status}`);
  } catch (error) {
    console.log(`Request cancelled: ${error.message}`);
  }

  // Multiple requests with single controller
  console.log('\n📝 Multiple requests with shared controller...');
  const multiController = new AbortController();

  const promises = [
    client.get('/users/1', { signal: multiController.signal }),
    client.get('/users/2', { signal: multiController.signal }),
    client.get('/users/3', { signal: multiController.signal })
  ];

  // Cancel all after 50ms
  setTimeout(() => {
    console.log('⏸️  Cancelling all requests...');
    multiController.abort();
  }, 50);

  try {
    const results = await Promise.all(promises);
    console.log(`All completed: ${results.length}`);
  } catch (error) {
    console.log('All requests cancelled');
  }

  console.log('\n✅ Done!');
}

main().catch(console.error);

