import { HttpClient } from '@pingpong/fetch';

// Example: Error Handling
// Description: Handle errors gracefully

async function main() {
  console.log('🏓 @pingpong/fetch - Error Handling Example\n');

  const client = new HttpClient({ timeout: 5000 });

  // Try-catch for network errors
  console.log('📝 Handling network errors...');
  try {
    const response = await client.get('https://api.mockly.codes/invalid');
    if (!response.ok()) {
      console.log(`Error: ${response.status} ${response.statusText}`);
      console.log(`Body: ${response.text()}`);
    }
  } catch (error) {
    console.error('Network error:', error.message);
  }

  // Check error status
  console.log('\n📝 Checking response errors...');
  let response = await client.get('https://api.mockly.codes/users/99999');
  
  if (response.isError()) {
    console.log(`Error detected: ${response.status}`);
    console.log(`Is error (400+): ${response.isError()}`);
  }

  // Handle timeout
  console.log('\n📝 Handling timeout...');
  const timeoutClient = new HttpClient({ timeout: 100 });
  try {
    response = await timeoutClient.get('https://api.mockly.codes/slow');
  } catch (error) {
    console.log('Request timed out (expected)');
  }

  // Custom error handling
  console.log('\n📝 Custom error handling...');
  response = await client.post('https://api.mockly.codes/users', {
    name: 'Test'
    // missing email - might cause validation error
  });

  if (!response.ok()) {
    const errorData = response.json();
    console.log('Validation error:', errorData);
  }

  console.log('\n✅ Done!');
}

main().catch(console.error);

