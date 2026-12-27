// The same tests with Zod 3, which the plugin also accepts
import { registerHooks } from 'node:module';

registerHooks({ resolve: (specifier, context, next) => next(specifier === 'zod' ? 'zod3' : specifier, context) });
await import('./zod.test.mjs?zod3');
