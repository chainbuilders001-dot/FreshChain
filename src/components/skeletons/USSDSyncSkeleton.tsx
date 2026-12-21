import React from 'react';
import { BaseSkeleton } from './BaseSkeleton';

export const USSDSyncSkeleton: React.FC = () => {
  return (
    <div className="bg-emerald-900 text-emerald-100 rounded-xl p-3 px-4 flex items-center justify-between border border-emerald-700/60 shadow-xs animate-fade-in">
      <div className="flex items-center gap-3">
        <BaseSkeleton variant="emerald" className="w-4 h-4 rounded-full bg-emerald-400" />
        <BaseSkeleton variant="emerald" className="w-56 h-3.5 bg-emerald-300/40" />
      </div>
      <BaseSkeleton variant="emerald" className="w-16 h-5 rounded-md bg-emerald-400/40" />
    </div>
  );
};

export default USSDSyncSkeleton;
