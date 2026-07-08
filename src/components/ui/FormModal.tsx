import { useState } from 'react';
import { Save } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Field, type FieldConfig } from './Field';

type Values = Record<string, unknown>;

interface FormModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  fields: FieldConfig[];
  initial?: Values;
  submitText?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onSubmit: (values: Values) => void;
}

export function FormModal({ open, onClose, title, subtitle, fields, initial = {}, submitText = 'Save', size = 'lg', onSubmit }: FormModalProps) {
  const [values, setValues] = useState<Values>(() => seedValues(fields, initial));
  const [error, setError] = useState('');

  const set = (name: string, v: unknown) => setValues((s) => ({ ...s, [name]: v }));

  const submit = () => {
    for (const f of fields) {
      if (f.required && (values[f.name] === '' || values[f.name] === null || values[f.name] === undefined)) {
        setError(`${f.label} is required`);
        return;
      }
    }
    setError('');
    onSubmit(values);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      size={size}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>
            <Save size={17} /> {submitText}
          </Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-1"
      >
        {fields.map((f) => (
          <Field key={f.name} config={f} value={values[f.name]} onChange={(v) => set(f.name, v)} />
        ))}
        {error && <div className="col-span-full text-sm text-danger">{error}</div>}
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  );
}

function seedValues(fields: FieldConfig[], initial: Values): Values {
  const v: Values = { ...initial };
  for (const f of fields) {
    if (v[f.name] === undefined) v[f.name] = f.type === 'checkbox' ? false : f.type === 'number' ? null : '';
  }
  return v;
}
