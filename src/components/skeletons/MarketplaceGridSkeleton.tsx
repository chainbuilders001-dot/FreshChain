import React from 'react';
import { BaseSkeleton } from './BaseSkeleton';

export const MarketplaceGridSkeleton: React.FC = () => {
  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 animate-fade-in">
      {/* Search Header Bar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-center pb-2">
        <BaseSkeleton variant="slate" className="w-full sm:w-80 h-11 rounded-xl" />
        <div className="flex gap-2 w-full sm:w-auto">
          <BaseSkeleton variant="emerald" className="w-28 h-10 rounded-xl" />
          <BaseSkeleton variant="slate" className="w-24 h-10 rounded-xl" />
        </div>
      </div>

      {/* Filter Pills Bar */}
      <div className="flex overflow-x-auto gap-2.5 pb-2 scrollbar-none pr-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <BaseSkeleton
            key={i}
            variant={i === 1 ? 'emerald' : 'slate'}
            className="w-24 h-9 rounded-full shrink-0"
          />
        ))}
      </div>

      {/* Product Card Grid (6 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="bg-white dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700 rounded-2xl overflow-hidden shadow-xs space-y-3 p-4 flex flex-col justify-between"
          >
            {/* Image Container with Badge */}
            <div className="relative w-full h-36 rounded-xl overflow-hidden">
              <BaseSkeleton variant="shimmer" className="w-full h-full rounded-xl" />
              <div className="absolute top-2 right-2">
                <BaseSkeleton variant="emerald" className="w-14 h-5 rounded-full" />
              </div>
            </div>

            {/* Details Block */}
            <div className="space-y-2">
              <div className="flex justify-between items-start gap-2">
                <BaseSkeleton variant="slate" className="w-32 h-5" />
                <BaseSkeleton variant="emerald" className="w-16 h-5" />
              </div>
              <BaseSkeleton variant="slate" className="w-24 h-3" />
            </div>

            {/* Health & Allergy Badge */}
            <div className="flex gap-2 pt-1">
              <BaseSkeleton variant="emerald" className="w-16 h-4 rounded-md" />
              <BaseSkeleton variant="slate" className="w-14 h-4 rounded-md" />
            </div>

            {/* Primary Action Button */}
            <BaseSkeleton variant="emerald" className="w-full h-9 rounded-xl mt-2" />
          </div>
        ))}
      </div>
    </div>
  );
};

export default MarketplaceGridSkeleton;
