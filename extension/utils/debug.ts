import platformAPI from './platformAPI';

// Global debug flag
let debugEnabled = false;

// Throttle tracking for frequent logs
const logThrottleMap = new Map<string, { lastLog: number; count: number }>();
const THROTTLE_INTERVAL = 1000; // 1 second

// Initialize debug flag from storage
export const initDebugMode = async () => {
  try {
    const result = await platformAPI.storage.get('appSettings');
    debugEnabled = result.appSettings?.debugMode ?? false;
    if (debugEnabled) {
      console.log('[DEBUG] Debug mode initialized and enabled');
    }
  } catch (error) {
    console.error('Failed to initialize debug mode:', error);
  }
};

// Update debug flag
export const setDebugMode = (enabled: boolean) => {
  debugEnabled = enabled;
  if (enabled) {
    console.log('[DEBUG] Debug mode enabled');
  } else {
    console.log('[DEBUG] Debug mode disabled');
  }
};

// Check if debug mode is enabled
export const isDebugEnabled = (): boolean => debugEnabled;

// Debug log helper with throttling
export const debugLog = (message: string, data?: any, throttle: boolean = false) => {
  if (!debugEnabled) return;
  
  if (throttle) {
    const key = message;
    const now = Date.now();
    const existing = logThrottleMap.get(key);
    
    if (existing) {
      existing.count++;
      
      if (now - existing.lastLog < THROTTLE_INTERVAL) {
        // Still within throttle window, skip logging
        return;
      }
      
      // Log with count if multiple calls were throttled
      if (existing.count > 1) {
        console.log(`[DEBUG] ${message} (${existing.count} calls)`, data);
        existing.count = 0;
      } else {
        console.log(`[DEBUG] ${message}`, data);
      }
      existing.lastLog = now;
    } else {
      // First call, log immediately
      console.log(`[DEBUG] ${message}`, data);
      logThrottleMap.set(key, { lastLog: now, count: 0 });
    }
  } else {
    if (data) {
      console.log(`[DEBUG] ${message}`, data);
    } else {
      console.log(`[DEBUG] ${message}`);
    }
  }
};

// Error log helper
export const errorLog = (message: string, error?: any) => {
  console.error(`[ERROR] ${message}`, error);
};
