import pingpong from '@pingpong-js/fetch';

// Example: Redirect Handling
// Description: Configure redirect following

async function main() {
  console.log('🏓 pingpong-fetch - Redirect Handling Example\n');

  // Client with redirect configuration using pingpong.create()
  const client = pingpong.create({
    baseURL: 'https://api.mockly.codes',
    timeout: 5000,
    followRedirects: true, // Follow redirects (default)
    maxRedirects: 10 // Max 10 redirects
  });

  console.log('📝 Request that may redirect...');
  let response = await client.get('/redirect');
  console.log(`Status: ${response.status}`);
  console.log(`Redirected: ${response.redirected()}`);

  // Don't follow redirects
  console.log('\n📝 Request without following redirects...');
  response = await client.get('/redirect', {
    followRedirects: false
  });
  console.log(`Status: ${response.status}`);
  if (response.redirected()) {
    console.log(`Location header: ${response.getHeaders()['location']}`);
  }

  // Custom max redirects
  console.log('\n📝 Request with limited redirects...');
  response = await client.get('/multiple-redirects', {
    maxRedirects: 5
  });
  console.log(`Status: ${response.status}`);

  // Check if response was redirected
  console.log('\n📝 Checking redirect status...');
  response = await client.get('/users/1');
  console.log(`Was redirected: ${response.redirected()}`);
  console.log(`Status 300-399: ${response.status >= 300 && response.status < 400}`);

  console.log('\n✅ Done!');
}

main().catch(console.error);

