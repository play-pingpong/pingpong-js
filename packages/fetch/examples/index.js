#!/usr/bin/env node

/**
 * 🏓 PingPong Fetch - All Examples Runner
 * 
 * This script runs all examples sequentially to demonstrate
 * all features of pingpong-fetch in a single execution.
 * 
 * Usage: node examples/index.js
 */

import { HttpClient } from '../dist/index.js';

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  blue: '\x1b[34m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
};

const log = {
  section: (title) => console.log(`\n${colors.bright}${colors.blue}━━━ ${title} ━━━${colors.reset}\n`),
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.cyan}ℹ️  ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  result: (msg) => console.log(`   ${colors.yellow}→${colors.reset} ${msg}`),
};

// Delay helper
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Main runner
async function runAllExamples() {
  console.log(`${colors.bright}${colors.cyan}
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║          🏓 PingPong Fetch - All Examples Runner          ║
║                                                           ║
║          Running all examples sequentially...             ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
${colors.reset}`);

  let successCount = 0;
  let failCount = 0;
  const startTime = Date.now();

  // ==================== BASIC REQUESTS ====================
  
  try {
    log.section('1. Basic GET Request');
    const client = new HttpClient();
    const response = await client.send({
      url: 'https://api.mockly.codes/users/1',
      method: 'GET',
    });
    log.success('GET request successful');
    log.result(`Status: ${response.status}`);
    log.result(`User: ${response.json().name}`);
    successCount++;
  } catch (error) {
    log.error(`Basic GET failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  try {
    log.section('2. POST JSON Request');
    const client = new HttpClient();
    const response = await client.send({
      url: 'https://api.mockly.codes/users',
      method: 'POST',
      body: JSON.stringify({ name: 'Alice', email: 'alice@example.com' }),
      headers: { 'Content-Type': 'application/json' },
    });
    log.success('POST request successful');
    log.result(`Status: ${response.status}`);
    successCount++;
  } catch (error) {
    log.error(`POST JSON failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  try {
    log.section('3. Custom Headers & Authentication');
    const client = new HttpClient();
    const response = await client.send({
      url: 'https://api.mockly.codes/users/1',
      method: 'GET',
      headers: {
        'Authorization': 'Bearer fake-token-12345',
        'X-Custom-Header': 'pingpong-fetch',
        'User-Agent': 'PingPong-Fetch/1.0.0',
      },
    });
    log.success('Request with custom headers successful');
    log.result(`Status: ${response.status}`);
    successCount++;
  } catch (error) {
    log.error(`Headers/Auth failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  // ==================== RESPONSE METHODS ====================

  try {
    log.section('4. Response JSON Parsing');
    const client = new HttpClient();
    const response = await client.send({
      url: 'https://api.mockly.codes/users/1',
      method: 'GET',
    });
    const data = response.json();
    log.success('JSON parsing successful');
    log.result(`User ID: ${data.id}`);
    log.result(`User Name: ${data.name}`);
    log.result(`User Email: ${data.email}`);
    successCount++;
  } catch (error) {
    log.error(`Response JSON failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  try {
    log.section('5. Response Text');
    const client = new HttpClient();
    const response = await client.send({
      url: 'https://api.mockly.codes/users/1',
      method: 'GET',
    });
    const text = response.text();
    log.success('Text response retrieved');
    log.result(`Text length: ${text.length} characters`);
    successCount++;
  } catch (error) {
    log.error(`Response Text failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  try {
    log.section('6. Response Methods (ok, isError, redirected)');
    const client = new HttpClient();
    const response = await client.send({
      url: 'https://api.mockly.codes/users/1',
      method: 'GET',
    });
    log.success('Response methods available');
    log.result(`ok(): ${response.ok()}`);
    log.result(`isError(): ${response.isError()}`);
    log.result(`redirected(): ${response.redirected()}`);
    log.result(`statusText: ${response.statusText}`);
    successCount++;
  } catch (error) {
    log.error(`Response Methods failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  try {
    log.section('7. Raw Response Object');
    const client = new HttpClient();
    const response = await client.send({
      url: 'https://api.mockly.codes/users/1',
      method: 'GET',
    });
    log.success('Raw response accessed');
    log.result(`Status: ${response.status}`);
    log.result(`Headers: ${Object.keys(response.headers).length} headers`);
    log.result(`Body type: ${typeof response.body}`);
    successCount++;
  } catch (error) {
    log.error(`Raw Response failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  // ==================== CONVENIENCE METHODS ====================

  try {
    log.section('8. Convenience Methods (GET, POST, PUT, PATCH, DELETE)');
    const client = new HttpClient();
    
    const get = await client.get('https://api.mockly.codes/users/1');
    log.result(`GET: ${get.status}`);
    
    const post = await client.post('https://api.mockly.codes/users', { name: 'Bob' });
    log.result(`POST: ${post.status}`);
    
    const put = await client.put('https://api.mockly.codes/users/1', { name: 'Charlie' });
    log.result(`PUT: ${put.status}`);
    
    const patch = await client.patch('https://api.mockly.codes/users/1', { email: 'new@example.com' });
    log.result(`PATCH: ${patch.status}`);
    
    const del = await client.delete('https://api.mockly.codes/users/1');
    log.result(`DELETE: ${del.status}`);
    
    log.success('All convenience methods working');
    successCount++;
  } catch (error) {
    log.error(`Convenience Methods failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  try {
    log.section('9. Base URL Configuration');
    const client = new HttpClient({
      baseURL: 'https://api.mockly.codes',
    });
    const response = await client.get('/users/1');
    log.success('Base URL working');
    log.result(`Request URL: ${response.url}`);
    log.result(`Status: ${response.status}`);
    successCount++;
  } catch (error) {
    log.error(`Base URL failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  // ==================== ERROR HANDLING ====================

  try {
    log.section('10. Error Handling');
    const client = new HttpClient();
    
    // Test 404 error
    const response = await client.get('https://api.mockly.codes/nonexistent-endpoint');
    if (response.isError()) {
      log.success('Error detected correctly');
      log.result(`Status: ${response.status}`);
      log.result(`ok(): ${response.ok()}`);
      log.result(`isError(): ${response.isError()}`);
    }
    successCount++;
  } catch (error) {
    log.error(`Error Handling failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  try {
    log.section('11. Custom Status Validation');
    const client = new HttpClient({
      validateStatus: (status) => status >= 200 && status < 500,
    });
    const response = await client.get('https://api.mockly.codes/nonexistent');
    log.success('Custom validation working');
    log.result(`Status: ${response.status} (not throwing error)`);
    successCount++;
  } catch (error) {
    log.error(`Status Validation failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  // ==================== ADVANCED FEATURES ====================

  try {
    log.section('12. Retry Logic with Exponential Backoff');
    const client = new HttpClient({
      retry: 2,
      retryDelay: 500,
    });
    const response = await client.get('https://api.mockly.codes/users/1');
    log.success('Retry logic configured');
    log.result(`Max retries: 2`);
    log.result(`Retry delay: 500ms`);
    log.result(`Status: ${response.status}`);
    successCount++;
  } catch (error) {
    log.error(`Retry Logic failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  try {
    log.section('13. Request Timeout');
    const client = new HttpClient({
      timeout: 5000,
    });
    const response = await client.get('https://api.mockly.codes/users/1');
    log.success('Timeout configured');
    log.result(`Timeout: 5000ms`);
    log.result(`Status: ${response.status}`);
    successCount++;
  } catch (error) {
    log.error(`Timeout failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  try {
    log.section('14. Abort Signal');
    const controller = new AbortController();
    const client = new HttpClient({ baseURL: 'https://api.mockly.codes' });
    
    // Abort during delayed request
    const start = Date.now();
    const promise = client.get('/products?delay=2000&limit=1', { signal: controller.signal });
    
    setTimeout(() => controller.abort(), 200);
    
    const response = await promise;
    const elapsed = Date.now() - start;
    
    if (response.status === 0 && response.statusText === 'Cancelled' && elapsed < 500) {
      log.success('Request cancelled successfully');
      log.result(`Aborted after ${elapsed}ms (not 2000ms)`);
      log.result(`Status: ${response.status} ${response.statusText}`);
      successCount++;
    } else {
      log.error('Abort signal not working properly');
      failCount++;
    }
  } catch (error) {
    log.error(`Abort Signal failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  try {
    log.section('15. Credentials Control (Browser only)');
    const client = new HttpClient({
      baseURL: 'https://api.mockly.codes',
      credentials: 'include'  // Send cookies with all requests
    });
    
    const response = await client.get('/users/me');
    log.success('Credentials option configured');
    log.result(`Status: ${response.status}`);
    log.result(`Credentials: 'include' (sends cookies)`);
    log.info('Note: This option only works in browsers');
    successCount++;
  } catch (error) {
    log.error(`Credentials example failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  try {
    log.section('16. Redirect Handling');
    const client = new HttpClient({
      redirect: 'follow',
      maxRedirects: 5,
    });
    const response = await client.get('https://api.mockly.codes/users/1');
    log.success('Redirect configuration working');
    log.result(`Max redirects: 5`);
    log.result(`Redirected: ${response.redirected()}`);
    successCount++;
  } catch (error) {
    log.error(`Redirect Handling failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  // ==================== ENVIRONMENT DETECTION ====================

  try {
    log.section('17. Environment Detection');
    const client = new HttpClient();
    log.success('Client created successfully');
    
    // Detect environment
    const isNode = typeof process !== 'undefined' && process.versions && process.versions.node;
    const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
    
    log.result(`Environment: ${isNode ? 'Node.js' : isBrowser ? 'Browser' : 'Unknown'}`);
    log.result(`Auto-detection: ${isNode ? 'Using undici' : 'Using native fetch'}`);
    successCount++;
  } catch (error) {
    log.error(`Environment Detection failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  // ==================== MOCKLY API FEATURES ====================

  try {
    log.section('18. Mockly API - Pagination');
    const client = new HttpClient({ baseURL: 'https://api.mockly.codes' });
    const response = await client.get('/products?page=1&limit=5');
    const data = response.json();
    log.success('Pagination working');
    log.result(`Page: 1, Limit: 5`);
    log.result(`Products retrieved: ${data.data.length}`);
    successCount++;
  } catch (error) {
    log.error(`Pagination failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  try {
    log.section('19. Mockly API - Sorting & Filtering');
    const client = new HttpClient({ baseURL: 'https://api.mockly.codes' });
    const response = await client.get('/products?sort=price&order=asc&limit=3');
    const data = response.json();
    log.success('Sorting working');
    log.result(`Sorted by: price (ascending)`);
    log.result(`Prices: ${data.data.map(p => p.price).join(', ')}`);
    successCount++;
  } catch (error) {
    log.error(`Sorting failed: ${error.message}`);
    failCount++;
  }

  await delay(300);

  try {
    log.section('20. Mockly API - Delay Simulation');
    const client = new HttpClient({ baseURL: 'https://api.mockly.codes' });
    const start = Date.now();
    const response = await client.get('/products?delay=500&limit=1');
    const elapsed = Date.now() - start;
    log.success('Delay simulation working');
    log.result(`Requested delay: 500ms`);
    log.result(`Actual time: ${elapsed}ms`);
    successCount++;
  } catch (error) {
    log.error(`Delay Simulation failed: ${error.message}`);
    failCount++;
  }

  // ==================== SUMMARY ====================

  const totalTime = Date.now() - startTime;
  const totalTests = successCount + failCount;

  console.log(`\n${colors.bright}${colors.cyan}
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║                      📊 SUMMARY                           ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
${colors.reset}`);

  log.info(`Total Tests: ${totalTests}`);
  log.success(`Passed: ${successCount}`);
  if (failCount > 0) {
    log.error(`Failed: ${failCount}`);
  }
  log.info(`Total Time: ${(totalTime / 1000).toFixed(2)}s`);
  
  if (failCount === 0) {
    console.log(`\n${colors.bright}${colors.green}✨ All examples completed successfully! ✨${colors.reset}\n`);
  } else {
    console.log(`\n${colors.bright}${colors.yellow}⚠️  Some examples failed. Check output above.${colors.reset}\n`);
  }

  process.exit(failCount > 0 ? 1 : 0);
}

// Run all examples
runAllExamples().catch((error) => {
  console.error(`\n${colors.red}Fatal error:${colors.reset}`, error);
  process.exit(1);
});
