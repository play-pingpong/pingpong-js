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
          result.actual = this.findHeader(response, parsed.header!);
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

    // body.user.email exists
    // body.user.email startsWith "john"

    const number = assertion.match(/^(status|time)\s*(==|!=|>=|<=|>|<)\s*(\d+)$/);
    if (number) return { type: number[1] as 'status' | 'time', operator: number[2], value: Number(number[3]) };

    const header = assertion.match(/^header\.([\w-]+)\s*(?:(exists)|(==|!=|contains|startsWith|endsWith)\s*"([^"]*)")$/);
    if (header) return { type: 'header', header: header[1], operator: header[2] ?? header[3], value: header[4] };

    const body = assertion.match(/^body((?:\.[\w$-]+|\[[^\]]+\])*)\s*(?:(exists)(?:\s+(true|false))?|(==|!=|>=|<=|>|<|contains\b|startsWith\b|endsWith\b)\s*(\S.*))$/);
    if (body) {
      const [, path, exists, isThere, operator, text] = body;
      return { type: 'body', path: `$${path}`, operator: exists ?? operator, value: exists ? isThere !== 'false' : this.parseValue(text) };
    }

    throw new Error(`Invalid assertion syntax: ${assertion}`);
  }

  /** Numbers, true, false and null get their type, the rest is text */
  private static parseValue(text: string): any {
    const value = text.trim();
    if (value === 'true' || value === 'false' || value === 'null') return JSON.parse(value);
    if (value.length > 1 && value.startsWith('"') && value.endsWith('"')) return value.slice(1, -1);
    return Number.isNaN(Number(value)) ? value : Number(value);
  }

  /**
   * Assert status code
   */
  private static assertStatus(response: HttpResponse, operator: string, expected: number): boolean {
    return this.compare(response.status, operator, expected);
  }

  private static findHeader({ headers }: HttpResponse, name: string): string | undefined {
    const value = Object.entries(headers).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
    return Array.isArray(value) ? value.join(', ') : value;
  }

  /**
   * Assert header
   */
  private static assertHeader(response: HttpResponse, header: string, operator: string, expected: string): boolean {
    const value = this.findHeader(response, header);
    if (value === undefined) return false;
    return operator === 'exists' || this.compare(value, operator, expected);
  }

  /**
   * Assert body
   */
  private static assertBody(response: HttpResponse, path: string, operator: string, expected: any): boolean {
    const actual = JSONPath.extract(this.parseBody(response.body), path);
    if (operator === 'exists') return (actual !== undefined && actual !== null) === expected;
    return this.compare(actual, operator, expected);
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
      case 'contains': return (typeof actual === 'string' || Array.isArray(actual)) && actual.includes(expected as never);
      case 'startsWith': return typeof actual === 'string' && actual.startsWith(expected);
      case 'endsWith': return typeof actual === 'string' && actual.endsWith(expected);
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
