# pingpong-fetch Examples

This directory contains practical examples for all pingpong-fetch features. Each file demonstrates a specific use case and feature.

## � Quick Run All Examples

Run all examples in one command to see everything in action:

```bash
cd packages/fetch
node examples/index.js
```

This will execute all 20 examples sequentially with colored output showing:
- ✅ Success/failure status
- 📊 Response details
- ⏱️ Execution time
- 📈 Summary statistics

## �📚 Example Files

### Basic Requests
- **[basic-get.js](./basic-get.js)** - Simple GET request
- **[post-json.js](./post-json.js)** - POST request with JSON
- **[headers-auth.js](./headers-auth.js)** - Custom headers and authentication

### Response Methods
- **[response-json.js](./response-json.js)** - Parse JSON response
- **[response-text.js](./response-text.js)** - Get response as text
- **[response-methods.js](./response-methods.js)** - Chainable methods (.ok(), .isError(), .redirected())
- **[response-raw.js](./response-raw.js)** - Get raw response object

### Convenience Methods
- **[convenience-methods.js](./convenience-methods.js)** - .get(), .post(), .put(), .patch(), .delete()
- **[base-url.js](./base-url.js)** - Base URL configuration

### Error Handling
- **[error-handling.js](./error-handling.js)** - Handle errors gracefully
- **[validation-status.js](./validation-status.js)** - Custom status validation

### Advanced Features
- **[retry-logic.js](./retry-logic.js)** - Automatic retry with exponential backoff
- **[timeout.js](./timeout.js)** - Request and client timeouts
- **[abort-signal.js](./abort-signal.js)** - Cancel requests with AbortSignal
- **[redirect-handling.js](./redirect-handling.js)** - Follow and configure redirects
- **[credentials-example.js](./credentials-example.js)** - Cookie control with credentials (Browser)
- **[proxy.js](./proxy.js)** - HTTP proxy support (Node.js)

### Streaming
- **[stream-response.js](./stream-response.js)** - Stream large responses
- **[stream-upload.js](./stream-upload.js)** - Stream file uploads

### Environment Detection
- **[environment-detection.js](./environment-detection.js)** - Automatic Node.js/Browser detection
- **[browser-fetch.html](./browser-fetch.html)** - Browser usage example

### Event Listeners & Plugins
- **[event-listeners.js](./event-listeners.js)** - onRequest, onResponse, onError, onRetry, onAbort
- **[plugins.js](./plugins.js)** - Using built-in plugins (withAuth, withLogging, etc.)
- **[zod-validation.js](./zod-validation.js)** - Zod schema validation with plugins

## 🚀 Quick Start

### Node.js Example

```bash
# Install dependency
npm install @pingpong-js/fetch

# Run example
node examples/basic-get.js
```

### Browser Example

```html
<script type="module">
  import pingpong from '@pingpong-js/fetch';
  const response = await pingpong.get('https://api.mockly.codes/users/1');
  console.log(response.json());
</script>
```

## 📖 Usage Pattern

All examples follow a consistent pattern:

```javascript
import pingpong from '@pingpong-js/fetch';

// Simple request - just use pingpong!
const response = await pingpong.get('https://api.mockly.codes/users/1');

// Use response methods
console.log(response.status);
console.log(response.json());

// For custom configuration, use pingpong.create()
const api = pingpong.create({
  baseURL: 'https://api.mockly.codes',
  timeout: 5000
});

const users = await api.get('/users');
```

## 🎯 Feature Coverage

| Feature | Example | Difficulty |
|---------|---------|-----------|
| Basic GET | basic-get.js | Beginner |
| POST JSON | post-json.js | Beginner |
| Headers | headers-auth.js | Beginner |
| Response Methods | response-json.js | Beginner |
| Convenience Methods | convenience-methods.js | Intermediate |
| Error Handling | error-handling.js | Intermediate |
| Retry Logic | retry-logic.js | Intermediate |
| Timeout | timeout.js | Intermediate |
| Credentials | credentials-example.js | Intermediate |
| Abort Signal | abort-signal.js | Advanced |
| Streaming | stream-response.js | Advanced |
| Proxy | proxy.js | Advanced |
| Event Listeners | event-listeners.js | Intermediate |
| Built-in Plugins | plugins.js | Intermediate |
| Zod Validation | zod-validation.js | Advanced |

## 💡 Tips

- All examples use `https://api.mockly.codes` as the test API
- Examples work in both Node.js and browsers
- Response methods are chainable
- Retry logic is built-in and configurable
- Use `.ok()` to check if response is successful (status 200-299)

## 📝 Prerequisites

- Node.js 14+ (for Node.js examples)
- Modern browser (for browser examples)
- `pingpong-fetch` installed

## 🔗 See Also

- [PingPong Fetch Documentation](../README.md)
- [API Reference](../README.md#-api-reference)
- [GitHub Repository](https://github.com/0xdps/pingpong-extension)

