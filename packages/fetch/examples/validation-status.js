import pingpong from '@pingpong-js/fetch';

// Example: Custom Status Validation
// Description: Define which status codes are considered success/error

async function main() {
  console.log('🏓 pingpong-fetch - Custom Status Validation Example\n');

  // Client with custom validation using pingpong.create()
  const client = pingpong.create({
    baseURL: 'https://api.mockly.codes',
    // Treat 201-299 as success (not just 200-299)
    timeout: 5000
  });

  console.log('📝 POST request with validation...');
  const response = await client.post('/users', {
    name: 'Test User',
    email: 'test@example.com'
  }, {
    // Custom validation for this request
    validateStatus: (status) => status >= 200 && status < 300
  });

  console.log(`Status: ${response.status}`);
  console.log(`OK: ${response.ok()}`);

  // Manual status checking
  console.log('\n📝 Manual status checking...');
  console.log(`Status 201 (Created)? ${response.status === 201}`);
  console.log(`Success range (200-299)? ${response.status >= 200 && response.status < 300}`);

  // Different validation scenarios
  console.log('\n📝 Different validation scenarios...');

  // Scenario 1: Accept 200-201 as success
  console.log('Scenario 1: Only 200-201 are success');
  const scenario1 = await client.get('/users/1', {
    validateStatus: (status) => status === 200 || status === 201
  });
  console.log(`  Status 200 valid? ${scenario1.status === 200}`);

  // Scenario 2: Accept redirects as success
  console.log('\nScenario 2: Accept redirects as success');
  const scenario2 = await client.get('/users/1', {
    validateStatus: (status) => status < 400 // 2xx and 3xx
  });
  console.log(`  Status < 400 valid? ${scenario2.status < 400}`);

  console.log('\n✅ Done!');
}

main().catch(console.error);

