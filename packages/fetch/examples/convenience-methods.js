import { HttpClient } from '@pingpong/fetch';

// Example: Convenience Methods
// Description: Use .get(), .post(), .put(), .patch(), .delete()

async function main() {
  console.log('🏓 @pingpong/fetch - Convenience Methods Example\n');

  const client = new HttpClient();
  const baseUrl = 'https://api.mockly.codes/users';

  // GET request
  console.log('📝 GET request...');
  let response = await client.get(`${baseUrl}/1`);
  console.log(`GET: ${response.status}`);

  // POST request
  console.log('📝 POST request...');
  response = await client.post(baseUrl, {
    name: 'Alice',
    email: 'alice@example.com'
  });
  console.log(`POST: ${response.status}`);
  const newUser = response.json();
  console.log(`Created: ${JSON.stringify(newUser)}`);

  // PUT request (replace)
  console.log('📝 PUT request...');
  response = await client.put(`${baseUrl}/1`, {
    name: 'Bob',
    email: 'bob@example.com'
  });
  console.log(`PUT: ${response.status}`);

  // PATCH request (partial update)
  console.log('📝 PATCH request...');
  response = await client.patch(`${baseUrl}/1`, {
    name: 'Charlie'
  });
  console.log(`PATCH: ${response.status}`);

  // DELETE request
  console.log('📝 DELETE request...');
  response = await client.delete(`${baseUrl}/1`);
  console.log(`DELETE: ${response.status}`);

  // HEAD request (get headers only)
  console.log('📝 HEAD request...');
  response = await client.head(baseUrl);
  console.log(`HEAD: ${response.status}`);
  console.log(`Headers: ${JSON.stringify(response.getHeaders())}`);

  console.log('\n✅ Done!');
}

main().catch(console.error);

