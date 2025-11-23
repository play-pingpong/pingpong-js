import React, { useState } from 'react';
import { Plus, Trash2, ChevronDown } from 'lucide-react';
import { Assertion } from '@pingpong/core';
import { v4 as uuidv4 } from 'uuid';

interface AssertionsPanelProps {
  assertions: Assertion[];
  onChange: (assertions: Assertion[]) => void;
  isCompact?: boolean;
}

const ASSERTION_TYPES = [
  { value: 'status', label: 'Status Code' },
  { value: 'header', label: 'Header' },
  { value: 'body', label: 'Response Body' },
  { value: 'time', label: 'Response Time' },
  { value: 'size', label: 'Response Size' },
  { value: 'custom', label: 'Custom' },
];

const CONDITIONS: Record<string, string[]> = {
  status: ['equals', 'greaterThan', 'lessThan', 'greaterThanOrEqual', 'lessThanOrEqual'],
  header: ['equals', 'contains', 'exists', 'notExists'],
  body: ['contains', 'notContains', 'equals', 'matches', 'jsonPath'],
  time: ['lessThan', 'greaterThan', 'equals'],
  size: ['lessThan', 'greaterThan', 'equals'],
  custom: ['evaluate'],
};

export const AssertionsPanel: React.FC<AssertionsPanelProps> = ({
  assertions,
  onChange,
  isCompact = false,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const addAssertion = () => {
    const newAssertion: Assertion = {
      id: uuidv4(),
      type: 'status',
      condition: 'equals',
      expected: 200,
      passed: undefined,
      message: undefined,
    };
    onChange([...assertions, newAssertion]);
  };

  const removeAssertion = (id: string | undefined) => {
    onChange(assertions.filter((a) => a.id !== id));
  };

  const updateAssertion = (id: string | undefined, updates: Partial<Assertion>) => {
    onChange(
      assertions.map((a) => (a.id === id ? { ...a, ...updates } : a))
    );
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
          Assertions ({assertions.length})
        </label>
        <button
          onClick={addAssertion}
          className="p-1 rounded transition-colors"
          style={{ color: '#10b981' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
          title="Add assertion"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Assertions List */}
      <div className="space-y-2">
        {assertions.map((assertion) => (
          <div
            key={assertion.id}
            className="rounded-md border"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
            }}
          >
            {/* Assertion Header */}
            <div
              className="px-3 py-2 flex items-center justify-between cursor-pointer hover:opacity-75 transition-opacity"
              onClick={() =>
                setExpandedId(expandedId === assertion.id ? null : (assertion.id || null))
              }
            >
              <div className="flex items-center gap-2 flex-1">
                <ChevronDown
                  className="w-4 h-4"
                  style={{
                    color: 'var(--text-muted)',
                    transform: expandedId === assertion.id ? 'rotate(0)' : 'rotate(-90deg)',
                    transition: 'transform 0.2s',
                  }}
                />
                <div className="flex-1">
                  <p className="text-xs font-mono" style={{ color: '#60a5fa' }}>
                    {ASSERTION_TYPES.find((t) => t.value === assertion.type)?.label}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {assertion.condition} {assertion.expected ? `→ ${assertion.expected}` : ''}
                  </p>
                </div>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeAssertion(assertion.id);
                }}
                className="p-1 rounded transition-colors"
                style={{ color: 'var(--text-muted)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#ef4444';
                  e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--text-muted)';
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* Assertion Details */}
            {expandedId === assertion.id && (
              <div
                className="px-3 py-3 space-y-3 border-t"
                style={{ borderColor: 'var(--border-color)' }}
              >
                {/* Type */}
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                    Type
                  </label>
                  <select
                    value={assertion.type}
                    onChange={(e) =>
                      updateAssertion(assertion.id, {
                        type: e.target.value as any,
                        condition: CONDITIONS[e.target.value]?.[0] || 'equals',
                      })
                    }
                    className="w-full px-2 py-1 text-xs rounded border"
                    style={{
                      backgroundColor: 'var(--bg-primary)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {ASSERTION_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Condition */}
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                    Condition
                  </label>
                  <select
                    value={assertion.condition}
                    onChange={(e) =>
                      updateAssertion(assertion.id, { condition: e.target.value })
                    }
                    className="w-full px-2 py-1 text-xs rounded border"
                    style={{
                      backgroundColor: 'var(--bg-primary)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {CONDITIONS[assertion.type]?.map((cond) => (
                      <option key={cond} value={cond}>
                        {cond}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Expected Value */}
                {!['custom', 'notExists', 'exists'].includes(assertion.condition) && (
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                      Expected Value
                    </label>
                    <input
                      type="text"
                      value={assertion.expected || ''}
                      onChange={(e) =>
                        updateAssertion(assertion.id, { expected: e.target.value })
                      }
                      placeholder="Enter expected value"
                      className="w-full px-2 py-1 text-xs rounded border"
                      style={{
                        backgroundColor: 'var(--bg-primary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                )}

                {/* Message */}
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                    Message (Optional)
                  </label>
                  <input
                    type="text"
                    value={assertion.message || ''}
                    onChange={(e) =>
                      updateAssertion(assertion.id, { message: e.target.value })
                    }
                    placeholder="Custom failure message"
                    className="w-full px-2 py-1 text-xs rounded border"
                    style={{
                      backgroundColor: 'var(--bg-primary)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {assertions.length === 0 && (
        <div
          className="p-3 text-xs text-center rounded-md"
          style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)' }}
        >
          No assertions yet. Click + to add one.
        </div>
      )}
    </div>
  );
};

export default AssertionsPanel;

