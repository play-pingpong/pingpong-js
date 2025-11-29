import { HttpClient } from '@pingpong/fetch';

// Example: Chainable Response Methods
// Description: Use methods to check response status

async function main() {
  console.log('🏓 @pingpong/fetch - Response Methods Example\n');

  const client = new HttpClient();

  // Successful request
  console.log('📝 Testing successful request...');
  const successResponse = await client.get('https://api.mockly.codes/users/1');

  console.log(`Status: ${successResponse.status}`);
  console.log(`ok(): ${successResponse.ok()}`); // true for 200-299
  console.log(`isError(): ${successResponse.isError()}`); // true for 400+
  console.log(`redirected(): ${successResponse.redirected()}`); // true for 300-399

  // Error request (404)
  console.log('\n📝 Testing error response...');
  const errorResponse = await client.get('https://api.mockly.codes/users/99999');

  console.log(`Status: ${errorResponse.status}`);
  console.log(`ok(): ${errorResponse.ok()}`);
  console.log(`isError(): ${errorResponse.isError()}`);
  console.log(`redirected(): ${errorResponse.redirected()}`);

  // Get raw response object
  console.log('\n📝 Raw response object:');
  const raw = successResponse.raw();
  console.log('Raw object contains:');
  console.log('  • status');
  console.log('  • statusText');
  console.log('  • headers');
  console.log('  • body');
  console.log('  • time');
  console.log('  • size');

  console.log('\n✅ Done!');
}

main().catch(console.error);

