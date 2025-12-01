/**
 * Parse curl command and extract request components
 */

export interface ParsedCurl {
  url: string;
  method: string;
  headers: Record<string, string>;
  params: Record<string, string>;
  body: string;
}

export const parseCurl = (curlString: string): ParsedCurl => {
  const result: ParsedCurl = {
    url: '',
    method: 'GET',
    headers: {},
    params: {},
    body: ''
  };

  if (!curlString || typeof curlString !== 'string') {
    return result;
  }

  // Normalize the curl string - remove line breaks and extra spaces, but preserve data content
  let curl = curlString.trim();
  
  // Replace line continuations (\) and handle multi-line properly
  curl = curl.replace(/\\\s*\n\s*/g, ' ');
  
  // Remove shell escape characters (backslashes before special chars in URL)
  // This handles cases like: filters=\[\{%22key%22:%22value%22\}\]
  // We need to be careful to only remove escapes from URLs, not from quoted strings
  curl = curl.replace(/\\([\[\]\{\}])/g, '$1');
  
  // Extract method first (before URL)
  const methodMatch = curl.match(/(?:-X|--request)\s+([A-Z]+)/i);
  if (methodMatch) {
    result.method = methodMatch[1].toUpperCase();
  }

  // Extract URL - look for quoted URL or first non-flag argument after curl
  // First try to find URL in quotes (most common)
  let urlMatch = curl.match(/curl\s+(?:'([^']*)'|"([^"]*)")/);
  if (urlMatch) {
    result.url = urlMatch[1] || urlMatch[2];
  }

  // If no quoted URL found, try to find it after -X or other flags
  if (!result.url) {
    // Look for URL that doesn't start with - (a flag)
    const urlMatch2 = curl.match(/(?:curl|-X\s+\w+|-H\s+(?:'[^']*'|"[^"]*"))\s+(https?:\/\/[^\s]+?)(?:\s+-|$)/);
    if (urlMatch2) {
      result.url = urlMatch2[1];
    }
  }

  // Last resort: look for any http URL
  if (!result.url) {
    const urlMatch3 = curl.match(/(https?:\/\/[^\s]+?)(?:\s+-|$)/);
    if (urlMatch3) {
      result.url = urlMatch3[1];
    }
  }

  // Parse URL and query parameters
  if (result.url) {
    try {
      // Remove any trailing quotes if present
      result.url = result.url.replace(/["']$/, '');
      
      const urlObj = new URL(result.url);
      const pathUrl = urlObj.protocol + '//' + urlObj.host + urlObj.pathname;
      result.url = pathUrl;
      
      // Extract query params - decode URL-encoded values
      urlObj.searchParams.forEach((value, key) => {
        // Decode URL-encoded values (e.g., %22 -> ", %5B -> [, %5D -> ])
        try {
          result.params[key] = decodeURIComponent(value);
        } catch {
          // If decoding fails, use original value
          result.params[key] = value;
        }
      });
    } catch (e) {
      // If URL parsing fails, try to use it as-is if it looks valid
      if (result.url && (result.url.startsWith('http://') || result.url.startsWith('https://'))) {
        // Keep the URL as-is
      } else {
        console.error('Failed to parse URL:', result.url, e);
        result.url = '';
      }
    }
  }

  // Extract headers - handle both single and double quotes
  const headerRegex = /(?:-H|--header)\s+(?:'([^']*)'|"([^"]*)")/g;
  let headerMatch;
  while ((headerMatch = headerRegex.exec(curl)) !== null) {
    const header = headerMatch[1] || headerMatch[2];
    const colonIndex = header.indexOf(':');
    if (colonIndex > 0) {
      const key = header.substring(0, colonIndex).trim();
      const value = header.substring(colonIndex + 1).trim();
      if (key && value) {
        result.headers[key] = value;
      }
    }
  }

  // Extract body - look for -d or --data flags (both single and double quoted)
  const dataRegex = /(?:-d|--data|--data-raw)\s+(?:'([^']*(?:\n[^']*)*)'|"([^"]*(?:\n[^"]*)*)")/;
  const dataMatch = curl.match(dataRegex);
  if (dataMatch) {
    result.body = (dataMatch[1] || dataMatch[2] || '').trim();
    
    // Try to parse as JSON and format
    if (result.body) {
      try {
        const parsed = JSON.parse(result.body);
        result.body = JSON.stringify(parsed, null, 2);
      } catch {
        // Not JSON, keep as is
      }
    }
  }

  // If data regex didn't find it, try a more lenient approach for complex multi-line data
  if (!result.body) {
    // Look for -d followed by a quoted string that might span multiple lines
    const complexDataRegex = /(?:-d|--data|--data-raw)\s+('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/;
    const complexMatch = curl.match(complexDataRegex);
    if (complexMatch) {
      // Remove outer quotes
      result.body = complexMatch[1].slice(1, -1);
      
      // Try to parse as JSON and format
      try {
        const parsed = JSON.parse(result.body);
        result.body = JSON.stringify(parsed, null, 2);
      } catch {
        // Not JSON, keep as is
      }
    }
  }

  // Extract basic auth if present
  const authMatch = curl.match(/(?:-u|--user)\s+(?:'([^']*)'|"([^"]*)"|([^\s]+))/);
  if (authMatch) {
    const auth = authMatch[1] || authMatch[2] || authMatch[3];
    const colonIndex = auth.indexOf(':');
    if (colonIndex > 0) {
      const username = auth.substring(0, colonIndex);
      const password = auth.substring(colonIndex + 1);
      if (username && password) {
        result.headers['Authorization'] = 'Basic ' + btoa(`${username}:${password}`);
      }
    }
  }

  return result;
};
