import pingpong from '@pingpong-js/fetch';

// Example: Redirects
// Description: They are followed, unless you say otherwise

async function main() {
  const followed = await pingpong.get('https://lemock.dev/');
  console.log('Followed:', followed.status);

  // In a browser the answer of a redirect can't be read. The status is 0 there, and the statusText `Redirect`.
  const shown = await pingpong.get('https://lemock.dev/', { followRedirects: false });
  console.log('Not followed:', shown.status, 'to', shown.header('location'), shown.redirected());

  // Only in Node
  const limited = await pingpong.get('https://lemock.dev/', { maxRedirects: 0 });
  console.log('Too many:', limited.status, limited.error.message);
}

main().catch(console.error);
