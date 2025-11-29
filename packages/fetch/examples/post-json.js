import { HttpClient } from '@pingpong/fetch';

// Example: POST Request with JSON Body
// Description: Send JSON data and handle response

async function main() {
  console.log('🏓 @pingpong/fetch - POST with JSON Example\n');

  // Create a client
  const client = new HttpClient({ timeout: 5000 });

  // POST request with JSON body
  console.log('📝 Creating new user...');
  const response = await client.post('https://api.mockly.codes/users', {
    name: 'John Doe',
    email: 'john@example.com',
    age: 30
  });

  console.log(`Status: ${response.status}`);
  console.log(`Status Text: ${response.statusText}`);

  // Check if request was successful
  if (response.ok()) {
    console.log('✅ User created successfully!');
    const user = response.json();
    console.log('Created user:', user);
  } else {
    console.log('❌ Error creating user');
  }

  console.log('\n✅ Done!');
}

main().catch(console.error);

