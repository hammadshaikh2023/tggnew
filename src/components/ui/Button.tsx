import React from 'react';
import { cn } from '../../utils/cn';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, leftIcon, rightIcon, children, disabled, ...props }, ref) => {
    const variants = {
      primary: 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-xs font-medium focus:ring-2 focus:ring-emerald-500/20',
      secondary: 'bg-slate-800 hover:bg-slate-900 text-white shadow-xs font-medium focus:ring-2 focus:ring-slate-500/20',
      outline: 'border border-slate-200 hover:bg-slate-50 text-slate-700 bg-white shadow-xs focus:ring-2 focus:ring-emerald-500/20',
      ghost: 'text-slate-600 hover:bg-slate-100/80 active:bg-slate-200/60 font-medium',
      danger: 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs font-medium focus:ring-2 focus:ring-rose-500/20',
      success: 'bg-teal-600 hover:bg-teal-700 text-white shadow-xs font-medium focus:ring-2 focus:ring-teal-500/20',
    };

    const sizes = {
      xs: 'px-2.5 py-1 text-xs rounded-md gap-1.5',
      sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5 font-medium',
      md: 'px-4 py-2 text-sm rounded-lg gap-2',
      lg: 'px-5 py-2.5 text-base rounded-xl gap-2.5',
    };

    const hasCustomLightText =
      typeof className === 'string' &&
      /(?:^|\s)text-(?:white|slate-[123]00|gray-[123]00|emerald-[123]00|teal-[123]00|blue-[123]00)(?=\s|$)/.test(
        className
      );
    const hasCustomBg =
      typeof className === 'string' && /(?:^|\s)bg-/.test(className);

    const variantClass =
      variant === 'outline' && hasCustomLightText && !hasCustomBg
        ? 'border border-white/30 bg-white/10 hover:bg-white/20 text-white shadow-xs focus:ring-2 focus:ring-emerald-500/20'
        : variants[variant];

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none outline-hidden focus:ring-offset-1',
          variantClass,
          sizes[size],
          className
        )}
        {...props}
      >
        {isLoading ? (
          <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-1.5" />
        ) : leftIcon ? (
          <span className="shrink-0">{leftIcon}</span>
        ) : null}
        {children}
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
