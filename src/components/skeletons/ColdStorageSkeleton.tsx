import React from 'react';
import { BaseSkeleton } from './BaseSkeleton';

export const ColdStorageSkeleton: React.FC = () => {
  return (
    <div className="space-y-4 max-w-7xl mx-auto p-4 animate-fade-in">
      <div className="flex justify-between items-center pb-2">
        <BaseSkeleton variant="emerald" className="w-52 h-6" />
        <BaseSkeleton variant="slate" className="w-24 h-5 rounded-full" />
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white dark:bg-gray-800 border border-teal-100 dark:border-teal-900/30 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex justify-between items-center">
              <BaseSkeleton variant="emerald" className="w-32 h-4" />
              <BaseSkeleton variant="emerald" className="w-16 h-4 rounded-full" />
            </div>

            {/* Gauges */}
            <div className="flex justify-around items-center py-2">
              <div className="flex flex-col items-center gap-1.5">
                <BaseSkeleton variant="emerald" className="w-12 h-12 rounded-full" />
                <BaseSkeleton variant="slate" className="w-14 h-3" />
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <BaseSkeleton variant="emerald" className="w-12 h-12 rounded-full" />
                <BaseSkeleton variant="slate" className="w-14 h-3" />
              </div>
            </div>

            {/* Storage Slot Capacity Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <BaseSkeleton variant="slate" className="w-20 h-3" />
                <BaseSkeleton variant="emerald" className="w-12 h-3" />
              </div>
              <BaseSkeleton variant="emerald" className="w-full h-3 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ColdStorageSkeleton;
