import React from 'react';
import type { Environment } from '../hooks/useEnvironments';
import { VALID_NAME } from '../utils/project';
import FieldTable from './FieldTable';

type Variables = Environment['variables'];

/** Variables, used in requests as {{name}} */
export default function VariableTable({ variables, onChange }: { variables: Variables; onChange: (variables: Variables) => void }) {
  const used = variables.filter(({ enabled }) => enabled !== false).map(({ key }) => key);
  const invalid = variables.filter(({ key }) => key && !VALID_NAME.test(key)).map(({ key }) => key);
  const repeated = [...new Set(used.filter((key, index) => key && used.indexOf(key) !== index))];
  return (
    <div className="grid gap-2">
      <FieldTable
        label="Variable"
        keyLabel="Name"
        canBeSecret
        fields={variables.map(({ key, value, enabled, isSecret }) => ({ name: key, value, enabled: enabled !== false, isSecret }))}
        onChange={(fields) => onChange(fields.map(({ name, value, enabled, isSecret }, index) => ({ ...(fields.length >= variables.length && variables[index]), key: name, value, enabled, isSecret })))}
      />
      {!!invalid.length && <p role="status" className="text-destructive">Names can have letters, numbers, dots, dashes and underscores. Change {invalid.join(', ')}.</p>}
      {!!repeated.length && <p role="status" className="text-warning">{repeated.join(', ')} {repeated.length > 1 ? 'are' : 'is'} here more than once. The last one counts.</p>}
    </div>
  );
}
