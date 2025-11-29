import { HttpClient } from '@pingpong/fetch';

// Example: Parse JSON Response
// Description: Use .json() method to parse response

async function main() {
  console.log('🏓 @pingpong/fetch - JSON Response Example\n');

  const client = new HttpClient();

  // Fetch user data
  console.log('📝 Fetching users...');
  const response = await client.get('https://api.mockly.codes/users');

  // Parse as JSON
  const users = response.json();

  console.log(`Status: ${response.status}`);
  console.log(`Content-Type: ${response.headers['content-type']}`);
  console.log(`Users count: ${users.length || Object.keys(users).length}`);

  console.log('\n📊 Parsed JSON Data:');
  console.log(JSON.stringify(users, null, 2));

  // You can also access raw data
  console.log('\n📝 Raw body (first 100 chars):');
  console.log(response.text().substring(0, 100) + '...');

  console.log('\n✅ Done!');
}

main().catch(console.error);

