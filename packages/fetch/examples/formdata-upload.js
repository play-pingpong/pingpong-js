import pingpong from '@pingpong-js/fetch';

// Example: Upload files
// Description: Forms and files go out as they are, with the right Content-Type. FormData and Blob are built into Node and browsers.
// In Node 20 and newer, `await openAsBlob('photo.png')` from 'node:fs' gives a file on disk. In a browser, use `input.files[0]`.

async function main() {
  const form = new FormData();
  form.set('title', 'My document');
  form.append('files', new Blob(['The first file'], { type: 'text/plain' }), 'first.txt');
  form.append('files', new Blob(['The second file'], { type: 'text/plain' }), 'second.txt');

  // Don't set a Content-Type here: it needs the boundary between the fields, which only the platform knows
  const response = await pingpong.post('https://httpbin.org/post', form, { headers: { 'X-Custom-Header': 'value' }, timeout: 15000 });
  if (!response.ok()) return console.error('The upload failed:', response.status, response.error?.message);
  console.log('Fields:', response.data.form);
  console.log('Files:', response.data.files);
  console.log('Content-Type:', response.data.headers['Content-Type']);
}

main().catch(console.error);
