import React from 'react';
import { BaseSkeleton } from './BaseSkeleton';

export const RiderDispatchSkeleton: React.FC = () => {
  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 animate-fade-in">
      {/* Rider Status Bar Header */}
      <div className="bg-amber-500/10 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BaseSkeleton variant="amber" className="w-10 h-10 rounded-full" />
          <div className="space-y-1.5">
            <BaseSkeleton variant="amber" className="w-40 h-5" />
            <BaseSkeleton variant="slate" className="w-28 h-3" />
          </div>
        </div>
        <BaseSkeleton variant="amber" className="w-32 h-8 rounded-full" />
      </div>

      {/* Active Delivery Request Card */}
      <div className="bg-white dark:bg-gray-800 border border-amber-200/80 dark:border-amber-900/40 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
        {/* Order Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <BaseSkeleton variant="amber" className="w-20 h-4" />
            <BaseSkeleton variant="slate" className="w-16 h-3" />
          </div>
          <BaseSkeleton variant="amber" className="w-20 h-6 rounded-full" />
        </div>

        {/* Route Timeline Vertical */}
        <div className="flex gap-3 items-start relative pl-2">
          <div className="flex flex-col items-center gap-1 shrink-0 mt-1">
            <BaseSkeleton variant="amber" className="w-4 h-4 rounded-full" />
            <div className="w-0.5 h-12 bg-amber-200 dark:bg-amber-800 animate-pulse" />
            <BaseSkeleton variant="amber" className="w-4 h-4 rounded-full" />
          </div>
          <div className="space-y-6 flex-1 pt-0.5">
            <div className="space-y-1">
              <BaseSkeleton variant="slate" className="w-20 h-3" />
              <BaseSkeleton variant="amber" className="w-48 h-4" />
            </div>
            <div className="space-y-1">
              <BaseSkeleton variant="slate" className="w-20 h-3" />
              <BaseSkeleton variant="amber" className="w-40 h-4" />
            </div>
          </div>
        </div>

        {/* Cargo Specs */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <BaseSkeleton variant="amber" className="w-28 h-6 rounded-lg" />
          <BaseSkeleton variant="amber" className="w-32 h-6 rounded-lg" />
          <BaseSkeleton variant="slate" className="w-24 h-6 rounded-lg" />
        </div>

        {/* Action Row */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <BaseSkeleton variant="slate" className="w-full h-11 rounded-xl" />
          <BaseSkeleton variant="amber" className="w-full h-11 rounded-xl" />
        </div>
      </div>

      {/* Route Optimization Map View */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 space-y-3">
        <div className="flex justify-between items-center">
          <BaseSkeleton variant="amber" className="w-44 h-5" />
          <BaseSkeleton variant="slate" className="w-24 h-4 rounded-full" />
        </div>
        <div className="w-full h-56 rounded-xl bg-slate-100 dark:bg-slate-800 relative overflow-hidden flex items-center justify-center">
          <BaseSkeleton variant="amber" className="w-full h-full rounded-xl" />
          <div className="absolute inset-0 flex items-center justify-center gap-8">
            <BaseSkeleton variant="amber" className="w-8 h-8 rounded-full shadow-lg" />
            <BaseSkeleton variant="amber" className="w-8 h-8 rounded-full shadow-lg" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default RiderDispatchSkeleton;
