import pingpong from '@pingpong-js/fetch';

// Example: Errors
// Description: The server says no, or there is no answer

async function main() {
  const missing = await pingpong.get('https://api.lemock.dev/nonexistent');
  console.log('The server says no:', missing.status, missing.statusText, missing.isError());

  const nobody = await pingpong.get('https://nobody.example.invalid/');
  console.log('No answer:', nobody.status, nobody.statusText, nobody.error.message, nobody.isError());

  // For those who would rather catch errors
  const strict = pingpong.create({ baseURL: 'https://api.lemock.dev' });
  strict.onResponse((response) => {
    if (response.isError()) throw response.error ?? new Error(`Status ${response.status} from ${response.request.url}`);
  });
  try {
    await strict.get('/nonexistent');
  } catch (error) {
    console.log('Caught:', error.message);
  }
}

main().catch(console.error);
