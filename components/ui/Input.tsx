import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export const Input: React.FC<InputProps> = ({ label, className = '', disabled, readOnly, ...props }) => {
  const isLocked = disabled || readOnly;
  
  return (
    <div className="flex flex-col gap-1 w-full">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </label>
      <input
        className={`
          px-3 py-2 rounded-md border text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500
          ${isLocked 
            ? 'bg-gray-100 dark:bg-slate-900 border-gray-200 dark:border-slate-800 text-gray-500 cursor-not-allowed' 
            : 'bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 text-gray-900 dark:text-white'
          }
          ${className}
        `}
        disabled={disabled}
        readOnly={readOnly}
        {...props}
        value={props.value ?? ''}
      />
    </div>
  );
};