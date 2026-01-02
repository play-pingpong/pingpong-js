import { Extract } from '@pingpong-js/core';
import { HttpHeaders } from '@pingpong-js/core';

/**
 * Extract variables from HTTP response using JSONPath or regex
 */
export class VariableExtractor {
  static extract(
    response: {
      status: number;
      statusText: string;
      headers: HttpHeaders;
      body: string;
      time: number;
      size: number;
    },
    extracts: Extract[]
  ): Record<string, any> {
    const variables: Record<string, any> = {};

    extracts.forEach((extract) => {
      try {
        let value: any;

        if (extract.type === 'json') {
          value = this.extractJSON(response.body, extract.path);
        } else if (extract.type === 'header') {
          value = this.extractHeader(response.headers, extract.path);
        } else if (extract.type === 'regex') {
          value = this.extractRegex(response.body, extract.path);
        }

        if (value !== undefined && value !== null) {
          variables[extract.name] = value;
        }
      } catch (error) {
        console.error(`Failed to extract variable ${extract.name}:`, error);
      }
    });

    return variables;
  }

  /**
   * Simple JSONPath parser for extracting nested properties
   * Supports: $.field, $.field.nested, $.array[0].field
   */
  private static extractJSON(jsonString: string, path: string): any {
    try {
      const obj = JSON.parse(jsonString);
      const parts = path.replace('$', '').replace(/^\.|^\//, '').split(/[\.\[\]\/]+/).filter(Boolean);

      let current = obj;
      for (const part of parts) {
        if (current === null || current === undefined) {
          return undefined;
        }
        current = current[part];
      }

      return current;
    } catch (error) {
      console.error('Failed to parse JSON:', error);
      return undefined;
    }
  }

  /**
   * Extract header value
   */
  private static extractHeader(
    headers: HttpHeaders,
    path: string
  ): string | string[] | undefined {
    // Headers can be accessed by name, case-insensitive
    const headerName = path.toLowerCase();
    
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === headerName) {
        return value;
      }
    }
    
    return undefined;
  }

  /**
   * Extract using regex
   * Pattern should include capture groups
   */
  private static extractRegex(text: string, pattern: string): string | undefined {
    try {
      const regex = new RegExp(pattern);
      const match = text.match(regex);

      if (match) {
        // Return the first capture group if it exists, otherwise the full match
        return match[1] || match[0];
      }

      return undefined;
    } catch (error) {
      console.error('Invalid regex pattern:', error);
      return undefined;
    }
  }
}

