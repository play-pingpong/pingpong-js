import { HttpClient } from '@pingpong/fetch';

// Example: Access Raw Response Object
// Description: Use .raw() to get the base response object

async function main() {
  console.log('🏓 @pingpong/fetch - Raw Response Example\n');

  const client = new HttpClient();

  console.log('📝 Fetching and inspecting raw response...');
  const response = await client.get('https://api.mockly.codes/users/1');

  // Get raw object (base response)
  const raw = response.raw();

  console.log('Raw Response Object:');
  console.log(`  status: ${raw.status}`);
  console.log(`  statusText: ${raw.statusText}`);
  console.log(`  time: ${raw.time}ms`);
  console.log(`  size: ${raw.size} bytes`);

  console.log('\nRaw Headers:');
  console.log(JSON.stringify(raw.headers, null, 2));

  console.log('\nRaw Body (first 200 chars):');
  console.log(raw.body.substring(0, 200) + '...');

  // Enhanced response still has all methods
  console.log('\n📝 Enhanced methods still available on response:');
  console.log(`  .json(): ${typeof response.json()}`);
  console.log(`  .text(): ${typeof response.text()}`);
  console.log(`  .ok(): ${response.ok()}`);

  console.log('\n✅ Done!');
}

main().catch(console.error);

