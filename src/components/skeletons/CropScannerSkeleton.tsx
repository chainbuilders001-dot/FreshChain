import React from 'react';
import { BaseSkeleton } from './BaseSkeleton';

export const CropScannerSkeleton: React.FC = () => {
  return (
    <div className="bg-white dark:bg-gray-800 border border-purple-100 dark:border-purple-900/30 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 animate-fade-in">
      {/* Card Header */}
      <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <BaseSkeleton variant="emerald" className="w-10 h-10 rounded-xl" />
          <div className="space-y-1.5">
            <BaseSkeleton variant="emerald" className="w-44 h-5" />
            <BaseSkeleton variant="slate" className="w-32 h-3" />
          </div>
        </div>
        <BaseSkeleton variant="emerald" className="w-20 h-5 rounded-full" />
      </div>

      {/* Upload Box Dropzone */}
      <div className="border-2 border-dashed border-purple-200 dark:border-purple-800/60 rounded-2xl p-6 text-center flex flex-col items-center justify-center min-h-[176px] space-y-3 bg-purple-50/30 dark:bg-purple-950/20">
        <BaseSkeleton variant="emerald" className="w-12 h-12 rounded-full" />
        <BaseSkeleton variant="slate" className="w-48 h-4" />
        <BaseSkeleton variant="slate" className="w-36 h-3" />
      </div>

      {/* Action Triggers */}
      <div className="space-y-2 pt-1">
        <BaseSkeleton variant="emerald" className="w-full h-11 rounded-xl" />
        <div className="flex justify-center">
          <BaseSkeleton variant="slate" className="w-40 h-8 rounded-xl" />
        </div>
      </div>

      {/* Asynchronous Diagnostic Output Skeleton Area */}
      <div className="bg-purple-50/50 dark:bg-purple-950/30 border border-purple-200/60 dark:border-purple-900/40 rounded-xl p-4 space-y-3">
        <div className="flex justify-between items-center">
          <BaseSkeleton variant="emerald" className="w-36 h-4" />
          <BaseSkeleton variant="emerald" className="w-24 h-4 rounded-full" />
        </div>
        <BaseSkeleton variant="emerald" className="w-full h-3.5 rounded-full" />
        <div className="space-y-2 pt-2">
          <BaseSkeleton variant="slate" className="w-full h-3" />
          <BaseSkeleton variant="slate" className="w-5/6 h-3" />
          <BaseSkeleton variant="slate" className="w-2/3 h-3" />
        </div>
      </div>
    </div>
  );
};

export default CropScannerSkeleton;
