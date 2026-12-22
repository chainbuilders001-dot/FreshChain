import React from 'react';
import { BaseSkeleton } from './BaseSkeleton';

export const TraceabilityPassportSkeleton: React.FC = () => {
  return (
    <div className="bg-white dark:bg-gray-800 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-6 max-w-lg mx-auto space-y-6 shadow-lg animate-fade-in">
      {/* Origin Header */}
      <div className="flex items-center gap-4 pb-4 border-b border-gray-100 dark:border-gray-700">
        <BaseSkeleton variant="emerald" className="w-14 h-14 rounded-full shrink-0" />
        <div className="space-y-2 flex-1">
          <BaseSkeleton variant="emerald" className="w-40 h-5" />
          <BaseSkeleton variant="slate" className="w-28 h-3" />
          <BaseSkeleton variant="slate" className="w-24 h-4 rounded-full" />
        </div>
      </div>

      {/* Blockchain Hash Pill */}
      <div className="bg-slate-100 dark:bg-slate-900/80 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
        <BaseSkeleton variant="slate" className="w-28 h-3" />
        <BaseSkeleton variant="emerald" className="w-full h-7 rounded-md" />
      </div>

      {/* QR Code Preview Box */}
      <div className="flex flex-col items-center justify-center p-4 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 rounded-xl space-y-2">
        <BaseSkeleton variant="emerald" className="w-32 h-32 rounded-lg" />
        <BaseSkeleton variant="slate" className="w-36 h-3" />
      </div>

      {/* Temperature & Handling Ledger */}
      <div className="space-y-3 pt-1">
        <BaseSkeleton variant="emerald" className="w-44 h-4" />
        <div className="space-y-3 pl-2">
          {[1, 2, 3].map((node) => (
            <div key={node} className="flex items-center gap-3">
              <BaseSkeleton variant="emerald" className="w-6 h-6 rounded-full shrink-0" />
              <div className="space-y-1 flex-1">
                <BaseSkeleton variant="slate" className="w-36 h-4" />
                <BaseSkeleton variant="slate" className="w-20 h-3" />
              </div>
              <BaseSkeleton variant="slate" className="w-16 h-3" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TraceabilityPassportSkeleton;
