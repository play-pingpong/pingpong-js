import platformAPI from './platformAPI';

/**
 * Extracts the origin (protocol + hostname + port) from a URL
 */
function getOriginFromUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    return `${urlObj.protocol}//${urlObj.host}/*`;
  } catch (error) {
    console.error('Invalid URL:', error);
    throw new Error('Invalid URL format');
  }
}

/**
 * Checks if the extension has permission to access a specific URL
 */
export async function hasPermissionForUrl(url: string): Promise<boolean> {
  try {
    const origin = getOriginFromUrl(url);
    
    // Check if permissions API is available (Chrome/Firefox)
    if (!platformAPI.permissions) {
      // If permissions API not available, assume we have access
      return true;
    }
    
    const hasPermission = await platformAPI.permissions.contains({
      origins: [origin]
    });
    
    return hasPermission;
  } catch (error) {
    console.error('Error checking permission:', error);
    // If error, assume we need to request permission
    return false;
  }
}

/**
 * Requests permission to access a specific URL
 * Returns true if permission was granted, false otherwise
 */
export async function requestPermissionForUrl(url: string): Promise<boolean> {
  try {
    const origin = getOriginFromUrl(url);
    
    // Check if permissions API is available
    if (!platformAPI.permissions) {
      console.warn('Permissions API not available on this platform');
      return true; // Assume granted if API not available
    }
    
    // Request permission
    const granted = await platformAPI.permissions.request({
      origins: [origin]
    });
    
    return granted;
  } catch (error) {
    console.error('Error requesting permission:', error);
    return false;
  }
}

/**
 * Gets all currently granted host permissions
 */
export async function getGrantedPermissions(): Promise<string[]> {
  try {
    if (!platformAPI.permissions) {
      return [];
    }
    
    const permissions = await platformAPI.permissions.getAll();
    return permissions.origins || [];
  } catch (error) {
    console.error('Error getting permissions:', error);
    return [];
  }
}

/**
 * Removes permission for a specific URL
 */
export async function removePermissionForUrl(url: string): Promise<boolean> {
  try {
    const origin = getOriginFromUrl(url);
    
    if (!platformAPI.permissions) {
      return false;
    }
    
    const removed = await platformAPI.permissions.remove({
      origins: [origin]
    });
    
    return removed;
  } catch (error) {
    console.error('Error removing permission:', error);
    return false;
  }
}
