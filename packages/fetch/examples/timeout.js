import pingpong from '@pingpong-js/fetch';

// Example: Timeouts
// Description: The time counts for the whole answer. Without one there is no limit.

async function main() {
  const client = pingpong.create({ baseURL: 'https://api.lemock.dev', timeout: 5000 });
  const quick = await client.get('/users/1');
  console.log('In time:', quick.status, `${quick.time} ms`);

  // A request can have its own. It doesn't throw: the response has the status 0 and says why.
  const slow = await client.get('/users?delay=5000', { timeout: 300 });
  console.log('Too slow:', slow.status, slow.statusText, slow.error.message);
}

main().catch(console.error);
