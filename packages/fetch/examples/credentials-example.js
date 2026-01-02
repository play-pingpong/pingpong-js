import pingpong from '@pingpong-js/fetch';

// Example: Using credentials option for cookie handling
// Description: Control how cookies are sent with requests

async function main() {
  console.log('🏓 pingpong-fetch - Credentials Option Example\n');

  // Create a client with credentials set to 'include' using pingpong.create()
  // This will send cookies with all requests, even cross-origin
  const client = pingpong.create({
    credentials: 'include'
  });

  console.log('📝 Making request with credentials: "include"');
  console.log('   Cookies will be sent with cross-origin requests\n');

  try {
    const response = await client.get('https://api.mockly.codes/users/1');
    console.log(`Status: ${response.status}`);
    console.log(`Response Time: ${response.time}ms\n`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
  }

  // You can also set credentials per-request
  console.log('📝 Making request with per-request credentials override');
  try {
    const response = await client.get('https://api.mockly.codes/users/1', {
      credentials: 'same-origin' // Override client-level setting
    });
    console.log(`Status: ${response.status}`);
    console.log(`Response Time: ${response.time}ms\n`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
  }

  console.log('✅ Done!');
  console.log('\nCredentials options:');
  console.log('  - "omit": Never send cookies');
  console.log('  - "same-origin": Send cookies only for same-origin requests (default)');
  console.log('  - "include": Always send cookies, even for CORS requests');
}

main().catch(console.error);
