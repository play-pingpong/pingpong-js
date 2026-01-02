import { Assertion, AssertionResult, HttpHeaders } from '@pingpong-js/core';

// Type definition for AssertionResult if not exported
type AssertionRes = {
  assertionId?: string;
  type: string;
  condition: string;
  expected?: any;
  actual?: any;
  passed: boolean;
  message: string;
};

export class AssertionValidator {
  static validate(
    response: {
      status: number;
      statusText: string;
      headers: HttpHeaders;
      body: string;
      time: number;
      size: number;
    },
    assertions: Assertion[]
  ): (AssertionRes | AssertionResult)[] {
    return assertions.map((assertion) => {
      try {
        let passed = false;
        let actual: any;
        let message = '';

        const assertionType = assertion.type as any;
        switch (assertionType) {
          case 'status':
            actual = response.status;
            passed = this.validateStatus(response.status, assertion.condition, assertion.expected);
            message = passed
              ? `Status ${assertion.condition} ${assertion.expected} ✓`
              : `Expected status ${assertion.condition} ${assertion.expected}, got ${response.status}`;
            break;

          case 'header':
            const headerName = assertion.field || assertion.expected?.headerName;
            actual = this.getHeader(response.headers, headerName);
            
            // For exists/notExists, just check if header exists
            if (assertion.condition === 'exists' || assertion.condition === 'notExists') {
              passed = this.validateCondition(actual, assertion.condition, null);
              message = passed
                ? `Header "${headerName}" ${assertion.condition} ✓`
                : `Header "${headerName}" assertion failed`;
            } else {
              // For other conditions, check header value
              const expectedValue = assertion.expected || assertion.expected?.value;
              passed = this.validateCondition(actual, assertion.condition, expectedValue);
              message = passed
                ? `Header "${headerName}" ${assertion.condition} "${expectedValue}" ✓`
                : `Header "${headerName}" does not ${assertion.condition} "${expectedValue}" (actual: ${actual})`;
            }
            break;

          case 'body':
            // If jsonPath is provided, extract value from JSON body
            if (assertion.jsonPath) {
              try {
                const bodyObj = JSON.parse(response.body);
                actual = this.getNestedValue(bodyObj, assertion.jsonPath);
                passed = this.validateCondition(actual, assertion.condition, assertion.expected);
                message = passed
                  ? `JSONPath "${assertion.jsonPath}" ${assertion.condition} "${assertion.expected}" ✓`
                  : `JSONPath "${assertion.jsonPath}" value "${actual}" does not ${assertion.condition} "${assertion.expected}"`;
              } catch (error) {
                passed = false;
                message = `Failed to parse JSON body or evaluate JSONPath: ${error instanceof Error ? error.message : String(error)}`;
              }
            } else {
              // Check entire body
              actual = response.body;
              passed = this.validateBody(response.body, assertion.condition, assertion.expected);
              message = passed
                ? `Body ${assertion.condition} "${assertion.expected}" ✓`
                : `Body does not ${assertion.condition} "${assertion.expected}"`;
            }
            break;

          case 'time':
            actual = response.time;
            passed = this.validateNumeric(response.time, assertion.condition, assertion.expected);
            message = passed
              ? `Response time ${assertion.condition} ${assertion.expected}ms ✓`
              : `Response time ${response.time}ms does not ${assertion.condition} ${assertion.expected}ms`;
            break;

          case 'size':
            actual = response.size;
            passed = this.validateNumeric(response.size, assertion.condition, assertion.expected);
            message = passed
              ? `Response size ${assertion.condition} ${assertion.expected} bytes ✓`
              : `Response size ${response.size} bytes does not ${assertion.condition} ${assertion.expected} bytes`;
            break;

          case 'custom':
            // Custom assertions are evaluated as custom logic
            passed = this.validateCustom(response, assertion.condition);
            message = passed
              ? `Custom assertion passed ✓`
              : `Custom assertion failed`;
            break;

          default:
            message = `Unknown assertion type: ${assertion.type}`;
        }

        return {
          assertionId: assertion.id,
          type: assertion.type,
          condition: assertion.condition,
          expected: assertion.expected,
          actual,
          passed,
          message,
        };
      } catch (error) {
        return {
          assertionId: assertion.id,
          type: assertion.type,
          condition: assertion.condition,
          expected: assertion.expected,
          passed: false,
          message: `Error evaluating assertion: ${error instanceof Error ? error.message : String(error)}`,
        };
      }
    });
  }

