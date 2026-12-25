/**
 * pingpong-core
 * Core utilities and types for PingPong ecosystem
 */

// Export core types (collections, environments, assertions, load testing)
export * from './types.js';

// Export testing utilities
export { VariableResolver } from './utils/variableResolver.js';
export { CookieJar } from './utils/cookieJar.js';
export { JSONPath } from './utils/jsonPath.js';
export { AssertionEngine } from './utils/assertions.js';
export { LoadTester } from './utils/loadTester.js';

// PingPong project format (see /format in the repository)
export { readProject, readWorkspace, updateFile } from './format/project.js';
export type * from './format/project.js';
export { runSuite, startRun } from './format/run.js';
export type * from './format/run.js';
export { FormatError, parseResponse, readValue } from './format/values.js';
export type { ProjectAssertion } from './format/assertions.js';
