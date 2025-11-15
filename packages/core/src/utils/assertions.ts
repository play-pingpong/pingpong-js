import type { Assertion, HttpResponse } from '../types.js';
import { JSONPath } from './jsonPath.js';

/**
 * Assertion engine for validating HTTP responses
 */
export class AssertionEngine {
  /**
   * Run assertions against a response
   */
  static runAssertions(response: HttpResponse, assertions: string[]): Assertion[] {
    return assertions.map(assertion => this.runAssertion(response, assertion));
  }

  /**
   * Run a single assertion
   */
  static runAssertion(response: HttpResponse, assertion: string): Assertion {
    try {
      const parsed = this.parseAssertion(assertion);
      const result: Assertion = {
        type: parsed.type,
        condition: assertion,
        passed: false,
        message: ''
      };

      switch (parsed.type) {
        case 'status':
          result.passed = this.assertStatus(response, parsed.operator, parsed.value);
          result.actual = response.status;
          result.expected = parsed.value;
          result.message = result.passed 
            ? `Status ${response.status} ${parsed.operator} ${parsed.value}`
            : `Expected status ${parsed.operator} ${parsed.value}, got ${response.status}`;
          break;

        case 'header':
          result.passed = this.assertHeader(response, parsed.header!, parsed.operator, parsed.value);
          result.actual = response.headers[parsed.header!];
          result.expected = parsed.value;
          result.message = result.passed
            ? `Header ${parsed.header} ${parsed.operator} ${parsed.value}`
            : `Expected header ${parsed.header} ${parsed.operator} ${parsed.value}`;
          break;

        case 'body':
          result.passed = this.assertBody(response, parsed.path!, parsed.operator, parsed.value);
          const bodyData = this.parseBody(response.body);
          result.actual = parsed.path ? JSONPath.extract(bodyData, parsed.path) : bodyData;
          result.expected = parsed.value;
          result.message = result.passed
            ? `Body${parsed.path ? ` ${parsed.path}` : ''} ${parsed.operator} ${parsed.value}`
            : `Expected body${parsed.path ? ` ${parsed.path}` : ''} ${parsed.operator} ${parsed.value}`;
          break;

        case 'time':
          result.passed = this.assertTime(response, parsed.operator, parsed.value);
          result.actual = response.time;
          result.expected = parsed.value;
          result.message = result.passed
            ? `Response time ${response.time}ms ${parsed.operator} ${parsed.value}ms`
            : `Expected response time ${parsed.operator} ${parsed.value}ms, got ${response.time}ms`;
          break;

        default:
          result.passed = false;
          result.message = `Unknown assertion type: ${parsed.type}`;
      }

      return result;
    } catch (error: any) {
      return {
        type: 'custom',
        condition: assertion,
        passed: false,
        message: `Assertion failed: ${error.message}`
      };
    }
  }

  /**
   * Parse assertion string
   */
  private static parseAssertion(assertion: string): ParsedAssertion {
    // status == 200
    // status >= 200
    // header.content-type == "application/json"
    // body.data.length > 0
    // time < 1000

    const statusMatch = assertion.match(/^status\s*(==|!=|>|<|>=|<=)\s*(\d+)$/);
    if (statusMatch) {
      return {
        type: 'status',
        operator: statusMatch[1],
        value: parseInt(statusMatch[2], 10)
      };
    }

    const headerMatch = assertion.match(/^header\.([\w-]+)\s*(==|!=|contains|startsWith|endsWith)\s*"([^"]+)"$/);
    if (headerMatch) {
      return {
        type: 'header',
        header: headerMatch[1],
        operator: headerMatch[2],
        value: headerMatch[3]
      };
    }

    const bodyMatch = assertion.match(/^body(\.[\w.\[\]]+)?\s*(==|!=|>|<|>=|<=|contains|exists)\s*(.+)$/);
    if (bodyMatch) {
      let value: any = bodyMatch[3].trim();
      
      // Parse value
      if (value === 'true') value = true;
      else if (value === 'false') value = false;
      else if (value === 'null') value = null;
      else if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
      else if (!isNaN(Number(value))) value = Number(value);

      return {
        type: 'body',
        path: bodyMatch[1] ? `$${bodyMatch[1]}` : '$',
        operator: bodyMatch[2],
        value
      };
    }

    const timeMatch = assertion.match(/^time\s*(==|!=|>|<|>=|<=)\s*(\d+)$/);
    if (timeMatch) {
      return {
        type: 'time',
        operator: timeMatch[1],
        value: parseInt(timeMatch[2], 10)
      };
    }

    throw new Error(`Invalid assertion syntax: ${assertion}`);
  }

  /**
   * Assert status code
   */
  private static assertStatus(response: HttpResponse, operator: string, expected: number): boolean {
    return this.compare(response.status, operator, expected);
  }

  /**
   * Assert header
   */
  private static assertHeader(response: HttpResponse, header: string, operator: string, expected: string): boolean {
    const actual = response.headers[header.toLowerCase()];
    if (!actual) return false;

    const value = Array.isArray(actual) ? actual.join(', ') : actual;

    if (operator === 'contains') return value.includes(expected);
    if (operator === 'startsWith') return value.startsWith(expected);
    if (operator === 'endsWith') return value.endsWith(expected);
    
    return this.compare(value, operator, expected);
  }

  /**
   * Assert body
   */
  private static assertBody(response: HttpResponse, path: string, operator: string, expected: any): boolean {
    try {
      const data = this.parseBody(response.body);
      const actual = JSONPath.extract(data, path);

      if (operator === 'exists') {
        return actual !== undefined && actual !== null;
      }

      if (operator === 'contains') {
        if (typeof actual === 'string') return actual.includes(expected);
        if (Array.isArray(actual)) return actual.includes(expected);
        return false;
      }

      return this.compare(actual, operator, expected);
    } catch {
      return false;
    }
  }

  /**
   * Assert response time
   */
  private static assertTime(response: HttpResponse, operator: string, expected: number): boolean {
    return this.compare(response.time, operator, expected);
  }

  /**
   * Generic comparison
   */
  private static compare(actual: any, operator: string, expected: any): boolean {
    switch (operator) {
      case '==': return actual == expected;
      case '!=': return actual != expected;
      case '>': return actual > expected;
      case '<': return actual < expected;
      case '>=': return actual >= expected;
      case '<=': return actual <= expected;
      default: return false;
    }
  }

  /**
   * Parse response body as JSON
   */
  private static parseBody(body: string): any {
    try {
      return JSON.parse(body);
    } catch {
      return body;
    }
  }
}

interface ParsedAssertion {
  type: 'status' | 'header' | 'body' | 'time';
  operator: string;
  value: any;
  header?: string;
  path?: string;
}
