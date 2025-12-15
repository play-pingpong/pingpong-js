import { useState, useCallback } from 'react';

/**
 * Custom hook to track request metrics
 * Tracks number of requests sent and last request timing
 */
export function useRequestMetrics() {
  const [requestCount, setRequestCount] = useState(0);
  const [lastRequestTime, setLastRequestTime] = useState<number | undefined>(undefined);

  const recordRequest = useCallback((responseTime: number) => {
    setRequestCount(prev => prev + 1);
    setLastRequestTime(responseTime);
  }, []);

  const resetMetrics = useCallback(() => {
    setRequestCount(0);
    setLastRequestTime(undefined);
  }, []);

  return {
    requestCount,
    lastRequestTime,
    recordRequest,
    resetMetrics,
  };
}
