import pingpong from '@pingpong-js/fetch';

// Example: Base URL Configuration
// Description: Use baseURL to simplify relative URLs

async function main() {
  console.log('🏓 pingpong-fetch - Base URL Example\n');

  // Create client with base URL using pingpong.create()
  const client = pingpong.create({
    baseURL: 'https://api.mockly.codes',
    timeout: 5000,
    headers: {
      'X-API-Key': 'my-api-key'
    }
  });

  // Relative URLs are resolved against baseURL
  console.log('📝 GET /users/1 (relative URL)...');
  let response = await client.get('/users/1');
  console.log(`Status: ${response.status}`);
  console.log(`User: ${JSON.stringify(response.json())}`);

  // POST to relative URL
  console.log('\n📝 POST /users (relative URL)...');
  response = await client.post('/users', {
    name: 'David',
    email: 'david@example.com'
  });
  console.log(`Status: ${response.status}`);

  // Absolute URL overrides baseURL
  console.log('\n📝 GET to absolute URL (overrides baseURL)...');
  response = await client.get('https://api.mockly.codes/users');
  console.log(`Status: ${response.status}`);

  // All convenience methods work with relative URLs
  console.log('\n📝 Using convenience methods with relative URLs...');
  response = await client.post('/users', { name: 'Eve' });
  console.log(`POST: ${response.status}`);

  response = await client.delete('/users/1');
  console.log(`DELETE: ${response.status}`);

  console.log('\n✅ Done!');
}

main().catch(console.error);

