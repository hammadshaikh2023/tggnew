import React from 'react';
import { Calendar, Clock } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface DatePickerProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const dateId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={dateId} className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          <input
            ref={ref}
            id={dateId}
            type="date"
            className={cn(
              'w-full bg-white border rounded-lg text-sm text-slate-900 py-2 pl-9 pr-3.5 transition-all outline-hidden font-mono',
              error
                ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                : 'border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100',
              className
            )}
            {...props}
          />
          <div className="absolute left-3 pointer-events-none text-slate-400">
            <Calendar className="w-4 h-4" />
          </div>
        </div>
        {error ? (
          <p className="text-xs text-rose-600 font-medium">{error}</p>
        ) : helperText ? (
          <p className="text-xs text-slate-500">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

DatePicker.displayName = 'DatePicker';

export interface TimePickerProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const TimePicker = React.forwardRef<HTMLInputElement, TimePickerProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const timeId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={timeId} className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          <input
            ref={ref}
            id={timeId}
            type="time"
            className={cn(
              'w-full bg-white border rounded-lg text-sm text-slate-900 py-2 pl-9 pr-3.5 transition-all outline-hidden font-mono',
              error
                ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                : 'border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100',
              className
            )}
            {...props}
          />
          <div className="absolute left-3 pointer-events-none text-slate-400">
            <Clock className="w-4 h-4" />
          </div>
        </div>
        {error ? (
          <p className="text-xs text-rose-600 font-medium">{error}</p>
        ) : helperText ? (
          <p className="text-xs text-slate-500">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

TimePicker.displayName = 'TimePicker';
