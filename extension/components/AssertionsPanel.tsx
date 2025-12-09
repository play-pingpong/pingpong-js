import React, { useState } from 'react';
import { Plus, Trash2, ChevronDown, Info } from 'lucide-react';
import { Assertion } from 'pingpong-core';
import { v4 as uuidv4 } from 'uuid';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Button } from './ui/button';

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

const CONDITIONS: Record<string, { value: string; label: string }[]> = {
  status: [
    { value: 'equals', label: 'equals' },
    { value: 'greaterThan', label: 'greater than' },
    { value: 'lessThan', label: 'less than' },
    { value: 'greaterThanOrEqual', label: 'greater than or equal' },
    { value: 'lessThanOrEqual', label: 'less than or equal' },
  ],
  header: [
    { value: 'exists', label: 'exists' },
    { value: 'notExists', label: 'does not exist' },
    { value: 'equals', label: 'equals' },
    { value: 'contains', label: 'contains' },
    { value: 'notContains', label: 'does not contain' },
  ],
  body: [
    { value: 'contains', label: 'contains' },
    { value: 'notContains', label: 'does not contain' },
    { value: 'equals', label: 'equals' },
    { value: 'notEquals', label: 'does not equal' },
    { value: 'matches', label: 'matches regex' },
    { value: 'jsonPath', label: 'JSONPath exists' },
  ],
  time: [
    { value: 'lessThan', label: 'less than' },
    { value: 'greaterThan', label: 'greater than' },
    { value: 'equals', label: 'equals' },
  ],
  size: [
    { value: 'lessThan', label: 'less than' },
    { value: 'greaterThan', label: 'greater than' },
    { value: 'equals', label: 'equals' },
  ],
  custom: [{ value: 'evaluate', label: 'evaluate expression' }],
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
        <label className="text-sm font-medium text-foreground">
          Assertions ({assertions.length})
        </label>
        <Button
          onClick={addAssertion}
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-green-500 hover:text-green-600"
          title="Add assertion"
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {/* Assertions List */}
      <div className="space-y-2">
        {assertions.map((assertion) => (
          <div
            key={assertion.id}
            className="rounded-md border bg-secondary"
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
                  className={`w-4 h-4 text-muted-foreground transition-transform ${
                    expandedId === assertion.id ? '' : '-rotate-90'
                  }`}
                />
                <div className="flex-1">
                  <p className="text-xs font-mono text-blue-400">
                    {ASSERTION_TYPES.find((t) => t.value === assertion.type)?.label}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {assertion.condition} {assertion.expected ? `→ ${assertion.expected}` : ''}
                  </p>
                </div>
              </div>

              <Button
                onClick={(e) => {
                  e.stopPropagation();
                  removeAssertion(assertion.id);
                }}
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-red-500"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>

            {/* Assertion Details */}
            {expandedId === assertion.id && (
              <div
                className="px-3 py-3 space-y-3 border-t"
              >
                {/* Type */}
                <div>
                  <label className="text-xs font-medium block mb-1 text-foreground">
                    Type
                  </label>
                  <Select
                    value={assertion.type}
                    onValueChange={(value) =>
                      updateAssertion(assertion.id, {
                        type: value as any,
                        condition: CONDITIONS[value]?.[0]?.value || 'equals',
                      })
                    }
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {ASSERTION_TYPES.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Condition */}
                <div>
                  <label className="text-xs font-medium block mb-1 text-foreground">
                    Condition
                  </label>
                  <Select
                    value={assertion.condition}
                    onValueChange={(value) =>
                      updateAssertion(assertion.id, { condition: value })
                    }
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Select condition" />
                    </SelectTrigger>
                    <SelectContent>
                      {(CONDITIONS[assertion.type] || []).map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Header Field Name */}
                {assertion.type === 'header' && (
                  <div>
                    <label className="text-xs font-medium block mb-1 text-foreground">
                      Header Name
                    </label>
                    <input
                      type="text"
                      value={assertion.field || ''}
                      onChange={(e) =>
                        updateAssertion(assertion.id, { field: e.target.value })
                      }
                      placeholder="e.g., Content-Type"
                      className="w-full text-sm rounded-md border transition-colors bg-secondary text-foreground h-10 px-4"
                    />
                  </div>
                )}

                {/* JSONPath for Body assertions */}
                {assertion.type === 'body' && ['jsonPath', 'equals', 'contains', 'notContains'].includes(assertion.condition) && (
                  <div>
                    <label className="text-xs font-medium block mb-1 text-foreground">
                      JSONPath Expression
                    </label>
                    <input
                      type="text"
                      value={assertion.jsonPath || ''}
                      onChange={(e) =>
                        updateAssertion(assertion.id, { jsonPath: e.target.value })
                      }
                      placeholder="e.g., $.data.id or $.users[0].name"
                      className="w-full text-sm rounded-md border font-mono transition-colors bg-secondary text-foreground h-10 px-4"
                    />
                    <p className="text-xs mt-1 text-muted-foreground">
                      Leave empty to check entire response body
                    </p>
                  </div>
                )}

                {/* Expected Value or Expression */}
                {assertion.condition === 'evaluate' ? (
                  <div>
                    <label className="text-xs font-medium mb-1 flex items-center gap-1 text-foreground">
                      Expression
                      <div className="group relative" title="Click for help">
                        <Info className="w-3 h-3 cursor-help text-muted-foreground" />
                        <div 
                          className="hidden group-hover:block fixed z-[9999] w-64 p-3 text-xs rounded border bg-background translate-y-2"
                          style={{
                            boxShadow: '0 4px 6px rgba(0,0,0,0.3)'
                          }}
                        >
                          <p className="font-semibold mb-2 text-foreground">Available variables:</p>
                          <ul className="space-y-1 font-mono text-xs text-muted-foreground">
                            <li>• response.status</li>
                            <li>• response.headers</li>
                            <li>• response.body</li>
                            <li>• response.time</li>
                            <li>• response.size</li>
                          </ul>
                          <p className="mt-2 text-xs pt-2 border-t text-muted-foreground">Example: response.status === 200 && response.time &lt; 500</p>
                        </div>
                      </div>
                    </label>
                    <input
                      type="text"
                      value={assertion.expected || ''}
                      onChange={(e) =>
                        updateAssertion(assertion.id, { expected: e.target.value })
                      }
                      placeholder="e.g., response.status === 200 && response.time < 500"
                      className="w-full text-sm rounded-md border font-mono transition-colors bg-secondary text-foreground h-10 px-4"
                    />
                  </div>
                ) : !['notExists', 'exists'].includes(assertion.condition) && (
                  <div>
                    <label className="text-xs font-medium block mb-1 text-foreground">
                      Expected Value
                    </label>
                    <input
                      type="text"
                      value={assertion.expected || ''}
                      onChange={(e) =>
                        updateAssertion(assertion.id, { expected: e.target.value })
                      }
                      placeholder="Enter expected value"
                      className="w-full text-sm rounded-md border transition-colors bg-secondary text-foreground h-10 px-4"
                    />
                  </div>
                )}

                {/* Message */}
                <div>
                  <label className="text-xs font-medium block mb-1 text-foreground">
                    Message (Optional)
                  </label>
                  <input
                    type="text"
                    value={assertion.message || ''}
                    onChange={(e) =>
                      updateAssertion(assertion.id, { message: e.target.value })
                    }
                    placeholder="Custom failure message"
                    className="w-full text-sm rounded-md border transition-colors bg-secondary text-foreground h-10 px-4"
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {assertions.length === 0 && (
        <div
          className="p-3 text-xs text-center rounded-md bg-secondary text-muted-foreground"
        >
          No assertions yet. Click + to add one.
        </div>
      )}
    </div>
  );
};

export default AssertionsPanel;

