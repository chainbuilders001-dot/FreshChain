import React from "react";
import { cn } from "./utils";

export interface SkeletonProps extends React.ComponentProps<"div"> {
  variant?: 'default' | 'emerald' | 'amber' | 'rose' | 'slate' | 'shimmer';
}

function Skeleton({ className, variant = 'default', ...props }: SkeletonProps) {
  const getVariantStyles = () => {
    switch (variant) {
      case 'emerald':
        return 'bg-emerald-100/70 dark:bg-emerald-900/40 animate-pulse';
      case 'amber':
        return 'bg-amber-100/70 dark:bg-amber-900/40 animate-pulse';
      case 'rose':
        return 'bg-rose-100/70 dark:bg-rose-950/40 animate-pulse';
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
      className={cn("rounded-md transition-all", getVariantStyles(), className)}
      {...props}
    />
  );
}

export function OrderCardSkeleton() {
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700/80 rounded-2xl p-5 space-y-4 animate-pulse shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="w-10 h-10 rounded-xl" variant="emerald" />
          <div className="space-y-1.5">
            <Skeleton className="w-32 h-4 rounded-md" />
            <Skeleton className="w-20 h-3 rounded-md" />
          </div>
        </div>
        <Skeleton className="w-24 h-6 rounded-full" variant="amber" />
      </div>
      <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700/50">
        <Skeleton className="w-28 h-4 rounded-md" />
        <Skeleton className="w-20 h-8 rounded-xl" variant="emerald" />
      </div>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 space-y-3 animate-pulse shadow-xs">
      <Skeleton className="w-full h-36 rounded-xl" variant="shimmer" />
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <Skeleton className="w-28 h-4 rounded-md" />
          <Skeleton className="w-12 h-4 rounded-md" variant="emerald" />
        </div>
        <Skeleton className="w-20 h-3 rounded-md" />
        <div className="flex justify-between items-center pt-2">
          <Skeleton className="w-16 h-5 rounded-md" />
          <Skeleton className="w-24 h-8 rounded-xl" variant="emerald" />
        </div>
      </div>
    </div>
  );
}

export { Skeleton };

