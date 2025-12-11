import { HttpClient } from '@pingpong/fetch';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log('🏓 @pingpong/fetch - FormData Upload Example\n');

  const client = new HttpClient({
    timeout: 30000,
  });

  // Example 1: File upload with FormData (Node.js)
  try {
    console.log('📝 Example 1: Upload file with FormData...');
    
    // Create FormData with file and additional fields
    const FormData = (await import('form-data')).default;
    const form = new FormData();
    
    // Add form fields
    form.append('title', 'My Document');
    form.append('description', 'This is a test document upload');
    
    // Add a file (example: create a temporary file)
    // In Node.js, you'd typically read an existing file:
    const filePath = path.join(__dirname, 'example.txt');
    
    // Create example file if it doesn't exist
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, 'This is example file content for upload');
    }
    
    const fileStream = fs.createReadStream(filePath);
    form.append('file', fileStream, 'example.txt');
    
    // FormData automatically sets Content-Type header with boundary
    // No need to manually set Content-Type: application/json
    // The Content-Type will be: multipart/form-data; boundary=...
    
    const response = await client.post('https://httpbin.org/post', form);
    
    console.log(`Status: ${response.status}`);
    console.log(`Headers: ${JSON.stringify(response.getHeaders())}`);
    
    // Note: The response shows that FormData was properly sent with multipart headers
    console.log('✅ FormData uploaded successfully\n');
  } catch (error) {
    console.error('❌ FormData upload failed:', error.message);
  }

  // Example 2: Multiple files with FormData
  try {
    console.log('📝 Example 2: Upload multiple files with FormData...');
    
    const FormData = (await import('form-data')).default;
    const form = new FormData();
    
    // Add metadata
    form.append('userId', '12345');
    form.append('uploadType', 'batch');
    
    // Add multiple files
    for (let i = 1; i <= 2; i++) {
      const fileName = `file${i}.txt`;
      const filePath = path.join(__dirname, fileName);
      
      if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, `Content of file ${i}`);
      }
      
      const fileStream = fs.createReadStream(filePath);
      form.append('files', fileStream, fileName);
    }
    
    const response = await client.post('https://httpbin.org/post', form);
    
    console.log(`Status: ${response.status}`);
    console.log('✅ Multiple files uploaded successfully\n');
  } catch (error) {
    console.error('❌ Multiple file upload failed:', error.message);
  }

  // Example 3: Browser FormData (for reference)
  // In browser environment, use native FormData:
  /*
  const form = new FormData();
  form.append('title', 'My Document');
  form.append('file', fileInputElement.files[0]); // From HTML file input
  
  const response = await client.post('https://api.example.com/upload', form);
  // Browser's fetch automatically handles FormData and sets correct headers
  */
  
  console.log('📝 Browser FormData Example (for reference):\n');
  console.log(`
    const form = new FormData();
    form.append('title', 'My Document');
    form.append('file', fileInputElement.files[0]);
    
    // FormData is automatically converted to multipart/form-data
    const response = await client.post('/upload', form);
    
    Note: In browser, FormData is handled natively by fetch API
    The HttpClient automatically supports both Node.js form-data and browser FormData
  `);

  // Example 4: Using send() method with FormData for advanced control
  try {
    console.log('📝 Example 4: Using send() method with FormData...\n');
    
    const FormData = (await import('form-data')).default;
    const form = new FormData();
    form.append('data', 'test');
    
    const filePath = path.join(__dirname, 'test.txt');
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, 'Test content');
    }
    
    const fileStream = fs.createReadStream(filePath);
    form.append('attachment', fileStream, 'test.txt');
    
    // Use send() for more control over the request
    const response = await client.send({
      method: 'POST',
      url: 'https://httpbin.org/post',
      body: form,
      // Note: Don't manually set Content-Type
      // FormData handles it automatically
    });
    
    console.log(`Status: ${response.status}`);
    console.log('✅ FormData sent via send() method\n');
  } catch (error) {
    console.error('❌ send() with FormData failed:', error.message);
  }

  // Example 5: File upload with custom headers (other than Content-Type)
  try {
    console.log('📝 Example 5: FormData with custom headers...\n');
    
    const FormData = (await import('form-data')).default;
    const form = new FormData();
    form.append('name', 'John Doe');
    
    const filePath = path.join(__dirname, 'profile.txt');
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, 'User profile data');
    }
    
    const fileStream = fs.createReadStream(filePath);
    form.append('profile', fileStream, 'profile.txt');
    
    const response = await client.post('https://httpbin.org/post', form, {
      headers: {
        'Authorization': 'Bearer token123',
        'X-Custom-Header': 'value',
        // Don't manually set Content-Type - let FormData handle it
      }
    });
    
    console.log(`Status: ${response.status}`);
    console.log('✅ FormData with custom headers uploaded\n');
  } catch (error) {
    console.error('❌ FormData with headers failed:', error.message);
  }

  console.log('\n📚 Summary:');
  console.log('• FormData automatically sets correct multipart/form-data headers');
  console.log('• Works in both Node.js (form-data package) and Browser (native FormData)');
  console.log('• Don\'t manually set Content-Type when using FormData');
  console.log('• Use with .post(), .put(), .patch() convenience methods');
  console.log('• Or use .send() method for more control\n');
  
  console.log('✅ All examples completed!');
}

main().catch(console.error);
