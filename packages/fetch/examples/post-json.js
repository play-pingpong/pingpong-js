import pingpong from '@pingpong-js/fetch';

// Example: POST Request with JSON Body
// Description: Send JSON data and get auto-parsed response

async function main() {
  console.log('🏓 pingpong-fetch - POST with JSON Example\n');

  // POST request with JSON body - response is auto-parsed!
  console.log('📝 Creating new user...');
  const response = await pingpong.post('https://api.mockly.codes/users', {
    name: 'John Doe',
    email: 'john@example.com',
    age: 30
  });

  console.log(`Status: ${response.status}`);
  console.log(`Status Text: ${response.statusText}`);

  // Check if request was successful
  if (response.ok()) {
    console.log('✅ User created successfully!');
    // NEW: Access auto-parsed response directly via response.data
    console.log('Created user (via response.data):', response.data);
    
    // Legacy .json() method still works
    const user = response.json();
    console.log('Created user (via .json()):', user);
  } else {
    console.log('❌ Error creating user');
  }

  console.log('\n✅ Done!');
}

main().catch(console.error);

