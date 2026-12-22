import React from 'react';
import { BaseSkeleton } from './BaseSkeleton';

export const FarmerDashboardSkeleton: React.FC = () => {
  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 animate-fade-in">
      {/* Top Header & Offline Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <BaseSkeleton variant="emerald" className="w-12 h-12 rounded-full" />
          <div className="space-y-2">
            <BaseSkeleton variant="emerald" className="w-36 h-5" />
            <BaseSkeleton variant="slate" className="w-24 h-4 rounded-full" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <BaseSkeleton variant="emerald" className="w-48 h-7 rounded-full" />
          <BaseSkeleton variant="emerald" className="w-28 h-7 rounded-full" />
        </div>
      </div>

      {/* Quick Stats Grid (4 Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Sales', color: 'emerald' },
          { label: 'Harvest Logged', color: 'emerald' },
          { label: 'Wallet Balance', color: 'emerald' },
          { label: 'Spoilage Saved', color: 'amber' },
        ].map((card, idx) => (
          <div
            key={idx}
            className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/80 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs"
          >
            <div className="flex justify-between items-center">
              <BaseSkeleton variant="slate" className="w-20 h-3" />
              <BaseSkeleton variant={card.color as any} className="w-12 h-4 rounded-full" />
            </div>
            <BaseSkeleton variant={card.color as any} className="w-28 h-7" />
            <BaseSkeleton variant="slate" className="w-16 h-3" />
          </div>
        ))}
      </div>

      {/* Weather & Spoilage Intelligence Engine Widget */}
      <div className="bg-white dark:bg-gray-800 border border-amber-100 dark:border-amber-900/30 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <BaseSkeleton variant="amber" className="w-10 h-10 rounded-xl" />
            <div className="space-y-1.5">
              <BaseSkeleton variant="amber" className="w-48 h-5" />
              <BaseSkeleton variant="slate" className="w-32 h-3" />
            </div>
          </div>
          <div className="flex gap-2">
            <BaseSkeleton variant="slate" className="w-28 h-8 rounded-full" />
            <BaseSkeleton variant="slate" className="w-24 h-8 rounded-full" />
          </div>
        </div>

        {/* Risk Alert Banner */}
        <div className="bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 rounded-xl p-4 flex gap-3 items-start">
          <BaseSkeleton variant="rose" className="w-8 h-8 rounded-lg shrink-0" />
          <div className="space-y-2 flex-1">
            <BaseSkeleton variant="rose" className="w-full h-4" />
            <BaseSkeleton variant="rose" className="w-3/4 h-3.5" />
          </div>
        </div>
      </div>

      {/* Dynamic Pricing & Demand Matrix Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Dynamic Pricing Card */}
        <div className="bg-white dark:bg-gray-800 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-3 pb-2 border-b border-gray-100 dark:border-gray-800">
            <BaseSkeleton variant="emerald" className="w-10 h-10 rounded-xl" />
            <div className="space-y-1.5">
              <BaseSkeleton variant="emerald" className="w-40 h-5" />
              <BaseSkeleton variant="slate" className="w-28 h-3" />
            </div>
          </div>
          <div className="space-y-3">
            <BaseSkeleton variant="slate" className="w-full h-10 rounded-xl" />
            <BaseSkeleton variant="slate" className="w-full h-10 rounded-xl" />
            <BaseSkeleton variant="emerald" className="w-full h-11 rounded-xl" />
          </div>
          <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-xl space-y-2 border border-emerald-200/60 dark:border-emerald-800/40">
            <BaseSkeleton variant="emerald" className="w-full h-8 rounded-lg" />
            <div className="flex justify-between">
              <BaseSkeleton variant="emerald" className="w-28 h-8 rounded-lg" />
              <BaseSkeleton variant="emerald" className="w-20 h-6 rounded-full" />
            </div>
          </div>
        </div>

        {/* Demand Predictor Card */}
        <div className="bg-white dark:bg-gray-800 border border-blue-100 dark:border-blue-900/30 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-3 pb-2 border-b border-gray-100 dark:border-gray-800">
            <BaseSkeleton variant="slate" className="w-10 h-10 rounded-xl" />
            <div className="space-y-1.5">
              <BaseSkeleton variant="slate" className="w-44 h-5" />
              <BaseSkeleton variant="slate" className="w-32 h-3" />
            </div>
          </div>
          <div className="space-y-3">
            <BaseSkeleton variant="slate" className="w-full h-8 rounded-full" />
            <BaseSkeleton variant="slate" className="w-full h-24 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default FarmerDashboardSkeleton;
