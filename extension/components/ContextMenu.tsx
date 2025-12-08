import React, { useEffect, useRef } from 'react';

export interface ContextMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  shortcut?: string;
  disabled?: boolean;
  danger?: boolean;
  separator?: boolean;
  action: () => void;
}

interface ContextMenuProps {
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
}

const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, items, onClose }) => {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      onClose();
    };

    // Delay to prevent immediate close from the triggering click
    setTimeout(() => {
      document.addEventListener('click', handleClick);
      document.addEventListener('contextmenu', handleContextMenu);
    }, 0);

    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [onClose]);

  // Close on Escape
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  // Adjust position if menu would go off screen
  useEffect(() => {
    if (menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect();
      const newStyle: any = {};

      if (rect.right > window.innerWidth) {
        newStyle.left = `${window.innerWidth - rect.width - 10}px`;
      }
      if (rect.bottom > window.innerHeight) {
        newStyle.top = `${window.innerHeight - rect.height - 10}px`;
      }

      Object.assign(menuRef.current.style, newStyle);
    }
  }, []);

  return (
    <div
      ref={menuRef}
      className="fixed z-50 rounded-md shadow-2xl overflow-hidden min-w-[180px] bg-secondary border p-1"
      style={{
        left: `${x}px`,
        top: `${y}px`,
        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.4)'
      }}
    >
      {items.map((item, index) => {
        if (item.separator) {
          return (
            <div
              key={item.id || `separator-${index}`}
              className="my-1 h-px bg-border"
            />
          );
        }

        return (
          <div
            key={item.id}
            className={`flex items-center justify-between gap-3 rounded transition-all px-2.5 py-1.5 ${
              item.disabled 
                ? 'opacity-50 cursor-not-allowed' 
                : 'cursor-pointer hover:bg-muted'
            } ${
              item.danger ? 'text-red-500' : 'text-foreground'
            }`}
            onClick={(e) => {
              if (!item.disabled) {
                e.stopPropagation();
                item.action();
                onClose();
              }
            }}
          >
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {item.icon && (
                <div className="w-4 h-4 flex-shrink-0">
                  {item.icon}
                </div>
              )}
              <span className="text-sm truncate">{item.label}</span>
            </div>
            {item.shortcut && (
              <kbd
                className="text-xs px-1.5 py-0.5 rounded flex-shrink-0 bg-background text-muted-foreground border"
              >
                {item.shortcut}
              </kbd>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ContextMenu;
