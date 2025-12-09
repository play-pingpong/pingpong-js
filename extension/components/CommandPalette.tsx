import React, { useState, useEffect, useRef } from 'react';
import { Search, Command } from 'lucide-react';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Card, CardHeader, CardContent } from './ui/card';
import { Button } from './ui/button';

export interface CommandItem {
  id: string;
  label: string;
  description?: string;
  shortcut?: string;
  icon?: React.ReactNode;
  category?: string;
  action: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  commands: CommandItem[];
}

const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, commands }) => {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Filter commands based on search (fuzzy matching)
  const filteredCommands = commands.filter(cmd => {
    const searchLower = search.toLowerCase();
    const labelLower = cmd.label.toLowerCase();
    const descLower = cmd.description?.toLowerCase() || '';
    
    // Simple fuzzy match: all search chars must appear in order
    if (!search) return true;
    
    let searchIndex = 0;
    for (let i = 0; i < labelLower.length && searchIndex < searchLower.length; i++) {
      if (labelLower[i] === searchLower[searchIndex]) {
        searchIndex++;
      }
    }
    
    return searchIndex === searchLower.length || 
           descLower.includes(searchLower) ||
           labelLower.includes(searchLower);
  });

  // Reset selection when filtered commands change
  useEffect(() => {
    setSelectedIndex(0);
  }, [search]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setSearch('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex(prev => 
            prev < filteredCommands.length - 1 ? prev + 1 : prev
          );
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex(prev => prev > 0 ? prev - 1 : 0);
          break;
        case 'Enter':
          e.preventDefault();
          if (filteredCommands[selectedIndex]) {
            filteredCommands[selectedIndex].action();
            onClose();
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, filteredCommands, onClose]);

  // Auto-scroll selected item into view
  useEffect(() => {
    if (listRef.current) {
      const selectedElement = listRef.current.children[selectedIndex] as HTMLElement;
      if (selectedElement) {
        selectedElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 z-50 bg-black/60"
        onClick={onClose}
      />
      
      {/* Command Palette */}
      <div 
        className="fixed left-1/2 -translate-x-1/2 z-50 rounded-lg shadow-2xl overflow-hidden w-[90%] max-w-[600px] bg-secondary border"
        style={{
          top: '15vh',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.4)'
        }}
      >
        {/* Search Input */}
        <div 
          className="flex items-center gap-3 border-b p-3 bg-background"
        >
          <Search className="w-5 h-5 text-muted-foreground" />
          <Input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Type a command or search..."
            className="flex-1 border-0 shadow-none focus-visible:ring-0 px-0 h-auto"
          />
          <Badge variant="outline" className="text-xs">
            ESC
          </Badge>
        </div>

        {/* Commands List */}
        <div 
          ref={listRef}
          className="overflow-y-auto scrollbar-thin max-h-[400px] p-2"
        >
          {filteredCommands.length === 0 ? (
            <div 
              className="text-center py-8 text-sm text-muted-foreground"
            >
              No commands found
            </div>
          ) : (
            filteredCommands.map((cmd, index) => (
              <div
                key={cmd.id}
                className={`flex items-center gap-3 rounded-md cursor-pointer transition-all p-2.5 ${
                  index === selectedIndex ? 'bg-muted text-foreground' : 'text-muted-foreground'
                }`}
                onClick={() => {
                  cmd.action();
                  onClose();
                }}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                {cmd.icon && (
                  <div className="w-5 h-5 flex-shrink-0">
                    {cmd.icon}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">
                    {cmd.label}
                  </div>
                  {cmd.description && (
                    <div 
                      className="text-xs truncate text-muted-foreground"
                    >
                      {cmd.description}
                    </div>
                  )}
                </div>
                {cmd.shortcut && (
                  <Badge variant="outline" className="text-xs flex-shrink-0">
                    {cmd.shortcut}
                  </Badge>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div 
          className="flex items-center justify-between text-xs border-t px-4 py-2 text-muted-foreground bg-background"
        >
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Badge variant="outline" className="px-1.5 py-0.5 text-xs">↑↓</Badge>
              Navigate
            </span>
            <span className="flex items-center gap-1">
              <Badge variant="outline" className="px-1.5 py-0.5 text-xs">↵</Badge>
              Select
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Command className="w-3 h-3" />
            <span>Command Palette</span>
          </div>
        </div>
      </div>
    </>
  );
};

export default CommandPalette;
