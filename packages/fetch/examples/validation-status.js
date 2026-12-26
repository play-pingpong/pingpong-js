import pingpong from '@pingpong-js/fetch';

// Example: Decide which status is right
// Description: `validateStatus` says which answers are sent again, and `ok()` is true for 2xx

async function main() {
  const client = pingpong.create({ baseURL: 'https://api.lemock.dev', retries: 2, retryDelay: 100 });
  client.onRetry((attempt, request, response) => console.log(`Try ${attempt} gave ${response.status}, once more`));

  // By default only 429, 5xx and no answer are sent again
  console.log('404 is final:', (await client.get('/nonexistent')).status);
  const insisted = await client.get('/nonexistent', { validateStatus: (status) => status < 400 });
  console.log('404 is wrong here:', insisted.status, insisted.ok());
}

main().catch(console.error);
