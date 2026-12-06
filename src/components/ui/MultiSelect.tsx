import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, X, Check } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Badge } from './Badge';

export interface MultiSelectOption {
  value: string;
  label: string;
  badge?: string;
}

export interface MultiSelectProps {
  label?: string;
  placeholder?: string;
  options: MultiSelectOption[];
  value: string[];
  onChange: (selected: string[]) => void;
  error?: string;
  helperText?: string;
  className?: string;
}

export const MultiSelect: React.FC<MultiSelectProps> = ({
  label,
  placeholder = 'Select options...',
  options,
  value,
  onChange,
  error,
  helperText,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleOption = (val: string) => {
    if (value.includes(val)) {
      onChange(value.filter((v) => v !== val));
    } else {
      onChange([...value, val]);
    }
  };

  const removeOption = (e: React.MouseEvent, val: string) => {
    e.stopPropagation();
    onChange(value.filter((v) => v !== val));
  };

  const selectedOptions = options.filter((o) => value.includes(o.value));

  return (
    <div ref={containerRef} className={cn('w-full space-y-1.5 relative', className)}>
      {label && (
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
          {label}
        </label>
      )}

      <div
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'w-full min-h-[40px] bg-white border rounded-lg text-sm text-slate-900 p-1.5 pl-3 pr-8 transition-all cursor-pointer flex flex-wrap items-center gap-1.5 relative',
          error
            ? 'border-rose-400 focus:ring-2 focus:ring-rose-200'
            : 'border-slate-300 hover:border-slate-400 focus:border-emerald-600',
          isOpen && 'border-emerald-600 ring-2 ring-emerald-100'
        )}
      >
        {selectedOptions.length === 0 ? (
          <span className="text-slate-400 text-xs py-1">{placeholder}</span>
        ) : (
          selectedOptions.map((opt) => (
            <span
              key={opt.value}
              className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 text-xs font-medium px-2 py-0.5 rounded-md border border-emerald-200"
            >
              <span>{opt.label}</span>
              <button
                type="button"
                onClick={(e) => removeOption(e, opt.value)}
                className="text-emerald-600 hover:text-emerald-900 rounded p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))
        )}

        <div className="absolute right-2.5 top-2.5 pointer-events-none text-slate-400">
          <ChevronDown className={cn('w-4 h-4 transition-transform', isOpen && 'rotate-180')} />
        </div>
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-50 max-h-56 overflow-y-auto p-1.5 space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
          {options.length === 0 ? (
            <p className="text-xs text-slate-400 p-2 text-center">No options available</p>
          ) : (
            options.map((opt) => {
              const isSelected = value.includes(opt.value);
              return (
                <div
                  key={opt.value}
                  onClick={() => toggleOption(opt.value)}
                  className={cn(
                    'flex items-center justify-between p-2 rounded-lg text-xs font-medium cursor-pointer transition-colors',
                    isSelected
                      ? 'bg-emerald-50 text-emerald-900 font-semibold'
                      : 'text-slate-700 hover:bg-slate-100'
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span>{opt.label}</span>
                    {opt.badge && <Badge variant="slate" size="sm">{opt.badge}</Badge>}
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                </div>
              );
            })
          )}
        </div>
      )}

      {error ? (
        <p className="text-xs text-rose-600 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-500">{helperText}</p>
      ) : null}
    </div>
  );
};
