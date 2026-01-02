import pingpong from '@pingpong-js/fetch';
import { z } from 'zod';

/**
 * Example: Zod Schema Validation with Event Listeners
 * Validates API responses against Zod schemas automatically
 * 
 * Install: npm install zod
 */

// ═══════════════════════════════════════════════════════════════
// Define Zod Schemas
// ═══════════════════════════════════════════════════════════════

const UserSchema = z.object({
  id: z.number(),
  name: z.string(),
  username: z.string(),
  email: z.string().email(),
  phone: z.string(),
  website: z.string(),
  address: z.object({
    street: z.string(),
    suite: z.string(),
    city: z.string(),
    zipcode: z.string(),
  }),
  company: z.object({
    name: z.string(),
    catchPhrase: z.string(),
    bs: z.string(),
  }),
});

const PostSchema = z.object({
  id: z.number(),
  userId: z.number(),
  title: z.string().min(1),
  body: z.string().min(1),
});

const PostsArraySchema = z.array(PostSchema);

// ═══════════════════════════════════════════════════════════════
// Zod Validation Plugin
// ═══════════════════════════════════════════════════════════════

/**
 * Creates a response listener that validates response.data against a Zod schema
 * @param {z.ZodSchema} schema - Zod schema to validate against
 * @param {Object} options - Options
 * @param {boolean} options.strict - Throw error on validation failure (default: true)
 * @param {Function} options.onError - Custom error handler
 */
function withZodValidation(schema, options = {}) {
  const { strict = true, onError } = options;
  
  return (response) => {
    // Only validate successful JSON responses
    if (!response.ok() || response.data === null) {
      return response;
    }

    const result = schema.safeParse(response.data);
    
    if (!result.success) {
      const errorMessage = result.error.issues
        .map(issue => `${issue.path.join('.')}: ${issue.message}`)
        .join(', ');
      
      console.error('❌ Zod validation failed:', errorMessage);
      
      if (onError) {
        onError(result.error, response);
      }
      
      if (strict) {
        throw new Error(`Response validation failed: ${errorMessage}`);
      }
    } else {
      console.log('✅ Zod validation passed');
    }
    
    return response;
  };
}

// ═══════════════════════════════════════════════════════════════
// URL-based Schema Registry
// ═══════════════════════════════════════════════════════════════

/**
 * Creates a listener that validates responses based on URL patterns
 * @param {Map<RegExp, z.ZodSchema>} schemaMap - Map of URL patterns to schemas
 */
function withSchemaRegistry(schemaMap) {
  return (response) => {
    if (!response.ok() || response.data === null) {
      return response;
    }

    // Find matching schema for this URL
    for (const [pattern, schema] of schemaMap) {
      if (pattern.test(response.raw().url || '')) {
        const result = schema.safeParse(response.data);
        
        if (!result.success) {
          console.error(`❌ Schema validation failed for ${pattern}:`, result.error.message);
          throw new Error(`Response validation failed: ${result.error.message}`);
        }
        
        console.log(`✅ Schema validation passed for ${pattern}`);
        break;
      }
    }
    
    return response;
  };
}

// ═══════════════════════════════════════════════════════════════
// Examples
// ═══════════════════════════════════════════════════════════════

