import { HttpClient, proxyFetch } from '@pingpong-js/fetch/node';

// Example: Proxy (Node only)
// Description: Send requests through an HTTP proxy. Browsers use the proxy of the system instead.
// Run it with your proxy: PROXY=http://user:password@localhost:8888 node examples/proxy.js

async function main() {
  const client = new HttpClient({ fetch: proxyFetch(process.env.PROXY ?? 'http://localhost:8888'), timeout: 5000 });
  const response = await client.get('https://api.lemock.dev/users/1');
  if (response.status === 0) console.log('There is no answer. Is the proxy running?', response.error.message);
  else console.log('Status:', response.status);
}

main().catch(console.error);
