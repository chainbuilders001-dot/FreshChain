import React from 'react';
import { BaseSkeleton } from './BaseSkeleton';

export const RescueFoodSkeleton: React.FC = () => {
  return (
    <div className="space-y-4 max-w-7xl mx-auto p-4 animate-fade-in">
      <div className="flex justify-between items-center pb-2">
        <BaseSkeleton variant="rose" className="w-48 h-6" />
        <BaseSkeleton variant="amber" className="w-24 h-5 rounded-full" />
      </div>

      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white dark:bg-gray-800 border border-rose-100 dark:border-rose-950/40 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <BaseSkeleton variant="shimmer" className="w-20 h-20 rounded-xl shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <BaseSkeleton variant="rose" className="w-14 h-6 rounded-md" />
                  <BaseSkeleton variant="slate" className="w-32 h-5" />
                </div>
                <BaseSkeleton variant="slate" className="w-24 h-3" />
                <BaseSkeleton variant="amber" className="w-28 h-4 rounded-full" />
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 dark:border-gray-700">
              <BaseSkeleton variant="emerald" className="w-20 h-6" />
              <BaseSkeleton variant="rose" className="w-32 h-9 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RescueFoodSkeleton;
