import { HttpClient } from '@pingpong/fetch';

// Example: Headers and Authentication
// Description: Add custom headers and bearer token authentication

async function main() {
  console.log('🏓 @pingpong/fetch - Headers & Authentication Example\n');

  // Create a client with default headers
  const client = new HttpClient({
    timeout: 5000,
    headers: {
      'User-Agent': 'PingPong/1.0'
    }
  });

  // GET request with authentication
  console.log('📝 Getting authenticated user profile...');
  const response = await client.get('https://api.mockly.codes/users/me', {
    headers: {
      'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
      'X-API-Key': 'test-api-key-123',
      'Accept': 'application/json'
    }
  });

  console.log(`Status: ${response.status}`);
  console.log('Headers received:');
  console.log(response.getHeaders());

  console.log('\nUser data:');
  const user = response.json();
  console.log(JSON.stringify(user, null, 2));

  console.log('\n✅ Done!');
}

main().catch(console.error);