async function main() {
  console.log('🏓 pingpong-fetch - Zod Validation Example\n');

  // ─────────────────────────────────────────────────────────────
  // Example 1: Simple validation with schema
  // ─────────────────────────────────────────────────────────────
  console.log('═'.repeat(60));
  console.log('Example 1: Validate single user response\n');

  const api = pingpong.create({ baseURL: 'https://jsonplaceholder.typicode.com' });
  
  // Add Zod validation for this example
  const unsubValidation = api.onResponse(withZodValidation(UserSchema));

  try {
    const user = await api.get('/users/1');
    console.log(`User: ${user.data.name} (${user.data.email})\n`);
  } catch (error) {
    console.error('Validation error:', error.message);
  }

  unsubValidation();

  // ─────────────────────────────────────────────────────────────
  // Example 2: Validate array of items
  // ─────────────────────────────────────────────────────────────
  console.log('═'.repeat(60));
  console.log('Example 2: Validate array of posts\n');

  const unsubArrayValidation = api.onResponse(withZodValidation(PostsArraySchema));

  try {
    const posts = await api.get('/posts', { params: { _limit: 3 } });
    console.log(`Fetched ${posts.data.length} posts:`);
    posts.data.forEach(post => console.log(`  - ${post.title.substring(0, 40)}...`));
    console.log();
  } catch (error) {
    console.error('Validation error:', error.message);
  }

  unsubArrayValidation();

  // ─────────────────────────────────────────────────────────────
  // Example 3: Non-strict validation (warn but don't throw)
  // ─────────────────────────────────────────────────────────────
  console.log('═'.repeat(60));
  console.log('Example 3: Non-strict validation (warning only)\n');

  // Schema that will fail (expecting different structure)
  const StrictSchema = z.object({
    id: z.number(),
    name: z.string(),
    nonExistentField: z.string(), // This will fail
  });

  const unsubWarn = api.onResponse(withZodValidation(StrictSchema, { 
    strict: false,
    onError: (error) => {
      console.log('   Custom error handler called');
    }
  }));

  try {
    const user = await api.get('/users/1');
    console.log(`Request succeeded despite validation failure`);
    console.log(`User: ${user.data.name}\n`);
  } catch (error) {
    console.error('Should not reach here in non-strict mode');
  }

  unsubWarn();

  // ─────────────────────────────────────────────────────────────
  // Example 4: Schema registry (URL-based validation)
  // ─────────────────────────────────────────────────────────────
  console.log('═'.repeat(60));
  console.log('Example 4: URL-based schema registry\n');

  // Track last URL via request listener
  let lastUrl = '';
  const unsubUrlTracker = api.onRequest(req => {
    lastUrl = req.url;
    return req;
  });

  const schemaRegistry = new Map([
    [/\/users\/\d+$/, UserSchema],
    [/\/posts\/\d+$/, PostSchema],
    [/\/posts(\?|$)/, PostsArraySchema],
  ]);

  /**
   * Schema registry validator - validates based on URL pattern
   */
  function withSchemaRegistry(schemaMap) {
    return (response) => {
      if (!response.ok() || response.data === null) {
        return response;
      }

      // Find matching schema for this URL
      for (const [pattern, schema] of schemaMap) {
        if (pattern.test(lastUrl)) {
          const result = schema.safeParse(response.data);
          
          if (!result.success) {
            console.error(`❌ Schema validation failed for ${pattern}:`, result.error.message);
            throw new Error(`Response validation failed: ${result.error.message}`);
          }
          
          console.log(`✅ Schema validation passed for ${pattern}`);
          break;
        }
      }
      
      return response;
    };
  }

  const unsubRegistry = api.onResponse(withSchemaRegistry(schemaRegistry));

  try {
    // This will use UserSchema
    console.log('Fetching user...');
    const user = await api.get('/users/2');
    console.log(`User: ${user.data.name}\n`);

    // This will use PostSchema  
    console.log('Fetching post...');
    const post = await api.get('/posts/1');
    console.log(`Post: ${post.data.title.substring(0, 40)}...\n`);
  } catch (error) {
    console.error('Validation error:', error.message);
  }

  unsubRegistry();
  unsubUrlTracker();

  // ─────────────────────────────────────────────────────────────
  // Example 5: Transform data with Zod
  // ─────────────────────────────────────────────────────────────
  console.log('═'.repeat(60));
  console.log('Example 5: Transform data with Zod\n');

  // Schema with transformations
  const TransformSchema = z.object({
    id: z.number(),
    name: z.string(),
    email: z.string().email().toLowerCase(), // Transform to lowercase
    username: z.string().transform(u => `@${u}`), // Add @ prefix
  });

  const transformedResult = TransformSchema.parse({
    id: 1,
    name: 'John Doe',
    email: 'JOHN@EXAMPLE.COM',
    username: 'johndoe',
  });

  console.log('Transformed data:', transformedResult);
  console.log();

  console.log('✅ All examples completed!');
}

main().catch(console.error);
