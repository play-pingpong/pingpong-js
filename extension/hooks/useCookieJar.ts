import { useRef, useEffect } from 'react';
import { CookieJar } from '@pingpong-js/core';
import platformAPI from '../utils/platformAPI';

/**
 * Custom hook to manage cookie jar persistence
 * Provides a singleton cookie jar that auto-saves to storage
 */
export function useCookieJar() {
  const cookieJarRef = useRef<CookieJar>(new CookieJar());

  // Load cookies from storage on mount
  useEffect(() => {
    const loadCookies = async () => {
      try {
        const result = await platformAPI.storage.get('cookieJar');
        if (result.cookieJar) {
          cookieJarRef.current.fromJSON(result.cookieJar);
        }
      } catch (error) {
        console.error('Failed to load cookies:', error);
      }
    };

    loadCookies();
  }, []);

  // Save cookies to storage
  const saveCookies = async () => {
    try {
      const cookieData = cookieJarRef.current.toJSON();
      await platformAPI.storage.set({ cookieJar: cookieData });
    } catch (error) {
      console.error('Failed to save cookies:', error);
    }
  };

  return {
    cookieJar: cookieJarRef.current,
    saveCookies,
  };
}
