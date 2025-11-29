import { HttpClient } from '@pingpong/fetch';

// Example: Get Response as Text
// Description: Use .text() method for text/html responses

async function main() {
  console.log('🏓 @pingpong/fetch - Text Response Example\n');

  const client = new HttpClient();

  // Fetch HTML or text
  console.log('📝 Fetching text response...');
  const response = await client.get('https://api.mockly.codes/html');

  console.log(`Status: ${response.status}`);
  console.log(`Content-Type: ${response.headers['content-type']}`);
  console.log(`Response Size: ${response.size} bytes`);

  // Get as text
  const text = response.text();
  console.log(`\nResponse text (first 200 chars):\n${text.substring(0, 200)}...`);

  // All response methods available
  console.log('\n📖 Available response methods:');
  console.log('  • .json() - Parse as JSON');
  console.log('  • .text() - Get as text');
  console.log('  • .raw() - Get raw response object');
  console.log('  • .ok() - Check if success');
  console.log('  • .isError() - Check if error');
  console.log('  • .redirected() - Check if redirected');
  console.log('  • .getHeaders() - Get headers');

  console.log('\n✅ Done!');
}

main().catch(console.error);

