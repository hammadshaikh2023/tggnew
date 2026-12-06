import React from 'react';
import { TrendingUp, TrendingDown, Minus, ChevronRight, Home } from 'lucide-react';
import { Card, CardContent } from './Card';
import { Badge } from './Badge';
import { cn } from '../../utils/cn';

export interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: {
    value: string;
    direction: 'up' | 'down' | 'neutral';
    label?: string;
  };
  variant?: 'emerald' | 'blue' | 'purple' | 'amber' | 'slate';
  onClick?: () => void;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  trend,
  variant = 'emerald',
  onClick,
  className,
}) => {
  const iconVariants = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    blue: 'bg-blue-50 text-blue-700 border-blue-100',
    purple: 'bg-purple-50 text-purple-700 border-purple-100',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <Card
      hoverable={!!onClick}
      onClick={onClick}
      className={cn(onClick && 'cursor-pointer', className)}
    >
      <CardContent className="p-5 flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</p>
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight">{value}</h3>

          {trend && (
            <div className="flex items-center gap-1 text-[11px] font-medium pt-0.5">
              {trend.direction === 'up' && (
                <span className="text-emerald-600 flex items-center gap-0.5">
                  <TrendingUp className="w-3.5 h-3.5" /> {trend.value}
                </span>
              )}
              {trend.direction === 'down' && (
                <span className="text-rose-600 flex items-center gap-0.5">
                  <TrendingDown className="w-3.5 h-3.5" /> {trend.value}
                </span>
              )}
              {trend.direction === 'neutral' && (
                <span className="text-slate-500 flex items-center gap-0.5">
                  <Minus className="w-3.5 h-3.5" /> {trend.value}
                </span>
              )}
              {trend.label && <span className="text-slate-400">({trend.label})</span>}
            </div>
          )}
        </div>

        <div className={cn('p-3 rounded-xl border shrink-0', iconVariants[variant])}>
          {icon}
        </div>
      </CardContent>
    </Card>
  );
};

export interface ChartContainerProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  title,
  subtitle,
  action,
  children,
  className,
}) => {
  return (
    <Card className={cn('overflow-hidden', className)}>
      <div className="p-5 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-slate-900">{title}</h4>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {action && <div>{action}</div>}
      </div>
      <div className="p-5">{children}</div>
    </Card>
  );
};

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({ items, className }) => {
  return (
    <nav className={cn('flex items-center gap-1.5 text-xs text-slate-500', className)}>
      <div className="flex items-center gap-1 text-slate-700 hover:text-slate-900 cursor-pointer">
        <Home className="w-3.5 h-3.5" />
      </div>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={idx}>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            {isLast ? (
              <span className="font-semibold text-slate-900">{item.label}</span>
            ) : (
              <button
                onClick={item.onClick}
                className="hover:text-emerald-700 transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};
