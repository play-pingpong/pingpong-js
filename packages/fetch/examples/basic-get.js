import { HttpClient } from '@pingpong/fetch';

// Example: Basic GET Request
// Description: Simple GET request to retrieve data

async function main() {
  console.log('🏓 @pingpong/fetch - Basic GET Request Example\n');

  // Create a client
  const client = new HttpClient({ timeout: 5000 });

  // Simple GET request
  console.log('📝 Fetching user data...');
  const response = await client.get('https://api.mockly.codes/users/1');

  console.log(`Status: ${response.status}`);
  console.log(`Status Text: ${response.statusText}`);
  console.log(`Response Time: ${response.time}ms`);
  console.log(`Response Size: ${response.size} bytes`);

  // Parse JSON
  const user = response.json();
  console.log('\n📊 User Data:');
  console.log(JSON.stringify(user, null, 2));

  console.log('\n✅ Done!');
}

main().catch(console.error);

