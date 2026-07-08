import { cn } from '@/lib/utils';

export type FieldType = 'text' | 'number' | 'date' | 'email' | 'password' | 'select' | 'textarea' | 'checkbox';
export type Option = string | { value: string; label: string };

export interface FieldConfig {
  name: string;
  label: string;
  type?: FieldType;
  options?: Option[];
  required?: boolean;
  placeholder?: string;
  colSpan?: boolean;
  min?: number;
  step?: string | number;
  rows?: number;
}

interface FieldProps {
  config: FieldConfig;
  value: unknown;
  onChange: (v: unknown) => void;
}

const controlCls =
  'w-full h-[42px] rounded-lg border border-border bg-surface2 px-3 text-sm transition focus:border-primary focus:ring-4 focus:ring-primary/15 focus:outline-none';

export function Field({ config, value, onChange }: FieldProps) {
  const { name, label, type = 'text', options = [], required, placeholder, colSpan, min, step, rows } = config;

  if (type === 'checkbox') {
    return (
      <label className={cn('flex items-center gap-2 text-sm font-medium text-soft', colSpan && 'col-span-full')}>
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 accent-[rgb(var(--c-primary))]" />
        {label}
      </label>
    );
  }

  return (
    <div className={cn('flex flex-col gap-1.5', colSpan && 'col-span-full')}>
      <label htmlFor={name} className="text-sm font-semibold text-soft">
        {label} {required && <span className="text-danger">*</span>}
      </label>
      {type === 'select' ? (
        <select id={name} value={String(value ?? '')} required={required} onChange={(e) => onChange(e.target.value)} className={cn(controlCls, 'cursor-pointer appearance-none pr-9 bg-no-repeat')} style={selectArrow}>
          {options.map((o) => {
            const val = typeof o === 'string' ? o : o.value;
            const lab = typeof o === 'string' ? o : o.label;
            return (
              <option key={val} value={val}>
                {lab}
              </option>
            );
          })}
        </select>
      ) : type === 'textarea' ? (
        <textarea id={name} value={String(value ?? '')} placeholder={placeholder} rows={rows ?? 3} onChange={(e) => onChange(e.target.value)} className={cn(controlCls, 'h-auto py-2.5 resize-y min-h-[84px]')} />
      ) : (
        <input
          id={name}
          type={type}
          value={value === null || value === undefined ? '' : String(value)}
          placeholder={placeholder}
          required={required}
          min={min}
          step={step}
          onChange={(e) => onChange(type === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value)}
          className={controlCls}
        />
      )}
    </div>
  );
}

const selectArrow: React.CSSProperties = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%2394a3b8' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")",
  backgroundPosition: 'right 12px center',
};