  private static validateStatus(
    status: number,
    condition: string,
    expected: any
  ): boolean {
    switch (condition) {
      case 'equals':
      case 'is':
        return status === expected;
      case 'greaterThan':
        return status > expected;
      case 'lessThan':
        return status < expected;
      case 'greaterThanOrEqual':
        return status >= expected;
      case 'lessThanOrEqual':
        return status <= expected;
      default:
        return false;
    }
  }

  private static validateNumeric(
    value: number,
    condition: string,
    expected: number
  ): boolean {
    switch (condition) {
      case 'equals':
        return value === expected;
      case 'greaterThan':
        return value > expected;
      case 'lessThan':
        return value < expected;
      case 'greaterThanOrEqual':
        return value >= expected;
      case 'lessThanOrEqual':
        return value <= expected;
      default:
        return false;
    }
  }

  private static validateBody(body: string, condition: string, expected: any): boolean {
    switch (condition) {
      case 'contains':
        return body.includes(String(expected));
      case 'notContains':
        return !body.includes(String(expected));
      case 'equals':
        return body === String(expected);
      case 'notEquals':
        return body !== String(expected);
      case 'matches':
        try {
          const regex = new RegExp(expected);
          return regex.test(body);
        } catch {
          return false;
        }
      case 'notMatches':
        try {
          const regex = new RegExp(expected);
          return !regex.test(body);
        } catch {
          return false;
        }
      case 'jsonPath':
        try {
          const obj = JSON.parse(body);
          const value = this.getNestedValue(obj, expected);
          return value !== undefined && value !== null;
        } catch {
          return false;
        }
      default:
        return false;
    }
  }

  private static validateCondition(
    actual: any,
    condition: string,
    expected: any
  ): boolean {
    switch (condition) {
      case 'equals':
        return actual === expected;
      case 'notEquals':
        return actual !== expected;
      case 'contains':
        return String(actual).includes(String(expected));
      case 'notContains':
        return !String(actual).includes(String(expected));
      case 'exists':
        return actual !== undefined && actual !== null;
      case 'notExists':
        return actual === undefined || actual === null;
      default:
        return false;
    }
  }

  private static validateCustom(response: any, condition: string): boolean {
    // Simple custom assertions using Function constructor instead of eval
    try {
      // Create a safe evaluation context with limited scope
      const status = response.status;
      const headers = response.headers;
      const body = response.body;
      const time = response.time;
      const size = response.size;

      // Use Function constructor which is safer than eval
      // It doesn't have access to local scope, only what we explicitly pass
      const fn = new Function(
        'response',
        'status',
        'headers',
        'body',
        'time',
        'size',
        `return (${condition});`
      );
      
      const result = fn(response, status, headers, body, time, size);
      return Boolean(result);
    } catch (error) {
      console.error('Custom assertion error:', error);
      return false;
    }
  }

  private static getHeader(headers: HttpHeaders, headerName: string): string | undefined {
    const lowerName = headerName?.toLowerCase();
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === lowerName) {
        return Array.isArray(value) ? value[0] : value;
      }
    }
    return undefined;
  }

  private static getNestedValue(obj: any, path: string): any {
    const parts = path.replace('$', '').replace(/^\.|^\//, '').split(/[\.\[\]\/]+/).filter(Boolean);
    let current = obj;
    for (const part of parts) {
      if (current === null || current === undefined) {
        return undefined;
      }
      current = current[part];
    }
    return current;
  }
}

