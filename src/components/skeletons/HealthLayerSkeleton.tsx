import React from 'react';
import { BaseSkeleton } from './BaseSkeleton';

export const HealthLayerSkeleton: React.FC = () => {
  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 animate-fade-in">
      {/* Daily Wellness Banner */}
      <div className="bg-emerald-500/10 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 flex items-center gap-4">
        <BaseSkeleton variant="emerald" className="w-10 h-10 rounded-xl shrink-0" />
        <div className="space-y-1.5 flex-1">
          <BaseSkeleton variant="emerald" className="w-40 h-4" />
          <BaseSkeleton variant="slate" className="w-full h-3.5" />
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Healthy Recipe / Family Basket Card */}
        <div className="bg-white dark:bg-gray-800 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-3 pb-2 border-b border-gray-100 dark:border-gray-700">
            <BaseSkeleton variant="emerald" className="w-10 h-10 rounded-xl" />
            <div className="space-y-1 flex-1">
              <BaseSkeleton variant="emerald" className="w-44 h-5" />
              <BaseSkeleton variant="slate" className="w-28 h-3" />
            </div>
            <BaseSkeleton variant="emerald" className="w-16 h-5 rounded-full" />
          </div>

          <div className="flex gap-4 items-center">
            <BaseSkeleton variant="shimmer" className="w-20 h-20 rounded-xl shrink-0" />
            <div className="space-y-2 flex-1">
              <BaseSkeleton variant="slate" className="w-32 h-3" />
              <BaseSkeleton variant="slate" className="w-36 h-3" />
              <BaseSkeleton variant="slate" className="w-28 h-3" />
            </div>
          </div>

          <div className="flex justify-between items-center pt-2">
            <BaseSkeleton variant="slate" className="w-24 h-4" />
            <BaseSkeleton variant="emerald" className="w-28 h-9 rounded-xl" />
          </div>
        </div>

        {/* In-App AI Chatbot Messages */}
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 space-y-4 shadow-xs flex flex-col justify-between h-[320px]">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-2">
              <BaseSkeleton variant="emerald" className="w-8 h-8 rounded-full" />
              <BaseSkeleton variant="emerald" className="w-32 h-4" />
            </div>
            <BaseSkeleton variant="slate" className="w-20 h-4 rounded-full" />
          </div>

          <div className="space-y-3 flex-1 overflow-hidden flex flex-col justify-center">
            {/* Left AI Message */}
            <div className="flex justify-start">
              <BaseSkeleton variant="emerald" className="w-3/4 h-12 rounded-2xl" />
            </div>
            {/* Right User Message */}
            <div className="flex justify-end">
              <BaseSkeleton variant="slate" className="w-1/2 h-10 rounded-2xl" />
            </div>
            {/* Left AI Response */}
            <div className="flex justify-start">
              <BaseSkeleton variant="emerald" className="w-2/3 h-10 rounded-2xl" />
            </div>
          </div>

          <BaseSkeleton variant="slate" className="w-full h-10 rounded-xl" />
        </div>
      </div>
    </div>
  );
};

export default HealthLayerSkeleton;
