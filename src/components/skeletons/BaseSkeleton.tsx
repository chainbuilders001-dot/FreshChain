import React from 'react';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'emerald' | 'amber' | 'rose' | 'slate' | 'shimmer';
  className?: string;
}

export const BaseSkeleton: React.FC<SkeletonProps> = ({
  variant = 'default',
  className = '',
  ...props
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'emerald':
        return 'bg-emerald-100/70 dark:bg-emerald-900/40 animate-pulse';
      case 'amber':
        return 'bg-amber-100/70 dark:bg-amber-900/40 animate-pulse';
      case 'rose':
        return 'bg-rose-100/70 dark:bg-rose-900/40 animate-pulse';
      case 'slate':
        return 'bg-slate-200 dark:bg-slate-700 animate-pulse';
      case 'shimmer':
        return 'bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 dark:from-gray-800 dark:via-gray-700 dark:to-gray-800 bg-[length:200%_100%] animate-pulse';
      case 'default':
      default:
        return 'bg-slate-200/80 dark:bg-slate-700/60 animate-pulse';
    }
  };

  return (
    <div
      data-slot="skeleton"
      className={`rounded-md transition-all ${getVariantStyles()} ${className}`}
      {...props}
    />
  );
};

export default BaseSkeleton;
