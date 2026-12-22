import React from 'react';
import { BaseSkeleton } from './BaseSkeleton';

export const FarmerWalletSkeleton: React.FC = () => {
  return (
    <div className="bg-white dark:bg-gray-800 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl p-5 sm:p-6 space-y-6 animate-fade-in">
      {/* Balance Summary Card */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-6 space-y-4 shadow-sm">
        <div className="flex justify-between items-center">
          <BaseSkeleton variant="emerald" className="w-28 h-4 bg-emerald-400/40" />
          <BaseSkeleton variant="emerald" className="w-20 h-5 rounded-full bg-emerald-400/40" />
        </div>
        <BaseSkeleton variant="emerald" className="w-44 h-10 bg-emerald-300/50" />
        <div className="flex gap-3 pt-2">
          <BaseSkeleton variant="emerald" className="w-32 h-10 rounded-xl bg-emerald-400/40" />
          <BaseSkeleton variant="emerald" className="w-32 h-10 rounded-xl bg-emerald-400/40" />
        </div>
      </div>

      {/* Microloan Eligibility Gauge */}
      <div className="bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/50 rounded-xl p-4 space-y-3">
        <div className="flex justify-between items-center">
          <BaseSkeleton variant="emerald" className="w-40 h-4" />
          <BaseSkeleton variant="emerald" className="w-24 h-5 rounded-full" />
        </div>
        <BaseSkeleton variant="emerald" className="w-full h-6 rounded-full" />
        <div className="flex justify-between text-xs">
          <BaseSkeleton variant="slate" className="w-20 h-3" />
          <BaseSkeleton variant="slate" className="w-28 h-3" />
        </div>
      </div>

      {/* Transaction History Feed */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <BaseSkeleton variant="emerald" className="w-36 h-5" />
          <BaseSkeleton variant="slate" className="w-16 h-4" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <BaseSkeleton variant="emerald" className="w-10 h-10 rounded-full" />
                <div className="space-y-1.5">
                  <BaseSkeleton variant="slate" className="w-32 h-4" />
                  <BaseSkeleton variant="slate" className="w-20 h-3" />
                </div>
              </div>
              <BaseSkeleton variant="emerald" className="w-16 h-5 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FarmerWalletSkeleton;
