import React from 'react';
import { X, Plus } from 'lucide-react';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Label } from './ui/label';

export interface KeyValueInputProps {
  keyValue: string;
  value: string;
  keyPlaceholder: string;
  valuePlaceholder: string;
  onKeyChange: (newKey: string) => void;
  onValueChange: (newValue: string) => void;
  onDelete?: () => void;
  onAdd?: () => void;
  isNew?: boolean;
  isEnabled?: boolean;
  onEnabledChange?: (enabled: boolean) => void;
  keyInputRef?: React.RefObject<HTMLInputElement>;
  showDeleteButton?: boolean;
  valueType?: 'text' | 'password';
  extraCheckbox?: {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label: string;
  };
}

const KeyValueInput: React.FC<KeyValueInputProps> = ({
  keyValue,
  value,
  keyPlaceholder,
  valuePlaceholder,
  onKeyChange,
  onValueChange,
  onDelete,
  onAdd,
  isNew = false,
  isEnabled = true,
  onEnabledChange,
  keyInputRef,
  showDeleteButton = false,
  valueType = 'text',
  extraCheckbox,
}) => {
  // Show checkbox if onEnabledChange is provided, or if it's needed for alignment in a list
  const showCheckbox = onEnabledChange || (isNew && showDeleteButton);
  
  return (
    <div className="flex items-center gap-2">
      {showCheckbox && (
        <Checkbox
          checked={isEnabled}
          disabled={isNew}
          onCheckedChange={(checked) => onEnabledChange?.(checked as boolean)}
          title={isNew ? 'Enable after adding' : (isEnabled ? 'Enabled - included in request' : 'Disabled - not included in request')}
        />
      )}
      <Input
        ref={keyInputRef}
        type="text"
        placeholder={keyPlaceholder}
        value={keyValue}
        onChange={(e) => onKeyChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && keyValue && value && onAdd) {
            onAdd();
          }
        }}
        className="flex-1 text-sm"
      />
      <Input
        type={valueType}
        placeholder={valuePlaceholder}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && keyValue && value && onAdd) {
            onAdd();
            // After adding, focus the key input
            setTimeout(() => keyInputRef?.current?.focus(), 0);
          }
        }}
        className="flex-1 text-sm"
      />
      {extraCheckbox && (
        <Label className="flex items-center gap-2 text-sm whitespace-nowrap cursor-pointer text-muted-foreground">
          <Checkbox
            checked={extraCheckbox.checked}
            onCheckedChange={(checked) => extraCheckbox.onChange(checked as boolean)}
          />
          {extraCheckbox.label}
        </Label>
      )}
      {showDeleteButton && onDelete ? (
        <Button
          onClick={onDelete}
          variant="ghost"
          size="icon"
          className="text-destructive hover:text-destructive/80 hover:bg-destructive/10"
          title="Delete"
        >
          <X className="w-4 h-4" />
        </Button>
      ) : onAdd ? (
        <Button
          onClick={onAdd}
          disabled={!keyValue || !value}
          variant="secondary"
          size="icon"
        >
          <Plus className="w-4 h-4" />
        </Button>
      ) : null}
    </div>
  );
};

export default KeyValueInput;
