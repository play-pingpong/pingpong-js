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
      className="fixed z-50 rounded-md shadow-2xl overflow-hidden"
      style={{
        left: `${x}px`,
        top: `${y}px`,
        minWidth: '180px',
        backgroundColor: 'var(--bg-secondary)',
        border: '1px solid var(--border-color)',
        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.4)',
        padding: '4px'
      }}
    >
      {items.map((item, index) => {
        if (item.separator) {
          return (
            <div
              key={item.id || `separator-${index}`}
              className="my-1"
              style={{
                height: '1px',
                backgroundColor: 'var(--border-color)'
              }}
            />
          );
        }

        return (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 rounded cursor-pointer transition-all"
            style={{
              padding: '6px 10px',
              opacity: item.disabled ? 0.5 : 1,
              cursor: item.disabled ? 'not-allowed' : 'pointer',
              color: item.danger ? '#ef4444' : 'var(--text-primary)'
            }}
            onClick={(e) => {
              if (!item.disabled) {
                e.stopPropagation();
                item.action();
                onClose();
              }
            }}
            onMouseEnter={(e) => {
              if (!item.disabled) {
                e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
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
                className="text-xs px-1.5 py-0.5 rounded flex-shrink-0"
                style={{
                  backgroundColor: 'var(--bg-tertiary)',
                  color: 'var(--text-muted)',
                  border: '1px solid var(--border-color)'
                }}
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
