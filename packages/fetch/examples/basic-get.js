import pingpong from '@pingpong-js/fetch';

// Example: Basic GET Request
// Description: Simple GET request to retrieve data with auto-parsed JSON

async function main() {
  console.log('🏓 pingpong-fetch - Basic GET Request Example\n');

  // Simple GET request - JSON is auto-parsed! (Axios-style)
  console.log('📝 Fetching user data...');
  const response = await pingpong.get('https://api.mockly.codes/users/1');

  console.log(`Status: ${response.status}`);
  console.log(`Status Text: ${response.statusText}`);
  console.log(`Response Time: ${response.time}ms`);
  console.log(`Response Size: ${response.size} bytes`);

  // NEW: Access auto-parsed JSON directly via response.data
  console.log('\n📊 User Data (via response.data):');
  console.log(JSON.stringify(response.data, null, 2));

  // Legacy .json() method still works
  const user = response.json();
  console.log('\n📊 User Data (via .json() method):');
  console.log(JSON.stringify(user, null, 2));

  console.log('\n✅ Done!');
}

main().catch(console.error);

