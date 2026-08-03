import React from 'react';

const baseInputClass =
  'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-colors disabled:opacity-60 disabled:cursor-not-allowed';

const labelClass = 'block font-bold text-slate-500 uppercase tracking-wider text-[10.5px] mb-1';

export const FieldLabel: React.FC<{ children: React.ReactNode; htmlFor?: string; required?: boolean }> = ({
  children,
  htmlFor,
  required,
}) => (
  <label htmlFor={htmlFor} className={labelClass}>
    {children} {required && <span className="text-rose-500">*</span>}
  </label>
);

export const FieldWrap: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`space-y-1 ${className}`}>{children}</div>
);

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className = '', ...rest }, ref) => <input ref={ref} className={`${baseInputClass} ${className}`} {...rest} />,
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className = '', rows = 3, ...rest }, ref) => (
    <textarea ref={ref} rows={rows} className={`${baseInputClass} resize-none ${className}`} {...rest} />
  ),
);
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className = '', children, ...rest }, ref) => (
    <select ref={ref} className={`${baseInputClass} ${className}`} {...rest}>
      {children}
    </select>
  ),
);
Select.displayName = 'Select';

/** Label + control in one shot for the common case. */
export const FormField: React.FC<{
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}> = ({ label, required, hint, children }) => (
  <FieldWrap>
    <FieldLabel required={required}>{label}</FieldLabel>
    {children}
    {hint && <p className="text-[10px] text-slate-400 mt-1">{hint}</p>}
  </FieldWrap>
);
