import React, { useState, useEffect } from 'react';
import { Globe, Trash2, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import toast from 'react-hot-toast';
import platformAPI from '../utils/platformAPI';

interface PermissionsManagerProps {}

const PermissionsManager: React.FC<PermissionsManagerProps> = () => {
  const [grantedOrigins, setGrantedOrigins] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPermissions();
  }, []);

  const loadPermissions = async () => {
    try {
      if (!platformAPI.permissions) return;
      
      setLoading(true);
      const permissions = await platformAPI.permissions.getAll();
      const origins = permissions.origins || [];
      
      // Filter out empty and default permissions
      const filtered = origins.filter(o => o && o !== '<all_urls>');
      setGrantedOrigins(filtered);
    } catch (error) {
      console.error('Failed to load permissions:', error);
      toast.error('Failed to load permissions');
    } finally {
      setLoading(false);
    }
  };

  const removePermission = async (origin: string) => {
    try {
      if (!platformAPI.permissions) return;
      
      const removed = await platformAPI.permissions.remove({ origins: [origin] });
      
      if (removed) {
        toast.success(`Permission removed for ${extractDomain(origin)}`);
        await loadPermissions();
      } else {
        toast.error('Failed to remove permission');
      }
    } catch (error) {
      console.error('Failed to remove permission:', error);
      toast.error('Failed to remove permission');
    }
  };

  const extractDomain = (origin: string): string => {
    try {
      // Remove wildcard and convert to readable format
      const cleaned = origin.replace(/\*/g, '');
      const url = new URL(cleaned.startsWith('http') ? cleaned : `https://${cleaned}`);
      return url.host;
    } catch {
      return origin;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (grantedOrigins.length === 0) {
    return (
      <div className="p-6 rounded-lg text-center bg-background border">
        <Globe className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          No permissions granted yet. Permissions will be requested automatically when you make requests to different domains.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {grantedOrigins.map((origin) => (
        <div
          key={origin}
          className="flex items-center justify-between p-3 rounded-lg bg-background border"
        >
          <div className="flex items-center gap-3">
            <Globe className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-mono text-foreground">
              {extractDomain(origin)}
            </span>
          </div>
          <Button
            onClick={() => removePermission(origin)}
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
            title="Remove permission"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
      <button
        onClick={loadPermissions}
        className="flex items-center gap-2 text-sm mt-3 text-muted-foreground"
      >
        <RefreshCw className="w-4 h-4" />
        Refresh
      </button>
    </div>
  );
};

export default PermissionsManager;
