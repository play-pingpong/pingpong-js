import React from 'react';
import { X, Plus } from 'lucide-react';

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

const KeyValueInput: React.FC<KeyValueInputProps> = React.memo(({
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
        <input
          type="checkbox"
          checked={isEnabled}
          disabled={isNew}
          onChange={(e) => onEnabledChange?.(e.target.checked)}
          className={`w-4 h-4 ${isNew ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
          title={isNew ? 'Enable after adding' : (isEnabled ? 'Enabled - included in request' : 'Disabled - not included in request')}
        />
      )}
      <input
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
        className="input-field flex-1 text-sm"
      />
      <input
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
        className="input-field flex-1 text-sm"
      />
      {extraCheckbox && (
        <label className="flex items-center gap-2 text-sm whitespace-nowrap cursor-pointer" style={{ color: 'var(--text-muted)' }}>
          <input
            type="checkbox"
            checked={extraCheckbox.checked}
            onChange={(e) => extraCheckbox.onChange(e.target.checked)}
            className="w-4 h-4"
          />
          {extraCheckbox.label}
        </label>
      )}
      {showDeleteButton && onDelete ? (
        <button
          onClick={onDelete}
          className="btn-secondary flex items-center justify-center px-3 py-2 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-red-400 hover:text-red-300 hover:bg-red-400/10"
          title="Delete"
        >
          <X className="w-4 h-4" />
        </button>
      ) : onAdd ? (
        <button
          onClick={onAdd}
          disabled={!keyValue || !value}
          className="btn-secondary flex items-center justify-center px-3 py-2 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" />
        </button>
      ) : null}
    </div>
  );
});

export default KeyValueInput;
