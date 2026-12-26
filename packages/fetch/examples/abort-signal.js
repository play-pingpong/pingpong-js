import pingpong from '@pingpong-js/fetch';

// Example: Cancel requests
// Description: One AbortController can cancel many requests

async function main() {
  const controller = new AbortController();
  pingpong.onAbort((request) => console.log('Cancelled:', request.url));

  const requests = [1, 2, 3].map((id) => pingpong.get(`https://api.lemock.dev/users/${id}?delay=5000`, { signal: controller.signal }));
  setTimeout(() => controller.abort(), 200);

  // Nothing is thrown, also not when you cancel
  for (const response of await Promise.all(requests)) console.log(response.status, response.statusText);
}

main().catch(console.error);
